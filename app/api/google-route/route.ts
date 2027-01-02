import { NextRequest, NextResponse } from "next/server";
import { askForCity, askForSmaller, isTooBig, onlyState } from "@/app/lib/places";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { takeMapCalls } from "@/app/lib/server/googleCalls";
import { MAP_SERVICE, vehicleFor } from "@/app/lib/mapService";
import { findPlace, findRoute, makeMapPass, TomTomError } from "@/app/lib/server/tomtom";
import { waysThroughCanada } from "@/app/lib/server/stayInCanada";
import { readSize, type TruckSize } from "@/app/lib/truckSize";
import { checkSoloTruck } from "@/app/lib/server/soloTruck";
import { giveTripBack, startTrip, type StartedTrip } from "@/app/lib/server/tripLimits";

// Plans the route, with the service chosen in app/lib/mapService.ts. The address of this
// file is from when Google was the only one.

export const maxDuration = 60;

// ── Constants ─────────────────────────────────────────────────────────────────

const GOOGLE_ROUTES_URL =
  "https://routes.googleapis.com/directions/v2:computeRoutes";

// Defaults — callers can override per-request via the request body for
// more accurate economics (actual truck MPG varies a lot by load/terrain).
const DEFAULT_DIESEL_PRICE_PER_GALLON = 3.85;
const DEFAULT_TRUCK_MPG = 6.5;
// Cost per mile including driver, maintenance, etc. (excluding fuel)
const COST_PER_MILE_EXCL_FUEL = 0.45;

// FMCSA hours-of-service reference points (49 CFR 395):
// - A 30-minute break is required after 8 cumulative hours of driving.
// - Drivers may not drive more than 11 hours following 10 consecutive off-duty hours.
// - The 14-hour on-duty window caps how long that driving can be spread across.
// This endpoint gives a simplified heads-up, not a full HOS compliance engine.
const HOS_BREAK_TRIGGER_HOURS = 8;
const HOS_MAX_DRIVING_HOURS = 11;

const FETCH_TIMEOUT_MS = 12_000;
// Google charges more for a route with over 10 stops on the way.
const MAX_WAYPOINTS = 10;
const MAX_PLACE_CHARS = 200;

// ── Types ─────────────────────────────────────────────────────────────────────

interface RouteResult {
  distanceMiles:      number;
  driveHours:         number;
  driveHoursFormatted:string;
  origin: {
    lat?: number;
    lon?: number;
  };
  destination: {
    lat?: number;
    lon?: number;
  };
  polyline:           string;
  /** What the route and the drive time are for. */
  vehicle:            "truck" | "car";
  /** The pickup and delivery as the map service read them. */
  places?:            string[];
  /** The countries of every place on the trip, and of the road when a place is in Canada. Missing when the service did not say. */
  countries?:         string[];
  /** Every place on the trip is in Canada. */
  insideCanada?:      boolean;
  /** Miles on toll roads. Missing when the service did not say. */
  tollMiles?:         number;
  /** Lets the browser load our TomTom map. */
  mapPass?:           string;
  summary:            RouteSummary;
  economics:          RouteEconomics;
  compliance:         RouteCompliance;
  alternatives?:      AlternativeRoute[];
}

interface RouteSummary {
  origin:       string;
  destination:  string;
  waypoints:    string[];
  totalStops:   number;
  travelMode:   string;
  trafficModel: string;
}

interface RouteEconomics {
  fuelGallons:      number;
  fuelCostUSD:      number;
  estimatedTollUSD: number;
  totalCostUSD:     number;
  revenuePerMile?:  number;
  netProfitUSD?:    number;
}

interface RouteCompliance {
  requiredBreaks:          number;
  breakIntervalMiles:      number;
  estimatedTotalTripHours: number;
  hosWarning:              boolean;
  hosWarningMessage:       string;
  multiDayTrip:            boolean;
}

interface AlternativeRoute {
  distanceMiles: number;
  driveHours:    number;
  polyline:      string;
}

interface RequestBody {
  origin:         string;
  destination:    string;
  truck?:         { name: string; type: string; size?: unknown };
  waypoints?:     string[];
  ratePerMile?:   number;
  avoidTolls?:    boolean;
  avoidHighways?: boolean;
  /** A trip inside Canada may use roads in the United States. */
  crossBorder?:   boolean;
  truckMpg?:      number;
  dieselPricePerGallon?: number;
}

interface GoogleLatLng {
  latitude?:  number;
  longitude?: number;
}

interface GoogleRoute {
  distanceMeters?: number;
  duration?:       string;
  polyline?:       { encodedPolyline?: string };
  legs?: {
    startLocation?: { latLng?: GoogleLatLng };
    endLocation?:   { latLng?: GoogleLatLng };
  }[];
}

interface GoogleRoutesApiResponse {
  routes?: GoogleRoute[];
  geocodingResults?: { origin?: { type?: string[] }; destination?: { type?: string[] } };
  error?: { message?: string };
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDriveTime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}hr`;
  return `${h}hr ${m}min`;
}

function estimateTolls(distanceMiles: number): number {
  // Rough US average: $0.04–0.06/mile on toll-heavy corridors
  return Math.round(distanceMiles * 0.045);
}

function calcEconomics(
  distanceMiles: number,
  ratePerMile?: number,
  avoidTolls?: boolean,
  truckMpg: number = DEFAULT_TRUCK_MPG,
  dieselPricePerGallon: number = DEFAULT_DIESEL_PRICE_PER_GALLON,
): RouteEconomics {
  const fuelGallons      = distanceMiles / truckMpg;
  const fuelCostUSD      = Math.round(fuelGallons * dieselPricePerGallon);
  const estimatedTollUSD = avoidTolls ? 0 : estimateTolls(distanceMiles);
  const otherCosts       = Math.round(distanceMiles * COST_PER_MILE_EXCL_FUEL);
  const totalCostUSD     = fuelCostUSD + estimatedTollUSD + otherCosts;
  const revenuePerMile   = ratePerMile;
  const netProfitUSD     = ratePerMile
    ? Math.round(ratePerMile * distanceMiles - totalCostUSD)
    : undefined;

  return {
    fuelGallons: Math.round(fuelGallons),
    fuelCostUSD,
    estimatedTollUSD,
    totalCostUSD,
    revenuePerMile,
    netProfitUSD,
  };
}

function calcCompliance(distanceMiles: number, driveHours: number): RouteCompliance {
  // Time-based break estimate (more accurate than a fixed mileage interval,
  // since break triggers are defined in hours of driving, not miles).
  const requiredBreaks = Math.floor(driveHours / HOS_BREAK_TRIGGER_HOURS);
  const estimatedTotalTripHours = Math.round((driveHours + requiredBreaks * 0.5) * 10) / 10;

  // A single driver legally cannot drive more than 11 hours without a
  // 10-hour off-duty rest — beyond that, the trip needs an overnight stop.
  const multiDayTrip = driveHours > HOS_MAX_DRIVING_HOURS;
  const hosWarning = multiDayTrip || requiredBreaks > 0;

  const hosWarningMessage = multiDayTrip
    ? `Drive time (${formatDriveTime(driveHours)}) exceeds the 11-hour daily driving limit — this trip needs at least one overnight (10-hour) rest for a single driver.`
    : requiredBreaks > 0
    ? `A 30-minute break is required after ${HOS_BREAK_TRIGGER_HOURS} cumulative hours of driving (~${requiredBreaks} break${requiredBreaks > 1 ? "s" : ""} for this trip).`
    : "No mandatory breaks expected for this drive time.";

  return {
    requiredBreaks,
    breakIntervalMiles: Math.round(distanceMiles / Math.max(requiredBreaks, 1)),
    estimatedTotalTripHours,
    hosWarning,
    hosWarningMessage,
    multiDayTrip,
  };
}

function buildRoutePayload(
  origin: string,
  destination: string,
  waypoints: string[],
  avoidTolls: boolean,
  avoidHighways: boolean,
  computeAlternatives: boolean
) {
  const intermediates = waypoints.map(wp => ({ address: wp }));
  const routeModifiers: Record<string, boolean> = {};
  if (avoidTolls)    routeModifiers.avoidTolls    = true;
  if (avoidHighways) routeModifiers.avoidHighways = true;

  return {
    origin:                    { address: origin },
    destination:               { address: destination },
    intermediates:             intermediates.length ? intermediates : undefined,
    travelMode:                "DRIVE",
    routingPreference:         "TRAFFIC_AWARE_OPTIMAL",
    computeAlternativeRoutes:  computeAlternatives,
    routeModifiers:            Object.keys(routeModifiers).length ? routeModifiers : undefined,
    units:                     "IMPERIAL",
  };
}

async function fetchRoutes(
  body: object,
  apiKey: string,
  attempt: number = 1
): Promise<{ ok: boolean; status: number; data: GoogleRoutesApiResponse }> {
  if (!(await takeMapCalls("routes", 1))) throw new HttpError(429, "Today's route limit is reached. Please try again tomorrow. This did not use up a trip.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(GOOGLE_ROUTES_URL, {
      method: "POST",
      headers: {
        "Content-Type":     "application/json",
        "X-Goog-Api-Key":   apiKey,
        "X-Goog-FieldMask": [
          "routes.distanceMeters",
          "routes.duration",
          "routes.staticDuration",
          "routes.polyline.encodedPolyline",
          "routes.description",
          "routes.warnings",
          "routes.legs",
          "routes.legs.startLocation",
          "routes.legs.endLocation",
          "geocodingResults",
        ].join(","),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data: GoogleRoutesApiResponse = await response.json();

    // Retry once on 503/429 with a short back-off
    if (!response.ok && attempt === 1 && [429, 503].includes(response.status)) {
      await new Promise(r => setTimeout(r, 800));
      return fetchRoutes(body, apiKey, 2);
    }

    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timeout);
  }
}

const isPlace = (value: unknown): value is string => typeof value === "string" && value.trim() !== "" && value.length <= MAX_PLACE_CHARS;

function parseDuration(duration: string): number {
  // Google returns e.g. "12345s"
  return parseInt(duration.replace("s", ""), 10) || 0;
}

interface FoundRoute {
  meters: number;
  seconds: number;
  polyline: string;
  start?: GoogleLatLng;
  end?: GoogleLatLng;
  vehicle: "truck" | "car";
  places?: string[];
  countries?: string[];
  insideCanada?: boolean;
  tollMiles?: number;
  mapPass?: string;
  alternatives?: AlternativeRoute[];
}
type Wanted = Pick<RequestBody, "origin" | "destination" | "truck"> & { size: TruckSize | null; waypoints: string[]; avoidTolls: boolean; avoidHighways: boolean; crossBorder: boolean };

const NOT_FOUND = "We could not find that pickup or delivery. Check the city and state.";
const NO_ROUTE = "No route found between these locations. Check addresses and try again.";
const NO_TRUCK_ROUTE = "No road was found for a truck of this size between these places. Check the addresses and your truck size.";
const DAY_LIMIT = "Today's route limit is reached. Please try again tomorrow. This did not use up a trip.";

async function askGoogleForRoute({ origin, destination, waypoints, avoidTolls, avoidHighways }: Wanted, apiKey: string): Promise<FoundRoute> {
  // Alternatives are only for direct routes.
  const { ok, status, data } = await fetchRoutes(buildRoutePayload(origin, destination, waypoints, avoidTolls, avoidHighways, waypoints.length === 0), apiKey);
  if (!ok) {
    // Google's own words can hold details about our account, so they stay in the log.
    console.error(`Google Routes ${status}:`, data?.error?.message ?? data);
    if (status === 400) throw new HttpError(400, NOT_FOUND);
    if (status === 403 || status === 401) throw new HttpError(502, "Trip planning is not available right now. Please try again later.");
    if (status === 429) throw new HttpError(429, "We have reached our route limit for now. Please try again later.");
    throw new HttpError(502, "The route could not be found right now. Please try again.");
  }

  const found = data.geocodingResults;
  for (const [place, types] of [[origin, found?.origin?.type], [destination, found?.destination?.type]] as const) {
    if (isTooBig(types)) throw new HttpError(400, askForSmaller(place));
  }

  const [primary, ...others] = data.routes ?? [];
  if (!primary) throw new HttpError(404, NO_ROUTE);
  return {
    meters: primary.distanceMeters ?? 0,
    seconds: parseDuration(primary.duration ?? "0s"),
    polyline: primary.polyline?.encodedPolyline ?? "",
    start: primary.legs?.[0]?.startLocation?.latLng,
    end: primary.legs?.[0]?.endLocation?.latLng,
    vehicle: "car",
    alternatives: others.map(r => ({
      distanceMiles: Math.round((r.distanceMeters ?? 0) / 1609.34),
      driveHours:    Math.round((parseDuration(r.duration ?? "0s") / 3600) * 10) / 10,
      polyline:      r.polyline?.encodedPolyline ?? "",
    })),
  };
}

async function askTomTomForRoute({ origin, destination, truck, size, waypoints, avoidTolls, avoidHighways, crossBorder }: Wanted, apiKey: string): Promise<FoundRoute> {
  // Every place on the way is one more lookup, so it counts as one more route.
  if (!(await takeMapCalls("tomtom routes", 1 + waypoints.length))) throw new HttpError(429, DAY_LIMIT);
  try {
    const typed = [origin, ...waypoints, destination];
    const found = await Promise.all(typed.map((place) => findPlace(place, apiKey)));
    const places = found.map((place, i) => {
      if (!place) throw new HttpError(400, `We could not find "${typed[i].trim()}". Check the city and state.`);
      if (place.wrongState) throw new HttpError(400, `We could not find "${typed[i].trim()}". The closest match is ${place.name}. Check the city and state.`);
      if (place.tooBig) throw new HttpError(400, askForSmaller(typed[i]));
      return place;
    });
    const avoid = [avoidTolls && "tollRoads", avoidHighways && "motorways"].filter((x) => x !== false);
    const insideCanada = places.every((place) => place.country === "CA");
    const stops = places.map((place) => place.at);
    const nearBorder = places.some((place) => place.country === "CA");
    let route: Awaited<ReturnType<typeof findRoute>> = null;
    if (insideCanada && !crossBorder) {
      for (const [i, way] of waysThroughCanada(stops).entries()) {
        // The first route is already counted.
        if (i && !(await takeMapCalls("tomtom routes", 1))) break;
        const next = await findRoute(way, size, [...avoid, "borderCrossings"], apiKey, nearBorder).catch((err) => {
          if (err instanceof TomTomError && err.status === 429 && !route) throw err;
          console.warn(`No route in Canada, way ${i + 1}:`, err instanceof Error ? err.message : err);
          return null;
        });
        if (next?.countries.length && !next.countries.includes("US")) { route = next; break; }
        if (next) console.warn(`Way ${i + 1} through Canada goes through: ${next.countries.join(", ") || "not known"}.`);
        // Every road may cross. The first one then has the smallest detour, and the planner says that it crosses.
        route ??= next;
      }
      // A few places, such as Campobello Island, have no road that stays in Canada.
      if (!route && !(await takeMapCalls("tomtom routes", 1))) throw new HttpError(429, DAY_LIMIT);
    }
    route ??= await findRoute(stops, size, avoid, apiKey, nearBorder);
    if (!route) throw new HttpError(404, size ? NO_TRUCK_ROUTE : NO_ROUTE);
    const [start, end] = [places[0], places[places.length - 1]].map(({ at: [latitude, longitude] }) => ({ latitude, longitude }));
    // A trip inside Canada can leave it, so its countries are known only when TomTom names them.
    const countries = places.every((place) => place.country) && (!insideCanada || route.countries.length) ? [...new Set([...places.map((place) => place.country!), ...route.countries])] : undefined;
    return { ...route, countries, insideCanada, start, end, vehicle: vehicleFor(truck?.type) === "car" ? "car" : "truck", places: places.map((place) => place.name), mapPass: makeMapPass(apiKey) };
  } catch (err) {
    if (!(err instanceof TomTomError)) throw err;
    console.error("Route:", err.message);
    if (err.status === 400) throw new HttpError(404, size ? NO_TRUCK_ROUTE : NO_ROUTE);
    if (err.status === 429) throw new HttpError(429, "Many trips are being planned right now. Please wait a minute and try again. This did not use up a trip.");
    throw new HttpError(502, "The route could not be found right now. Please try again.");
  }
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;

  let trip: StartedTrip | null = null;
  let routeFound = false;
  try {
    // ── Parse & validate ──────────────────────────────────────────────────────
    let body: RequestBody;
    try {
      body = (await req.json()) ?? {};
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 }
      );
    }

    const {
      origin,
      destination,
      waypoints = [],
      ratePerMile,
      avoidTolls    = false,
      avoidHighways = false,
      crossBorder   = false,
      truckMpg,
      dieselPricePerGallon,
    } = body;

    if (![origin, destination].every(isPlace)) {
      return NextResponse.json({ error: "Enter a pickup and a delivery." }, { status: 400 });
    }
    for (const place of [origin, destination]) {
      const state = onlyState(place);
      if (state) return NextResponse.json({ error: askForCity(state) }, { status: 400 });
    }
    if (!Array.isArray(waypoints) || waypoints.length > MAX_WAYPOINTS || !waypoints.every(isPlace)) {
      return NextResponse.json({ error: `A trip can have up to ${MAX_WAYPOINTS} stops on the way.` }, { status: 400 });
    }
    if (ratePerMile !== undefined && !Number.isFinite(ratePerMile)) {
      return NextResponse.json({ error: "ratePerMile must be a number." }, { status: 400 });
    }
    if (truckMpg !== undefined && (typeof truckMpg !== "number" || truckMpg <= 0)) {
      return NextResponse.json({ error: "truckMpg must be a positive number." }, { status: 400 });
    }
    if (dieselPricePerGallon !== undefined && (typeof dieselPricePerGallon !== "number" || dieselPricePerGallon <= 0)) {
      return NextResponse.json({ error: "dieselPricePerGallon must be a positive number." }, { status: 400 });
    }

    const keyName = MAP_SERVICE === "tomtom" ? "TOMTOM_API_KEY" : "GOOGLE_MAPS_API_KEY";
    const apiKey = process.env[keyName]?.trim();
    if (!apiKey) {
      console.error(`${keyName} is not set.`);
      return NextResponse.json(
        // The site and version show in a screenshot which deployment is missing its key.
        { error: `Trip planning is not available right now. Please try again later. (Maps key, ${process.env.DEPLOYMENT})` },
        { status: 500 }
      );
    }

    const sized = readSize(body.truck?.type, body.truck?.size);
    if ("problem" in sized) return NextResponse.json({ error: sized.problem }, { status: 400 });

    const wrongTruck = await checkSoloTruck(user, body.truck);
    if (wrongTruck) return wrongTruck;

    // ── Trip limit ────────────────────────────────────────────────────────────
    const started = await startTrip(user);
    if (started instanceof NextResponse) return started;
    trip = started;

    // ── Find the route ────────────────────────────────────────────────────────
    const findIt = MAP_SERVICE === "tomtom" ? askTomTomForRoute : askGoogleForRoute;
    const found = await findIt({ origin, destination, truck: body.truck, size: sized.size, waypoints, avoidTolls, avoidHighways, crossBorder }, apiKey);
    const distMiles  = Math.round(found.meters / 1609.34);
    const driveHours = Math.round((found.seconds / 3600) * 10) / 10;

    // ── Compose result ────────────────────────────────────────────────────────
    const result: RouteResult = {
      distanceMiles: distMiles,
      driveHours,
      driveHoursFormatted: formatDriveTime(driveHours),

      origin: {
        lat: found.start?.latitude,
        lon: found.start?.longitude,
      },
      destination: {
        lat: found.end?.latitude,
        lon: found.end?.longitude,
      },

      polyline: found.polyline,
      vehicle: found.vehicle,
      places: found.places,
      countries: found.countries,
      insideCanada: found.insideCanada,
      tollMiles: found.tollMiles,
      mapPass: found.mapPass,

      summary: {
        origin,
        destination,
        waypoints,
        totalStops: waypoints.length,
        travelMode: "DRIVE",
        trafficModel: "TRAFFIC_AWARE_OPTIMAL",
      },

      economics: calcEconomics(distMiles, ratePerMile, avoidTolls, truckMpg, dieselPricePerGallon),
      compliance: calcCompliance(distMiles, driveHours),
      alternatives: found.alternatives?.length ? found.alternatives : undefined,
    };

    routeFound = true;
    return NextResponse.json({ ...result, tripId: trip.id, tripsLeft: trip.left });

  } catch (err: unknown) {
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && ["AbortError", "TimeoutError"].includes(err.name)) {
      console.error("[/api/route] The map service took too long");
      return NextResponse.json(
        { error: "Route lookup timed out. Please try again." },
        { status: 504 }
      );
    }
    console.error("[/api/route] Unhandled error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  } finally {
    // A trip with no route does not count against the limit.
    if (trip && !routeFound) await giveTripBack(trip);
  }
}

// ── Only POST is allowed ──────────────────────────────────────────────────────

export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST." },
    { status: 405 }
  );
}
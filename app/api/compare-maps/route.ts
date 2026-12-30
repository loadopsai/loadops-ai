import { NextRequest, NextResponse } from "next/server";
import { TRIPS, type Drive, type GeoapifySide, type GoogleSide, type Place } from "@/app/compare-maps/trips";
import { decodePolyline, encodePolyline, locateOnRoute, milesAtPoints, splitRoute, type Point } from "@/app/lib/server/alongRoute";
import { takeGoogleCalls } from "@/app/lib/server/googleCalls";
import { adminClient } from "@/app/lib/server/paidPlan";

// TEMPORARY, see app/compare-maps/trips.ts. Nothing is saved: Google does not allow its
// results to be stored, so they are only shown. Nothing from Google is sent to Geoapify.

export const maxDuration = 60;

const MILE = 1609.34;
const TIMEOUT_MS = 15_000;
/** For everyone together, so the planner keeps its own Google calls. A full test makes 5 route and up to 20 place calls. */
const TESTS_PER_DAY = { google: 4, geoapify: 8 };
const MAX_MILES_OFF_ROUTE = 1;
const LONG_TRIP_MILES = 300;
const TRUCK_BRANDS = /\b(love'?s|pilot|flying j|ta|travelcenters?|petro|ambest|road ranger|sapp bros|(truck|travel) ?(stop|plaza|cent(er|re)))\b/i;
const REST_AREA = /\b(rest (area|stop)|service (area|plaza)|welcome cent(er|re)|safety rest)\b/i;

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const drive = (metres: number, seconds: number): Drive => ({ miles: Math.round(metres / MILE), hours: seconds / 3600 });
const only = (error: string, status: number) => NextResponse.json({ error }, { status });

async function readJson(name: string, url: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${name} ${res.status}: ${String(data.error?.message ?? data.message ?? "no details").slice(0, 160)}`);
  return data;
}

const post = (body: object, headers = {}) => ({ method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

// ── Google, asked the same way as the planner ─────────────────────────────────

async function askGoogle(from: string, to: string, key: string): Promise<GoogleSide> {
  const headers = (fields: string) => ({ "X-Goog-Api-Key": key, "X-Goog-FieldMask": fields });
  if (!(await takeGoogleCalls("routes", 1))) throw new Error("Today's Google limit is reached. Try again tomorrow.");
  const data = await readJson("Google", "https://routes.googleapis.com/directions/v2:computeRoutes", post(
    { origin: { address: from }, destination: { address: to }, travelMode: "DRIVE", routingPreference: "TRAFFIC_AWARE_OPTIMAL" },
    headers("routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline"),
  ));
  const route = data.routes?.[0];
  if (!route?.polyline?.encodedPolyline) throw new Error("Google found no route.");

  const found = drive(route.distanceMeters, parseInt(route.duration, 10));
  const points = decodePolyline(route.polyline.encodedPolyline);
  const miles = milesAtPoints(points);
  const parts = splitRoute(points, miles, found.miles > LONG_TRIP_MILES ? 2 : 1).map(encodePolyline);

  const search = async (query: object): Promise<Place[] | null> => {
    if (!(await takeGoogleCalls("places", parts.length))) return null;
    const pages = await Promise.all(parts.map((encodedPolyline) => readJson("Google", "https://places.googleapis.com/v1/places:searchText", post(
      { ...query, strictTypeFiltering: true, searchAlongRouteParameters: { polyline: { encodedPolyline } } },
      headers("places.id,places.displayName,places.location"),
    ))));
    const unique = new Map(pages.flatMap((page) => page.places ?? []).map((place) => [place.id, place]));
    return [...unique.values()]
      .map((place) => ({ name: place.displayName?.text ?? "", lat: place.location?.latitude, lon: place.location?.longitude, truck: TRUCK_BRANDS.test(place.displayName?.text ?? "") }))
      .filter((place) => place.lat != null && locateOnRoute([place.lat, place.lon], points, miles).milesOff <= MAX_MILES_OFF_ROUTE);
  };
  const optional = (query: object) => search(query).catch((err) => {
    console.error("Compare:", err);
    return null;
  });
  const [fuel, rest] = await Promise.all([
    optional({ textQuery: "truck stop with diesel", includedType: "gas_station" }),
    optional({ textQuery: "rest area", includedType: "rest_stop" }),
  ]);
  return { drive: found, fuel, rest };
}

// ── Geoapify ──────────────────────────────────────────────────────────────────

const GEOAPIFY = "https://api.geoapify.com";
/** The free plan allows 5 calls a second. */
const CALL_EVERY_MS = 220;
const MAX_PLACES = 500;

interface GeoapifyPlace { properties?: { name?: string; lat?: number; lon?: number; brand?: string; datasource?: { raw?: Record<string, unknown> } } }

async function askGeoapify(from: string, to: string, key: string): Promise<GeoapifySide> {
  const side: GeoapifySide = { car: null, truck: null, fuel: null, rest: null, credits: 0, problems: [] };
  let nextCall = Date.now();
  const call = async (path: string, params: Record<string, string>, init?: RequestInit) => {
    const wait = nextCall - Date.now();
    nextCall = Math.max(nextCall, Date.now()) + CALL_EVERY_MS;
    if (wait > 0) await pause(wait);
    return readJson("Geoapify", `${GEOAPIFY}${path}?${new URLSearchParams({ ...params, apiKey: key })}`, init);
  };
  const optional = <T,>(part: string, work: Promise<T>) => work.catch((err): null => {
    // The address holds the key, so only our own words and Geoapify's are passed on.
    const words = err instanceof Error ? err.message.replaceAll(key, "…") : "failed";
    console.error(`Compare, ${part}:`, words);
    side.problems.push(`${part}: ${words}`);
    return null;
  });

  const findCity = async (text: string) => {
    const { results } = await call("/v1/geocode/search", { text, filter: "countrycode:us", limit: "1", format: "json" });
    side.credits += 1;
    if (!results?.[0]) throw new Error(`Geoapify did not find ${text}.`);
    return `${results[0].lat},${results[0].lon}`;
  };
  const waypoints = (await Promise.all([findCity(from), findCity(to)])).join("|");

  const findRoute = async (mode: string) => {
    // "approximated" traffic more than doubles the time on highways and steers the route away from them.
    const data = await call("/v1/routing", { waypoints, mode, traffic: "free_flow" });
    const route = data.features?.[0];
    if (!route) throw new Error("no route");
    side.credits += 1 + (route.properties.distance > 500_000 ? Math.floor(route.properties.distance / 500_000) : 0);
    const lines: [number, number][][] = route.geometry.type === "LineString" ? [route.geometry.coordinates] : route.geometry.coordinates;
    return { ...drive(route.properties.distance, route.properties.time), points: lines.flat().map(([lon, lat]): Point => [lat, lon]) };
  };
  const [car, truck] = await Promise.all([optional("Car route", findRoute("drive")), optional("Truck route", findRoute("heavy_truck"))]);
  side.car = car && { miles: car.miles, hours: car.hours };
  side.truck = truck && { miles: truck.miles, hours: truck.hours };
  // Stops are looked for along the car route, because Google's route is for cars too.
  if (!car) return side;

  const miles = milesAtPoints(car.points);
  const search = async (body: object, milesPerSearch: number): Promise<Place[]> => {
    const parts = splitRoute(car.points, miles, Math.ceil(car.miles / milesPerSearch));
    const pages = await Promise.all(parts.map(async (part) => {
      const { features = [] } = await call("/v2/places", {}, post({
        ...body, limit: MAX_PLACES,
        filter: { type: "polyline", geometry: encodePolyline(part), encoding: "polyline5", buffer: Math.round(MAX_MILES_OFF_ROUTE * MILE) },
      }));
      side.credits += Math.max(1, Math.ceil(features.length / 20));
      if (features.length >= MAX_PLACES) side.problems.push("One stretch had more places than one search can give.");
      return features as GeoapifyPlace[];
    }));
    return pages.flat().flatMap(({ properties: p }) => {
      if (p?.lat == null || p.lon == null) return [];
      const raw = p.datasource?.raw ?? {};
      const name = String(p.name ?? raw.brand ?? raw.operator ?? "No name");
      const allowsTrucks = ["yes", "designated"].includes(String(raw.hgv)) || raw["fuel:HGV_diesel"] === "yes";
      return [{ name, lat: p.lat, lon: p.lon, truck: allowsTrucks || TRUCK_BRANDS.test(`${name} ${raw.brand ?? ""}`) }];
    });
  };
  // Geoapify lists no group for rest areas, so they are looked for by name in the groups that could hold them.
  const findRest = async () => {
    const tries = await Promise.allSettled([
      ...["parking", "highway", "amenity"].map((group) => search({ categories: [group], name: "rest area" }, 500)),
      search({ categories: ["amenity.toilet", "leisure.picnic.picnic_site"] }, 250),
    ]);
    const failed = tries.filter((x) => x.status === "rejected");
    if (failed.length === tries.length) throw failed[0].reason;
    if (failed.length) await optional(`Rest areas, ${failed.length} of ${tries.length} searches`, Promise.reject(failed[0].reason));
    const found = tries.flatMap((x) => (x.status === "fulfilled" ? x.value : [])).filter((place) => REST_AREA.test(place.name));
    return [...new Map(found.map((place) => [`${place.lat.toFixed(2)} ${place.lon.toFixed(2)}`, place])).values()];
  };
  const [fuel, rest] = await Promise.all([optional("Fuel", search({ categories: ["service.vehicle.fuel"] }, 100)), optional("Rest areas", findRest())]);
  side.fuel = fuel;
  side.rest = rest;
  return side;
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const { GOOGLE_MAPS_API_KEY, GEOAPIFY_API_KEY } = process.env;
  if (process.env.VERCEL_ENV === "production") return only("This test is not on the live site.", 404);

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const { data: { user } } = token ? await adminClient().auth.getUser(token) : { data: { user: null } };
  if (!user) return only("Please log in first.", 401);
  if (!GEOAPIFY_API_KEY?.trim() || !GOOGLE_MAPS_API_KEY) {
    return only(`${GOOGLE_MAPS_API_KEY ? "GEOAPIFY_API_KEY" : "GOOGLE_MAPS_API_KEY"} is not saved in Netlify yet, or the site was not deployed after you saved it. (${process.env.DEPLOYMENT})`, 503);
  }

  const { trip, source } = (await req.json().catch(() => null)) ?? {};
  const chosen = Number.isInteger(trip) ? TRIPS[trip] : undefined;
  if (!chosen || (source !== "google" && source !== "geoapify")) return only("Choose a trip.", 400);

  const tests = TESTS_PER_DAY[source as keyof typeof TESTS_PER_DAY];
  const { data: allowed, error } = await adminClient().rpc("take_google_calls", { p_kind: `compare ${source}`, p_count: 1, p_max: TRIPS.length * tests });
  if (error) {
    console.error("Compare could not be counted:", error.message);
    return only("The test could not be counted, so nothing was looked up.", 503);
  }
  if (!allowed) return only(`Today's ${tests} ${source === "google" ? "Google" : "Geoapify"} tests are used. Please try again tomorrow.`, 429);

  try {
    return NextResponse.json(source === "google"
      ? await askGoogle(chosen.from, chosen.to, GOOGLE_MAPS_API_KEY)
      : await askGeoapify(chosen.from, chosen.to, GEOAPIFY_API_KEY.trim()));
  } catch (err) {
    const words = err instanceof Error ? err.message.replaceAll(GEOAPIFY_API_KEY.trim(), "…") : "It failed.";
    console.error("Compare:", words);
    return only(words, 502);
  }
}

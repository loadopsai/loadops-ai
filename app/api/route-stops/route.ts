import { NextRequest, NextResponse } from "next/server";
import { decodePolyline, encodePolyline, evenlyAlong, locateOnRoute, milesAtPoints, splitRoute, spreadOut, thin, type Point } from "@/app/lib/server/alongRoute";
import { MAP_SERVICE } from "@/app/lib/mapService";
import { isBigChain, isTruckStop } from "@/app/route-planner/tripPlan";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { takeMapCalls } from "@/app/lib/server/googleCalls";
import { askTomTom } from "@/app/lib/server/tomtom";
import { claimTripPart } from "@/app/lib/server/tripLimits";

// Finds truck stops, rest areas and places to eat along a planned route, with the service
// chosen in app/lib/mapService.ts: TomTom "along route search", or Google Places "search along route":
// https://developers.google.com/maps/documentation/places/web-service/search-along-route

export const maxDuration = 60;

const PLACES_URL = "https://places.googleapis.com/v1/places:searchText";
// Every field here is in Google's Pro price group. Adding ratings or opening hours costs more.
const FIELDS = "places.id,places.displayName,places.location,places.shortFormattedAddress,places.googleMapsUri";
const TIMEOUT_MS = 15_000;
const MAX_POLYLINE_CHARS = 300_000;
// Google returns at most 20 places per search, so a long trip is searched in two
// halves. Each search is billed: fuel and rest stops take 2, or 4 on a long trip. Places
// to eat are searched once for the whole trip, because they matter less. The page asks for each group only when it is needed.
const LONG_TRIP_MILES = 300;
const MAX_MILES_OFF_ROUTE = 5;
/** Longer than any drive in the US and Canada. A made-up line could otherwise use up the day's searches. */
const MAX_LINE_MILES = 6000;

const SEARCHES = {
  fuelStops: { textQuery: "truck stop with diesel", includedType: "gas_station" },
  restStops: { textQuery: "rest area", includedType: "rest_stop" },
  foodStops: { textQuery: "restaurant", includedType: "restaurant", minRating: 4 },
};

// TomTom also returns at most 20 places per search. Asking by group alone finds the most:
// words in the search only match places with those words in their name.
const TOMTOM_MILES_PER_SEARCH = 300;
const TOMTOM_POINTS_PER_SEARCH = 200;
const TOMTOM_MAX_DETOUR_SECONDS = 600;
/** A rest area on the other side of the highway takes longer to reach than one on yours. */
const REST_AREA_DETOUR_SECONDS = 300;
/** Sent for choosing where to stop. The page lists only the main ones. Enough for coast to coast. */
const MOST_STOPS = 300;
/** How far apart the listed stops are. A very long trip gets wider gaps, so the list stays short. */
const milesBetweenStops = (tripMiles: number) => Math.max(Math.min(100, tripMiles / 3.5), tripMiles / 18);
/** Map services list some toll plazas, bridges and truck scales as rest areas. */
const isNotForRest = (name: string) => /\b(toll|bridge|tunnel|scales?|weigh)\b/i.test(name) && !/\b(rest|service|welcome|travel)\b/i.test(name);
const TOMTOM_GROUPS = { truckStops: "7358", restAreas: "7395", fuel: "7311", food: "7315" };
/** With fewer truck stops than this, normal fuel stations are listed too. */
const FEW_TRUCK_STOPS = 3;

interface TomTomPlace { poi?: { name?: string }; address?: { freeformAddress?: string }; position?: { lat: number; lon: number } }
interface Found { name: string; address: string; mapUrl: string; at: Point }

async function tomTomPlaces(points: Point[], miles: number[], group: keyof typeof TOMTOM_GROUPS, apiKey: string, trial: boolean): Promise<Found[]> {
  const parts = splitRoute(points, miles, Math.ceil(miles[miles.length - 1] / TOMTOM_MILES_PER_SEARCH));
  if (trial && !(await takeMapCalls("tomtom trial searches", parts.length))) throw new Error("The daily limit for trials is reached.");
  if (!(await takeMapCalls("tomtom searches", parts.length))) throw new Error("The daily limit is reached.");
  const pages: { results?: TomTomPlace[] }[] = await Promise.all(parts.map((part) => {
    const partMiles = milesAtPoints(part);
    const line = thin(part, partMiles, partMiles[partMiles.length - 1] / TOMTOM_POINTS_PER_SEARCH);
    return askTomTom("/search/2/searchAlongRoute/.json", {
      categorySet: TOMTOM_GROUPS[group], limit: "20", maxDetourTime: String(group === "restAreas" ? REST_AREA_DETOUR_SECONDS : TOMTOM_MAX_DETOUR_SECONDS), spreadingMode: "plan",
    }, apiKey, { route: { points: line.map(([lat, lon]) => ({ lat, lon })) } });
  }));
  return pages.flatMap(({ results = [] }) => results).flatMap(({ poi, address, position }) =>
    (poi?.name && position ? [{ name: poi.name, address: address?.freeformAddress ?? "", mapUrl: "", at: [position.lat, position.lon] as Point }] : []));
}

interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  location?: { latitude?: number; longitude?: number };
  shortFormattedAddress?: string;
  googleMapsUri?: string;
}

async function searchAlong(encodedPolyline: string, search: object, apiKey: string): Promise<GooglePlace[]> {
  const res = await fetch(PLACES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({ ...search, strictTypeFiltering: true, searchAlongRouteParameters: { polyline: { encodedPolyline } } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Google Places ${res.status}: ${data.error?.message}`);
  return data.places ?? [];
}

export async function POST(req: NextRequest) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;

  const body = await req.json().catch(() => null);
  const { polyline, distanceMiles, tripId, kind } = body ?? {};
  if (typeof polyline !== "string" || !polyline || polyline.length > MAX_POLYLINE_CHARS || !(distanceMiles > 0)) {
    return NextResponse.json({ error: "A planned route is required." }, { status: 400 });
  }

  const keyName = MAP_SERVICE === "tomtom" ? "TOMTOM_API_KEY" : "GOOGLE_MAPS_API_KEY";
  const apiKey = process.env[keyName]?.trim();
  if (!apiKey) {
    console.error(`${keyName} is not set.`);
    return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
  }

  const points = decodePolyline(polyline);
  const miles = milesAtPoints(points);
  const lineMiles = miles[miles.length - 1];
  if (!(lineMiles > 0 && lineMiles <= MAX_LINE_MILES)) return NextResponse.json({ error: "A planned route is required." }, { status: 400 });

  if (kind !== "stops" && kind !== "food") return NextResponse.json({ error: "Choose which stops to find." }, { status: 400 });
  const refused = await claimTripPart(user, tripId, kind);
  if (refused) return refused;

  const placesToEat = Math.min(8, Math.max(3, Math.round(distanceMiles / 100)));
  /** Puts places in driving order, spread over the trip. A real truck stop wins over a fuel station near it. */
  const inOrder = (places: Found[], truckStopsFirst: boolean) => {
    // The parts of a long trip share an edge, so one place can be found twice.
    const unique = [...new Map(places.map((place) => [`${place.name} ${place.at}`, place])).values()];
    const located = unique.flatMap((place) => {
      const { mile, milesOff } = locateOnRoute(place.at, points, miles);
      return milesOff > MAX_MILES_OFF_ROUTE ? [] : [{ ...place, mile, milesOff: milesOff + (truckStopsFirst && !isTruckStop(place.name) ? MAX_MILES_OFF_ROUTE : 0) }];
    });
    const chainCost = (name: string) => (!truckStopsFirst || isBigChain(name) ? 0 : 0.3);
    const every = milesBetweenStops(lineMiles);
    // An ordinary fuel station is listed only where no truck stop is near.
    const truckStopMiles = truckStopsFirst ? located.filter((place) => isTruckStop(place.name)).map((place) => place.mile) : [];
    const worthListing = located.filter((place) => !truckStopsFirst || isTruckStop(place.name) || !truckStopMiles.some((mile) => Math.abs(mile - place.mile) < every));
    const main = kind === "food"
      ? spreadOut(located, lineMiles, placesToEat)
      : evenlyAlong(worthListing, every, (place) => chainCost(place.name) + (place.milesOff % MAX_MILES_OFF_ROUTE) / (2 * MAX_MILES_OFF_ROUTE));
    const others = located.filter((place) => !main.includes(place) && (!truckStopsFirst || isTruckStop(place.name))).slice(0, MOST_STOPS);
    return [...main, ...(kind === "stops" ? others : [])].sort((a, b) => a.mile - b.mile).map((place) => ({
      name: place.name, address: place.address, mapUrl: place.mapUrl, lat: place.at[0], lon: place.at[1],
      mile: Math.round((place.mile / lineMiles) * distanceMiles),
      main: main.includes(place), truckStop: truckStopsFirst && isTruckStop(place.name),
    }));
  };
  // One kind of stop can fail without losing the others. null means "could not check".
  const optional = (search: Promise<Found[]>, truckStopsFirst = false) => search.then((places) => inOrder(places, truckStopsFirst)).catch((err) => {
    console.error("Stop search failed:", err);
    return null;
  });

  if (MAP_SERVICE === "tomtom") {
    const find = (group: keyof typeof TOMTOM_GROUPS) => tomTomPlaces(points, miles, group, apiKey, user.access.plan === "trial");
    if (kind === "food") return NextResponse.json({ foodStops: await optional(find("food")) });
    const truckStops = async () => {
      const found = await find("truckStops");
      if (found.length >= FEW_TRUCK_STOPS) return found;
      return [...found, ...await find("fuel").catch((err) => { console.error("Fuel search failed:", err); return []; })];
    };
    const [fuelStops, restStops] = await Promise.all([optional(truckStops(), true), optional(find("restAreas").then((places) => places.filter(({ name }) => !isTruckStop(name) && !isNotForRest(name))))]);
    return NextResponse.json({ fuelStops, restStops });
  }

  const parts = splitRoute(points, miles, kind === "stops" && distanceMiles > LONG_TRIP_MILES ? 2 : 1).map(encodePolyline);
  const searches = kind === "food" ? [SEARCHES.foodStops] : [SEARCHES.fuelStops, SEARCHES.restStops];
  if (!(await takeMapCalls("places", searches.length * parts.length))) {
    return NextResponse.json({ error: "Today's limit for finding stops is reached. Please try again tomorrow." }, { status: 429 });
  }
  const find = async (search: object): Promise<Found[]> => {
    const places = (await Promise.all(parts.map((part) => searchAlong(part, search, apiKey)))).flat();
    const unique = new Map(places.map((place) => [place.id, place]));
    return [...unique.values()].flatMap((place) => {
      const { latitude, longitude } = place.location ?? {};
      if (latitude == null || longitude == null || !place.displayName?.text) return [];
      return [{ name: place.displayName.text, address: place.shortFormattedAddress ?? "", mapUrl: place.googleMapsUri ?? "", at: [latitude, longitude] as Point }];
    });
  };
  const [first, second] = await Promise.all(searches.map((search) => optional(find(search), search === SEARCHES.fuelStops)));
  return NextResponse.json(kind === "food" ? { foodStops: first } : { fuelStops: first, restStops: second });
}

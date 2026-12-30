import { NextRequest, NextResponse } from "next/server";
import { TRIPS, type Drive } from "@/app/compare-maps/trips";
import { locateOnRoute, milesAtPoints, splitRoute, type Point } from "@/app/lib/server/alongRoute";
import { adminClient } from "@/app/lib/server/paidPlan";
import type { TomTomSide, TomTomStop } from "@/app/tomtom-test/types";

// TEMPORARY: checks TomTom by itself before we choose a map service. Delete app/tomtom-test
// and app/api/tomtom-test before going live. Nothing is saved, and nothing from Google is
// used here, because TomTom's terms may not allow a test against another map service.

export const maxDuration = 60;

const TOMTOM = "https://api.tomtom.com";
const MILE = 1609.34;
const TIMEOUT_MS = 20_000;
/** One full test makes about 150 searches, and TomTom gives 2,500 free each month. */
const TESTS_PER_DAY = 5;
/** The free plan allows 5 calls a second. */
const CALL_EVERY_MS = 220;
const MILES_PER_SEARCH = 200;
/** Fuel stations are so many that 20 places fill up sooner. */
const MILES_PER_FUEL_SEARCH = 100;
const PLACES_PER_SEARCH = 20;
const MAX_MILES_OFF_ROUTE = 1;
const MAX_DETOUR_SECONDS = 600;
/** The route line is thinned to about one point a mile for searches. */
const SEARCH_POINT_MILES = 1;
/** A loaded 5-axle semi: 80,000 lbs, 13 ft 6 in high, 8 ft 6 in wide, 72 ft long. */
const SEMI = { travelMode: "truck", vehicleCommercial: "true", vehicleWeight: "36287", vehicleHeight: "4.11", vehicleWidth: "2.59", vehicleLength: "21.95", vehicleNumberOfAxles: "5" };
/** The names TomTom uses for each group. They change with its language, so the usual number is kept as a spare. */
const KINDS = {
  truckStops: { names: ["truck stop"], id: 7358 },
  fuel: { names: ["gas station", "petrol station", "fuel station"], id: 7311 },
  rest: { names: ["rest area"], id: 7395 },
};
/** Big truck stop chains are often listed as fuel stations, so they are also looked for by brand. */
const TRUCK_CHAINS = ["Pilot", "Flying J", "Love's", "Love's Travel Stop", "TA", "TravelCenters of America", "Petro", "Petro Stopping Centers", "AMBEST", "Road Ranger", "Sapp Bros"];
/** The same chains by name, to pick them out of the fuel stations. */
const CHAIN_NAME = /\b(pilot|flying j|love'?s|travelcenters? of america|ta (travel|express|petro)|petro stopping|ambest|road ranger|sapp bro)/i;
/** The same name this close together is one place, or its other side of the highway. */
const SAME_STOP_MILES = 2;

const only = (error: string, status: number) => NextResponse.json({ error }, { status });
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

interface Route { summary?: { lengthInMeters: number; travelTimeInSeconds: number }; legs?: { points: { latitude: number; longitude: number }[] }[] }
interface Ask { words: string; groups?: { names: string[]; id: number }[]; brands?: string[] }
class TomTomError extends Error {
  constructor(readonly status: number, words: string) { super(`TomTom ${status}: ${words}`); }
}
interface Group { id: number; name: string; synonyms?: string[] }
interface Found { poi?: { name?: string }; position?: { lat: number; lon: number } }

/** Keeps the first and last point, and one about every mile between them. */
function thin(points: Point[], miles: number[]): Point[] {
  let last = -Infinity;
  return points.filter((_, i) => {
    if (i !== points.length - 1 && miles[i] - last < SEARCH_POINT_MILES) return false;
    last = miles[i];
    return true;
  });
}

/** In the order the driver reaches them, each place once. */
function tidy(stops: TomTomStop[]): TomTomStop[] {
  const kept: TomTomStop[] = [];
  for (const stop of [...stops].sort((a, b) => a.mile - b.mile)) {
    if (!kept.some((other) => other.name === stop.name && stop.mile - other.mile <= SAME_STOP_MILES)) kept.push(stop);
  }
  return kept;
}

async function askTomTom(from: string, to: string, key: string): Promise<TomTomSide> {
  const side: TomTomSide = { car: null, truck: null, truckStops: null, fuel: null, rest: null, searches: 0, checks: [], problems: [] };
  let nextCall = Date.now();
  const call = async (path: string, params: Record<string, string>, body?: object) => {
    const wait = nextCall - Date.now();
    nextCall = Math.max(nextCall, Date.now()) + CALL_EVERY_MS;
    if (wait > 0) await pause(wait);
    const res = await fetch(`${TOMTOM}${path}?${new URLSearchParams({ ...params, key })}`, {
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = await res.json().catch(() => ({}));
    const words = data.detailedError?.message ?? data.error?.description ?? data.errorText ?? data.error ?? "no details";
    if (!res.ok) throw new TomTomError(res.status, (typeof words === "string" ? words : JSON.stringify(words)).slice(0, 160));
    return data;
  };
  const optional = <T,>(part: string, work: Promise<T>) => work.catch((err): null => {
    const words = err instanceof Error ? err.message.replaceAll(key, "…") : "failed";
    console.error(`TomTom test, ${part}:`, words);
    side.problems.push(`${part}: ${words}`);
    return null;
  });

  const findCity = async (text: string) => {
    const { results } = await call(`/search/2/geocode/${encodeURIComponent(text)}.json`, { countrySet: "US", limit: "1" });
    const at = results?.[0]?.position;
    if (!at) throw new Error(`TomTom did not find ${text}.`);
    return `${at.lat},${at.lon}`;
  };
  const places = (await Promise.all([findCity(from), findCity(to)])).join(":");

  const findRoute = async (vehicle: Record<string, string>) => {
    const data = await call(`/routing/1/calculateRoute/${places}/json`, { traffic: "true", routeType: "fastest", ...vehicle });
    const { summary, legs = [] }: Route = data.routes?.[0] ?? {};
    if (!summary) throw new Error("no route");
    const drive: Drive = { miles: Math.round(summary.lengthInMeters / MILE), hours: summary.travelTimeInSeconds / 3600 };
    return { drive, points: legs.flatMap((leg) => leg.points.map(({ latitude, longitude }): Point => [latitude, longitude])) };
  };
  const [car, truck] = await Promise.all([optional("Car route", findRoute({ travelMode: "car" })), optional("Truck route", findRoute(SEMI))]);
  side.car = car && car.drive;
  side.truck = truck && truck.drive;
  // Drivers take the truck route, so stops are looked for there first.
  const route = truck ?? car;
  if (!route) return side;

  const groups = await optional("Kinds of places", call("/search/2/poiCategories.json", {}));
  if (!groups) return side;
  const miles = milesAtPoints(route.points);
  const partsOf = (length: number) => splitRoute(route.points, miles, Math.ceil(route.drive.miles / length)).map((part) => thin(part, milesAtPoints(part)));
  const parts = partsOf(MILES_PER_SEARCH);
  const shortParts = partsOf(MILES_PER_FUEL_SEARCH);

  const groupId = ({ names, id }: { names: string[]; id: number }) =>
    (groups.poiCategories as Group[] | undefined)?.find((group) => [group.name, ...(group.synonyms ?? [])].some((name) => names.includes(name.toLowerCase())))?.id ?? id;
  const askPart = async (part: Point[], { words, groups: kinds, brands }: Ask): Promise<Found[]> => {
    side.searches += 1;
    const { results = [] } = await call(`/search/2/searchAlongRoute/${encodeURIComponent(words)}.json`, {
      ...(kinds && { categorySet: kinds.map(groupId).join(",") }), ...(brands && { brandSet: brands.join(",") }),
      limit: String(PLACES_PER_SEARCH), maxDetourTime: String(MAX_DETOUR_SECONDS), spreadingMode: "plan",
    }, { route: { points: part.map(([lat, lon]) => ({ lat, lon })) } });
    return results;
  };
  /**
   * Search words only match places with those words in their name, so the group is asked for without words first.
   * The next way of asking is used only when TomTom refuses one, or finds nothing with it.
   */
  const search = async (name: string, along: Point[][], ways: Ask[]): Promise<TomTomStop[]> => {
    let pages: Found[][] = [];
    let used = 0;
    let refusal: unknown = null;
    for (const [i, way] of ways.entries()) {
      try {
        const first = await askPart(along[0], way);
        pages = [first, ...await Promise.all(along.slice(1).map((part) => askPart(part, way)))];
        used = i + 1;
        refusal = null;
        if (pages.some((page) => page.length)) break;
      } catch (err) {
        if (!(err instanceof TomTomError && err.status === 400)) throw err;
        if (!used) refusal = err;
      }
    }
    if (refusal) throw refusal;
    const places = pages.flat().filter((place) => place.position);
    const near = places.flatMap(({ poi, position }) => {
      const { mile, milesOff } = locateOnRoute([position!.lat, position!.lon], route.points, miles);
      return milesOff <= MAX_MILES_OFF_ROUTE ? [{ name: poi?.name ?? "No name", mile: Math.round(mile) }] : [];
    });
    const stops = tidy(near);
    side.checks.push(`${name}: TomTom gave ${places.length}. Left out ${places.length - near.length} more than ${MAX_MILES_OFF_ROUTE} mile from the road and ${near.length - stops.length} repeats. Kept ${stops.length}. Full searches: ${pages.filter((page) => page.length >= PLACES_PER_SEARCH).length} of ${pages.length}. Way ${used}.`);
    return stops;
  };
  const byGroup = (kind: { names: string[]; id: number }): Ask[] => [{ words: "", groups: [kind] }, { words: kind.names[0], groups: [kind] }];
  const [listed, chains, fuel, rest] = await Promise.all([
    optional("Truck stops", search("Truck stops", parts, byGroup(KINDS.truckStops))),
    optional("Truck stop chains", search("Truck stop chains", shortParts, [{ words: "", groups: [KINDS.fuel], brands: TRUCK_CHAINS }, { words: "", brands: TRUCK_CHAINS }])),
    optional("Fuel stops", search("Fuel stops", shortParts, byGroup(KINDS.fuel))),
    optional("Rest areas", search("Rest areas", parts, byGroup(KINDS.rest))),
  ]);
  // One search that fails must not hide what the others found.
  if (listed || chains || fuel) side.truckStops = tidy([...(listed ?? []), ...(chains ?? []), ...(fuel ?? []).filter((stop) => CHAIN_NAME.test(stop.name))]);
  side.fuel = fuel;
  side.rest = rest;
  return side;
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "production") return only("This test is not on the live site.", 404);

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const { data: { user } } = token ? await adminClient().auth.getUser(token) : { data: { user: null } };
  if (!user) return only("Please log in first.", 401);
  const key = process.env.TOMTOM_API_KEY?.trim();
  if (!key) return only(`TOMTOM_API_KEY is not saved in Netlify yet, or the site was not deployed after you saved it. (${process.env.DEPLOYMENT})`, 503);

  const { trip } = (await req.json().catch(() => null)) ?? {};
  const chosen = Number.isInteger(trip) ? TRIPS[trip] : undefined;
  if (!chosen) return only("Choose a trip.", 400);

  const { data: allowed, error } = await adminClient().rpc("take_google_calls", { p_kind: "tomtom test", p_count: 1, p_max: TRIPS.length * TESTS_PER_DAY });
  if (error) {
    console.error("TomTom test could not be counted:", error.message);
    return only("The test could not be counted, so nothing was looked up.", 503);
  }
  if (!allowed) return only(`Today's ${TESTS_PER_DAY} tests are used. Please try again tomorrow.`, 429);

  try {
    return NextResponse.json(await askTomTom(chosen.from, chosen.to, key));
  } catch (err) {
    const words = err instanceof Error ? err.message.replaceAll(key, "…") : "It failed.";
    console.error("TomTom test:", words);
    return only(words, 502);
  }
}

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
/** One full test makes about 100 searches, and TomTom gives 2,500 free each month. */
const TESTS_PER_DAY = 3;
/** The free plan allows 5 calls a second. */
const CALL_EVERY_MS = 220;
const MILES_PER_SEARCH = 200;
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
/** The same name this close together is one place, or its other side of the highway. */
const SAME_STOP_MILES = 2;

const only = (error: string, status: number) => NextResponse.json({ error }, { status });
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

interface Route { summary?: { lengthInMeters: number; travelTimeInSeconds: number }; legs?: { points: { latitude: number; longitude: number }[] }[] }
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
  const side: TomTomSide = { car: null, truck: null, truckStops: null, fuel: null, rest: null, searches: 0, problems: [] };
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
    if (!res.ok) throw new Error(`TomTom ${res.status}: ${(typeof words === "string" ? words : JSON.stringify(words)).slice(0, 160)}`);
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
  const parts = splitRoute(route.points, miles, Math.ceil(route.drive.miles / MILES_PER_SEARCH)).map((part) => thin(part, milesAtPoints(part)));

  const groupId = ({ names, id }: { names: string[]; id: number }) =>
    (groups.poiCategories as Group[] | undefined)?.find((group) => [group.name, ...(group.synonyms ?? [])].some((name) => names.includes(name.toLowerCase())))?.id ?? id;
  const search = async (kinds: { names: string[]; id: number }[], brands?: string[]): Promise<TomTomStop[]> => {
    const pages = await Promise.all(parts.map(async (part): Promise<Found[]> => {
      side.searches += 1;
      const { results = [] } = await call(`/search/2/searchAlongRoute/${encodeURIComponent(kinds[0].names[0])}.json`, {
        categorySet: kinds.map(groupId).join(","), ...(brands && { brandSet: brands.join(",") }), limit: String(PLACES_PER_SEARCH), maxDetourTime: String(MAX_DETOUR_SECONDS), spreadingMode: "plan",
      }, { route: { points: part.map(([lat, lon]) => ({ lat, lon })) } });
      return results;
    }));
    const found = pages.flat().flatMap(({ poi, position }) => {
      if (!position) return [];
      const { mile, milesOff } = locateOnRoute([position.lat, position.lon], route.points, miles);
      return milesOff <= MAX_MILES_OFF_ROUTE ? [{ name: poi?.name ?? "No name", mile: Math.round(mile) }] : [];
    });
    return tidy(found);
  };
  const [listed, chains, fuel, rest] = await Promise.all([
    optional("Truck stops", search([KINDS.truckStops])), optional("Truck stop chains", search([KINDS.fuel, KINDS.truckStops], TRUCK_CHAINS)),
    optional("Fuel stops", search([KINDS.fuel])), optional("Rest areas", search([KINDS.rest])),
  ]);
  side.truckStops = listed && chains && tidy([...listed, ...chains]);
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

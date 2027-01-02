import { createHmac, timingSafeEqual } from "node:crypto";
import { stateCode, typedState } from "@/app/lib/places";
import type { TruckSize } from "@/app/lib/truckSize";
import { encodePolyline, milesAtPoints, thin, type Point } from "./alongRoute";

// Every call to TomTom starts here. TomTom's terms do not allow us to keep its results,
// so nothing from this file is saved in the database.

const TOMTOM = "https://api.tomtom.com";
const TIMEOUT_MS = 20_000;
/** The free plan allows 5 calls a second for the whole site. */
const CALL_EVERY_MS = 220;
const TRIES = 5;
/** Enough points to draw the road well, even from coast to coast. */
const LINE_POINTS = 5000;
const METERS_PER_INCH = 0.0254;
const KG_PER_LB = 0.45359237;

function vehicleParams(size: TruckSize | null): Record<string, string> {
  if (!size) return { travelMode: "car" };
  return {
    travelMode: "truck", vehicleCommercial: "true",
    vehicleWeight: String(Math.round(size.weightLbs * KG_PER_LB)),
    vehicleHeight: (size.heightIn * METERS_PER_INCH).toFixed(2),
    vehicleWidth: (size.widthIn * METERS_PER_INCH).toFixed(2),
    vehicleLength: (size.lengthFt * 12 * METERS_PER_INCH).toFixed(2),
    vehicleNumberOfAxles: String(size.axles),
  };
}

export class TomTomError extends Error {
  constructor(readonly status: number, words: string) { super(`TomTom ${status}: ${words}`); }
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
let nextCall = 0;

/** Waits its turn, and tries again when TomTom says we asked too fast. */
export async function askTomTom(path: string, params: Record<string, string> | URLSearchParams, key: string, body?: object) {
  for (let attempt = 1; ; attempt++) {
    const start = Math.max(nextCall, Date.now());
    nextCall = start + CALL_EVERY_MS;
    await pause(start - Date.now());
    const query = new URLSearchParams(params);
    query.set("key", key);
    const res = await fetch(`${TOMTOM}${path}?${query}`, {
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return res.json();
    if ([429, 503].includes(res.status) && attempt < TRIES) {
      // The random part keeps two waiting drivers from asking again at the same moment.
      await pause(700 * attempt + Math.random() * 600);
      continue;
    }
    const data = await res.json().catch(() => ({}));
    const words = data.detailedError?.message ?? data.error?.description ?? data.errorText ?? data.error ?? "no details";
    throw new TomTomError(res.status, (typeof words === "string" ? words : JSON.stringify(words)).replaceAll(key, "…").slice(0, 200));
  }
}

export interface FoundPlace { at: Point; name: string; tooBig: boolean; wrongState: boolean; /** Such as "US". */ country?: string }

export async function findPlace(text: string, key: string): Promise<FoundPlace | null> {
  const { results } = await askTomTom(`/search/2/geocode/${encodeURIComponent(text.trim())}.json`, { countrySet: "US,CA", limit: "1" }, key);
  const found = results?.[0];
  if (!found?.position) return null;
  const asked = typedState(text), got = stateCode(found.address?.countrySubdivision) ?? stateCode(found.address?.countrySubdivisionName);
  return {
    at: [found.position.lat, found.position.lon],
    name: found.address?.freeformAddress ?? text,
    tooBig: ["Country", "CountrySubdivision"].includes(found.entityType),
    country: found.address?.countryCode,
    wrongState: asked !== null && got !== null && asked !== got,
  };
}

interface TomTomRoute { sections?: { startPointIndex: number; endPointIndex: number; sectionType: string; countryCode?: string }[]; summary?: { lengthInMeters: number; travelTimeInSeconds: number }; legs?: { points: { latitude: number; longitude: number }[] }[] }

const SHORT_CODES: Record<string, string> = { USA: "US", CAN: "CA" };

/** `size` is null for a van, which goes wherever a car can. `nearBorder` also asks which countries the road goes through.
 * A stop can also be a circle that the road must pass, such as "circle(49,-88,8000)". */
export async function findRoute(stops: (Point | string)[], size: TruckSize | null, avoid: string[], key: string, nearBorder = false) {
  const query = new URLSearchParams({ traffic: "true", routeType: "fastest", sectionType: "toll", ...vehicleParams(size) });
  if (nearBorder) query.append("sectionType", "country");
  for (const kind of avoid) query.append("avoid", kind);
  const path = `/routing/1/calculateRoute/${stops.map(String).join(":")}/json`;
  const { routes }: { routes?: TomTomRoute[] } = await askTomTom(path, query, key).catch((error) => {
    // A route without toll details is better than no route.
    if (!(error instanceof TomTomError && error.status === 400 && /section/i.test(error.message))) throw error;
    query.delete("sectionType");
    return askTomTom(path, query, key);
  });
  const { summary, legs = [], sections = [] } = routes?.[0] ?? {};
  if (!summary) return null;
  const points = legs.flatMap((leg) => leg.points.map(({ latitude, longitude }): Point => [latitude, longitude]));
  const miles = milesAtPoints(points);
  const tollMiles = !query.has("sectionType") ? undefined : sections.filter((x) => /toll/i.test(x.sectionType)).reduce((sum, x) => sum + (miles[x.endPointIndex] ?? 0) - (miles[x.startPointIndex] ?? 0), 0);
  const countries = [...new Set(sections.flatMap((x) => (x.countryCode ? [SHORT_CODES[x.countryCode] ?? x.countryCode] : [])))];
  return {
    tollMiles,
    countries,
    meters: summary.lengthInMeters,
    seconds: summary.travelTimeInSeconds,
    polyline: encodePolyline(thin(points, miles, miles[miles.length - 1] / LINE_POINTS)),
  };
}

// The browser asks us for each square of the map, so our TomTom key is never sent to it. A
// pass comes with each planned route, so only people who can use the planner can load them.
const PASS_MS = 12 * 60 * 60 * 1000;
const sign = (until: string, key: string) => createHmac("sha256", key).update(`map until ${until}`).digest("hex");

export function makeMapPass(key: string): string {
  const until = String(Date.now() + PASS_MS);
  return `${until}.${sign(until, key)}`;
}

/** Far more squares than one person looks at. Each running copy of the server counts for itself. */
const SQUARES_PER_PASS = 3000;
const MAX_PASSES = 5000;
const squares = new Map<string, number>();

/** Counts one square for a pass. Returns false when the pass was used too much, as a script would. */
export function takeSquare(pass: string): boolean {
  if (squares.size >= MAX_PASSES && !squares.has(pass)) squares.clear();
  const used = (squares.get(pass) ?? 0) + 1;
  squares.set(pass, used);
  return used <= SQUARES_PER_PASS;
}

export function isMapPass(pass: string | null, key: string): pass is string {
  const [until = "", given = ""] = pass?.split(".") ?? [];
  const right = Buffer.from(sign(until, key)), other = Buffer.from(given);
  return right.length === other.length && timingSafeEqual(right, other) && Number(until) > Date.now();
}

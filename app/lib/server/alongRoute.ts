// Works out where places sit along a driving route.

export type Point = [lat: number, lon: number];

const EARTH_RADIUS_MILES = 3959;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Flat x/y miles from `from` to `to`. Accurate enough between neighbouring route points. */
function offset(from: Point, to: Point): [x: number, y: number] {
  return [
    rad(to[1] - from[1]) * Math.cos(rad((from[0] + to[0]) / 2)) * EARTH_RADIUS_MILES,
    rad(to[0] - from[0]) * EARTH_RADIUS_MILES,
  ];
}

/** Reads Google's encoded polyline format. */
export function decodePolyline(encoded: string): Point[] {
  const points: Point[] = [];
  let i = 0, lat = 0, lon = 0;
  const next = () => {
    let shift = 0, value = 0, chunk: number;
    do {
      chunk = encoded.charCodeAt(i++) - 63;
      value |= (chunk & 31) << shift;
      shift += 5;
    } while (chunk >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (i < encoded.length) {
    lat += next();
    lon += next();
    points.push([lat / 1e5, lon / 1e5]);
  }
  return points;
}

export function encodePolyline(points: Point[]): string {
  let out = "", lastLat = 0, lastLon = 0;
  const write = (change: number) => {
    let value = change < 0 ? ~(change << 1) : change << 1;
    while (value >= 32) {
      out += String.fromCharCode((32 | (value & 31)) + 63);
      value >>= 5;
    }
    out += String.fromCharCode(value + 63);
  };
  for (const point of points) {
    const lat = Math.round(point[0] * 1e5), lon = Math.round(point[1] * 1e5);
    write(lat - lastLat);
    write(lon - lastLon);
    lastLat = lat;
    lastLon = lon;
  }
  return out;
}

/** Miles driven when reaching each point of the route. */
export function milesAtPoints(points: Point[]): number[] {
  const miles = [0];
  for (let i = 1; i < points.length; i++) miles.push(miles[i - 1] + Math.hypot(...offset(points[i - 1], points[i])));
  return miles;
}

/** Keeps the first and last point, and about one for each `every` miles between them. */
export function thin(points: Point[], miles: number[], every: number): Point[] {
  let last = -Infinity;
  return points.filter((_, i) => {
    if (i !== points.length - 1 && miles[i] - last < every) return false;
    last = miles[i];
    return true;
  });
}

/** Cuts the route into `count` parts of about the same length. Each part starts where the last one ends. */
export function splitRoute(points: Point[], miles: number[], count: number): Point[][] {
  const total = miles[miles.length - 1];
  const cuts = [0];
  for (let n = 1; n < count; n++) cuts.push(miles.findIndex((m) => m >= (total * n) / count));
  cuts.push(points.length - 1);
  return cuts.slice(1).map((end, n) => points.slice(cuts[n], end + 1)).filter((part) => part.length > 1);
}

/** The closest spot on the route to a place: how far into the trip, and how far off the road. */
export function locateOnRoute(place: Point, points: Point[], miles: number[]): { mile: number; milesOff: number } {
  let best = { mile: 0, milesOff: Infinity };
  for (let i = 1; i < points.length; i++) {
    const [px, py] = offset(points[i - 1], place);
    const [sx, sy] = offset(points[i - 1], points[i]);
    const share = Math.min(1, Math.max(0, (px * sx + py * sy) / (sx * sx + sy * sy || 1)));
    const milesOff = Math.hypot(px - share * sx, py - share * sy);
    if (milesOff < best.milesOff) best = { mile: miles[i - 1] + share * (miles[i] - miles[i - 1]), milesOff };
  }
  return best;
}

/** Picks up to `count` places spread over the trip, choosing the one closest to the road in each stretch. */
export function spreadOut<T extends { mile: number; milesOff: number }>(places: T[], tripMiles: number, count: number): T[] {
  const closest = new Map<number, T>();
  for (const place of places) {
    const stretch = Math.min(count - 1, Math.floor((place.mile / tripMiles) * count));
    const other = closest.get(stretch);
    if (!other || place.milesOff < other.milesOff) closest.set(stretch, place);
  }
  return [...closest.values()].sort((a, b) => a.mile - b.mile);
}

/**
 * Picks places so the driver passes one about every `every` miles, with no long gap while there
 * is anything to choose. A lower `cost` wins between places at about the same distance.
 */
export function evenlyAlong<T extends { mile: number }>(places: T[], every: number, cost: (place: T) => number): T[] {
  const ahead = [...places].sort((a, b) => a.mile - b.mile);
  const picked: T[] = [];
  for (let from = 0; ;) {
    const near = ahead.filter((p) => p.mile > from + every * 0.6 && p.mile <= from + every * 1.3);
    // Nothing at the right distance: the last one before it, or else the first one after it.
    const other = ahead.filter((p) => p.mile > from + every * 0.2 && p.mile <= from + every * 0.6).at(-1) ?? ahead.find((p) => p.mile > from + every * 1.3);
    const score = (p: T) => Math.abs(p.mile - from - every) / every + cost(p);
    const next = near.length ? near.reduce((best, p) => (score(p) < score(best) ? p : best)) : other;
    if (!next) return picked;
    picked.push(next);
    from = next.mile;
  }
}

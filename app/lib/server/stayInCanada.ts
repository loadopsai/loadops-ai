import type { Point } from "./alongRoute";

// TomTom can be asked to avoid borders, but it only tries, and it takes the US road when that saves a lot
// of time, as from Toronto to Winnipeg. So a trip that must stay in Canada is also sent through the towns
// that the Canadian road passes.
// https://docs.tomtom.com/routing-api/documentation/tomtom-maps/v1/common-routing-parameters

interface Gate { at: Point; /** How far from the town the road may pass. */ meters: number }

/** The only road between eastern and western Canada crosses the river here. https://en.wikipedia.org/wiki/Nipigon_River_Bridge */
const NIPIGON: Gate = { at: [49.015, -88.265], meters: 8_000 };
/** From southern to northern Ontario, instead of through Michigan. */
const BARRIE: Gate = { at: [44.38, -79.7], meters: 10_000 };
/** From Quebec to the Maritimes, instead of through Maine. */
const EDMUNDSTON: Gate = { at: [47.36, -68.34], meters: 10_000 };

const isWest = ([, lon]: Point) => lon < NIPIGON.at[1];
const inSouthOntario = ([lat, lon]: Point) => lat < 44.3 && lon < -78.6 && lon > -83.3;
const isNorthOrWest = ([lat, lon]: Point) => lat > 45.6 && lon < -79.3;
const inMaritimes = ([lat, lon]: Point) => lat < 48.1 && lon > -68.2;
const beforeMaritimes = ([, lon]: Point) => lon < -69.5;

const between = (a: Point, b: Point, one: (at: Point) => boolean, other: (at: Point) => boolean) => (one(a) && other(b)) || (one(b) && other(a));

function gatesBetween(from: Point, to: Point, all: boolean): Gate[] {
  // From west to east, and turned around for a trip that goes west.
  const gates = [
    ...(isWest(from) !== isWest(to) ? [NIPIGON] : []),
    ...(all && between(from, to, inSouthOntario, isNorthOrWest) ? [BARRIE] : []),
    ...(all && between(from, to, inMaritimes, beforeMaritimes) ? [EDMUNDSTON] : []),
  ];
  return from[1] > to[1] ? gates.reverse() : gates;
}

/**
 * The ways to ask for a road that stays in Canada, best first. Passing near a town adds no stop, so it
 * comes before driving into it.
 */
export function waysThroughCanada(stops: Point[]): (Point | string)[][] {
  const through = (all: boolean, show: (gate: Gate) => Point | string) =>
    stops.flatMap((at, i) => (i ? [...gatesBetween(stops[i - 1], at, all).map(show), at] : [at]));
  const near = ({ at, meters }: Gate) => `circle(${at.join(",")},${meters})`;
  const ways = [through(false, near), through(true, near), through(true, ({ at }) => at)];
  return ways.filter((way, i) => ways.findIndex((other) => other.join(":") === way.join(":")) === i);
}

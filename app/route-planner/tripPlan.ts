import { vehicleFor } from "@/app/lib/mapService";
import { distance, distances, money, speedText, tempRange, US, type Country, type DrivingHours } from "@/app/lib/countries";
import type { TripProfit } from "@/app/lib/profit";
import type { Forecast, Stop, Stops } from "./advice";

// Works out the timing, stops and money advice for one trip. Everything here comes
// from the driver's own numbers, the route and the stops found along it.

// The driving limits come from app/lib/countries.ts. A night is 10 hours off: all at once in the
// United States, and the 10 hours off that each day needs in Canada.
const NIGHT_HOURS = 10;
const BREAK_HOURS = 0.5;
// After a night's rest, a driver sets off between 4 AM and 8 PM.
const SET_OFF_FROM = 4;
const SET_OFF_UNTIL = 20;
// How much an hour of extra waiting counts when start times are compared.
const WAIT_COST = 0.2;

// Map times can be for a car. Trucks average less once hills, limits and slow roads count.
const TRUCK_MPH = 50;
const EMPTY_MPH = 30;
// A large chain is worth stopping a little early for.
const CHAIN_WITHIN_HOURS = 2.5;
const BREAK_WINDOW = { from: 3, to: 7.5 };
const THIN_PROFIT = 0.15;
// Our own rule of thumb for a good load: keep a quarter of the pay, and $200 for each day away.
const GOOD_PROFIT = 0.25;
const GOOD_PER_DAY = 200;

const TRUCK_STOP = /truck\s?(stop|plaza|station|center)|travel\s?(stop|center|centre|plaza)|\bpilot\b|flying j|\blove'?s\b|\bpetro\b(?![\s-]?(mart|canada))|\bone\s?9\b|\bTA\b|road ranger|roady'?s|sapp bro|\bambest\b/i;
// The large chains, which usually have the most truck parking.
const BIG_CHAIN = /\bpilot\b|flying j|\blove'?s\b|petro stopping|travelcenters of america|\bTA\b|road ranger|sapp bro/i;
// They do not let semis in.
const NO_BIG_TRUCKS = /buc-?ee/i;
/** Goes by the name, because map services also list ordinary fuel stations as truck stops. */
export const isTruckStop = (name: string) => TRUCK_STOP.test(name) && !NO_BIG_TRUCKS.test(name);

/** A chain that usually has a lot of truck parking. */
export const isBigChain = (name: string) => BIG_CHAIN.test(name) && isTruckStop(name);

export interface PlannedStop {
  /** The place, or the last good mile to stop when no place was found. */
  mile: number;
  hoursIn: number;
  place: Stop | null;
  hasFuel: boolean;
  isRestArea: boolean;
  /** The mile where the legal limit is reached. */
  limitMile: number;
}

export interface TripPlan {
  driveHours: number;
  /** The average speed the whole plan is made with. */
  mph: number;
  /** The driving limits the whole plan is made with. */
  hours: DrivingHours;
  /** The break on the first day, when that day needs one. */
  breakStop: PlannedStop | null;
  /** The break on every day that needs one. */
  breaks: (PlannedStop & { day: number })[];
  nights: PlannedStop[];
  /**
   * Clock times are local: the start and the nights in pickup time, the arrival in delivery time.
   * Night hours count on from midnight before the start, so 28 is 4 AM the next day.
   */
  leave: { hours: number; startHour: number; nights: { stopHour: number; restedHour: number; setOffHour: number }[]; arriveHour: number; arriveDay: number };
}

function pickStop(stops: Stops, position: number, mph: number, window: { from: number; to: number }, limitHours: number): PlannedStop {
  const near = (list: Stop[] | null | undefined) => (list ?? []).filter((s) => s.mile > position + window.from * mph && s.mile <= position + window.to * mph);
  const truckStops = near(stops.fuelStops).filter((s) => isTruckStop(s.name));
  const last = truckStops.at(-1);
  const chain = truckStops.filter((s) => BIG_CHAIN.test(s.name) && s.mile >= last!.mile - CHAIN_WITHIN_HOURS * mph).at(-1);
  const truckStop = chain ?? last;
  const place = truckStop ?? near(stops.restStops).at(-1) ?? null;
  const mile = place?.mile ?? Math.round(position + window.to * mph);
  return { mile, hoursIn: (mile - position) / mph, place, hasFuel: Boolean(truckStop), isRestArea: Boolean(place) && !truckStop, limitMile: Math.floor(position + limitHours * mph) };
}

/**
 * Picks a start time that avoids city rush hours, a late search for parking, and arriving at
 * night. `days` is the time on the road each day, with breaks. Nobody is asked to set off in the
 * middle of the night, so a short night's rest is made longer until SET_OFF_FROM.
 */
function pickStart(days: number[], zoneShift: number): TripPlan["leave"] {
  const options = Array.from({ length: 11 }, (_, i) => i + 4).map((startHour) => {
    let now = startHour, waited = 0;
    const nights = days.slice(0, -1).map((hours) => {
      const stopHour = now + hours;
      const rested = stopHour + NIGHT_HOURS;
      const hour = rested % 24;
      const wait = hour < SET_OFF_FROM ? SET_OFF_FROM - hour : hour >= SET_OFF_UNTIL ? 24 - hour + SET_OFF_FROM : 0;
      waited += wait;
      now = rested + wait;
      return { stopHour, restedHour: rested, setOffHour: now };
    });
    now += days[days.length - 1];
    const arrival = now + zoneShift;
    const arriveHour = arrival % 24;
    const firstNight = nights[0]?.stopHour;
    const cost =
      (startHour === 5 || startHour === 6 ? 0 : startHour <= 10 ? 1 : 2) +
      (arriveHour >= 9 && arriveHour <= 16 ? 0 : arriveHour >= 7 && arriveHour <= 17 ? 2 : 4) +
      (firstNight === undefined || firstNight <= 18 ? 0 : firstNight <= 20 ? 2 : 4) +
      waited * WAIT_COST;
    return { cost, leave: { hours: now - startHour, startHour, nights, arriveHour, arriveDay: Math.floor(arrival / 24) } };
  });
  return options.reduce((best, x) => (x.cost < best.cost ? x : best)).leave;
}

/**
 * The map's speed, up to TRUCK_MPH. A short trip through a city can be very slow, and that says
 * little about the empty drive to pickup, so the empty miles are never slower than EMPTY_MPH.
 */
function averageMph({ distanceMiles, driveHours }: { distanceMiles: number; driveHours: number }, emptyMiles: number): number {
  const loaded = distanceMiles > 0 && driveHours > 0 ? Math.min(TRUCK_MPH, distanceMiles / driveHours) : TRUCK_MPH;
  if (loaded >= EMPTY_MPH) return loaded;
  return (distanceMiles + emptyMiles) / (distanceMiles / loaded + emptyMiles / EMPTY_MPH);
}

/**
 * `emptyMiles` are driven before pickup, so they use up part of the first day. `zoneShift` is
 * how many hours the clocks at delivery are ahead of pickup, such as -3 from New York to Los Angeles.
 */
export function planTrip(route: { distanceMiles: number; driveHours: number }, emptyMiles: number, stops: Stops, zoneShift = 0, limits: DrivingHours = US.hours): TripPlan {
  const mph = averageMph(route, emptyMiles);
  const nights: PlannedStop[] = [];
  const breaks: TripPlan["breaks"] = [];
  const days: number[] = [];
  let position = -emptyMiles;
  const driveDay = (to: number) => {
    const hours = (to - position) / mph;
    const needsBreak = limits.breakAfter !== null && hours > limits.breakAfter;
    if (needsBreak) breaks.push({ ...pickStop(stops, position, mph, BREAK_WINDOW, limits.breakAfter!), day: days.length + 1 });
    days.push(hours + (needsBreak ? BREAK_HOURS : 0));
  };

  while ((route.distanceMiles - position) / mph > limits.drive) {
    const night = pickStop(stops, position, mph, { from: limits.nightFrom, to: limits.nightTo }, limits.drive);
    driveDay(night.mile);
    nights.push(night);
    position = night.mile;
  }
  driveDay(route.distanceMiles);

  const driveHours = (route.distanceMiles + emptyMiles) / mph;
  const firstBreak = breaks.find((s) => s.day === 1) ?? null;
  return {
    driveHours,
    mph,
    hours: limits,
    breakStop: firstBreak,
    breaks,
    nights,
    leave: pickStart(days, zoneShift),
  };
}

// Gallons to drive on before filling up again, a careful guess that leaves some in the tank.
// Most highway tractors hold 200 gallons or more.
const USABLE_GALLONS = { semi: 120, hotshot: 35, box: 35, car: 18 };
const LONGEST_FUEL_LEG = 650;

export interface FuelStop { mile: number; place: Stop | null }
export interface FuelPlan { legMiles: number; fills: FuelStop[] }

/** Where to fill up when starting full. It uses the night and break stops when they are far enough along. */
export function planFuel(tripMiles: number, emptyMiles: number, mpg: number, truckType: string, stops: Stops, { nights, breaks }: TripPlan): FuelPlan {
  const legMiles = Math.round(Math.min(LONGEST_FUEL_LEG, USABLE_GALLONS[vehicleFor(truckType)] * mpg) / 10) * 10;
  const planned = [...nights, ...breaks].filter((s) => s.hasFuel).flatMap((s) => s.place ?? []);
  const fills: FuelStop[] = [];
  if (!(legMiles > 0)) return { legMiles, fills };
  for (let from = -emptyMiles; tripMiles - from > legMiles;) {
    const inReach = (list: Stop[]) => list.filter((s) => s.mile > from + legMiles / 2 && s.mile <= from + legMiles).sort((a, b) => a.mile - b.mile).at(-1);
    const all = stops.fuelStops ?? [];
    const place = inReach(planned) ?? inReach(all.filter((s) => isTruckStop(s.name))) ?? inReach(all) ?? null;
    const mile = place?.mile ?? from + legMiles;
    fills.push({ mile, place });
    from = mile;
  }
  return { legMiles, fills };
}

/** The stops worth listing: some spread over the trip, and every one the plan names. */
export function stopsToList(stops: Stops, { nights, breaks }: TripPlan, fuel: FuelStop[] = []): Stops {
  const named = [...[...nights, ...breaks].map((s) => s.place), ...fuel.map((s) => s.place)];
  const list = (all: Stop[] | null | undefined) => all?.filter((s) => s.main !== false || named.includes(s)) ?? all;
  return { ...stops, fuelStops: list(stops.fuelStops), restStops: list(stops.restStops) };
}

// A drive this long between two main stops is worth a short rest on the way.
const SHORT_REST_HOURS = 3;

/** Why the plan recommends a stop, such as "Night 1" or "Fill up", for marking it in the lists. */
export function stopReasons({ nights, breaks, mph }: TripPlan, fuel: FuelStop[], restStops: Stop[] | null | undefined, tripMiles: number, emptyMiles: number): Map<Stop, string[]> {
  const reasons = new Map<Stop, string[]>();
  const add = (stop: Stop | null | undefined, why: string) => { if (stop) reasons.set(stop, [...(reasons.get(stop) ?? []), why]); };
  nights.forEach((s, i) => add(s.place, nights.length > 1 ? `Night ${i + 1}` : "Night stop"));
  breaks.forEach((s) => add(s.place, nights.length ? `Day ${s.day} break` : "30-minute break"));
  fuel.forEach((s) => add(s.place, "Fill up"));

  // Between two main stops, the rest area closest to halfway, if it is not right next to one of them.
  const main = [-emptyMiles, ...[...nights, ...breaks].map((s) => s.mile).sort((a, b) => a - b), tripMiles];
  main.slice(1).forEach((to, i) => {
    const from = main[i], long = to - from, middle = from + long / 2;
    if (long < SHORT_REST_HOURS * mph) return;
    const near = (restStops ?? []).filter((s) => !reasons.has(s) && Math.abs(s.mile - middle) <= long / 4);
    if (near.length) add(near.reduce((best, s) => (Math.abs(s.mile - middle) < Math.abs(best.mile - middle) ? s : best)), "Short rest");
  });
  return reasons;
}

/** A short trip has no night or break to place, so it needs no stops until they are asked for. */
export const needsStops = ({ nights, breakStop }: TripPlan) => nights.length > 0 || breakStop !== null;

/** 17.4 becomes "5:30 PM". `late` never gives an earlier time than the real one, for arrivals. */
export function clock(hour: number, late = false): string {
  const half = (late ? Math.ceil(hour * 2 - 0.05) : Math.round(hour * 2)) / 2 % 24;
  const h = Math.floor(half);
  return `${h % 12 || 12}${half % 1 ? ":30" : ""} ${h < 12 ? "AM" : "PM"}`;
}

export const hoursText = (hours: number) => {
  const half = Math.round(hours * 2) / 2;
  return `${half} hour${half === 1 ? "" : "s"}`;
};

/** All the driving to plan for. A very short trip still says half an hour. */
export const drivingText = ({ driveHours }: TripPlan) => hoursText(Math.max(0.5, driveHours));

/** "mile 481" or "km 774", or a spot on the empty drive to pickup when that drive is a long one. */
export const mileText = (mile: number, country: Country) => (mile > 0 ? `${country.metric ? "km" : "mile"} ${distance(country, mile)}` : `${distance(country, -mile)} ${distances(country)} before pickup`);
/** Where to look when no named place was found. */
export const lookBy = (mile: number, country: Country) => `${mile > 0 ? "before" : "about"} ${mileText(mile, country)}`;

const placeText = (stop: PlannedStop, country: Country) => (stop.place ? `${stop.place.name}, ${mileText(stop.mile, country)}` : `a truck stop ${lookBy(stop.mile, country)}`);

/** Whether the load is worth it, from what it pays and what it costs. */
export function loadVerdict(rate: number, trip: TripProfit, days: number, emptyReturn: number, tollMiles: number | undefined, country: Country): string {
  const { profit, totalCost, tolls } = trip;
  if (profit <= 0) return `Do not take this load at ${money(rate)}. It costs you about ${money(totalCost)} to run. Ask for more than that, or pass.`;
  const checkTolls = tolls ? ""
    : tollMiles === undefined ? " You entered no tolls, so check those first."
    : tollMiles > 0 ? ` This route has ${tollMiles >= 1.5 ? `about ${distance(country, tollMiles)} ${distances(country)} of toll road` : "a toll road or bridge"} and you entered no tolls, so add them first.`
    : " We found no toll roads on this route.";
  const goodRate = Math.ceil(Math.max(totalCost / (1 - GOOD_PROFIT), totalCost + days * GOOD_PER_DAY) / 50) * 50;
  if (profit < rate * THIN_PROFIT) return `Ask for more before you take this load. You would keep only about ${money(profit)} of ${money(rate)}. Try for about ${money(goodRate)}.${checkTolls}`;
  if (profit < rate * GOOD_PROFIT || profit < days * GOOD_PER_DAY) {
    const wayHome = emptyReturn > profit ? ` Driving back empty would cost more than that, so have a load back ready first.` : "";
    return `Be careful with this load. It covers your costs, but you keep only about ${money(profit)}${days > 1 ? ` for ${days} days away` : ""}.${wayHome} Try for about ${money(goodRate)}.${checkTolls}`;
  }
  return `The numbers work for this load. You keep about ${money(profit)}. If the broker asks for a lower price, ${money(totalCost)} only covers your costs.${checkTolls}`;
}

/** The one thing to plan for on the road. */
export function roadStep({ nights, breakStop, driveHours, hours }: TripPlan, country: Country): string {
  if (nights.length > 1) return `Plan ${nights.length} nights on the road. Stop the first night at ${placeText(nights[0], country)}.`;
  if (nights.length) return `Plan one night on the road, at ${placeText(nights[0], country)}.`;
  if (driveHours > hours.drive - 1) return `You can do it in one day, but it is close to the ${hours.drive}-hour driving limit. One long delay could mean a night on the road.`;
  if (breakStop) return `You can do it in one day. Take your 30-minute break at ${placeText(breakStop, country)}.`;
  return "You can do it in one day.";
}

const dayName = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

/** Forecast for leaving tomorrow: pickup tomorrow, delivery on the day the truck gets there. */
export function tripForecast(pickup: Forecast[] | undefined, delivery: Forecast[] | undefined, arriveDay: number) {
  return { pickup: pickup?.[1] ?? null, delivery: delivery?.[1 + arriveDay] ?? null };
}

export const forecastText = (place: string, f: Forecast, country: Country) =>
  `${place} on ${dayName(f.date)}: ${f.condition.toLowerCase()}, ${tempRange(country, f.lowF, f.highF)}${f.gustMph != null ? `, wind gusts up to ${speedText(country, f.gustMph)}` : ""}.`;

export function weatherWarning(days: (Forecast | null)[]): string {
  const known = days.filter((d) => d !== null);
  const warnings = [];
  if (known.some((d) => d.condition === "Snow" || d.icy || (d.lowF <= 32 && ["Rain", "Drizzle"].includes(d.condition)))) warnings.push("Snow or ice is possible. Check road conditions before you go.");
  if (known.some((d) => (d.gustMph ?? 0) >= 40)) warnings.push("Strong wind can push a light or tall trailer. Slow down, or wait if it gets worse.");
  if (known.some((d) => d.condition === "Thunderstorm")) warnings.push("Storms are possible. Leave extra time.");
  return warnings.join(" ");
}

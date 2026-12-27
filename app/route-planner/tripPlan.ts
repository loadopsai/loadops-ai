import { usd, type TripProfit } from "@/app/lib/profit";
import type { Forecast, Stop, Stops } from "./advice";

// Works out the timing, stops and money advice for one trip. Everything here comes
// from the driver's own numbers, the route and the stops found along it.

// Federal limits for one driver of a truck carrying goods: 11 hours of driving after
// 10 hours off, and a 30-minute break after 8 hours of driving.
// https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-395
const MAX_DRIVE_HOURS = 11;
const BREAK_AFTER_HOURS = 8;
const NIGHT_HOURS = 10;
const BREAK_HOURS = 0.5;

// Google gives car times. Trucks average less once hills, limits and slow roads count.
export const TRUCK_MPH = 50;
// Stopping an hour early leaves room for traffic.
const NIGHT_WINDOW = { from: 6, to: 10 };
const BREAK_WINDOW = { from: 3, to: 7.5 };
const THIN_PROFIT = 0.15;

const TRUCK_STOP = /truck\s?stop|travel\s?(stop|center|centre|plaza)|truck\s?plaza|\bpilot\b|flying j|\blove'?s\b|\bpetro\b|\bone\s?9\b|\bTA\b/i;
const NO_BIG_TRUCKS = /buc-?ee/i;

export interface PlannedStop {
  /** The place, or the last good mile to stop when no place was found. */
  mile: number;
  hoursIn: number;
  place: Stop | null;
  hasFuel: boolean;
  /** The mile where the legal limit is reached. */
  limitMile: number;
}

export interface TripPlan {
  driveHours: number;
  breakStop: PlannedStop | null;
  nights: PlannedStop[];
  fuelStop: Stop | null;
  leave: { startHour: number; nightHour: number | null; arriveHour: number; arriveDay: number };
}

function pickStop(stops: Stops | null, position: number, mph: number, window: { from: number; to: number }, limitHours: number): PlannedStop {
  const near = (list: Stop[] | null | undefined) => (list ?? []).filter((s) =>
    s.mile > position + window.from * mph && s.mile <= position + window.to * mph && !NO_BIG_TRUCKS.test(s.name));
  const truckStop = near(stops?.fuelStops).filter((s) => TRUCK_STOP.test(s.name)).at(-1);
  const place = truckStop ?? near(stops?.restStops).at(-1) ?? null;
  const mile = place?.mile ?? Math.round(position + window.to * mph);
  return { mile, hoursIn: (mile - position) / mph, place, hasFuel: Boolean(truckStop), limitMile: Math.floor(position + limitHours * mph) };
}

/** Picks a start time that avoids city rush hours, a late search for parking, and arriving at night. */
function pickStart(hoursToNight: number | null, hoursToArrive: number): TripPlan["leave"] {
  const options = Array.from({ length: 11 }, (_, i) => i + 4).map((startHour) => {
    const nightHour = hoursToNight == null ? null : startHour + hoursToNight;
    const arriveHour = (startHour + hoursToArrive) % 24;
    const cost =
      (startHour === 5 || startHour === 6 ? 0 : startHour <= 10 ? 1 : 2) +
      (arriveHour >= 9 && arriveHour <= 16 ? 0 : arriveHour >= 7 && arriveHour <= 17 ? 2 : 4) +
      (nightHour == null || nightHour <= 18 ? 0 : nightHour <= 20 ? 2 : 4);
    return { startHour, nightHour, arriveHour, arriveDay: Math.floor((startHour + hoursToArrive) / 24), cost };
  });
  const { startHour, nightHour, arriveHour, arriveDay } = options.reduce((best, x) => (x.cost < best.cost ? x : best));
  return { startHour, nightHour, arriveHour, arriveDay };
}

/** `emptyMiles` are driven before pickup, so they use up part of the first day. */
export function planTrip(route: { distanceMiles: number; driveHours: number }, emptyMiles: number, stops: Stops | null): TripPlan {
  const carMph = route.driveHours > 0 ? route.distanceMiles / route.driveHours : TRUCK_MPH;
  const mph = Math.min(TRUCK_MPH, carMph);
  const nights: PlannedStop[] = [];
  let position = -emptyMiles, breaks = 0, breakStop: PlannedStop | null = null;
  const driveDay = (to: number) => {
    if ((to - position) / mph <= BREAK_AFTER_HOURS) return;
    breaks++;
    if (!nights.length) breakStop = pickStop(stops, position, mph, BREAK_WINDOW, BREAK_AFTER_HOURS);
  };

  while ((route.distanceMiles - position) / mph > MAX_DRIVE_HOURS) {
    const night = pickStop(stops, position, mph, NIGHT_WINDOW, MAX_DRIVE_HOURS);
    driveDay(night.mile);
    nights.push(night);
    position = night.mile;
  }
  driveDay(route.distanceMiles);

  const driveHours = (route.distanceMiles + emptyMiles) / mph;
  const firstBreak = breakStop as PlannedStop | null;
  const planned = [...nights, ...(firstBreak ? [firstBreak] : [])].find((s) => s.hasFuel);
  return {
    driveHours,
    breakStop: firstBreak,
    nights,
    fuelStop: planned?.place ?? null,
    leave: pickStart(nights.length ? nights[0].hoursIn + (firstBreak ? BREAK_HOURS : 0) : null, driveHours + breaks * BREAK_HOURS + nights.length * NIGHT_HOURS),
  };
}

/** 17.4 becomes "5:30 PM". */
export function clock(hour: number): string {
  const half = Math.round(hour * 2) / 2 % 24;
  const h = Math.floor(half);
  return `${h % 12 || 12}${half % 1 ? ":30" : ""} ${h < 12 ? "AM" : "PM"}`;
}

export const hoursText = (hours: number) => {
  const half = Math.round(hours * 2) / 2;
  return `${half} hour${half === 1 ? "" : "s"}`;
};

const num = (n: number) => n.toLocaleString("en-US");
/** "mile 481", or a spot on the empty drive to pickup when that drive is a long one. */
export const mileText = (mile: number) => (mile > 0 ? `mile ${num(mile)}` : `${num(-mile)} miles before pickup`);
/** Where to look when no named place was found. */
export const lookBy = (mile: number) => (mile > 0 ? `before mile ${num(mile)}` : `about ${num(-mile)} miles before pickup`);

const placeText = (stop: PlannedStop) => (stop.place ? `${stop.place.name}, ${mileText(stop.mile)}` : `a truck stop ${lookBy(stop.mile)}`);

/** Whether the load is worth it, from what it pays and what it costs. */
export function loadVerdict(rate: number, trip: TripProfit): string {
  const { profit, totalCost, tolls } = trip;
  if (profit <= 0) return `Do not take this load at ${usd(rate)}. It costs you about ${usd(totalCost)} to run. Ask for more than that, or pass.`;
  const checkTolls = tolls ? "" : " You entered no tolls, so check those first.";
  if (profit < rate * THIN_PROFIT) return `Ask for more before you take this load. You would keep only about ${usd(profit)} of ${usd(rate)}.${checkTolls}`;
  return `The numbers work for this load. You keep about ${usd(profit)}. If the broker asks for a lower price, ${usd(totalCost)} only covers your costs.${checkTolls}`;
}

/** The one thing to plan for on the road. */
export function roadStep({ nights, breakStop, driveHours }: TripPlan): string {
  if (nights.length > 1) return `Plan ${nights.length} nights on the road. Stop the first night at ${placeText(nights[0])}.`;
  if (nights.length) return `Plan one night on the road, at ${placeText(nights[0])}.`;
  if (driveHours > MAX_DRIVE_HOURS - 1) return "You can do it in one day, but it is close to the 11-hour driving limit. One long delay could mean a night on the road.";
  if (breakStop) return `You can do it in one day. Take your 30-minute break at ${placeText(breakStop)}.`;
  return "You can do it in one day.";
}

const dayName = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

/** Forecast for leaving tomorrow: pickup tomorrow, delivery on the day the truck gets there. */
export function tripForecast(pickup: Forecast[] | undefined, delivery: Forecast[] | undefined, arriveDay: number) {
  return { pickup: pickup?.[1] ?? null, delivery: delivery?.[1 + arriveDay] ?? null };
}

export const forecastText = (place: string, f: Forecast) =>
  `${place} on ${dayName(f.date)}: ${f.condition.toLowerCase()}, ${f.lowF} to ${f.highF}°F${f.gustMph != null ? `, wind gusts up to ${f.gustMph} mph` : ""}.`;

export function weatherWarning(days: (Forecast | null)[]): string {
  const known = days.filter((d) => d !== null);
  const warnings = [];
  if (known.some((d) => d.condition === "Snow" || d.icy || (d.lowF <= 32 && ["Rain", "Drizzle"].includes(d.condition)))) warnings.push("Snow or ice is possible. Check road conditions before you go.");
  if (known.some((d) => (d.gustMph ?? 0) >= 40)) warnings.push("Strong wind can push a light or tall trailer. Slow down, or wait if it gets worse.");
  if (known.some((d) => d.condition === "Thunderstorm")) warnings.push("Storms are possible. Leave extra time.");
  return warnings.join(" ");
}

const HEAVY_LBS = 40_000;
const CHECK_STRAPS = "Check your straps and chains before you leave, and again within the first 50 miles.";
const TRUCK_TIPS: Record<string, string> = {
  "Dry Van": "Check that the load sits even and cannot slide, and take a photo of the seal before you leave.",
  Reefer: "Cool the trailer to the load's temperature before loading, and check that the cooling unit has enough fuel for the whole trip.",
  Flatbed: CHECK_STRAPS,
  "Step Deck": `${CHECK_STRAPS} Measure the height of the load after it is tied down.`,
  HotShot: CHECK_STRAPS,
  "Box Truck": "Strap the load to the walls so it cannot slide, and keep the heavy pieces low.",
  "Sprinter/Cargo Van": "Check the weight limit on the door sticker before loading, and tie the load down behind your seat.",
  Tanker: "The load moves inside the tank. Brake early and take ramps slowly, most of all when the tank is not full.",
  "Power Only": "Check the trailer's tires, lights and brakes before you hook up, and take photos of any damage.",
};

/** Advice for the truck and load when the AI has none to give. */
export function truckTip(equipment: string, weight: number): string {
  const heavy = weight >= HEAVY_LBS ? "This is a heavy load, so weigh each axle at a scale after loading." : "";
  return [TRUCK_TIPS[equipment], heavy].filter(Boolean).join(" ");
}

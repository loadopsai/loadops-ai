import type { User } from "@supabase/supabase-js";

// Everything that differs from one country to the next. Inside the planner every number stays in
// miles, gallons, pounds and inches. It changes to the customer's own units only where it is typed
// or shown, so there is one way to work out a trip. Money is never changed from one currency to another.

export type CountryCode = "US" | "CA";

/** The driving limits for one driver, in hours. */
export interface DrivingHours {
  drive: number;
  /** A 30-minute break is due after this much driving. null where no such rule applies. */
  breakAfter: number | null;
  /** How long into a day's driving to look for a place for the night. */
  nightFrom: number;
  nightTo: number;
}

export interface Country {
  code: CountryCode;
  name: string;
  currency: string;
  metric: boolean;
  /** Offered to customers on the live site. Countries that are not ready show only on test sites. */
  open: boolean;
  hours: DrivingHours;
  /** What a new truck starts with, in this country's own units. Drivers replace them with their own. */
  start: { fuelUse: string; fuelPrice: string; otherCosts: string };
  /** The full weight a usual semi may have without a permit. */
  semiLimitLbs: number;
  places: { pickup: string; delivery: string };
}

const LBS_PER_KG = 2.2046226218;
const KM_PER_MILE = 1.609344;
const LITRES_PER_GALLON = 3.785411784;
/** Miles per gallon and litres per 100 km are the same sum both ways. */
const MPG_LITRES = (100 * LITRES_PER_GALLON) / KM_PER_MILE;

export const COUNTRIES: Record<CountryCode, Country> = {
  US: {
    code: "US", name: "United States", currency: "USD", metric: false, open: true,
    // 11 hours of driving after 10 hours off, and a 30-minute break after 8 hours of driving.
    // https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-395
    hours: { drive: 11, breakAfter: 8, nightFrom: 6, nightTo: 10 },
    start: { fuelUse: "6.5", fuelPrice: "3.75", otherCosts: "0.95" },
    semiLimitLbs: 80_000,
    places: { pickup: "Dallas, TX", delivery: "Atlanta, GA" },
  },
  CA: {
    code: "CA", name: "Canada", currency: "CAD", metric: true,
    // Before opening: run the newest planner-tables.sql, and plan one real trip in Canada.
    open: false,
    // 13 hours of driving in a day, south of 60 degrees north, and no set break after 8 hours.
    // https://laws-lois.justice.gc.ca/eng/regulations/SOR-2005-313/section-13.html
    hours: { drive: 13, breakAfter: null, nightFrom: 8, nightTo: 12 },
    start: { fuelUse: "36", fuelPrice: "1.70", otherCosts: "0.80" },
    // Five axles. Some provinces allow a little more.
    semiLimitLbs: 39_500 * LBS_PER_KG,
    places: { pickup: "Toronto, ON", delivery: "Winnipeg, MB" },
  },
};
export const US = COUNTRIES.US;

const LIVE = process.env.DEPLOYMENT?.startsWith("production") ?? false;
/** The countries a customer can choose from here. */
export const CHOICES = Object.values(COUNTRIES).filter((c) => c.open || !LIVE);

/** The pages that mention Canada do so only where it can be chosen. */
export const CANADA_OPEN = CHOICES.some((c) => c.code === "CA");

/** The country saved in the account. Accounts from before there was a choice are in the United States. */
export const readCountry = (user: User): Country => CHOICES.find((c) => c.code === user.user_metadata?.country) ?? US;

/** Canadian limits apply only when the whole trip is in Canada. The US ones are stricter, so they are the safe choice across the border. */
export function hoursFor(country: Country, tripCountries: string[] | undefined): DrivingHours {
  return tripCountries?.length && tripCountries.every((code) => code === country.code) ? country.hours : US.hours;
}

const grouped = (n: number, digits = 0) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
const typed = (text: string) => Math.max(0, parseFloat(text) || 0);
/** A worked-out number as someone would type it. Empty for nothing. */
const asText = (n: number, digits: number) => (n ? String(Number(n.toFixed(digits))) : "");

// Money. The sign is the same for every dollar. The country box says which dollar it is.
export const money = (n: number) => `${n < 0 ? "-" : ""}$${grouped(Math.abs(Math.round(n)))}`;
/** `n` is for one mile. */
export function moneyPerDistance(c: Country, n: number): string {
  const each = c.metric ? n / KM_PER_MILE : n;
  return `${each < 0 ? "-" : ""}$${Math.abs(each).toFixed(2)}`;
}

// Words
export const distances = (c: Country) => (c.metric ? "km" : "miles");
export const oneDistance = (c: Country) => (c.metric ? "km" : "mile");
export const fuelUseName = (c: Country) => (c.metric ? "Litres / 100 km" : "Miles / gallon");
export const fuelUseWords = (c: Country) => (c.metric ? "litres per 100 km" : "miles per gallon");

// What we show
const fromMiles = (c: Country, miles: number) => (c.metric ? miles * KM_PER_MILE : miles);
export const distance = (c: Country, miles: number) => grouped(Math.round(fromMiles(c, miles)));
/** "780 miles" or "1,255 km" */
export const distanceText = (c: Country, miles: number) => `${distance(c, miles)} ${distances(c)}`;
export const weightText = (c: Country, lbs: number) => (c.metric ? `${grouped(Math.round(lbs / LBS_PER_KG))} kg` : `${grouped(Math.round(lbs))} lbs`);
export const speedText = (c: Country, mph: number) => `${Math.round(fromMiles(c, mph))} ${c.metric ? "km/h" : "mph"}`;
const degrees = (c: Country, f: number) => Math.round(c.metric ? (f - 32) / 1.8 : f);
export const tempText = (c: Country, f: number) => `${degrees(c, f)}°${c.metric ? "C" : "F"}`;
/** "40 to 63°F" */
export const tempRange = (c: Country, low: number, high: number) => `${degrees(c, low)} to ${tempText(c, high)}`;
export const volumeText = (c: Country, gallons: number) => `${grouped(Math.ceil(c.metric ? gallons * LITRES_PER_GALLON : gallons))} ${c.metric ? "litres" : "gallons"}`;

// What people type, changed to the units we count in
export const typedMiles = (c: Country, text: string) => typed(text) / (c.metric ? KM_PER_MILE : 1);
export const typedLbs = (c: Country, text: string) => typed(text) * (c.metric ? LBS_PER_KG : 1);
export const typedMpg = (c: Country, text: string) => (c.metric ? (typed(text) && MPG_LITRES / typed(text)) : typed(text));
export const typedPerGallon = (c: Country, text: string) => typed(text) * (c.metric ? LITRES_PER_GALLON : 1);
export const typedPerMile = (c: Country, text: string) => typed(text) * (c.metric ? KM_PER_MILE : 1);

// And back, for filling in a box
export const milesAsTyped = (c: Country, miles: number) => (c.metric ? asText(miles * KM_PER_MILE, 1) : asText(miles, 10));
export const mpgAsTyped = (c: Country, mpg: number) => asText(c.metric ? mpg && MPG_LITRES / mpg : mpg, 1);
/** What one litre per 100 km less, or half a mile per gallon more, does to fuel use. */
export const betterMpg = (c: Country, mpg: number) => (c.metric ? MPG_LITRES / Math.max(1, MPG_LITRES / mpg - 1) : mpg + 0.5);

export const inchesFromMetres = (m: number) => m / 0.0254;
export const metresFromInches = (inches: number) => inches * 0.0254;
export const lbsFromKg = (kg: number) => kg * LBS_PER_KG;
export const kgFromLbs = (lbs: number) => lbs / LBS_PER_KG;

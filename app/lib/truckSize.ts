import { US, inchesFromMetres, kgFromLbs, lbsFromKg, metresFromInches, weightText, type Country, type CountryCode } from "./countries";
import { vehicleFor, type Vehicle } from "./mapService";

// The size a route is planned for. What a driver types is kept as text, next to the truck.
// An empty field means the usual size for that type of truck.

export const SIZE_FIELDS = ["heightFt", "heightIn", "widthIn", "lengthFt", "weightLbs", "heightM", "widthM", "lengthM", "weightKg", "axles"] as const;
export type SizeText = Partial<Record<(typeof SIZE_FIELDS)[number], string>>;
export interface TruckSize { heightIn: number; widthIn: number; lengthFt: number; weightLbs: number; axles: number }

/** 13 ft 6 in. Most states set this limit without a permit, and some allow more. There is no federal limit. */
export const COMMON_MAX_HEIGHT_IN = 162;
/** The national guideline in Canada, with a little room for rounding. https://comt.ca/english/programs/trucking/ */
const CANADA_MAX_HEIGHT_M = 4.151;

const metric = (heightM: number, lengthM: number, weightKg: number, axles: number): TruckSize =>
  ({ heightIn: inchesFromMetres(heightM), widthIn: inchesFromMetres(2.6), lengthFt: inchesFromMetres(lengthM) / 12, weightLbs: lbsFromKg(weightKg), axles });

const USUAL_SIZES: Record<CountryCode, Record<Exclude<Vehicle, "car">, TruckSize>> = {
  US: {
    semi: { heightIn: 162, widthIn: 102, lengthFt: 72, weightLbs: 80_000, axles: 5 },
    hotshot: { heightIn: 162, widthIn: 102, lengthFt: 65, weightLbs: 40_000, axles: 4 },
    box: { heightIn: 156, widthIn: 102, lengthFt: 33, weightLbs: 26_000, axles: 2 },
  },
  CA: { semi: metric(4.15, 23, 39_500, 5), hotshot: metric(4.15, 20, 18_000, 4), box: metric(4, 10, 11_800, 2) },
};

const LIMITS: Record<keyof TruckSize, { from: number; to: number; say: string; metric?: string }> = {
  heightIn: { from: 60, to: 192, say: "Enter a truck height between 5 and 16 feet, with the trailer.", metric: "Enter a truck height between 1.6 and 4.8 metres, with the trailer." },
  widthIn: { from: 60, to: 144, say: "Enter a truck width between 60 and 144 inches.", metric: "Enter a truck width between 1.6 and 3.6 metres." },
  lengthFt: { from: 10, to: 150, say: "Enter a truck length between 10 and 150 feet, with the trailer.", metric: "Enter a truck length between 3.1 and 45 metres, with the trailer." },
  weightLbs: { from: 5_000, to: 200_000, say: "Enter a full weight between 5,000 and 200,000 lbs, with the trailer and load.", metric: "Enter a full weight between 2,300 and 90,000 kg, with the trailer and load." },
  axles: { from: 2, to: 12, say: "Enter a whole number of axles between 2 and 12, with the trailer." },
};
const PARTS = Object.keys(LIMITS) as (keyof TruckSize)[];

/** null for a van, because it is planned like a car. */
export function usualSize(truckType: string | undefined, country: Country = US): TruckSize | null {
  const vehicle = vehicleFor(truckType);
  return vehicle === "car" ? null : USUAL_SIZES[country.code][vehicle];
}

/** The size to plan for: what was typed, and the usual size where nothing was. null for a van. */
export function sizeOf(truckType: string, typed: SizeText = {}, country: Country = US): TruckSize | null {
  const usual = usualSize(truckType, country);
  if (!usual) return null;
  const pick = (text: string | undefined, other: number) => (text?.trim() ? Number(text) : other);
  if (country.metric) {
    const change = (text: string | undefined, to: (n: number) => number, other: number) => (text?.trim() ? to(Number(text)) : other);
    return {
      heightIn: change(typed.heightM, inchesFromMetres, usual.heightIn), widthIn: change(typed.widthM, inchesFromMetres, usual.widthIn),
      lengthFt: change(typed.lengthM, (m) => inchesFromMetres(m) / 12, usual.lengthFt),
      weightLbs: change(typed.weightKg, lbsFromKg, usual.weightLbs), axles: pick(typed.axles, usual.axles),
    };
  }
  // "12" feet alone means 12 ft 0 in, not 12 ft plus the usual inches.
  const feet = pick(typed.heightFt, Math.floor(usual.heightIn / 12));
  const inches = pick(typed.heightIn, typed.heightFt?.trim() ? 0 : usual.heightIn % 12);
  return {
    heightIn: feet * 12 + inches, widthIn: pick(typed.widthIn, usual.widthIn), lengthFt: pick(typed.lengthFt, usual.lengthFt),
    weightLbs: pick(typed.weightLbs, usual.weightLbs), axles: pick(typed.axles, usual.axles),
  };
}

/** What is wrong with a size, or null when a route can be planned for it. */
export function sizeProblem(size: TruckSize, country: Country = US): string | null {
  const wrong = PARTS.find((part) => !(size[part] >= LIMITS[part].from && size[part] <= LIMITS[part].to) || (part === "axles" && !Number.isInteger(size[part])));
  return wrong ? (country.metric && LIMITS[wrong].metric) || LIMITS[wrong].say : null;
}

/** Reads the size a browser sent. Without one, the usual size is used, as for pages opened before sizes existed. */
export function readSize(truckType: string | undefined, sent: unknown): { size: TruckSize | null } | { problem: string } {
  const usual = usualSize(truckType);
  if (!usual || sent == null) return { size: usual };
  const given = sent as Partial<Record<keyof TruckSize, unknown>>;
  const size = Object.fromEntries(PARTS.map((part) => [part, typeof given[part] === "number" ? given[part] : NaN])) as unknown as TruckSize;
  const problem = sizeProblem(size);
  return problem ? { problem } : { size };
}

export const sameSize = (a: TruckSize | null, b: TruckSize | null) => a === b || (a !== null && b !== null && PARTS.every((part) => a[part] === b[part]));

/** "4.15", for a length in inches. */
export const metres = (inches: number) => String(Number(metresFromInches(inches).toFixed(2)));
const feetText = (inches: number) => `${Math.floor(inches / 12)} ft${inches % 12 ? ` ${Number((inches % 12).toFixed(1))} in` : ""}`;

/** "13 ft 6 in high, 8 ft 6 in wide, 72 ft long, 80,000 lbs, 5 axles" */
export const sizeText = (s: TruckSize, country: Country = US) => (country.metric
  ? `${metres(s.heightIn)} m high, ${metres(s.widthIn)} m wide, ${metres(s.lengthFt * 12)} m long, ${weightText(country, s.weightLbs)}, ${s.axles} axles`
  : `${feetText(s.heightIn)} high, ${feetText(s.widthIn)} wide, ${s.lengthFt} ft long, ${s.weightLbs.toLocaleString("en-US")} lbs, ${s.axles} axles`);

/** The height rule this truck may break on a trip through these countries, or null. */
export function heightWarning(size: TruckSize, tripCountries: string[] | undefined, country: Country): string | null {
  if (country.metric && tripCountries?.every((code) => code === "CA")) {
    return metresFromInches(size.heightIn) > CANADA_MAX_HEIGHT_M ? "Most provinces do not allow trucks over 4.15 m without a permit. Check the rules for every province on your route." : null;
  }
  return size.heightIn > COMMON_MAX_HEIGHT_IN ? `Many states, including Georgia, do not allow trucks over 13 ft 6 in${country.metric ? " (4.11 m)" : ""} without a permit. Check the rules for every state on your route.` : null;
}

/** A size typed in one country's units, written in another's. */
export function moveSize(typed: SizeText, truckType: string, from: Country, to: Country): SizeText {
  const size = sizeOf(truckType, typed, from);
  if (!size) return {};
  if (from.metric === to.metric) return typed;
  const has = (...keys: (keyof SizeText)[]) => keys.some((key) => typed[key]?.trim());
  const axles = has("axles") ? { axles: typed.axles } : {};
  if (to.metric) {
    return {
      ...(has("heightFt", "heightIn") && { heightM: metres(size.heightIn) }), ...(has("widthIn") && { widthM: metres(size.widthIn) }),
      ...(has("lengthFt") && { lengthM: metres(size.lengthFt * 12) }), ...(has("weightLbs") && { weightKg: String(Math.round(kgFromLbs(size.weightLbs))) }), ...axles,
    };
  }
  return {
    ...(has("heightM") && { heightFt: String(Math.floor(Math.ceil(size.heightIn) / 12)), heightIn: String(Math.ceil(size.heightIn) % 12) }), ...(has("widthM") && { widthIn: String(Math.round(size.widthIn)) }),
    ...(has("lengthM") && { lengthFt: String(Math.round(size.lengthFt)) }), ...(has("weightKg") && { weightLbs: String(Math.round(size.weightLbs)) }), ...axles,
  };
}

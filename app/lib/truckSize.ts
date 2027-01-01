import { vehicleFor, type Vehicle } from "./mapService";

// The size a route is planned for. What a driver types is kept as text, next to the truck.
// An empty field means the usual size for that type of truck.

export const SIZE_FIELDS = ["heightFt", "heightIn", "widthIn", "lengthFt", "weightLbs", "axles"] as const;
export type SizeText = Partial<Record<(typeof SIZE_FIELDS)[number], string>>;
export interface TruckSize { heightIn: number; widthIn: number; lengthFt: number; weightLbs: number; axles: number }

/** 13 ft 6 in. Most states set this limit without a permit, and some allow more. There is no federal limit. */
export const COMMON_MAX_HEIGHT_IN = 162;

const USUAL: Record<Exclude<Vehicle, "car">, TruckSize> = {
  semi: { heightIn: 162, widthIn: 102, lengthFt: 72, weightLbs: 80_000, axles: 5 },
  hotshot: { heightIn: 162, widthIn: 102, lengthFt: 65, weightLbs: 40_000, axles: 4 },
  box: { heightIn: 156, widthIn: 102, lengthFt: 33, weightLbs: 26_000, axles: 2 },
};

const LIMITS: Record<keyof TruckSize, { from: number; to: number; say: string }> = {
  heightIn: { from: 60, to: 192, say: "Enter a truck height between 5 and 16 feet, with the trailer." },
  widthIn: { from: 60, to: 144, say: "Enter a truck width between 60 and 144 inches." },
  lengthFt: { from: 10, to: 150, say: "Enter a truck length between 10 and 150 feet, with the trailer." },
  weightLbs: { from: 5_000, to: 200_000, say: "Enter a full weight between 5,000 and 200,000 lbs, with the trailer and load." },
  axles: { from: 2, to: 12, say: "Enter a whole number of axles between 2 and 12, with the trailer." },
};
const PARTS = Object.keys(LIMITS) as (keyof TruckSize)[];

/** null for a van, because it is planned like a car. */
export function usualSize(truckType: string | undefined): TruckSize | null {
  const vehicle = vehicleFor(truckType);
  return vehicle === "car" ? null : USUAL[vehicle];
}

/** The size to plan for: what was typed, and the usual size where nothing was. null for a van. */
export function sizeOf(truckType: string, typed: SizeText = {}): TruckSize | null {
  const usual = usualSize(truckType);
  if (!usual) return null;
  const pick = (text: string | undefined, other: number) => (text?.trim() ? Number(text) : other);
  // "12" feet alone means 12 ft 0 in, not 12 ft plus the usual inches.
  const feet = pick(typed.heightFt, Math.floor(usual.heightIn / 12));
  const inches = pick(typed.heightIn, typed.heightFt?.trim() ? 0 : usual.heightIn % 12);
  return {
    heightIn: feet * 12 + inches, widthIn: pick(typed.widthIn, usual.widthIn), lengthFt: pick(typed.lengthFt, usual.lengthFt),
    weightLbs: pick(typed.weightLbs, usual.weightLbs), axles: pick(typed.axles, usual.axles),
  };
}

/** What is wrong with a size, or null when a route can be planned for it. */
export function sizeProblem(size: TruckSize): string | null {
  const wrong = PARTS.find((part) => !(size[part] >= LIMITS[part].from && size[part] <= LIMITS[part].to) || (part === "axles" && !Number.isInteger(size[part])));
  return wrong ? LIMITS[wrong].say : null;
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

const feetText = (inches: number) => `${Math.floor(inches / 12)} ft${inches % 12 ? ` ${Number((inches % 12).toFixed(1))} in` : ""}`;

/** "13 ft 6 in high, 8 ft 6 in wide, 72 ft long, 80,000 lbs, 5 axles" */
export const sizeText = (s: TruckSize) =>
  `${feetText(s.heightIn)} high, ${feetText(s.widthIn)} wide, ${s.lengthFt} ft long, ${s.weightLbs.toLocaleString("en-US")} lbs, ${s.axles} axles`;

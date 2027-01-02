export interface RouteInfo {
  distanceMiles: number;
  polyline: string;
  driveHours: number;
  driveHoursFormatted: string;
  origin?: { lat?: number; lon?: number };
  destination?: { lat?: number; lon?: number };
  vehicle: "truck" | "car";
  places?: string[];
  /** The countries the trip goes through, such as "US". A trip that starts and ends in the United States is not checked for others. */
  countries?: string[];
  /** The trip starts and ends in Canada. */
  insideCanada?: boolean;
  /** Miles on toll roads. Missing when the map service did not say. */
  tollMiles?: number;
  mapPass?: string;
  compliance: { requiredBreaks: number; hosWarningMessage: string };
}

export interface WeatherPoint {
  tempF: number | null;
  condition: string;
  windMph: number | null;
  alert?: string | null;
  days?: Forecast[];
  /** Hours from UTC, for places in other time zones. */
  utcHours?: number;
}
/** One day's forecast. The first one is today. */
export interface Forecast { date: string; condition: string; icy: boolean; highF: number; lowF: number; gustMph: number | null }

export interface Weather { pickup: WeatherPoint | null; delivery: WeatherPoint | null }
export interface Stop { name: string; address: string; mapUrl: string; mile: number; lat?: number; lon?: number; /** False when it is only used to choose where to stop. */ main?: boolean; truckStop?: boolean }
/** Each kind is missing until it is needed, and null when it could not be checked. */
export interface Stops { fuelStops?: Stop[] | null; restStops?: Stop[] | null; foodStops?: Stop[] | null }
export interface Traffic { currentSpeed: number; freeFlowSpeed: number; roadClosure: boolean }

export interface LiveData {
  route: RouteInfo;
  weather: Weather | null;
  stops: Stops;
  traffic: Traffic | null;
}

/** The AI only puts points that loadPoints.ts worked out into plain words. It adds nothing of its own. */
export function buildAdvicePrompt(equipment: string, points: string[], country: string): string {
  return `Tell a truck driver in ${country} what to do for one trip. Truck: ${equipment}.

These points are correct:
${points.map((p) => `- ${p}`).join("\n")}

Write them as one short message to the driver, most important first.
- Use only these points. Do not add any other advice, reason or fact.
- Keep every number, unit, place and day exactly as written.
- Use short, simple sentences. Speak to the driver as "you".
- Do not start with a greeting and do not end with a general remark.

Return only this JSON object: {"tips": "your message"}`;
}

// Subjects the AI may bring up only when one of the points does.
const SUBJECTS = ["temperature", "cool", "heat", "freez", "tire", "brak", "scale", "axle", "tarp", "strap", "chain", "secur", "shift", "seal", "ice", "icy", "snow", "rain", "storm", "wind", "gust", "fuel", "park", "traffic", "speed", "weather", "height", "light", "rest", "monitor", "permit", "fine", "insur"];
const subjectsIn = (text: string) => SUBJECTS.filter((s) => new RegExp(`\\b${s}`, "i").test(text));
const numbersIn = (text: string) => text.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(\.\d+)?/g) ?? [];

/** Returns the AI's text, or null when it left out a number or said something the points do not. */
export function readAdvice(json: string, points: string[]): string | null {
  const tips = JSON.parse(json)?.tips;
  const source = points.join(" ");
  if (typeof tips !== "string" || !tips.trim() || tips.length > source.length * 1.3) return null;
  const said = new Set(numbersIn(tips)), given = new Set(numbersIn(source));
  const sameNumbers = said.size === given.size && [...said].every((n) => given.has(n));
  const known = subjectsIn(source);
  return sameNumbers && subjectsIn(tips).every((s) => known.includes(s)) ? tips.trim() : null;
}

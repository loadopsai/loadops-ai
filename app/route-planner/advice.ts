export interface RouteInfo {
  distanceMiles: number;
  polyline: string;
  driveHours: number;
  driveHoursFormatted: string;
  origin?: { lat?: number; lon?: number };
  compliance: { requiredBreaks: number; hosWarningMessage: string };
}

export interface WeatherPoint {
  location: string;
  tempF: number | null;
  condition: string;
  windMph: number | null;
  alert?: string | null;
  days?: Forecast[];
}
/** One day's forecast. The first one is today. */
export interface Forecast { date: string; condition: string; icy: boolean; highF: number; lowF: number; gustMph: number | null }

export interface Weather { pickup: WeatherPoint | null; delivery: WeatherPoint | null }
export interface Stop { name: string; address: string; mapUrl: string; mile: number }
/** null means that kind of stop could not be checked. */
export interface Stops { fuelStops: Stop[] | null; restStops: Stop[] | null; foodStops: Stop[] | null }
export interface Traffic { currentSpeed: number; freeFlowSpeed: number; roadClosure: boolean }

export interface LiveData {
  route: RouteInfo;
  weather: Weather | null;
  stops: Stops | null;
  traffic: Traffic | null;
}

interface AdviceTrip { pickup: string; delivery: string; equipment: string; weight: string }

/** Only what the AI needs to talk about the truck, the load and the weather. The plan itself is worked out in tripPlan.ts. */
export function buildAdvicePrompt(trip: AdviceTrip, distanceMiles: number, nights: number, forecast: string): string {
  return `You are an experienced US truck driver helping another driver get ready for one trip.

Trip: ${trip.pickup} to ${trip.delivery}, ${distanceMiles} miles, ${nights ? `${nights} night${nights > 1 ? "s" : ""} on the road` : "one day"}.
Truck: ${trip.equipment}. Load weight: ${trip.weight ? `${trip.weight} lbs` : "not given"}.
Forecast: ${forecast || "not known"}

Say what matters most for THIS truck type, THIS weight and THIS forecast, and what to do about it before leaving or on the way. For example: checking axle weights, tying down or covering the load, trailer temperature, wind on a light trailer, or ice.

Rules:
- Two or three short, simple sentences. Each one says something to do.
- Every sentence must be about the truck, the load or the forecast above. If the weather is fine, do not talk about it.
- Do not write general advice such as "drive safely", "watch the weather", "leave early", "keep a steady speed" or "plan your stops".
- Do not mention prices, profit, traffic, parking, road names or place names. You do not know them.
- Do not use any number that is not written above.

Return only this JSON object: {"tips": "your two or three sentences"}`;
}

/** Returns the AI's text, or null when it is unusable or has a number we did not give it. */
export function readAdvice(json: string, prompt: string): string | null {
  const tips = JSON.parse(json)?.tips;
  if (typeof tips !== "string" || !tips.trim() || tips.length > 600) return null;
  const numbers = (text: string) => (text.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(\.\d+)?/g) ?? []);
  const given = new Set(numbers(prompt));
  return numbers(tips).every((n) => given.has(n)) ? tips.trim() : null;
}

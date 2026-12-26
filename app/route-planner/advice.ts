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
}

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

export interface Advice {
  recommendation: string;
  best_depart_time: string;
  fuel_tip: string;
  backhaul: string;
}

const describe = (label: string, w: WeatherPoint | null | undefined) =>
  w ? `${label} weather: ${w.condition}, ${w.tempF}°F, wind ${w.windMph} mph${w.alert ? `, ALERT: ${w.alert}` : ""}` : `${label} weather: unknown`;

export function buildAdvicePrompt(
  trip: { pickup: string; delivery: string; equipment: string; weight: string; rate: string },
  { route, weather, traffic }: LiveData,
): string {
  return `You advise US truck drivers. Use short, simple sentences. Never state a statistic, price or fact that is not given below. If you are unsure, say so.

Trip: ${trip.pickup} to ${trip.delivery}
Truck: ${trip.equipment}. Load weight: ${trip.weight ? `${trip.weight} lbs` : "unknown"}. Load pays: $${trip.rate}.
Distance: ${route.distanceMiles} miles. Drive time by car: ${route.driveHours} hours. 30-minute breaks: ${route.compliance.requiredBreaks}.
${describe("Pickup", weather?.pickup)}
${describe("Delivery", weather?.delivery)}
${traffic ? `Traffic at pickup: ${traffic.roadClosure ? "road closed" : `${Math.round((traffic.currentSpeed / (traffic.freeFlowSpeed || 1)) * 100)}% of normal speed`}` : "Traffic at pickup: unknown"}

Return only this JSON object, every value one or two sentences:
{
  "recommendation": "the most useful thing to do or watch for on this trip",
  "best_depart_time": "when to leave, and why",
  "fuel_tip": "one way to save fuel on this trip",
  "backhaul": "how likely a load back is from the delivery area in general, and what to try"
}`;
}

import type { Drive } from "@/app/compare-maps/trips";

export interface TomTomStop { name: string; mile: number }
/** null means that part could not be checked. */
export interface TomTomSide {
  car: Drive | null;
  truck: Drive | null;
  truckStops: TomTomStop[] | null;
  fuel: TomTomStop[] | null;
  rest: TomTomStop[] | null;
  searches: number;
  problems: string[];
}

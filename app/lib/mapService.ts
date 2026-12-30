/**
 * Where routes, stops and the planner map come from. To go back to Google, set
 * NEXT_PUBLIC_MAP_SERVICE to google and deploy again. Each deployment needs the key of
 * the service it uses: TOMTOM_API_KEY or GOOGLE_MAPS_API_KEY.
 */
export const MAP_SERVICE = process.env.NEXT_PUBLIC_MAP_SERVICE === "google" ? "google" : "tomtom";

/** The kind of vehicle a route is planned for. */
export type Vehicle = "semi" | "hotshot" | "box" | "car";

export function vehicleFor(truckType: string | undefined): Vehicle {
  if (truckType === "Sprinter/Cargo Van") return "car";
  if (truckType === "Box Truck") return "box";
  if (truckType === "HotShot") return "hotshot";
  return "semi";
}

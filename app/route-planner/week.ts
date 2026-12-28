import { loadProfit, type SavedLoad } from "./savedLoads";

// Days are kept as text such as "2026-03-09", in the person's own time zone.

const DAY_MS = 24 * 60 * 60 * 1000;

export function today(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
export const addDays = (day: string, days: number) => new Date(toDate(day).getTime() + days * DAY_MS).toISOString().slice(0, 10);
/** Weeks start on Monday. */
export const weekStart = (day: string) => addDays(day, -((toDate(day).getUTCDay() + 6) % 7));
export const dayText = (day: string) => toDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export interface Totals { loads: number; miles: number; emptyMiles: number; paid: number; costs: number; profit: number }

export function addUp(loads: SavedLoad[]): Totals {
  return loads.reduce((sum, load) => {
    const { totalMiles, totalCost, profit } = loadProfit(load);
    return {
      loads: sum.loads + 1, miles: sum.miles + totalMiles, emptyMiles: sum.emptyMiles + load.empty_miles,
      paid: sum.paid + Math.round(load.rate), costs: sum.costs + totalCost, profit: sum.profit + profit,
    };
  }, { loads: 0, miles: 0, emptyMiles: 0, paid: 0, costs: 0, profit: 0 });
}

export interface TruckWeek { id: string; name: string; now: Totals; before: Totals }

/** One line for each truck, best first. Trucks with no loads this week are included, so an idle truck is easy to see. */
export function byTruck(trucks: { id: string; name: string }[], now: SavedLoad[], before: SavedLoad[]): TruckWeek[] {
  const names = new Map([...before, ...now].map((load) => [load.truck_id, load.truck_name]));
  for (const truck of trucks) names.set(truck.id, truck.name);
  return [...names].map(([id, name]) => ({
    id, name: name || "Truck",
    now: addUp(now.filter((load) => load.truck_id === id)),
    before: addUp(before.filter((load) => load.truck_id === id)),
  })).sort((a, b) => Number(b.now.loads > 0) - Number(a.now.loads > 0) || b.now.profit - a.now.profit);
}

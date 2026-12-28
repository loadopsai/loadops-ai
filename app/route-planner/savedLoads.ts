import { calcProfit, type TripProfit } from "@/app/lib/profit";
import { supabase } from "@/app/lib/supabase";

// Saved loads live in the saved_loads table. Its rules in the database let each
// person see and change only their own. See supabase/planner-tables.sql.

export interface NewLoad {
  /** The day they took the load, or null while they are still deciding. */
  taken_on: string | null;
  pickup: string;
  delivery: string;
  truck_id: string;
  truck_name: string;
  truck_type: string;
  rate: number;
  loaded_miles: number;
  empty_miles: number;
  tolls: number;
  mpg: number;
  fuel_price: number;
  other_per_mile: number;
}
export interface SavedLoad extends NewLoad { id: string; created_at: string }

const COLUMNS = "id, created_at, taken_on, pickup, delivery, truck_id, truck_name, truck_type, rate, loaded_miles, empty_miles, tolls, mpg, fuel_price, other_per_mile";
export const LOADS_SHOWN = 300;

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function newestLoads(): Promise<SavedLoad[]> {
  const { data, error } = await supabase.from("saved_loads").select(COLUMNS).order("created_at", { ascending: false }).limit(LOADS_SHOWN);
  check(error);
  return data as SavedLoad[];
}

/** Loads taken from the first day up to, but not on, the last. */
export async function takenLoads(from: string, before: string): Promise<SavedLoad[]> {
  const { data, error } = await supabase.from("saved_loads").select(COLUMNS).gte("taken_on", from).lt("taken_on", before);
  check(error);
  return data as SavedLoad[];
}

export async function saveLoad(load: NewLoad) {
  check((await supabase.from("saved_loads").insert(load)).error);
}

export async function changeLoad(id: string, changes: Partial<NewLoad>) {
  check((await supabase.from("saved_loads").update(changes).eq("id", id)).error);
}

export async function deleteLoad(id: string) {
  check((await supabase.from("saved_loads").delete().eq("id", id)).error);
}

export function loadProfit(load: NewLoad): TripProfit {
  // The database only accepts loads with miles per gallon, so this fails only for a load with no miles.
  return calcProfit({
    rate: load.rate, loadedMiles: load.loaded_miles, emptyMiles: load.empty_miles, tolls: load.tolls,
    mpg: load.mpg, fuelPrice: load.fuel_price, otherPerMile: load.other_per_mile,
  }) ?? { totalMiles: 0, fuel: 0, tolls: load.tolls, other: 0, totalCost: load.tolls, profit: load.rate - load.tolls, profitPerMile: 0 };
}

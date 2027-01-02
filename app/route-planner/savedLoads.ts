import type { Country } from "@/app/lib/countries";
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
  /** Missing for loads in the United States. Money is in that country's currency. Miles, gallons and prices for each are the same units everywhere. */
  country?: string;
}
export interface SavedLoad extends NewLoad { id: string; created_at: string }

// Every column, because the country column is missing until the newest planner-tables.sql has been run.
const COLUMNS = "*";
export const LOADS_SHOWN = 300;

/** Dollars of two countries cannot be compared or added up, so each country shows its own loads. */
export const inCountry = (loads: SavedLoad[], country: Country) => loads.filter((load) => (load.country ?? "US") === country.code);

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

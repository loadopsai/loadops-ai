import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { SIZE_FIELDS, type SizeText } from "./truckSize";

export const TRUCK_TYPES = ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Box Truck", "Sprinter/Cargo Van", "HotShot", "Tanker", "Power Only"];
export const MAX_TRUCKS = 5;

export interface Truck { id: string; name: string; type: string; mpg: string; otherPerMile: string; /** Only what the driver typed. */ size?: SizeText }
/** What we save for each person: their trucks and the fuel price they pay. */
export interface Garage { fuelPrice: string; trucks: Truck[] }

const OLD_KEY = "loadops-truck";
const text = (value: unknown, fallback: string) => (typeof value === "string" ? value.slice(0, 40) : fallback);

function readTypedSize(saved: SizeText | undefined): SizeText {
  return Object.fromEntries(SIZE_FIELDS.flatMap((key) => (text(saved?.[key], "") ? [[key, text(saved?.[key], "")]] : [])));
}

/** Fills the gaps with starting numbers, which drivers replace with their own. */
export function makeTruck(number: number, from: Partial<Truck> = {}): Truck {
  return {
    id: text(from.id, "") || crypto.randomUUID().slice(0, 8),
    name: text(from.name, `Truck ${number}`),
    type: TRUCK_TYPES.includes(from.type ?? "") ? from.type! : TRUCK_TYPES[0],
    mpg: text(from.mpg, "6.5"),
    otherPerMile: text(from.otherPerMile, "0.95"),
    size: readTypedSize(from.size),
  };
}

/** Reads the trucks saved in the account. Before that existed, one truck was kept in the browser. */
export function readGarage(user: User): Garage {
  let saved = user.user_metadata?.garage;
  if (!saved) {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
      if (old) saved = { fuelPrice: old.fuelPrice, trucks: [old] };
    } catch { /* nothing usable was saved */ }
  }
  const trucks: Partial<Truck>[] = Array.isArray(saved?.trucks) && saved.trucks.length ? saved.trucks.slice(0, MAX_TRUCKS) : [{}];
  return { fuelPrice: text(saved?.fuelPrice, "3.75"), trucks: trucks.map((t, i) => makeTruck(i + 1, t ?? {})) };
}

/** Saves to the person's own account. Supabase lets people change only their own. */
export async function saveGarage(garage: Garage) {
  const { error } = await supabase.auth.updateUser({ data: { garage } });
  if (error) throw error;
  try { localStorage.removeItem(OLD_KEY); } catch { /* storage is off */ }
}

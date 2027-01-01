import type { User } from "@supabase/supabase-js";
import { mpgAsTyped, typedMpg, typedPerGallon, typedPerMile, US, type Country } from "./countries";
import { supabase } from "./supabase";
import { moveSize, SIZE_FIELDS, type SizeText } from "./truckSize";

export const TRUCK_TYPES = ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Box Truck", "Sprinter/Cargo Van", "HotShot", "Tanker", "Power Only"];
export const MAX_TRUCKS = 5;

/** `mpg` and `otherPerMile` are litres per 100 km and a cost per km in a metric country. */
export interface Truck { id: string; name: string; type: string; mpg: string; otherPerMile: string; /** Only what the driver typed. */ size?: SizeText }
/** What we save for each person: their trucks and the fuel price they pay, in the units of their country. */
export interface Garage { fuelPrice: string; trucks: Truck[] }

const OLD_KEY = "loadops-truck";
const text = (value: unknown, fallback: string) => (typeof value === "string" ? value.slice(0, 40) : fallback);

function readTypedSize(saved: SizeText | undefined): SizeText {
  return Object.fromEntries(SIZE_FIELDS.flatMap((key) => (text(saved?.[key], "") ? [[key, text(saved?.[key], "")]] : [])));
}

/** Fills the gaps with starting numbers, which drivers replace with their own. */
export function makeTruck(number: number, from: Partial<Truck> = {}, country: Country = US): Truck {
  return {
    id: text(from.id, "") || crypto.randomUUID().slice(0, 8),
    name: text(from.name, `Truck ${number}`),
    type: TRUCK_TYPES.includes(from.type ?? "") ? from.type! : TRUCK_TYPES[0],
    mpg: text(from.mpg, country.start.fuelUse),
    otherPerMile: text(from.otherPerMile, country.start.otherCosts),
    size: readTypedSize(from.size),
  };
}

/** Each country keeps its own trucks, so switching there and back changes no number. */
const garageKey = (country: Country) => (country.code === "US" ? "garage" : `garage_${country.code}`);

function readSaved(saved: Partial<Garage> | undefined, country: Country): Garage {
  const trucks: Partial<Truck>[] = Array.isArray(saved?.trucks) && saved.trucks.length ? saved.trucks.slice(0, MAX_TRUCKS) : [{}];
  return { fuelPrice: text(saved?.fuelPrice, country.start.fuelPrice), trucks: trucks.map((t, i) => makeTruck(i + 1, t ?? {}, country)) };
}

/**
 * The same trucks in another country's units. Prices are not changed from one currency to
 * another, because rates move, so the money starts at that country's usual numbers.
 */
export function moveGarage(garage: Garage, from: Country, to: Country): Garage {
  return {
    fuelPrice: to.start.fuelPrice,
    trucks: garage.trucks.map((t) => ({ ...t, mpg: mpgAsTyped(to, typedMpg(from, t.mpg)) || to.start.fuelUse, otherPerMile: to.start.otherCosts, size: moveSize(t.size ?? {}, t.type, from, to) })),
  };
}

/** Reads the trucks saved in the account. Before that existed, one truck was kept in the browser. */
export function readGarage(user: User, country: Country = US): Garage {
  let saved = user.user_metadata?.[garageKey(country)];
  if (!saved && country.code !== "US") return moveGarage(readGarage(user), US, country);
  if (!saved) {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
      if (old) saved = { fuelPrice: old.fuelPrice, trucks: [old] };
    } catch { /* nothing usable was saved */ }
  }
  return readSaved(saved, country);
}

async function saveToAccount(data: object) {
  const { error } = await supabase.auth.updateUser({ data });
  if (error) throw error;
}

/** Saves to the person's own account. Supabase lets people change only their own. */
export async function saveGarage(garage: Garage, country: Country = US) {
  await saveToAccount({ [garageKey(country)]: garage });
  try { localStorage.removeItem(OLD_KEY); } catch { /* storage is off */ }
}

export const saveCountry = (country: Country) => saveToAccount({ country: country.code });

/** A truck's numbers in the units that trips are worked out in. */
export const truckCosts = (country: Country, garage: Garage, truck: Truck) => ({
  mpg: typedMpg(country, truck.mpg), fuelPrice: typedPerGallon(country, garage.fuelPrice), otherPerMile: typedPerMile(country, truck.otherPerMile),
});

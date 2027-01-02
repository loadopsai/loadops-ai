import { distanceText, speedText, tempRange, tempText, US, weightText, type Country } from "@/app/lib/countries";
import type { Forecast } from "./advice";

// Works out what matters for this truck, this weight and this forecast. A point is
// only made when the trip's own numbers call for it, so some trips have none.

const SEMI_TYPES = ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Tanker", "Power Only"];
const OPEN_TYPES = ["Flatbed", "Step Deck", "HotShot"];
const TALL_BOX_TYPES = ["Dry Van", "Reefer", "Box Truck", "Sprinter/Cargo Van"];
const UNHEATED_TYPES = ["Dry Van", "Box Truck", "Sprinter/Cargo Van"];

// About what a tractor and an empty trailer weigh together.
const EMPTY_SEMI_LBS = 35_000;
// The most that common rental trucks of these sizes are made to carry.
const BOX_TRUCK_LBS = 10_000;
const VAN_LBS = 3_500;
// A pickup and trailer weigh around 15,000 lbs, and 26,001 lbs together usually needs a CDL.
const HOTSHOT_CDL_LOAD_LBS = 11_000;
const LIGHT_SEMI_LBS = 15_000;
const MAX_POINTS = 3;

export interface LoadDay { place: string; forecast: Forecast | null }

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

function weightPoint(type: string, weight: number, country: Country, acrossBorder: boolean): string | null {
  const lbs = (n: number) => weightText(country, n);
  if (!weight) return null;
  if (type === "Box Truck") {
    if (weight > BOX_TRUCK_LBS) return `${lbs(weight)} is more than many 26-foot box trucks can carry, which is about ${lbs(BOX_TRUCK_LBS)}. Compare it with the limit on your door sticker before you say yes.`;
    if (weight >= BOX_TRUCK_LBS * 0.8) return `${lbs(weight)} is ${weight >= BOX_TRUCK_LBS * 0.95 ? "about the most that many 26-foot box trucks can carry" : `close to the ${lbs(BOX_TRUCK_LBS)} that many 26-foot box trucks can carry`}. Compare it with the limit on your door sticker before you load.`;
    return null;
  }
  if (type === "Sprinter/Cargo Van") {
    return weight >= VAN_LBS * 0.8 ? `Many cargo vans carry only about ${lbs(VAN_LBS)}, and this load is ${lbs(weight)}. Compare it with the limit on your door sticker before you say yes.` : null;
  }
  if (type === "HotShot") {
    if (country.code !== "US") return null;
    return weight >= HOTSHOT_CDL_LOAD_LBS ? `With ${lbs(weight)} on board, your truck, trailer and load may pass 26,000 lbs together. Above that you usually need a CDL, so check the total.` : null;
  }
  if (!SEMI_TYPES.includes(type)) return null;
  const total = EMPTY_SEMI_LBS + weight, room = Math.min(country.semiLimitLbs, acrossBorder ? US.semiLimitLbs : Infinity) - total;
  const limit = country.code === "US" ? `${lbs(total + room)} legal limit` : `usual limit of ${lbs(total + room)} for five axles`;
  const limitIs = country.code === "US" ? `The legal limit is ${lbs(total + room)}` : `The usual limit for five axles is ${lbs(total + room)}`;
  if (room < 0) return `A usual truck and trailer weigh about ${lbs(EMPTY_SEMI_LBS)} empty, so ${lbs(weight)} would put you over the ${limit}. Check your own empty weight before you take it.`;
  if (room <= 7_000) return `If your truck and trailer weigh about ${lbs(EMPTY_SEMI_LBS)} empty, you would weigh about ${lbs(total)} loaded. ${limitIs}, so go to a scale right after loading.`;
  return null;
}

function strapPoint(type: string, weight: number, country: Country): string | null {
  if (!OPEN_TYPES.includes(type) || !weight) return null;
  // The same half in both countries: https://www.ecfr.gov/current/title-49/section-393.106 and 392.9,
  // and National Safety Code Standard 10 in Canada, where the first check is within 80 km.
  return `Your straps and chains must be rated for at least ${weightText(country, weight / 2)} in total, half the weight of the load. Check them again within the first ${distanceText(country, 50)}.`;
}

function windPoint(type: string, weight: number, days: LoadDay[], country: Country): string | null {
  const windy = days.filter((d) => d.forecast?.gustMph != null).sort((a, b) => b.forecast!.gustMph! - a.forecast!.gustMph!)[0];
  const gust = windy?.forecast?.gustMph ?? 0;
  const lightSemi = SEMI_TYPES.includes(type) && type !== "Tanker" && weight > 0 && weight <= LIGHT_SEMI_LBS;
  const when = windy?.forecast && `Wind gusts may reach ${speedText(country, gust)} in ${windy.place} on ${weekday(windy.forecast.date)}.`;
  if (lightSemi && gust >= 25) return `${when} With only ${weightText(country, weight)} inside, the trailer is easy to push, so slow down on bridges and open road.`;
  if (TALL_BOX_TYPES.includes(type) && gust >= 35) return `${when} A tall box catches that wind, so slow down on bridges and open road.`;
  return null;
}

function temperaturePoint(type: string, days: LoadDay[], tripHours: number, country: Country): string | null {
  const known = days.filter((d) => d.forecast);
  if (!known.length) return null;
  const coldest = known.reduce((a, b) => (b.forecast!.lowF < a.forecast!.lowF ? b : a));
  const low = coldest.forecast!.lowF, high = Math.max(...known.map((d) => d.forecast!.highF));
  if (type === "Reefer") {
    return `The cooling unit has to run for about ${Math.round(tripHours)} hours, with ${tempRange(country, low, high)} outside. Fill its tank before pickup, and set the temperature written on the load papers.`;
  }
  if (low <= 32 && UNHEATED_TYPES.includes(type)) {
    return `It may drop to ${tempText(country, low)} in ${coldest.place} on ${weekday(coldest.forecast!.date)}, and most cargo boxes have no heat. Ask the shipper if the load can freeze.`;
  }
  return null;
}

function wetPoint(type: string, days: LoadDay[]): string | null {
  if (!OPEN_TYPES.includes(type)) return null;
  const wet = days.find((d) => d.forecast && ["Rain", "Drizzle", "Snow", "Thunderstorm"].includes(d.forecast.condition));
  return wet ? `${wet.forecast!.condition} is forecast in ${wet.place} on ${weekday(wet.forecast!.date)}. Ask if the load must stay dry, and bring tarps if it does.` : null;
}

function tankerPoint(type: string, weight: number, country: Country): string | null {
  return type === "Tanker" && weight >= 5_000 && weight < 38_000
    ? `${weightText(country, weight)} is a part load, so the liquid can move inside the tank. Brake early and take ramps slowly.` : null;
}

/** The most important points first. `acrossBorder` is for a trip that also uses US roads. */
export function loadPoints(type: string, weight: number, days: LoadDay[], tripHours: number, country: Country, acrossBorder = false): string[] {
  return [
    weightPoint(type, weight, country, acrossBorder), strapPoint(type, weight, country), tankerPoint(type, weight, country),
    windPoint(type, weight, days, country), temperaturePoint(type, days, tripHours, country), wetPoint(type, days),
  ].filter((p) => p !== null).slice(0, MAX_POINTS);
}

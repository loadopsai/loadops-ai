// Weather from the National Weather Service. It is free for any use, needs no key and covers
// the United States. https://www.weather.gov/documentation/services-web-api

const HOST = "https://api.weather.gov";
// The service asks every app to say who it is.
const HEADERS = { "User-Agent": "LoadOps AI (https://www.loadopsai.co)", Accept: "application/geo+json" };
const WAIT_MS = 6_000;
const KM_PER_MILE = 1.609344;
/** Below this chance, rain or snow is not worth planning a trip around. */
const LIKELY = 30;
/** A day with fewer hours than this would show a wrong high and low. Today is always kept. */
const FULL_DAY_HOURS = 18;
const DAY_MS = 86_400_000;

export interface ForecastDay { date: string; condition: string; icy: boolean; highF: number; lowF: number; gustMph: number | null }
export interface SpotWeather { tempF: number; condition: string; windMph: number | null; alert: string | null; days: ForecastDay[]; utcHours: number }

interface Hour {
  startTime: string;
  temperature: number;
  temperatureUnit?: string;
  windSpeed?: string;
  shortForecast?: string;
  probabilityOfPrecipitation?: { value?: number | null };
}
interface Gusts { values?: { validTime: string; value: number | null }[] }

/** The service sometimes fails once and then works, so it is asked twice. null when it does not cover the place. */
async function ask<T>(address: string): Promise<T | null> {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(address, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`The weather service answered ${res.status}`);
      return (await res.json()).properties ?? null;
    } catch (err) {
      if (tries === 2) throw err;
    }
  }
}

const WET: [RegExp, string][] = [[/snow|blizzard|flurr|sleet|wintry|ice pellets/i, "Snow"], [/thunder/i, "Thunderstorm"], [/rain|shower/i, "Rain"], [/drizzle/i, "Drizzle"]];
const DRY: [RegExp, string][] = [[/fog/i, "Fog"], [/smoke|haze/i, "Haze"], [/dust|sand/i, "Dust"], [/cloud|overcast|partly sunny/i, "Clouds"], [/sunny|clear|fair/i, "Clear"]];
export const ICY = /freezing (rain|drizzle|spray)|\bice\b|sleet|wintry/i;
const find = (list: [RegExp, string][], words: string) => list.find(([test]) => test.test(words))?.[1];

/** The rain or snow in this hour, or nothing when it is unlikely. */
function wetIn(hour: Hour): string | undefined {
  return (hour.probabilityOfPrecipitation?.value ?? 100) >= LIKELY ? find(WET, hour.shortForecast ?? "") : undefined;
}
export const wetWord = (words: string) => find(WET, words);
export const skyWord = (words: string) => find(DRY, words);
const skyIn = (hour: Hour) => find(DRY, hour.shortForecast ?? "");
/** "Slight Chance Light Rain" as "Slight chance light rain". */
export const inWords = (text = "Clear") => text.slice(0, 1) + text.slice(1).toLowerCase();
const toF = (hour: Hour) => (hour.temperatureUnit === "C" ? hour.temperature * 1.8 + 32 : hour.temperature);

const mostCommon = (list: string[]) => [...new Set(list)].sort((a, b) => list.filter((x) => x === b).length - list.filter((x) => x === a).length)[0];

/** "2026-12-31T06:00:00+00:00/PT3H" as the local days it touches. */
function daysOf(validTime: string, utcHours: number): string[] {
  const [start, length = ""] = validTime.split("/");
  const [, days = 0, hours = 0] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(length) ?? [];
  const from = Date.parse(start) + utcHours * 3_600_000, until = from + Number(days) * DAY_MS + Number(hours) * 3_600_000 - 1;
  const found = new Set<string>();
  for (let at = from; at < until; at += DAY_MS / 24) found.add(new Date(at).toISOString().slice(0, 10));
  return [...found];
}

function readDays(hours: Hour[], gusts: Gusts | undefined, utcHours: number): ForecastDay[] {
  const strongest = new Map<string, number>();
  for (const { validTime, value } of gusts?.values ?? []) {
    if (value != null) for (const day of daysOf(validTime, utcHours)) strongest.set(day, Math.max(strongest.get(day) ?? 0, value));
  }
  const dates = [...new Set(hours.map((h) => h.startTime.slice(0, 10)))];
  return dates.flatMap((date, i) => {
    const day = hours.filter((h) => h.startTime.startsWith(date));
    if (i > 0 && day.length < FULL_DAY_HOURS) return [];
    const wet = day.map(wetIn), temps = day.map(toF), gust = strongest.get(date);
    return [{
      date,
      condition: WET.find(([, name]) => wet.includes(name))?.[1] ?? mostCommon(day.flatMap((h) => skyIn(h) ?? [])) ?? "Clear",
      icy: day.some((h) => wetIn(h) && ICY.test(h.shortForecast ?? "")),
      highF: Math.round(Math.max(...temps)), lowF: Math.round(Math.min(...temps)),
      gustMph: gust === undefined ? null : Math.round(gust / KM_PER_MILE),
    }];
  });
}

/** Official warnings in force at this spot that matter on the road. */
async function warningsAt(spot: string): Promise<string | null> {
  const res = await fetch(`${HOST}/alerts/active?point=${spot}`, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`The weather service answered ${res.status}`);
  const found: { properties?: { event?: string; severity?: string } }[] = (await res.json()).features ?? [];
  const names = new Set(found.flatMap(({ properties: p }) =>
    p?.event && ["Extreme", "Severe", "Moderate"].includes(p.severity ?? "") && !/rip current|surf|beach|marine|craft|gale|seas/i.test(p.event) ? [p.event] : []));
  return names.size ? `In force now: ${[...names].slice(0, 3).join(", ")}.` : null;
}

/** null when the place is outside the area the service covers. */
export async function weatherAt(lat: number, lon: number): Promise<SpotWeather | null> {
  // The service refuses more than four decimals, and zeros at the end.
  const spot = [lat, lon].map((n) => Number(n.toFixed(4))).join(",");
  const point = await ask<{ forecastHourly?: string; forecastGridData?: string }>(`${HOST}/points/${spot}`);
  const { forecastHourly, forecastGridData } = point ?? {};
  if (!forecastHourly?.startsWith(`${HOST}/`)) return null;

  const missing = (what: string) => (err: unknown) => { console.warn(`${what} could not be checked:`, err instanceof Error ? err.message : err); return null; };
  const [hourly, grid, alert] = await Promise.all([
    ask<{ periods?: Hour[] }>(forecastHourly),
    forecastGridData?.startsWith(`${HOST}/`) ? ask<{ windGust?: Gusts }>(forecastGridData).catch(missing("Wind gusts")) : null,
    warningsAt(spot).catch(missing("Weather warnings")),
  ]);
  const hours = (hourly?.periods ?? []).filter((h) => typeof h.temperature === "number" && typeof h.startTime === "string");
  const now = hours[0];
  if (!now) return null;

  const [, sign, h, m] = /([+-])(\d\d):(\d\d)$/.exec(now.startTime) ?? [null, "+", "0", "0"];
  const utcHours = (sign === "-" ? -1 : 1) * (Number(h) + Number(m) / 60);
  const speeds = now.windSpeed?.match(/\d+/g)?.map(Number);
  return {
    tempF: Math.round(toF(now)), condition: wetIn(now) ?? skyIn(now) ?? inWords(now.shortForecast), windMph: speeds ? Math.max(...speeds) : null,
    alert, days: readDays(hours, grid?.windGust, utcHours), utcHours,
  };
}

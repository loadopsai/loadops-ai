import { ICY, inWords, skyWord, wetWord, type ForecastDay, type SpotWeather } from "./weather";

// Weather for Canada from Environment and Climate Change Canada. It is free for business use and
// needs no key. Its licence asks for a credit, which
// is on the Weather tab and in the Terms, and for warnings to keep their own names.
// https://eccc-msc.github.io/open-data/licence/readme_en

const HOST = "https://api.weather.gc.ca/collections";
const HEADERS = { "User-Agent": "LoadOps AI (https://www.loadopsai.co)", Accept: "application/geo+json" };
const WAIT_MS = 6_000;
const HOUR_MS = 3_600_000, DAY_MS = 24 * HOUR_MS;
const KM_PER_MILE = 1.609344;
/** Some towns are left in the list with an old forecast, so those are passed over. */
const OLD_FORECAST_MS = DAY_MS;
const OLD_READING_MS = 3 * HOUR_MS;
/** How far around the spot to look for a town with a forecast, in degrees. The north has few. */
const LOOK_AROUND = [0.3, 1, 2.5];
const MOST_TOWNS = 40;

interface In<T> { en?: T }
interface Period { period?: { value?: In<string> }; abbreviatedForecast?: { textSummary?: In<string> }; textSummary?: In<string>; temperatures?: { temperature?: { value?: In<number> }[] }; winds?: { periods?: { gust?: { value?: In<number> } }[] } }
interface Town {
  geometry?: { coordinates?: number[] };
  properties?: {
    identifier?: string;
    currentConditions?: { timestamp?: In<string>; condition?: In<string>; temperature?: { value?: In<number> }; wind?: { speed?: { value?: In<number | string> } } };
    forecastGroup?: { timestamp?: In<string>; forecasts?: Period[] };
    hourlyForecastGroup?: { hourlyForecasts?: { timestamp?: string; condition?: In<string>; temperature?: { value?: In<number> }; wind?: { speed?: { value?: In<number | string> } } }[] };
  };
}
interface Alert { properties?: { alert_name_en?: string; status_en?: string; expiration_datetime?: string } }

async function ask<T>(collection: string, query: Record<string, string>): Promise<T[]> {
  const address = `${HOST}/${collection}/items?${new URLSearchParams({ f: "json", ...query })}`;
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(address, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) });
      if (!res.ok) throw new Error(`The Canadian weather service answered ${res.status}`);
      return (await res.json()).features ?? [];
    } catch (err) {
      if (tries === 2) throw err;
    }
  }
}

const issuedAt = (town: Town) => Date.parse(town.properties?.forecastGroup?.timestamp?.en ?? "");

/** The closest town with a fresh forecast. */
async function closestTown(lat: number, lon: number): Promise<Town | null> {
  const widen = Math.cos((lat * Math.PI) / 180);
  const away = ({ geometry }: Town) => Math.hypot((geometry?.coordinates?.[1] ?? 99) - lat, ((geometry?.coordinates?.[0] ?? 999) - lon) * widen);
  for (const reach of LOOK_AROUND) {
    const side = reach / widen;
    const towns = await ask<Town>("citypageweather-realtime", { limit: String(MOST_TOWNS), bbox: [lon - side, lat - reach, lon + side, lat + reach].map((n) => n.toFixed(3)).join(",") });
    const fresh = towns.filter((town) => Date.now() - issuedAt(town) < OLD_FORECAST_MS && town.properties?.forecastGroup?.forecasts?.length);
    if (fresh.length) return fresh.reduce((best, town) => (away(town) < away(best) ? town : best));
  }
  return null;
}

/**
 * Hours from UTC. The service gives its times in UTC, so the clock comes from where the town is. Its id
 * starts with the province. In the fall of 2026 the western provinces stopped changing their clocks.
 * Their hours are written here, because a server with an older list of time zones would be an hour off.
 * https://en.wikipedia.org/wiki/Daylight_saving_time_in_Canada
 */
function hoursFromUtc(id: string, lat: number, lon: number, at: Date): number {
  const province = id.split("-")[0];
  const fixed: Record<string, number> = { bc: lon > -117 ? -6 : -7, ab: -6, sk: -6, mb: -5, nt: -6, yt: -7 };
  if (province in fixed) return fixed[province];
  if (province === "on" && lon < -90) return -5;
  const zone = province === "nb" || province === "ns" || province === "pe" ? "America/Halifax"
    : province === "nl" ? (lat > 52 ? "America/Goose_Bay" : "America/St_Johns")
    : province === "nu" ? (lon > -85 ? "America/Iqaluit" : lon > -102 ? "America/Rankin_Inlet" : "America/Cambridge_Bay")
    : "America/Toronto";
  const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(at).find((part) => part.type === "timeZoneName")?.value ?? "";
  const [, sign, hours, minutes] = /([+-])(\d\d):(\d\d)/.exec(name) ?? [null, "+", "0", "0"];
  return (sign === "-" ? -1 : 1) * (Number(hours) + Number(minutes) / 60);
}

const toF = (c: number) => c * 1.8 + 32;
const toMph = (kmh: number) => kmh / KM_PER_MILE;
const isNumber = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The forecast comes as "Friday", "Friday night", "Saturday". This puts them together as days, from today on. */
function readDays(periods: Period[], issued: number, now: number, utcHours: number, tempNow: number): ForecastDay[] {
  const localDay = (at: number) => Math.floor((at + utcHours * HOUR_MS) / DAY_MS);
  const today = localDay(now);
  const named = (period: Period) => period.period?.value?.en ?? "";
  // A forecast made just after midnight can still start with the night before.
  let day = localDay(issued);
  const starts = WEEKDAYS.findIndex((name) => named(periods[0]).startsWith(name));
  const weekday = (n: number) => (n + 4) % 7; // Day 0 was a Thursday.
  if (starts >= 0) day = [day, day - 1, day + 1].find((n) => weekday(n) === starts) ?? day;

  const days = new Map<number, { light: Period[]; night: Period[] }>();
  periods.forEach((period, i) => {
    const night = /night/i.test(named(period));
    if (i > 0 && !night) day++;
    const parts = days.get(day) ?? { light: [], night: [] };
    parts[night ? "night" : "light"].push(period);
    days.set(day, parts);
  });

  const temps = (list: Period[] = []) => list.flatMap((p) => (p.temperatures?.temperature ?? []).flatMap((t) => (isNumber(t.value?.en) ? [t.value.en] : [])));
  const found: ForecastDay[] = [];
  for (let n = today; days.has(n); n++) {
    const { light, night } = days.get(n)!;
    const parts = [...light, ...night];
    const isToday = n === today ? [tempNow] : [];
    const all = [...temps(parts), ...temps(days.get(n - 1)?.night), ...isToday];
    if (!all.length) break;
    const short = parts.map((p) => p.abbreviatedForecast?.textSummary?.en ?? "");
    const gusts = parts.flatMap((p) => (p.winds?.periods ?? []).flatMap((w) => (isNumber(w.gust?.value?.en) ? [w.gust.value.en] : [])));
    const gust = Math.max(0, ...gusts);
    found.push({
      date: new Date(n * DAY_MS).toISOString().slice(0, 10),
      condition: wetWord(short.join(", ")) ?? short.map(skyWord).find(Boolean) ?? "Clear",
      icy: parts.some((p) => ICY.test(`${p.abbreviatedForecast?.textSummary?.en} ${p.textSummary?.en}`)),
      highF: toF(Math.max(...(light.length ? [...temps(light), ...isToday] : all))), lowF: toF(Math.min(...all)),
      gustMph: gust ? toMph(gust) : null,
    });
  }
  return found;
}

/** Official warnings in force at this spot. */
async function warningsAt(lat: number, lon: number): Promise<string | null> {
  const alerts = await ask<Alert>("weather-alerts", { limit: "20", skipGeometry: "true", bbox: [lon, lat, lon, lat].map((n) => n.toFixed(4)).join(",") });
  const names = new Set(alerts.flatMap(({ properties: p }) =>
    p?.alert_name_en && p.status_en !== "ended" && !(Date.parse(p.expiration_datetime ?? "") < Date.now()) ? [inWords(p.alert_name_en)] : []));
  return names.size ? `In force now: ${[...names].slice(0, 3).join(", ")}.` : null;
}

/** null when no town with a forecast is near. */
export async function weatherInCanada(lat: number, lon: number): Promise<SpotWeather | null> {
  const [town, alert] = await Promise.all([
    closestTown(lat, lon),
    warningsAt(lat, lon).catch((err) => { console.warn("Canadian weather warnings could not be checked:", err instanceof Error ? err.message : err); return null; }),
  ]);
  const { identifier = "", currentConditions: seen, forecastGroup, hourlyForecastGroup } = town?.properties ?? {};
  if (!town || !forecastGroup?.forecasts?.length) return null;

  const now = Date.now();
  const [townLon = lon, townLat = lat] = town.geometry?.coordinates ?? [];
  const utcHours = hoursFromUtc(identifier, townLat, townLon, new Date(now));
  const hour = hourlyForecastGroup?.hourlyForecasts?.find((h) => Date.parse(h.timestamp ?? "") > now - HOUR_MS);
  const fresh = now - Date.parse(seen?.timestamp?.en ?? "") < OLD_READING_MS ? seen : undefined;
  const temp = [fresh?.temperature?.value?.en, hour?.temperature?.value?.en].find(isNumber);
  if (temp === undefined) return null;
  const words = fresh?.condition?.en || hour?.condition?.en || "";
  const wind = fresh?.wind?.speed?.value?.en ?? hour?.wind?.speed?.value?.en;
  return {
    tempF: toF(temp), condition: words ? words.split(". ").map(inWords).join(". ") : "Clear", windMph: isNumber(wind) ? toMph(wind) : wind === "calm" ? 0 : null,
    alert, days: readDays(forecastGroup.forecasts, issuedAt(town), now, utcHours, temp), utcHours,
  };
}

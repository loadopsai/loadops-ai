const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky",
  LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island",
  SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};
const CODES = new Map(Object.entries(STATES).flatMap(([code, name]) => [[code.toLowerCase(), code], [name.toLowerCase(), code]]));
const COUNTRY = / (usa|u s a|us|u s|united states|united states of america|america)$/;

/**
 * The state's name when only a state was typed, such as "Missouri, MO" or "TX". Google
 * would then plan to the middle of the state. "Kansas, OK" and "New York, NY" are real cities.
 */
export function onlyState(place: string): string | null {
  const text = place.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(COUNTRY, "");
  // "missouri mo", "mo missouri" and "missouri missouri" name one state twice.
  const twice = Object.entries(STATES).find(([code, name]) => [`${name} ${code}`, `${code} ${name}`, `${name} ${name}`].some((x) => x.toLowerCase() === text));
  const code = CODES.get(text) ?? twice?.[0];
  return code && !text.startsWith("new york") ? STATES[code] : null;
}

/** The state typed after a city: "TX" for "Dallas, TX", "Dallas TX 75201" and "Dallas, Texas". */
export function typedState(place: string): string | null {
  const text = place.toLowerCase().replace(/\b\d{5}(-\d{4})?\b/g, " ").replace(/[^a-z,]+/g, " ").trim().replace(/[ ,]+(usa|us|united states)$/, "").replace(/[ ,]+$/, "");
  const afterComma = text.includes(",") ? CODES.get(text.split(",").pop()!.trim()) : undefined;
  const lastWord = text.split(/[ ,]+/).pop()!;
  return afterComma ?? (text !== lastWord && lastWord.length === 2 ? CODES.get(lastWord) : undefined) ?? null;
}
/** One short code for a state, however a map service writes it. */
export const stateCode = (state: string | undefined) => CODES.get(state?.toLowerCase() ?? "") ?? null;

export const askForCity = (state: string) => `${state} is a whole state. Add a city, so the miles and profit are right.`;

const TOO_BIG = ["administrative_area_level_1", "country"];
/** Google's own answer on what it found, for spellings we do not know, such as "Misouri". */
export const isTooBig = (types: string[] | undefined) => TOO_BIG.some((type) => types?.includes(type));
export const askForSmaller = (place: string) => `We read "${place.trim()}" as a whole state or country. Add a city, so the miles and profit are right.`;

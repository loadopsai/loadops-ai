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
const COUNTRY = /[\s,]+(usa|u\.s\.a\.|us|united states)$/;

/**
 * The state's name when only a state was typed, such as "Missouri, MO" or "TX". Google
 * would then plan to the middle of the state. "Kansas, OK" and "New York, NY" are real cities.
 */
export function onlyState(place: string): string | null {
  const text = place.trim().toLowerCase().replace(COUNTRY, "").replace(/[\s,]+/g, " ").trim();
  // "missouri mo" and "missouri missouri" name one state twice.
  const twice = Object.entries(STATES).find(([code, name]) => [`${name} ${code}`, `${name} ${name}`].some((x) => x.toLowerCase() === text));
  const code = CODES.get(text) ?? twice?.[0];
  return code && !text.startsWith("new york") ? STATES[code] : null;
}

export const askForCity = (state: string) => `${state} is a whole state. Add a city, so the miles and profit are right.`;

// TEMPORARY: a private test that puts Google and Geoapify side by side before we choose
// one. Delete app/compare-maps and app/api/compare-maps before going live.

/** A short one, a long one, busy roads with tolls, a rural one, and coast to coast. */
export const TRIPS = [
  { from: "Dallas, TX", to: "Houston, TX", why: "Short" },
  { from: "Atlanta, GA", to: "Chicago, IL", why: "Long" },
  { from: "Philadelphia, PA", to: "Boston, MA", why: "Busy roads" },
  { from: "Burns, OR", to: "Elko, NV", why: "Rural" },
  { from: "Newark, NJ", to: "Los Angeles, CA", why: "Coast to coast" },
];

export interface Drive { miles: number; hours: number }
/** `truck` is true for known truck stop names, or when the map says trucks can fuel there. */
export interface Place { name: string; lat: number; lon: number; truck: boolean }

/** null means that part could not be checked. */
export interface GoogleSide { drive: Drive; fuel: Place[] | null; rest: Place[] | null }
export interface GeoapifySide { car: Drive | null; truck: Drive | null; fuel: Place[] | null; rest: Place[] | null; credits: number; problems: string[] }

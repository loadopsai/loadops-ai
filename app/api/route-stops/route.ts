import { NextRequest, NextResponse } from "next/server";
import { decodePolyline, encodePolyline, locateOnRoute, milesAtPoints, splitRoute, spreadOut } from "@/app/lib/server/alongRoute";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { takeGoogleCalls } from "@/app/lib/server/googleCalls";
import { claimTripPart } from "@/app/lib/server/tripLimits";

// Finds truck stops, rest areas and places to eat along a planned route, using
// Google Places "search along route":
// https://developers.google.com/maps/documentation/places/web-service/search-along-route

const PLACES_URL = "https://places.googleapis.com/v1/places:searchText";
// Every field here is in Google's Pro price group. Adding ratings or opening hours costs more.
const FIELDS = "places.id,places.displayName,places.location,places.shortFormattedAddress,places.googleMapsUri";
const TIMEOUT_MS = 15_000;
const MAX_POLYLINE_CHARS = 300_000;
// Google returns at most 20 places per search, so a long trip is searched in two
// halves. Each search is billed: fuel and rest stops take 2, or 4 on a long trip. Places
// to eat are searched once for the whole trip, because they matter less. The page asks for each group only when it is needed.
const LONG_TRIP_MILES = 300;
const MAX_MILES_OFF_ROUTE = 5;

const SEARCHES = {
  fuelStops: { textQuery: "truck stop with diesel", includedType: "gas_station" },
  restStops: { textQuery: "rest area", includedType: "rest_stop" },
  foodStops: { textQuery: "restaurant", includedType: "restaurant", minRating: 4 },
};

interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  location?: { latitude?: number; longitude?: number };
  shortFormattedAddress?: string;
  googleMapsUri?: string;
}

async function searchAlong(encodedPolyline: string, search: object, apiKey: string): Promise<GooglePlace[]> {
  const res = await fetch(PLACES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({ ...search, strictTypeFiltering: true, searchAlongRouteParameters: { polyline: { encodedPolyline } } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Google Places ${res.status}: ${data.error?.message}`);
  return data.places ?? [];
}

export async function POST(req: NextRequest) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;

  const body = await req.json().catch(() => null);
  const { polyline, distanceMiles, tripId, kind } = body ?? {};
  if (typeof polyline !== "string" || !polyline || polyline.length > MAX_POLYLINE_CHARS || !(distanceMiles > 0)) {
    return NextResponse.json({ error: "A planned route is required." }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error("GOOGLE_MAPS_API_KEY is not set.");
    return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
  }

  const points = decodePolyline(polyline);
  const miles = milesAtPoints(points);
  const lineMiles = miles[miles.length - 1];
  if (!(lineMiles > 0)) return NextResponse.json({ error: "A planned route is required." }, { status: 400 });

  if (kind !== "stops" && kind !== "food") return NextResponse.json({ error: "Choose which stops to find." }, { status: 400 });
  const refused = await claimTripPart(user, tripId, kind);
  if (refused) return refused;

  const parts = splitRoute(points, miles, kind === "stops" && distanceMiles > LONG_TRIP_MILES ? 2 : 1).map(encodePolyline);
  const searches = kind === "food" ? [SEARCHES.foodStops] : [SEARCHES.fuelStops, SEARCHES.restStops];
  if (!(await takeGoogleCalls("places", searches.length * parts.length))) {
    return NextResponse.json({ error: "Today's limit for finding stops is reached. Please try again tomorrow." }, { status: 429 });
  }
  const stopsToShow = Math.min(8, Math.max(3, Math.round(distanceMiles / 100)));

  const find = async (search: object) => {
    const places = (await Promise.all(parts.map((part) => searchAlong(part, search, apiKey)))).flat();
    const unique = new Map(places.map((place) => [place.id, place]));
    const located = [...unique.values()].flatMap((place) => {
      const { latitude, longitude } = place.location ?? {};
      if (latitude == null || longitude == null || !place.displayName?.text) return [];
      const { mile, milesOff } = locateOnRoute([latitude, longitude], points, miles);
      if (milesOff > MAX_MILES_OFF_ROUTE) return [];
      return [{ name: place.displayName.text, address: place.shortFormattedAddress ?? "", mapUrl: place.googleMapsUri ?? "", mile, milesOff }];
    });
    return spreadOut(located, lineMiles, stopsToShow).map(({ name, address, mapUrl, mile }) => ({
      name, address, mapUrl,
      mile: Math.round((mile / lineMiles) * distanceMiles),
    }));
  };

  // One kind of stop can fail without losing the others. null means "could not check".
  const optional = (search: object) => find(search).catch((err) => {
    console.error("Stop search failed:", err);
    return null;
  });
  const [first, second] = await Promise.all(searches.map(optional));
  return NextResponse.json(kind === "food" ? { foodStops: first } : { fuelStops: first, restStops: second });
}

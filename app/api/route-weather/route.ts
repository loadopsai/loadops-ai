import { NextResponse } from "next/server";
import { requirePlannerAccess } from "@/app/lib/server/requirePlannerAccess";
import { weatherAt } from "@/app/lib/server/weather";
import { weatherInCanada } from "@/app/lib/server/weatherCanada";

/** The spot the route starts or ends at, so the weather is for the same city. */
function readSpot(spot: unknown): { lat: number; lon: number } | null {
  const { lat, lon } = (spot ?? {}) as { lat?: unknown; lon?: unknown };
  return typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/** Weather now, official warnings and the next days, at both ends of the trip. An end is null when it could not be found. */
export async function POST(req: Request) {
  const user = await requirePlannerAccess(req);
  if (user instanceof NextResponse) return user;

  const body = await req.json().catch(() => null);
  const from = readSpot(body?.from), to = readSpot(body?.to);
  if (!from || !to) return NextResponse.json({ error: "Send the start and end of the route." }, { status: 400 });

  const [pickup, delivery] = await Promise.all([from, to].map(({ lat, lon }) => weatherAt(lat, lon).then((found) => found ?? weatherInCanada(lat, lon)).catch((err) => {
    console.warn("Weather could not be found:", err instanceof Error ? err.message : err);
    return null;
  })));
  return NextResponse.json({ pickup, delivery });
}

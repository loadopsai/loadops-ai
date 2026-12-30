import type { NextRequest } from "next/server";
import { isMapPass } from "@/app/lib/server/tomtom";

// One square of the planner map. It is outside /api so the browser may keep it for as long
// as TomTom's own answer allows, and no longer.
// https://docs.tomtom.com/map-display-api/documentation/raster/map-tile

const MAX_ZOOM = 17;
const TIMEOUT_MS = 10_000;

export async function GET(req: NextRequest, { params }: { params: Promise<{ z: string; x: string; y: string }> }) {
  const key = process.env.TOMTOM_API_KEY?.trim();
  if (!key || !isMapPass(req.nextUrl.searchParams.get("pass"), key)) return new Response(null, { status: 403 });

  const { z, x, y } = await params;
  const square = [z, x, y].map(Number);
  const [zoom, across, down] = square;
  const inside = [z, x, y].every((part) => /^\d{1,6}$/.test(part)) && zoom <= MAX_ZOOM && across < 2 ** zoom && down < 2 ** zoom;
  if (!inside) return new Response(null, { status: 404 });

  try {
    const res = await fetch(`https://api.tomtom.com/map/1/tile/basic/main/${square.join("/")}.png?${new URLSearchParams({ tileSize: "512", view: "US", language: "en-US", key })}`, {
      cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error("TomTom map:", res.status);
      return new Response(null, { status: 502 });
    }
    const keepFor = /max-age=\d+/.exec(res.headers.get("cache-control") ?? "")?.[0];
    return new Response(res.body, { headers: { "Content-Type": "image/png", "Cache-Control": keepFor ? `private, ${keepFor}` : "no-store" } });
  } catch (err) {
    console.error("TomTom map:", err instanceof Error ? err.name : "failed");
    return new Response(null, { status: 502 });
  }
}

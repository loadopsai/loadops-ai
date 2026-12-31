import type { NextRequest } from "next/server";
import { isMapPass, takeSquare } from "@/app/lib/server/tomtom";

// One square of the planner map. It is outside /api so the browser may keep it for as long
// as TomTom's own answer allows, and no longer.
// https://docs.tomtom.com/map-display-api/documentation/tomtom-orbis-maps/raster-tile

const MAX_ZOOM = 17;
const TIMEOUT_MS = 10_000;
/** TomTom's newer, cleaner map, and its older one for when our key may not use the new one. */
const NEW_MAP = (square: string) => `/maps/orbis/display/raster/tile/${square}?apiVersion=2&style=street-light&tileSize=512&geopoliticalView=US`;
const OLD_MAP = (square: string) => `/map/1/tile/basic/main/${square}.png?tileSize=512&view=US&language=en-US`;
let newMapWorks = true;

const askForSquare = (path: string, key: string) =>
  fetch(`https://api.tomtom.com${path}&key=${encodeURIComponent(key)}`, { headers: { "Accept-Language": "en-US" }, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });

export async function GET(req: NextRequest, { params }: { params: Promise<{ z: string; x: string; y: string }> }) {
  const key = process.env.TOMTOM_API_KEY?.trim();
  const pass = req.nextUrl.searchParams.get("pass");
  if (!key || !isMapPass(pass, key)) return new Response(null, { status: 403 });
  if (!takeSquare(pass)) return new Response(null, { status: 429 });

  const { z, x, y } = await params;
  const square = [z, x, y].map(Number);
  const [zoom, across, down] = square;
  const inside = [z, x, y].every((part) => /^\d{1,6}$/.test(part)) && zoom <= MAX_ZOOM && across < 2 ** zoom && down < 2 ** zoom;
  if (!inside) return new Response(null, { status: 404 });

  try {
    const name = square.join("/");
    let res = await askForSquare(newMapWorks ? NEW_MAP(name) : OLD_MAP(name), key);
    if (newMapWorks && [400, 401, 403, 404].includes(res.status)) {
      console.warn("TomTom's new map was refused, so the older one is used:", res.status);
      newMapWorks = false;
      res = await askForSquare(OLD_MAP(name), key);
    }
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

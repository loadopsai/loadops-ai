import type { Map as MapView, StyleSpecification } from "maplibre-gl";
import { cleanMap, MAP_HOST } from "./mapStyle";

// The pieces shared by the planner map and the map on the home page.

export const DARK = "#0f1520", RED = "#d93025";
const EDGE = "#1547b0", ROAD = "#2f74f0";
const MAP_WAIT_MS = 6000;

// The same line icons as the rest of the planner.
const ICONS = {
  start: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
  end: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v12s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  fuel: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  rest: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M12 4v6M2 18h20"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
};
export type Icon = keyof typeof ICONS;
export const svg = (icon: Icon) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;

/** Fails when the map cannot be reached. */
export async function findCleanMap(): Promise<StyleSpecification> {
  const res = await fetch(`${MAP_HOST}/planet`, { signal: AbortSignal.timeout(MAP_WAIT_MS) });
  if (!res.ok) throw new Error(String(res.status));
  const { tiles, minzoom, maxzoom, bounds, attribution } = await res.json();
  return cleanMap({ type: "vector", tiles, minzoom, maxzoom, bounds, attribution });
}

export const setWorker = (gl: typeof import("maplibre-gl")) =>
  gl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** A small rounded sign for highway numbers. */
function sign(fill: string, edge: string) {
  const size = 40, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d")!;
  pen.beginPath();
  pen.roundRect(2, 2, size - 4, size - 4, 10);
  pen.fillStyle = fill;
  pen.fill();
  pen.lineWidth = 3;
  pen.strokeStyle = edge;
  pen.stroke();
  return pen.getImageData(0, 0, size, size);
}

/** Adds the highway signs and draws the road of a trip, below the layer named in `under`. */
export function drawTrip(view: MapView, line: [number, number][], under?: string) {
  view.addImage("shield-interstate", sign("#3f66b5", "#ffffff"), { pixelRatio: 2, content: [8, 6, 32, 34], stretchX: [[14, 26]], stretchY: [[14, 26]] });
  view.addImage("shield-us", sign("#ffffff", "#9aa5b6"), { pixelRatio: 2, content: [8, 6, 32, 34], stretchX: [[14, 26]], stretchY: [[14, 26]] });
  view.addSource("trip", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } });
  // Thinner on a small screen, where the whole trip is only a few inches long.
  const draw = (id: string, color: string, width: number) => view.addLayer({
    id, type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": ["interpolate", ["linear"], ["zoom"], 4, width * 0.75, 6, width] },
  }, under);
  draw("trip-glow", "#ffffff", 10);
  draw("trip-edge", EDGE, 7);
  draw("trip-road", ROAD, 4.5);
}

/** The room a pin with a town name takes up. */
export const BIG_PIN: Room = [66, 58, 14, 58];
type Room = [top: number, right: number, bottom: number, left: number];

/** Moves the map's own town names away from these places, so they do not run into the pins. */
export function keepClear(view: MapView, id: string, coordinates: [number, number][], room: Room) {
  if (!view.hasImage("clear")) view.addImage("clear", new ImageData(1, 1));
  view.addSource(id, { type: "geojson", data: { type: "MultiPoint", coordinates } });
  view.addLayer({ id, type: "symbol", source: id, layout: { "icon-image": "clear", "icon-padding": room, "icon-allow-overlap": true } });
}

/** Turns an element into a pin. With a place, the town name is shown above it. */
export function makePin(mark: HTMLElement, icon: Icon, color: string, place?: string) {
  mark.className = `map-pin${place ? " big" : ""}`;
  mark.style.setProperty("--pin", color);
  mark.innerHTML = `<i>${svg(icon)}</i>`;
  if (!place) return;
  const name = document.createElement("span");
  name.textContent = place.split(",")[0].trim();
  mark.prepend(name);
}

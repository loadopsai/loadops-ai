"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as TripMapView, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { decodePolyline } from "@/app/lib/server/alongRoute";
import type { RouteInfo, Stop, Stops } from "./advice";
import { backupMap, cleanMap, FIRST_WORDS, MAP_HOST } from "./mapStyle";
import { mileText } from "./tripPlan";

const GREEN = "#0b7a3b", AMBER = "#c2570c", PURPLE = "#7c3aed", DARK = "#0f1520", RED = "#d93025", EDGE = "#1547b0", ROAD = "#2f74f0";
// The same line icons as the rest of the planner.
const ICONS = {
  start: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
  end: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v12s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  fuel: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  rest: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M12 4v6M2 18h20"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
};
type Icon = keyof typeof ICONS;
const svg = (icon: Icon) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;
/** Stops are small dots on the whole trip. They become pins when you zoom in this much. */
const STOPS_GROW_AFTER = 1;
const MAP_WAIT_MS = 6000;
/** Room for the pins and their names when the whole trip is shown. */
const FIT = { padding: { top: 76, bottom: 44, left: 64, right: 64 } };

/** Plain text, so a place name can never run as code. */
function label(title: string, note: string) {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = title;
  box.append(name, document.createElement("br"), note);
  return box;
}

const cityOf = (place: string) => place.split(",")[0].trim();

async function findStyle(mapPass: string): Promise<StyleSpecification> {
  try {
    const res = await fetch(`${MAP_HOST}/planet`, { signal: AbortSignal.timeout(MAP_WAIT_MS) });
    if (!res.ok) throw new Error(String(res.status));
    const { tiles, minzoom, maxzoom, bounds, attribution } = await res.json();
    return cleanMap({ type: "vector", tiles, minzoom, maxzoom, bounds, attribution });
  } catch (err) {
    console.warn("The clean map could not be reached, so the backup map is used:", err);
    return backupMap(mapPass);
  }
}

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

/** The planned road on a quiet map, with the stops found along it. */
export default function TripMap({ route, stops, pickup, delivery }: { route: RouteInfo; stops: Stops; pickup: string; delivery: string }) {
  const box = useRef<HTMLDivElement>(null);
  const showAll = useRef<() => void>(undefined);
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);
  const { polyline, mapPass = "", places } = route;
  const { fuelStops, restStops, foodStops } = stops;

  useEffect(() => {
    let map: TripMapView | undefined;
    let closed = false;
    Promise.all([import("maplibre-gl"), findStyle(mapPass)]).then(([gl, style]) => {
      if (closed || !box.current) return;
      gl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      const line = decodePolyline(polyline).map(([lat, lon]): [number, number] => [lon, lat]);
      const start = line[0], end = line[line.length - 1];
      const bounds = line.reduce((all, at) => all.extend(at), new gl.LngLatBounds(start, start));
      const view = map = new gl.Map({
        container: box.current, style, bounds, fitBoundsOptions: FIT, minZoom: 2, maxZoom: 17, attributionControl: false,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
        // One finger scrolls the page and two fingers move the map, so nobody gets stuck on it.
        cooperativeGestures: true,
      });
      view.touchZoomRotate.disableRotation();
      view.keyboard.disableRotation();
      view.addControl(new gl.AttributionControl({ compact: false, customAttribution: "Route and stops © TomTom" }), "bottom-right");
      view.addControl(new gl.NavigationControl({ showCompass: false }), "bottom-right");

      view.on("style.load", () => {
        view.addImage("shield-interstate", sign("#3f66b5", "#ffffff"), { pixelRatio: 2, content: [8, 6, 32, 34], stretchX: [[14, 26]], stretchY: [[14, 26]] });
        view.addImage("shield-us", sign("#ffffff", "#9aa5b6"), { pixelRatio: 2, content: [8, 6, 32, 34], stretchX: [[14, 26]], stretchY: [[14, 26]] });
        view.addSource("trip", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } });
        // Thinner on a small screen, where the whole trip is only a few inches long.
        const draw = (id: string, color: string, width: number) => view.addLayer({
          id, type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": ["interpolate", ["linear"], ["zoom"], 4, width * 0.75, 6, width] },
        }, style.sources.map.type === "vector" ? FIRST_WORDS : undefined);
        draw("trip-glow", "#ffffff", 10);
        draw("trip-edge", EDGE, 7);
        draw("trip-road", ROAD, 4.5);
        if (style.sources.map.type !== "vector") return;
        // Town names move aside for the pins and stops, so nothing covers them.
        view.addImage("clear", new ImageData(1, 1));
        const spots = [fuelStops, restStops, foodStops].flatMap((list) => (list ?? []).flatMap((s): [number, number][] => (s.lat != null && s.lon != null ? [[s.lon, s.lat]] : [])));
        const keepClear = (id: string, coordinates: [number, number][], padding: [number, number, number, number]) => {
          view.addSource(id, { type: "geojson", data: { type: "MultiPoint", coordinates } });
          view.addLayer({ id, type: "symbol", source: id, layout: { "icon-image": "clear", "icon-padding": padding, "icon-allow-overlap": true } });
        };
        keepClear("stops", spots, [7, 7, 7, 7]);
        keepClear("ends", [start, end], [66, 58, 14, 58]);
      });
      const pin = (at: [number, number], icon: Icon, color: string, title: string, note: string) => {
        const big = icon === "start" || icon === "end";
        const mark = document.createElement("button");
        mark.type = "button";
        mark.className = `map-pin${big ? " big" : ""}`;
        mark.style.setProperty("--pin", color);
        mark.innerHTML = `<i>${svg(icon)}</i>`;
        mark.setAttribute("aria-label", `${note}: ${title}`);
        mark.title = title;
        if (big) {
          const name = document.createElement("span");
          name.textContent = cityOf(title);
          mark.prepend(name);
        }
        new gl.Marker({ element: mark, anchor: "bottom" }).setLngLat(at)
          .setPopup(new gl.Popup({ offset: big ? 46 : 30, closeButton: false, maxWidth: "260px" }).setDOMContent(label(title, note))).addTo(view);
      };
      const add = (list: Stop[] | null | undefined, icon: Icon, color: string, kind: string) => list?.forEach((s) => {
        if (s.lat != null && s.lon != null) pin([s.lon, s.lat], icon, color, s.name, `${kind}, ${mileText(s.mile)}`);
      });
      add(foodStops, "food", PURPLE, "Place to eat");
      add(restStops, "rest", GREEN, "Rest area");
      add(fuelStops, "fuel", AMBER, "Fuel or truck stop");
      pin(start, "start", DARK, pickup, "Pickup");
      pin(end, "end", RED, delivery, "Delivery");

      const wholeTrip = () => view.cameraForBounds(bounds, FIT)?.zoom ?? view.getZoom();
      const sizeStops = () => view.getContainer().classList.toggle("far", view.getZoom() < wholeTrip() + STOPS_GROW_AFTER);
      view.on("zoom", sizeStops);
      sizeStops();
      view.on("movestart", (e) => { if (e.originalEvent) setMoved(true); });
      view.on("zoomstart", () => setMoved(true));
      showAll.current = () => {
        view.fitBounds(bounds, { ...FIT, duration: 500 });
        view.once("moveend", () => setMoved(false));
      };
    }).catch((err) => {
      console.warn("The map could not be shown:", err);
      if (!closed) setFailed(true);
    });
    return () => { closed = true; map?.remove(); setMoved(false); };
  }, [polyline, mapPass, fuelStops, restStops, foodStops, pickup, delivery]);

  return (
    <>
      <div className="map-box">
        <div ref={box} className="map" role="region" aria-label={`Map from ${pickup} to ${delivery}`} />
        {failed && <p className="map-failed">The map cannot be shown in this browser. Your route and stops are still ready in the other tabs.</p>}
        {moved && <button type="button" onClick={() => showAll.current?.()}>Show whole trip</button>}
      </div>
      <ul className="map-key">
        {([["start", DARK, "Pickup"], ["end", RED, "Delivery"], ["fuel", AMBER, "Fuel and truck stops"], ["rest", GREEN, "Rest areas"], ["food", PURPLE, "Places to eat"]] as const)
          .filter(([icon]) => icon !== "food" || foodStops?.length)
          .map(([icon, color, name]) => <li key={icon}><i style={{ background: color }} dangerouslySetInnerHTML={{ __html: svg(icon) }} />{name}</li>)}
      </ul>
      {places && <p className="stops-note">We planned this from <b>{places[0]}</b> to <b>{places[places.length - 1]}</b>. If a place is wrong, add the street or ZIP code and plan again.</p>}
    </>
  );
}

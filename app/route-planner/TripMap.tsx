"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { decodePolyline } from "@/app/lib/server/alongRoute";
import type { RouteInfo, Stop, Stops } from "./advice";
import { mileText } from "./tripPlan";

const GREEN = "#0b7a3b", AMBER = "#d97706", PURPLE = "#7c3aed", DARK = "#0f1520", RED = "#d93025", EDGE = "#0f3fa8", ROAD = "#3b82f6";
// The same line icons as the rest of the planner.
const ICONS = {
  start: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
  end: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v12s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  fuel: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  rest: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M12 4v6M2 18h20"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
};
const svg = (icon: keyof typeof ICONS) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;
const PIN = { small: 30, big: 40 };
const STOPS_GROW_AFTER = 1;
/** Room for the pins at the edges when the whole trip is shown. */
const FIT = { paddingTopLeft: [36, 52], paddingBottomRight: [36, 28] } satisfies { paddingTopLeft: [number, number]; paddingBottomRight: [number, number] };

/** Plain text, so a place name can never run as code. */
function label(title: string, note: string) {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = title;
  box.append(name, document.createElement("br"), note);
  return box;
}

/** The planned road on a TomTom map, with the stops found along it. */
export default function TripMap({ route, stops, pickup, delivery }: { route: RouteInfo; stops: Stops; pickup: string; delivery: string }) {
  const box = useRef<HTMLDivElement>(null);
  const showAll = useRef<() => void>(undefined);
  const { polyline, mapPass = "", places } = route;
  const { fuelStops, restStops, foodStops } = stops;

  useEffect(() => {
    let map: LeafletMap | undefined;
    let closed = false;
    import("leaflet").then(({ default: L }) => {
      if (closed || !box.current) return;
      const line = decodePolyline(polyline);
      map = L.map(box.current, { maxZoom: 17, minZoom: 3, zoomSnap: 0.25, wheelPxPerZoomLevel: 100 });
      map.attributionControl.setPrefix(false);
      // Each picture has twice the pixels it needs, so words and roads stay sharp.
      L.tileLayer(`/map-tile/{z}/{x}/{y}?pass=${encodeURIComponent(mapPass)}`, { maxZoom: 17, attribution: "© TomTom, © OpenStreetMap contributors" }).addTo(map);
      L.polyline(line, { color: EDGE, weight: 9 }).addTo(map);
      const road = L.polyline(line, { color: ROAD, weight: 6 }).addTo(map);
      const pin = (at: [number, number], icon: keyof typeof ICONS, color: string, title: string, note: string) => {
        const big = icon === "start" || icon === "end";
        const size = big ? PIN.big : PIN.small;
        const look = L.divIcon({ className: `map-pin${big ? "" : " stop"}`, html: `<i style="background:${color}">${svg(icon)}</i>`, iconSize: [size, size], iconAnchor: [size / 2, size + 5], popupAnchor: [0, -size] });
        L.marker(at, { icon: look, title, alt: `${note}: ${title}`, zIndexOffset: big ? 1000 : 0, riseOnHover: true }).bindPopup(label(title, note)).addTo(map!);
      };
      const add = (list: Stop[] | null | undefined, icon: keyof typeof ICONS, color: string, kind: string) => list?.forEach((s) => {
        if (s.lat != null && s.lon != null) pin([s.lat, s.lon], icon, color, s.name, `${kind}, ${mileText(s.mile)}`);
      });
      add(foodStops, "food", PURPLE, "Place to eat");
      add(restStops, "rest", GREEN, "Rest area");
      add(fuelStops, "fuel", AMBER, "Fuel or truck stop");
      pin(line[0], "start", DARK, pickup, "Pickup");
      pin(line[line.length - 1], "end", RED, delivery, "Delivery");
      showAll.current = () => map?.fitBounds(road.getBounds(), FIT);
      showAll.current();
      // Stops are small dots on the whole trip, so the road stays easy to see. They grow when you zoom in.
      const wholeTrip = map.getZoom();
      const sizeStops = () => map?.getContainer().classList.toggle("far", map.getZoom() < wholeTrip + STOPS_GROW_AFTER);
      map.on("zoomend", sizeStops);
      sizeStops();
    }).catch((err) => console.warn("The map could not be shown:", err));
    return () => { closed = true; map?.remove(); };
  }, [polyline, mapPass, fuelStops, restStops, foodStops, pickup, delivery]);

  return (
    <>
      <div className="map-box">
        <div ref={box} className="map" role="region" aria-label={`Map from ${pickup} to ${delivery}`} />
        <button type="button" onClick={() => showAll.current?.()}>Show whole trip</button>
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

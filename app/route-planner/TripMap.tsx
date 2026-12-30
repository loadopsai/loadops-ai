"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { decodePolyline } from "@/app/lib/server/alongRoute";
import type { RouteInfo, Stop, Stops } from "./advice";
import { mileText } from "./tripPlan";

const BLUE = "#1a56db", GREEN = "#0b7a3b", AMBER = "#d97706", PURPLE = "#7c3aed", DARK = "#0f1520";
const SIDE_SPACE = 30;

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
  const { polyline, mapPass = "", places } = route;
  const { fuelStops, restStops, foodStops } = stops;

  useEffect(() => {
    let map: LeafletMap | undefined;
    let closed = false;
    import("leaflet").then(({ default: L }) => {
      if (closed || !box.current) return;
      const line = decodePolyline(polyline);
      map = L.map(box.current, { maxZoom: 17, minZoom: 3 });
      map.attributionControl.setPrefix(false);
      // Each picture is 512 pixels wide and covers four normal squares.
      L.tileLayer(`/map-tile/{z}/{x}/{y}?pass=${encodeURIComponent(mapPass)}`, { tileSize: 512, zoomOffset: -1, maxZoom: 17, attribution: "© TomTom" }).addTo(map);
      const road = L.polyline(line, { color: BLUE, weight: 5, opacity: 0.85 }).addTo(map);
      const pin = (at: [number, number], color: string, size: number, title: string, note: string) =>
        L.circleMarker(at, { radius: size, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 }).bindPopup(label(title, note)).addTo(map!);
      const add = (list: Stop[] | null | undefined, color: string, kind: string) => list?.forEach((s) => {
        if (s.lat != null && s.lon != null) pin([s.lat, s.lon], color, 7, s.name, `${kind}, ${mileText(s.mile)}`);
      });
      add(foodStops, PURPLE, "Place to eat");
      add(restStops, GREEN, "Rest area");
      add(fuelStops, AMBER, "Fuel or truck stop");
      pin(line[0], DARK, 9, pickup, "Pickup");
      pin(line[line.length - 1], DARK, 9, delivery, "Delivery");
      map.fitBounds(road.getBounds(), { padding: [SIDE_SPACE, SIDE_SPACE] });
    }).catch((err) => console.warn("The map could not be shown:", err));
    return () => { closed = true; map?.remove(); };
  }, [polyline, mapPass, fuelStops, restStops, foodStops, pickup, delivery]);

  return (
    <>
      <div ref={box} className="map" role="region" aria-label={`Map from ${pickup} to ${delivery}`} />
      <ul className="map-key">
        <li><i style={{ background: DARK }} />Pickup and delivery</li>
        <li><i style={{ background: AMBER }} />Fuel and truck stops</li>
        <li><i style={{ background: GREEN }} />Rest areas</li>
        {foodStops?.length ? <li><i style={{ background: PURPLE }} />Places to eat</li> : null}
      </ul>
      {places && <p className="stops-note">We planned this from <b>{places[0]}</b> to <b>{places[places.length - 1]}</b>. If a place is wrong, add the street or ZIP code and plan again.</p>}
    </>
  );
}

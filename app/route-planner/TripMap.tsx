"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as TripMapView, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { decodePolyline } from "@/app/lib/server/alongRoute";
import type { RouteInfo, Stop, Stops } from "./advice";
import { BIG_PIN, DARK, drawTrip, findCleanMap, keepClear, makePin, RED, setWorker, svg, type Icon } from "./mapParts";
import { backupMap, FIRST_WORDS } from "./mapStyle";
import { mileText } from "./tripPlan";
import { useCountry } from "./useCountry";

const GREEN = "#0b7a3b", AMBER = "#c2570c", PURPLE = "#7c3aed";
/** Stops are small dots on the whole trip. They become pins when you zoom in this much. */
const STOPS_GROW_AFTER = 1;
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

async function findStyle(mapPass: string): Promise<StyleSpecification> {
  try {
    return await findCleanMap();
  } catch (err) {
    console.warn("The clean map could not be reached, so the backup map is used:", err);
    return backupMap(mapPass);
  }
}

/** The planned road on a quiet map, with the stops found along it. */
export default function TripMap({ route, stops, pickup, delivery }: { route: RouteInfo; stops: Stops; pickup: string; delivery: string }) {
  const box = useRef<HTMLDivElement>(null);
  const country = useCountry();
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
      setWorker(gl);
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
        drawTrip(view, line, style.sources.map.type === "vector" ? FIRST_WORDS : undefined);
        if (style.sources.map.type !== "vector") return;
        // Town names move aside for the pins and stops, so nothing covers them.
        const spots = [fuelStops, restStops, foodStops].flatMap((list) => (list ?? []).flatMap((s): [number, number][] => (s.lat != null && s.lon != null ? [[s.lon, s.lat]] : [])));
        keepClear(view, "stops", spots, [7, 7, 7, 7]);
        keepClear(view, "ends", [start, end], BIG_PIN);
      });
      const pin = (at: [number, number], icon: Icon, color: string, title: string, note: string) => {
        const big = icon === "start" || icon === "end";
        const mark = document.createElement("button");
        mark.type = "button";
        mark.setAttribute("aria-label", `${note}: ${title}`);
        mark.title = title;
        makePin(mark, icon, color, big ? title : undefined);
        new gl.Marker({ element: mark, anchor: "bottom" }).setLngLat(at)
          .setPopup(new gl.Popup({ offset: big ? 46 : 30, closeButton: false, maxWidth: "260px" }).setDOMContent(label(title, note))).addTo(view);
      };
      const add = (list: Stop[] | null | undefined, icon: Icon, color: string, kind: string) => list?.forEach((s) => {
        if (s.lat != null && s.lon != null) pin([s.lon, s.lat], icon, color, s.name, `${kind}, ${mileText(s.mile, country)}`);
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
  }, [polyline, mapPass, fuelStops, restStops, foodStops, pickup, delivery, country]);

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
      {places && <p className="stops-note">We planned this from <b>{places[0]}</b> to <b>{places[places.length - 1]}</b>. If a place is wrong, add the street or {country.code === "US" ? "ZIP" : "postal"} code and plan again.</p>}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapView } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { decodePolyline } from "@/app/lib/server/alongRoute";
import type { SampleTrip } from "@/app/lib/sampleTrips";
import { BIG_PIN, DARK, drawTrip, findCleanMap, keepClear, makePin, RED, setWorker, type Icon } from "@/app/route-planner/mapParts";
import { FIRST_WORDS } from "@/app/route-planner/mapStyle";

const FIT = { padding: { top: 78, bottom: 40, left: 56, right: 56 } };

/** The road of one sample trip, on the same map as the planner. It is a picture, so it never catches the page scroll. */
export default function RoadMap({ trip }: { trip: SampleTrip }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);

  // The map is heavy, so it is loaded only when the visitor gets close to it.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: "300px" });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let map: MapView | undefined, resize: ResizeObserver | undefined;
    let closed = false;
    Promise.all([import("maplibre-gl"), findCleanMap()]).then(([gl, style]) => {
      if (closed || !box.current) return;
      setWorker(gl);
      const line = decodePolyline(trip.road).map(([lat, lon]): [number, number] => [lon, lat]);
      const start = line[0], end = line[line.length - 1];
      const bounds = line.reduce((all, at) => all.extend(at), new gl.LngLatBounds(start, start));
      const view = map = new gl.Map({ container: box.current, style, bounds, fitBoundsOptions: FIT, interactive: false, attributionControl: false });
      view.addControl(new gl.AttributionControl({ compact: false }), "bottom-right");
      view.on("style.load", () => {
        drawTrip(view, line, FIRST_WORDS);
        keepClear(view, "ends", [start, end], BIG_PIN);
      });
      for (const [at, icon, color, place] of [[start, "start", DARK, trip.from], [end, "end", RED, trip.to]] as [[number, number], Icon, string, string][]) {
        const mark = document.createElement("div");
        makePin(mark, icon, color, place);
        new gl.Marker({ element: mark, anchor: "bottom" }).setLngLat(at).addTo(view);
      }
      resize = new ResizeObserver(() => view.fitBounds(bounds, { ...FIT, duration: 0 }));
      resize.observe(box.current);
    }).catch((err) => {
      console.warn("The map could not be shown:", err);
      if (!closed) setFailed(true);
    });
    return () => { closed = true; resize?.disconnect(); map?.remove(); };
  }, [near, trip]);

  return (
    <div className="check-map">
      <div ref={box} className="map" role="img" aria-label={`Map of the drive from ${trip.from} to ${trip.to}`} />
      {failed && <p className="map-failed">The map cannot be shown right now. The numbers still work.</p>}
    </div>
  );
}

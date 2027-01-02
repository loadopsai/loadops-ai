"use client";

import { useState } from "react";
import { LuCheck, LuCopy, LuShare2 } from "react-icons/lu";
import { distanceText, typedLbs, weightText, type Country } from "@/app/lib/countries";
import { MAP_SERVICE } from "@/app/lib/mapService";
import { sizeText, type TruckSize } from "@/app/lib/truckSize";
import type { LiveData, Stop } from "./advice";
import FleetOnly from "./FleetOnly";
import { drivingText, lookBy, mileText, type PlannedStop, type TripPlan } from "./tripPlan";

interface TripForDriver { pickup: string; delivery: string; weight: string; equipment: string; size: TruckSize | null }

const upper = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1);
const list = (title: string, stops: Stop[] | null | undefined, country: Country, kind?: "fuel") =>
  stops?.length ? `\n${title}\n${stops.map((s) => `${upper(mileText(s.mile, country))}: ${s.name}, ${s.address}${kind === "fuel" && s.truckStop === false ? " (fuel station, check that you fit)" : ""}`).join("\n")}\n` : "";

const planned = (label: string, stop: PlannedStop, country: Country) =>
  stop.place ? `${label}: ${stop.place.name}, ${mileText(stop.mile, country)}` : `${label}: stop ${lookBy(stop.mile, country)}`;

/** The trip as plain text. It never includes what the load pays or the profit. */
export function driverText(trip: TripForDriver, truckName: string, { route, stops }: LiveData, plan: TripPlan, country: Country): string {
  const { nights, breaks } = plan;
  const suggested = [
    ...breaks.map((stop) => ({ label: "30-minute break", stop })),
    ...nights.map((stop, i) => ({ label: nights.length > 1 ? `Night ${i + 1}` : "Overnight", stop })),
  ].sort((a, b) => a.stop.mile - b.stop.mile).map(({ label, stop }) => planned(label, stop, country)).join("\n");
  // Google does not allow links from another map service's route to its own map.
  const map = MAP_SERVICE === "google" && `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", origin: trip.pickup, destination: trip.delivery, travelmode: "driving" })}`;
  return `${trip.pickup} to ${trip.delivery}
${[truckName, trip.equipment, trip.weight && weightText(country, typedLbs(country, trip.weight))].filter(Boolean).join(", ")}
${distanceText(country, route.distanceMiles).replace(" ", " loaded ")}. Plan for about ${drivingText(plan)} of driving, with empty ${country.metric ? "kilometres" : "miles"}.${MAP_SERVICE === "tomtom" && trip.size ? `\nRoute planned for a truck ${sizeText(trip.size, country)}.` : ""}
${suggested && `\nSUGGESTED STOPS (check parking first)\n${suggested}\n`}${list("FUEL AND TRUCK STOPS", stops.fuelStops, country, "fuel")}${list("REST AREAS", stops.restStops, country)}${list("PLACES TO EAT", stops.foodStops, country)}${map ? `\nMap (for a car, so it can show other roads): ${map}\n` : ""}
Drive with your truck GPS, and check height, weight and road limits.`;
}

export default function DriverMessage({ text, hasFleet, loading }: { text: string; hasFleet: boolean; loading: boolean }) {
  const [note, setNote] = useState("");

  if (!hasFleet) {
    return <FleetOnly title="Send this trip to your driver">Copy the route and stops as one message, without what the load pays.</FleetOnly>;
  }

  if (loading) return <p className="stops-note">Looking for stops along the route…</p>;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied. Paste it in a text or WhatsApp message.");
    } catch {
      setNote("Your browser did not allow copying. Select the text below and copy it.");
    }
  };

  return (
    <>
      <p className="stops-note">Send this to your driver. It does not show what the load pays or your profit.</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={copy}>{note.startsWith("Copied") ? <LuCheck aria-hidden="true" /> : <LuCopy aria-hidden="true" />}Copy Message</button>
        {"share" in navigator && matchMedia("(pointer: coarse)").matches && (
          <button type="button" className="btn ghost" onClick={() => navigator.share({ text }).catch(() => {})}><LuShare2 aria-hidden="true" />Share</button>
        )}
      </div>
      <p role="status" className="stops-note">{note}</p>
      <pre className="driver-text">{text}</pre>
    </>
  );
}

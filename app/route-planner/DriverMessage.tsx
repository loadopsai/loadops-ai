"use client";

import { useState } from "react";
import { LuCheck, LuCopy, LuShare2 } from "react-icons/lu";
import type { LiveData, Stop } from "./advice";
import FleetOnly from "./FleetOnly";

interface TripForDriver { pickup: string; delivery: string; weight: string; equipment: string }

const list = (title: string, stops: Stop[] | null | undefined) =>
  stops?.length ? `\n${title}\n${stops.map((s) => `Mile ${s.mile}: ${s.name}, ${s.address}`).join("\n")}\n` : "";

/** The trip as plain text. It never includes what the load pays or the profit. */
export function driverText(trip: TripForDriver, truckName: string, { route, stops }: LiveData): string {
  const map = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", origin: trip.pickup, destination: trip.delivery, travelmode: "driving" })}`;
  return `${trip.pickup} to ${trip.delivery}
${[truckName, trip.equipment, trip.weight && `${Number(trip.weight).toLocaleString("en-US")} lbs`].filter(Boolean).join(", ")}
${route.distanceMiles.toLocaleString("en-US")} miles, ${route.driveHoursFormatted} by car. Allow more time for a truck.
${list("FUEL AND TRUCK STOPS", stops?.fuelStops)}${list("REST AREAS", stops?.restStops)}${list("PLACES TO EAT", stops?.foodStops)}
Map: ${map}

Drive with your truck GPS. This route does not check height, weight or road limits.`;
}

export default function DriverMessage({ text, hasFleet }: { text: string; hasFleet: boolean }) {
  const [note, setNote] = useState("");

  if (!hasFleet) {
    return <FleetOnly title="Send this trip to your driver">Copy the route, stops and map as one message, without what the load pays.</FleetOnly>;
  }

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

"use client";

import { useState } from "react";
import { calcProfit, toNumber, usd, usdPerMile } from "@/app/lib/profit";
import type { Garage } from "@/app/lib/trucks";
import FleetOnly from "./FleetOnly";

interface Props {
  garage: Garage;
  pickedId: string;
  hasFleet: boolean;
  load: { rate: number; loadedMiles: number; emptyMiles: string; tolls: number };
  onPick: (id: string) => void;
}

/** Works out the same load for every saved truck and marks the one that earns the most. */
export default function TruckCompare({ garage, pickedId, hasFleet, load, onPick }: Props) {
  // Each truck can be a different distance from the pickup.
  const [empty, setEmpty] = useState<Record<string, string>>({});

  if (!hasFleet) {
    return (
      <>
        <FleetOnly title="See which truck earns the most on this load">Save up to 5 trucks. Set how far each one is from the pickup, and compare what each truck keeps.</FleetOnly>
        <div className="ghosts" aria-hidden="true"><div /><div /><div /></div>
      </>
    );
  }

  const rows = garage.trucks.map((truck) => {
    const emptyMiles = empty[truck.id] ?? load.emptyMiles;
    return { truck, emptyMiles, result: calcProfit({ ...load, emptyMiles: toNumber(emptyMiles), mpg: toNumber(truck.mpg), fuelPrice: toNumber(garage.fuelPrice), otherPerMile: toNumber(truck.otherPerMile) }) };
  });
  const top = Math.max(...rows.map((r) => r.result?.profit ?? -Infinity));
  const oneWinner = rows.length > 1 && rows.filter((r) => r.result?.profit === top).length === 1;

  return (
    <>
      <p className="stops-note">{rows.length > 1
        ? "The same load, worked out for each truck. Set how far each truck is from the pickup. Check that the truck fits the load."
        : "Add another truck in the form to compare them on this load."}</p>
      <ul className="compare">
        {rows.map(({ truck, emptyMiles, result }) => {
          const best = oneWinner && result?.profit === top;
          return (
            <li key={truck.id} className={best ? "best" : ""}>
              <div className="compare-name"><b>{truck.name || "Truck"}</b><small>{truck.type}</small>{best && <span className="compare-best">Earns the most</span>}</div>
              <label className="field">Empty miles<input type="number" inputMode="decimal" min="0" placeholder="0" value={emptyMiles} onChange={(e) => setEmpty({ ...empty, [truck.id]: e.target.value })} /></label>
              <div className={`compare-sum${result && result.profit < 0 ? " loss" : ""}`}><b>{result ? usd(result.profit) : "–"}</b><small>{result ? `${usdPerMile(result.profitPerMile)} a mile` : "Add miles per gallon"}</small></div>
              <button type="button" className="btn ghost" aria-label={`Use ${truck.name}`} disabled={truck.id === pickedId} onClick={() => onPick(truck.id)}>{truck.id === pickedId ? "In use" : "Use"}</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

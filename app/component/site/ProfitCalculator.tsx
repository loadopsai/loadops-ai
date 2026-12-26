"use client";

import { useState } from "react";
import { calcProfit, toNumber, usd, usdPerMile } from "@/app/lib/profit";

const FIELDS = [
  ["rate", "Load pays ($)"],
  ["loadedMiles", "Loaded miles"],
  ["emptyMiles", "Empty miles"],
  ["mpg", "Miles per gallon"],
  ["fuelPrice", "Fuel price ($)"],
  ["tolls", "Tolls ($)"],
  ["otherPerMile", "Other truck costs per mile: insurance, payment, repairs, your pay ($)"],
] as const;

type Key = (typeof FIELDS)[number][0];

const EXAMPLE: Record<Key, string> = {
  rate: "2150", loadedMiles: "780", emptyMiles: "60", mpg: "6.5", fuelPrice: "3.75", tolls: "25", otherPerMile: "0.95",
};

export default function ProfitCalculator() {
  const [values, setValues] = useState(EXAMPLE);
  const n = (key: Key) => toNumber(values[key]);
  const trip = calcProfit({
    rate: n("rate"), loadedMiles: n("loadedMiles"), emptyMiles: n("emptyMiles"), mpg: n("mpg"),
    fuelPrice: n("fuelPrice"), tolls: n("tolls"), otherPerMile: n("otherPerMile"),
  });

  return (
    <div className="lo-sheet">
      <div className="lo-sheet-head">
        <h2>Try it on a load</h2>
        <span className="lo-small lo-muted">Example numbers. Change any of them.</span>
      </div>
      <div className="lo-fields">
        {FIELDS.map(([key, label]) => (
          <label key={key} className={`lo-field${key === "otherPerMile" ? " full" : ""}`}>
            {label}
            <input
              type="number" inputMode="decimal" min="0" step="any" value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="lo-lines" aria-live="polite">
        {trip ? (
          <>
            <div className="lo-line"><span>Fuel for {trip.totalMiles.toLocaleString("en-US")} miles</span><span>{usd(trip.fuel)}</span></div>
            <div className="lo-line"><span>Tolls</span><span>{usd(trip.tolls)}</span></div>
            <div className="lo-line"><span>Other truck costs</span><span>{usd(trip.other)}</span></div>
            <div className="lo-total">
              <div>
                <strong>{trip.profit < 0 ? "You lose about" : "You keep about"}</strong>
                <div className="lo-small lo-muted">{usdPerMile(trip.profitPerMile)} for every mile you drive</div>
              </div>
              <b>{usd(Math.abs(trip.profit))}</b>
            </div>
          </>
        ) : (
          <span>Enter your miles and miles per gallon to see the result.</span>
        )}
      </div>
    </div>
  );
}

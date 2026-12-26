"use client";

import { LuBanknote } from "react-icons/lu";
import { useState } from "react";
import ProfitLines from "./ProfitLines";
import { calcProfit, toNumber } from "@/app/lib/profit";

const FIELDS = [
  ["rate", "Load pays ($)"],
  ["loadedMiles", "Loaded miles"],
  ["emptyMiles", "Empty miles"],
  ["mpg", "Miles / gallon"],
  ["fuelPrice", "Fuel price ($)"],
  ["tolls", "Tolls ($)"],
  ["otherPerMile", "Other truck costs per mile ($)"],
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
    <div className="panel" id="calculator">
      <div className="panel-head"><LuBanknote aria-hidden="true" />Profit calculator <small>Example. Change any number.</small></div>
      <div className="panel-body">
        <div className="fields">
          {FIELDS.map(([key, label]) => (
            <label key={key} className={`field${key === "otherPerMile" ? " full" : ""}`}>
              {label}
              <input
                type="number" inputMode="decimal" min="0" step="any" value={values[key]}
                onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              />
              {key === "otherPerMile" && <small>Insurance, truck payment, repairs and your pay</small>}
            </label>
          ))}
        </div>
        <div aria-live="polite">
          {trip ? <ProfitLines trip={trip} /> : <p className="fine">Enter your miles and miles per gallon to see the result.</p>}
        </div>
      </div>
    </div>
  );
}

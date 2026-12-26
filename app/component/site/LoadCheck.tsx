"use client";

import { useState } from "react";
import { calcProfit, usd, usdPerMile } from "@/app/lib/profit";
import { routeMapUrl } from "@/app/lib/mapEmbed";

const TRUCK = { mpg: 6.5, fuelPrice: 3.75, otherPerMile: 0.95 };
const TRIPS: { from: string; to: string; rate: number; loadedMiles: number; emptyMiles: number; tolls: number }[] = [
  { from: "Dallas, TX", to: "Atlanta, GA", rate: 2150, loadedMiles: 780, emptyMiles: 60, tolls: 25 },
  { from: "Chicago, IL", to: "Denver, CO", rate: 1750, loadedMiles: 1005, emptyMiles: 180, tolls: 25 },
  { from: "Los Angeles, CA", to: "Phoenix, AZ", rate: 1100, loadedMiles: 375, emptyMiles: 40, tolls: 0 },
];
const STEP = 25;
const city = (place: string) => place.split(",")[0];

/** The home page's opening screen: pick a trip, move what the load pays and see what is left. */
export default function LoadCheck() {
  const [trip, setTrip] = useState(TRIPS[0]);
  const [rate, setRate] = useState(TRIPS[0].rate);

  const result = calcProfit({ ...trip, ...TRUCK, rate })!;
  const breakEven = result.totalCost;
  const max = Math.ceil((breakEven * 2) / 100) * 100;
  const even = breakEven / max;
  const loss = result.profit < 0;

  return (
    <div className={`check-load${loss ? " loss" : ""}`}>
      <div className="check-trips" role="group" aria-label="Choose a trip">
        {TRIPS.map((t) => (
          <button key={t.from} type="button" aria-pressed={t === trip} onClick={() => { setTrip(t); setRate(t.rate); }}>{city(t.from)} → {city(t.to)}</button>
        ))}
      </div>
      {/* The key loads a new map without adding a step to the Back button. */}
      <iframe key={trip.from} className="check-map" title={`Google map of the drive from ${trip.from} to ${trip.to}`} src={routeMapUrl(trip.from, trip.to)} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      <div className="check-body">
        <label className="check-rate">
          <span>This load pays<b>{usd(rate)}</b></span>
          <input type="range" min={0} max={max} step={STEP} value={rate} aria-valuetext={usd(rate)} style={{ "--even": even } as React.CSSProperties} onChange={(e) => setRate(Number(e.target.value))} />
        </label>
        <div className="check-even" style={{ "--even": even } as React.CSSProperties}>You break even at <b>{usd(breakEven)}</b></div>
        <div className="check-result">
          <div className="check-keep" aria-live="polite">
            <span>{loss ? "You lose about" : "You keep about"}</span>
            <b>{usd(Math.abs(result.profit))}</b>
            <small>{usdPerMile(Math.abs(result.profitPerMile))} {loss ? "lost" : "kept"} for every mile</small>
          </div>
          <dl>
            <div><dt>Fuel for {result.totalMiles.toLocaleString("en-US")} miles</dt><dd>{usd(result.fuel)}</dd></div>
            <div><dt>Tolls</dt><dd>{usd(result.tolls)}</dd></div>
            <div><dt>Other truck costs</dt><dd>{usd(result.other)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}

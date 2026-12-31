import { calcProfit, usd, usdPerMile } from "@/app/lib/profit";

const LOADS = [
  { rate: 2400, loadedMiles: 1000, emptyMiles: 180 },
  { rate: 1900, loadedMiles: 640, emptyMiles: 30, best: true },
];
const BIGGEST = Math.max(...LOADS.map((l) => l.rate));

/** Two loads side by side. Bar lengths are to scale: the full bar is what the load pays. */
export default function LoadCompare() {
  return (
    <>
      <div className="versus">
        {LOADS.map((load) => {
          const trip = calcProfit({ ...load, mpg: 6.5, fuelPrice: 3.75, tolls: 0, otherPerMile: 0.95 })!;
          return (
            <div key={load.rate} className={`ticket${load.best ? " best" : ""}`}>
              <div className="ticket-top">
                <div><small>Load pays</small><b>{usd(load.rate)}</b></div>
                <div className="keep"><small>You keep</small><b>{usd(trip.profit)}</b></div>
              </div>
              <div className="ticket-bar" style={{ width: `${(load.rate / BIGGEST) * 100}%` }}>
                <span style={{ flexGrow: trip.totalCost }}>{usd(trip.totalCost)} costs</span>
                <span className="kept" style={{ flexGrow: trip.profit }} />
              </div>
              <p>{load.loadedMiles.toLocaleString("en-US")} loaded and {load.emptyMiles} empty miles. You keep {usdPerMile(trip.profitPerMile)} a mile.{load.best && <span className="pill">Better load</span>}</p>
            </div>
          );
        })}
      </div>
      <p className="fine">Both loads: 6.5 miles per gallon, diesel at $3.75, other truck costs of $0.95 a mile, no tolls.</p>
    </>
  );
}

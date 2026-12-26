import { calcProfit, usd, usdPerMile } from "@/app/lib/profit";

const LOADS = [
  { rate: 2400, loadedMiles: 1000, emptyMiles: 180 },
  { rate: 1900, loadedMiles: 640, emptyMiles: 30, best: true },
];

export default function LoadCompare() {
  return (
    <>
      <div className="table">
        <div className="tr"><div>Load pays</div><div>Miles</div><div>Trip costs</div><div>You keep</div></div>
        {LOADS.map((load) => {
          const trip = calcProfit({ ...load, mpg: 6.5, fuelPrice: 3.75, tolls: 0, otherPerMile: 0.95 })!;
          return (
            <div key={load.rate} className={`tr${load.best ? " best" : ""}`}>
              <div><b>{usd(load.rate)} load{load.best && <span className="pill">Better load</span>}</b><small>{load.loadedMiles.toLocaleString("en-US")} loaded + {load.emptyMiles} empty miles</small></div>
              <div>{trip.totalMiles.toLocaleString("en-US")}</div>
              <div>{usd(trip.totalCost)}</div>
              <div className="keep"><b>{usd(trip.profit)}</b><small>{usdPerMile(trip.profitPerMile)} a mile</small></div>
            </div>
          );
        })}
      </div>
      <p className="fine">Example: 6.5 miles per gallon, diesel at $3.75, other truck costs of $0.95 a mile, no tolls.</p>
    </>
  );
}

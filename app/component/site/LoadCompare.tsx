import { calcProfit, usd, usdPerMile } from "@/app/lib/profit";

const LOADS = [
  { rate: 2400, loadedMiles: 1000, emptyMiles: 180, fill: "#1a56db", text: "#fff" },
  { rate: 1900, loadedMiles: 640, emptyMiles: 30, fill: "#ffd23f", text: "#0f1520" },
];
const BIGGEST = Math.max(...LOADS.map((l) => l.rate));

export default function LoadCompare() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, minWidth: 0 }}>
      {LOADS.map((load) => {
        const trip = calcProfit({ ...load, mpg: 6.5, fuelPrice: 3.75, tolls: 0, otherPerMile: 0.95 })!;
        return (
          <div key={load.rate}>
            <div className="lo-bar-top">
              <strong style={{ fontSize: 19 }}>{usd(load.rate)} load</strong>
              <span className="lo-muted">{load.loadedMiles.toLocaleString("en-US")} loaded + {load.emptyMiles} empty miles</span>
            </div>
            <div className="lo-bar" style={{ width: `${(load.rate / BIGGEST) * 100}%` }}>
              <div style={{ width: `${(trip.totalCost / load.rate) * 100}%` }}>Costs {usd(trip.totalCost)}</div>
              <div style={{ flex: 1, background: load.fill, color: load.text }}>{usd(trip.profit)}</div>
            </div>
            <p style={{ marginTop: 8, fontWeight: 600 }}>You keep {usd(trip.profit)}, or {usdPerMile(trip.profitPerMile)} a mile</p>
          </div>
        );
      })}
    </div>
  );
}

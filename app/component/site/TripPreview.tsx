import { LuBedDouble, LuCloudSun, LuFuel, LuUtensils } from "react-icons/lu";
import ProfitLines from "./ProfitLines";
import TripMap from "./TripMap";
import { calcProfit, usd } from "@/app/lib/profit";

const RATE = 2150;
// The same example the profit calculator starts with.
const TRIP = calcProfit({ rate: RATE, loadedMiles: 780, emptyMiles: 60, mpg: 6.5, fuelPrice: 3.75, tolls: 25, otherPerMile: 0.95 })!;

/** An example trip plan, shown at the top of the home page. */
export default function TripPreview() {
  return (
    <div className="preview" role="img" aria-label={`Example trip plan from Dallas to Atlanta: 780 miles, a load that pays ${usd(RATE)} and an estimated profit of ${usd(TRIP.profit)}.`}>
      <div className="preview-map"><TripMap /></div>
      <div className="preview-card">
        <div className="preview-top">
          <small>Example trip</small>
          <strong>Dallas, TX → Atlanta, GA</strong>
          <span>Dry Van · 780 miles · Pays {usd(RATE)}</span>
        </div>
        <div className="preview-body"><ProfitLines trip={TRIP} /></div>
      </div>
      <div className="preview-key">
        <span><LuCloudSun />Weather at both ends</span>
        <span><LuFuel />Truck stops</span>
        <span><LuBedDouble />Rest areas</span>
        <span><LuUtensils />Places to eat</span>
      </div>
    </div>
  );
}

import { LuBanknote, LuCheck, LuCloudSun, LuFlag, LuFuel, LuMapPin, LuRoute, LuSparkles, LuTruck } from "react-icons/lu";
import { calcProfit, usd } from "@/app/lib/profit";
import { SAMPLE_TRIPS, SAMPLE_TRUCK } from "@/app/lib/sampleTrips";

const trip = SAMPLE_TRIPS[0];
const result = calcProfit({ ...trip, ...SAMPLE_TRUCK })!;
const BARS = [
  { label: "Pays", value: trip.rate },
  { label: "Fuel", value: result.fuel },
  { label: "Truck", value: result.other + result.tolls },
  { label: "You keep", value: result.profit },
];

/** The home page picture: a load goes in, the planner sits in the middle, the plan and the profit come out. */
export default function PlanMap() {
  return (
    <div className="plan-map" role="img" aria-label={`A load from ${trip.from} to ${trip.to} goes into the planner. The route, stops, weather and a profit of about ${usd(result.profit)} come out.`}>
      <svg className="wires wide" viewBox="0 0 620 500" preserveAspectRatio="none" aria-hidden="true">
        <path d="M212 104 H270 Q298 104 298 132 V186" />
        <path d="M346 186 V152 Q346 124 374 124 H408" />
        <path d="M262 246 H148 Q120 246 120 274 V318" />
        <path d="M382 246 H484 Q512 246 512 274 V304" />
      </svg>
      <svg className="wires narrow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M24 0 V30 Q24 50 34 50 H40" />
        <path d="M76 0 V30 Q76 50 66 50 H60" />
        <path d="M40 50 H34 Q24 50 24 70 V100" />
        <path d="M60 50 H66 Q76 50 76 70 V100" />
      </svg>
      <div className="plan-tile"><LuRoute /></div>
      <div className="plan-card load">
        <h3>Your load</h3>
        <ul>
          <li className="blue"><LuMapPin />{trip.from}</li>
          <li className="purple"><LuFlag />{trip.to}</li>
          <li className="green"><LuBanknote />Pays {usd(trip.rate)}</li>
          <li className="amber"><LuTruck />Your truck costs</li>
        </ul>
      </div>
      <div className="plan-card trip">
        <h3>Your trip plan</h3>
        <ul>
          <li className="blue"><LuRoute />Route and miles</li>
          <li className="green"><LuFuel />Fuel and rest stops</li>
          <li className="amber"><LuCloudSun />Weather and traffic</li>
          <li className="purple"><LuSparkles />AI trip advice</li>
        </ul>
      </div>
      <div className="plan-card sure">
        <h3>Know before you say yes</h3>
        <ul>
          <li><LuCheck />Empty miles counted</li>
          <li><LuCheck />Fuel and tolls counted</li>
          <li><LuCheck />Profit for every mile</li>
        </ul>
      </div>
      <div className="plan-card keep">
        <h3>You keep about</h3>
        <b>{usd(result.profit)}</b>
        <div className="bars">
          {BARS.map((bar) => <div key={bar.label}><i style={{ height: `${(bar.value / trip.rate) * 100}%` }} /><span>{bar.label}</span></div>)}
        </div>
      </div>
    </div>
  );
}

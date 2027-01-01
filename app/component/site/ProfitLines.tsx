import { LuFuel, LuMilestone, LuWrench } from "react-icons/lu";
import { distanceText, moneyPerDistance, oneDistance, US, type Country } from "@/app/lib/countries";
import { usd, type TripProfit } from "@/app/lib/profit";

export default function ProfitLines({ trip, country = US }: { trip: TripProfit; country?: Country }) {
  const loss = trip.profit < 0;
  return (
    <div className="lines">
      <div className="line"><span><LuFuel aria-hidden="true" />Fuel for {distanceText(country, trip.totalMiles)}</span><b>{usd(trip.fuel)}</b></div>
      <div className="line"><span><LuMilestone aria-hidden="true" />Tolls you entered</span><b>{usd(trip.tolls)}</b></div>
      <div className="line"><span><LuWrench aria-hidden="true" />Other truck costs</span><b>{usd(trip.other)}</b></div>
      <div className={`total${loss ? " loss" : ""}`}>
        <div><strong>{loss ? "You lose about" : "You keep about"}</strong>{moneyPerDistance(country, trip.profitPerMile)} for every {oneDistance(country)} you drive</div>
        <b>{usd(Math.abs(trip.profit))}</b>
      </div>
    </div>
  );
}

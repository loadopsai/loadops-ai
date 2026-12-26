import type { ReactNode } from "react";
import { LuBedDouble, LuCloudRain, LuCloudSun, LuFuel, LuRoute, LuSun, LuUtensils, LuWallet } from "react-icons/lu";
import { calcProfit, usd } from "@/app/lib/profit";

const RATE = 2150, FUEL_BUDGET = 800;
const TRIP = calcProfit({ rate: RATE, loadedMiles: 780, emptyMiles: 60, mpg: 6.5, fuelPrice: 3.75, tolls: 25, otherPerMile: 0.95 })!;
const SHARES = [
  { label: "Fuel", amount: TRIP.fuel, tone: "fuel" },
  { label: "Tolls", amount: TRIP.tolls, tone: "tolls" },
  { label: "Truck costs", amount: TRIP.other, tone: "other" },
  { label: "You keep", amount: TRIP.profit, tone: "keep" },
];

function Part({ icon, tone = "", title, text, wide, children }: { icon: ReactNode; tone?: string; title: string; text: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`card part${wide ? " wide" : ""}`}>
      <div className="part-head"><div className={`tile ${tone}`} aria-hidden="true">{icon}</div><div><h3>{title}</h3><p>{text}</p></div></div>
      <div className="part-show">{children}</div>
    </div>
  );
}

/** What a trip plan holds, each part shown with a small example. */
export default function PlanParts() {
  return (
    <>
      <div className="parts">
        <Part wide icon={<LuRoute />} title="Best route" text="The route on a map, with total miles, drive time and the breaks to plan for.">
          <div className="drive">
            <div><b>780 mi</b>Distance</div>
            <div><b>11.5 hr</b>Drive time</div>
            <div className="break"><b>10 hr</b>Rest to plan</div>
          </div>
        </Part>
        <Part wide icon={<LuBedDouble />} tone="purple" title="Rest areas and fuel stops" text="Truck stops, rest areas and places to eat along your route, mile by mile.">
          <ul className="mile-list">
            <li><span>Mile 189</span><LuFuel />Truck stop<small>Shreveport, LA</small></li>
            <li><span>Mile 405</span><LuBedDouble />Rest area<small>Jackson, MS</small></li>
            <li><span>Mile 640</span><LuUtensils />Place to eat<small>Birmingham, AL</small></li>
          </ul>
        </Part>
        <Part icon={<LuCloudSun />} tone="amber" title="Weather" text="Weather at your pickup and your delivery, so you know what you are driving into.">
          <div className="skies">
            <div><LuSun /><b>61°F</b>Dallas</div>
            <div className="rain"><LuCloudRain /><b>48°F</b>Atlanta</div>
          </div>
        </Part>
        <Part icon={<LuFuel />} title="Fuel cost" text="Worked out from your miles per gallon and fuel price, and checked against your fuel budget.">
          <div className="budget">
            <div><b>{usd(TRIP.fuel)}</b><span>of {usd(FUEL_BUDGET)} budget</span></div>
            <div className="bar"><i style={{ width: `${(TRIP.fuel / FUEL_BUDGET) * 100}%` }} /></div>
          </div>
        </Part>
        <Part icon={<LuWallet />} tone="green" title="Estimated profit" text="What the load leaves you after fuel, the tolls you add and your truck costs.">
          <div className="shares">
            <div className="bar">{SHARES.map((s) => <i key={s.label} className={s.tone} style={{ flexGrow: s.amount }} />)}</div>
            <ul>{SHARES.map((s) => <li key={s.label} className={s.tone}>{s.label}<b>{usd(s.amount)}</b></li>)}</ul>
          </div>
        </Part>
      </div>
      <p className="fine">The numbers here are an example trip from Dallas to Atlanta.</p>
    </>
  );
}

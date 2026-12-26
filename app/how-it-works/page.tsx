import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowRight, LuBanknote, LuFuel, LuMapPin, LuMilestone, LuRoute, LuWallet, LuWrench } from "react-icons/lu";
import LoadCompare from "@/app/component/site/LoadCompare";
import TrialBand from "@/app/component/site/TrialBand";

export const metadata: Metadata = {
  title: "How it works",
  description: "Enter the trip, see the plan, know the profit. How LoadOps AI plans a trip for you.",
};

export default function HowItWorksPage() {
  return (
    <div className="lo">
      <section className="hero">
        <div className="badge"><span className="dot" />Three simple steps</div>
        <h1>How <em>LoadOps AI</em><br />works for you</h1>
        <p className="hero-sub">Enter your trip once. Get the route, weather, stops, fuel cost and profit in one plan.</p>
        <div className="btn-row">
          <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
          <Link href="/pricing" className="btn ghost">See Pricing</Link>
        </div>
      </section>

      <section className="sec alt">
        <div className="sec-head">
          <div className="eyebrow">The process</div>
          <h2>Three steps to <em>a full trip plan</em></h2>
        </div>
        <div className="cards">
          <div className="card"><div className="tile" aria-hidden="true"><LuMapPin /></div><h3>1. Enter the trip</h3><p>Add the pickup, delivery, truck type, load weight and fuel budget. Then add what the load pays.</p></div>
          <div className="card"><div className="tile green" aria-hidden="true"><LuWallet /></div><h3>2. See the profit</h3><p>The planner finds the miles and works out your fuel, tolls and truck costs. You see what is left for you.</p></div>
          <div className="card"><div className="tile purple" aria-hidden="true"><LuRoute /></div><h3>3. Plan the drive</h3><p>Check the map, drive time, breaks and weather, with fuel, rest areas and places to eat along the route.</p></div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">The numbers</div>
          <h2>How we work out <em>your profit</em></h2>
          <p className="sec-sub">No hidden guesses. Every cost comes from the route or from numbers you enter.</p>
        </div>
        <div className="steps">
          <div className="step"><div className="step-n" aria-hidden="true"><LuBanknote /></div><h3>What the load pays</h3><p>The rate you are offered for the trip.</p></div>
          <div className="step"><div className="step-n" aria-hidden="true"><LuFuel /></div><h3>Less fuel</h3><p>All your miles, divided by your miles per gallon, times your fuel price.</p></div>
          <div className="step"><div className="step-n" aria-hidden="true"><LuMilestone /></div><h3>Less tolls</h3><p>The amount you type in. Truck tolls depend on your axles and passes, so we do not guess.</p></div>
          <div className="step"><div className="step-n" aria-hidden="true"><LuWrench /></div><h3>Less truck costs</h3><p>Insurance, truck payment, repairs and your own pay, for each mile.</p></div>
        </div>
      </section>

      <section className="sec alt">
        <div className="sec-head">
          <div className="eyebrow">Why it matters</div>
          <h2>The highest rate can be <em>the worse load</em></h2>
          <p className="sec-sub">Longer trips and empty miles burn fuel and wear out the truck. Compare what each load leaves you.</p>
        </div>
        <LoadCompare />
      </section>

      <TrialBand />
    </div>
  );
}

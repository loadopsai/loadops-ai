import type { Metadata } from "next";
import LoadCompare from "@/app/component/site/LoadCompare";
import TrialBand from "@/app/component/site/TrialBand";

export const metadata: Metadata = {
  title: "How it works",
  description: "Enter the load, see the profit, plan the drive. How LoadOps AI works out what a load leaves you.",
};

export default function HowItWorksPage() {
  return (
    <div className="lo">
      <section className="lo-wrap">
        <h1 style={{ maxWidth: "15em" }}>Enter the load, see the profit, plan the drive</h1>
        <div className="lo-lane" />
        <div className="lo-three">
          <div><h3>Enter the load</h3><p className="lo-muted">Add the pickup, delivery and what the load pays. Add the empty miles you drive to reach it.</p></div>
          <div><h3>See the profit</h3><p className="lo-muted">The planner finds the miles and works out fuel from your own miles per gallon and fuel price. Your truck costs are saved for next time.</p></div>
          <div><h3>Plan the drive</h3><p className="lo-muted">Check the map, drive time, breaks and weather, with fuel stops and rest areas near your pickup.</p></div>
        </div>
      </section>
      <section className="lo-dark">
        <div className="lo-wrap">
          <h2>How we work out your profit</h2>
          <div className="lo-lane" />
          <div className="lo-three">
            <div><h3>Fuel</h3><p>Loaded and empty miles, divided by your miles per gallon, times your fuel price.</p></div>
            <div><h3>Tolls</h3><p>The amount you type in. We do not guess tolls, because truck tolls depend on your axles and passes.</p></div>
            <div><h3>Other truck costs</h3><p>Your cost per mile for insurance, truck payment, repairs and your own pay, times all your miles.</p></div>
          </div>
          <p className="lo-note">What the load pays, less these three, is your estimated profit.</p>
        </div>
      </section>
      <section className="lo-wrap lo-two">
        <div className="lo-stack">
          <h2>Why the highest rate is not always the best load</h2>
          <p>Longer trips and empty miles burn fuel and wear out the truck. Compare what each load leaves you, not what it pays.</p>
          <p className="lo-small lo-muted">Example: 6.5 miles per gallon, diesel at $3.75, other truck costs of $0.95 a mile, no tolls.</p>
        </div>
        <LoadCompare />
      </section>
      <TrialBand />
    </div>
  );
}

import Link from "next/link";
import Faq from "./component/site/Faq";
import LoadCompare from "./component/site/LoadCompare";
import Plans from "./component/site/Plans";
import ProfitCalculator from "./component/site/ProfitCalculator";
import RoadPicture from "./component/site/RoadPicture";
import TrialBand from "./component/site/TrialBand";
import { FAQ } from "./lib/faq";

export default function HomePage() {
  return (
    <div className="lo">
      <div className="lo-blue">
        <section className="lo-two lo-hero">
          <div className="lo-stack">
            <h1>Know what a load really pays before you take it</h1>
            <p className="lo-lead">Enter the pickup, delivery and rate. See the miles, fuel and estimated profit, then plan the drive. Built for owner-operators and small fleets.</p>
            <Link href="/signup" className="lo-btn">Start 7-day free trial</Link>
            <p className="lo-small">No card needed. After 7 days, plans start at $15 a month.</p>
          </div>
          <ProfitCalculator />
        </section>
        <RoadPicture />
      </div>

      <section className="lo-wrap lo-two">
        <div className="lo-stack">
          <h2>A $2,400 load can pay you less than a $1,900 one</h2>
          <p>The bigger check often comes with more miles, and more of them empty. Check both loads first and take the one that leaves more in your pocket.</p>
          <p className="lo-small lo-muted">Example: 6.5 miles per gallon, diesel at $3.75, other truck costs of $0.95 a mile, no tolls.</p>
        </div>
        <LoadCompare />
      </section>

      <section className="lo-dark">
        <div className="lo-wrap">
          <h2 style={{ maxWidth: "17em" }}>One plan for the whole trip, from pickup to delivery</h2>
          <div className="lo-lane" />
          <div className="lo-three">
            <div><h3>At pickup</h3><p>Weather and traffic where you load, with nearby fuel stops and rest areas, so you start the day ready.</p></div>
            <div><h3>On the road</h3><p>Route map, total miles and drive time, the breaks to plan for, and what the fuel will cost in your truck.</p></div>
            <div><h3>At delivery</h3><p>Weather at the drop, your profit and rate per mile, and tips on when to leave and the chance of a load back.</p></div>
          </div>
          <p className="lo-note">Every figure is an estimate. LoadOps AI is not a truck GPS. Check height, weight and road limits before you drive.</p>
        </div>
      </section>

      <section className="lo-wrap">
        <h2 style={{ marginBottom: 32 }}>Made for people who choose their own loads</h2>
        <div className="lo-three">
          <div><h3>Owner-operators</h3><p className="lo-muted">Decide on a load in the cab, before you call the broker back.</p></div>
          <div><h3>Small fleets</h3><p className="lo-muted">Check loads for up to 5 trucks and send each one where it earns.</p></div>
          <div><h3>Independent dispatchers</h3><p className="lo-muted">Show your carriers what a load leaves them, not only what it pays.</p></div>
        </div>
        <p className="lo-muted" style={{ marginTop: 32 }}><strong style={{ color: "#0f1520" }}>Works for</strong> dry van, reefer, flatbed, step deck, box truck, cargo van, hotshot, tanker and power only.</p>
      </section>

      <section className="lo-wrap tight-top"><Plans /></section>

      <section className="lo-wrap tight-top lo-two top">
        <div className="lo-stack">
          <h2>Questions drivers ask</h2>
          <p className="lo-muted">Something else? <Link href="/contact-us">Send us a message</Link>. We reply within 1 business day.</p>
        </div>
        <Faq items={[FAQ.sources, FAQ.loadBoard, FAQ.gps, FAQ.trialEnd]} />
      </section>

      <TrialBand />
    </div>
  );
}

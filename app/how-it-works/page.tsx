import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LuArrowRight, LuBanknote, LuFuel, LuMilestone, LuWrench } from "react-icons/lu";
import LoadCompare from "@/app/component/site/LoadCompare";
import ProductVideo from "@/app/component/site/ProductVideo";
import TrialBand from "@/app/component/site/TrialBand";
import { calcProfit, usd, usdPerMile } from "@/app/lib/profit";
import loadScreen from "@/app/screens/step-load.webp";
import profitScreen from "@/app/screens/step-profit.webp";
import stopsScreen from "@/app/screens/step-stops.webp";

export const metadata: Metadata = {
  title: "How it works",
  description: "Enter the trip, see the plan, know the profit. How LoadOps AI plans a trip for you.",
};

const STEPS = [
  { screen: loadScreen, alt: "The planner form with a pickup, a delivery, the weight and what the load pays", title: "Enter the load", text: "Pickup, delivery, truck type and weight. Then what the load pays and what your truck costs to run." },
  { screen: profitScreen, alt: "The plan with miles, drive time, fuel cost, tolls and estimated profit", title: "See what you keep", text: "The planner finds the miles and takes off your fuel, tolls and truck costs." },
  { screen: stopsScreen, alt: "A list of truck stops along the route, each with its mile", title: "Plan the drive", text: "Fuel, rest areas and places to eat in the order you reach them, with the weather at both ends." },
];

const RATE = 2150;
const TRIP = calcProfit({ rate: RATE, loadedMiles: 780, emptyMiles: 60, tolls: 25, mpg: 6.5, fuelPrice: 3.75, otherPerMile: 0.95 })!;
const BILL = [
  { icon: <LuBanknote />, title: "What the load pays", text: "The rate you are offered.", amount: usd(RATE) },
  { icon: <LuFuel />, title: "Less fuel", text: `${TRIP.totalMiles} miles at 6.5 miles per gallon, diesel at $3.75.`, amount: `−${usd(TRIP.fuel)}` },
  { icon: <LuMilestone />, title: "Less tolls", text: "The amount you type in.", amount: `−${usd(TRIP.tolls)}` },
  { icon: <LuWrench />, title: "Less truck costs", text: "Insurance, truck payment, repairs and your own pay, at $0.95 a mile.", amount: `−${usd(TRIP.other)}` },
];

export default function HowItWorksPage() {
  return (
    <div className="lo">
      <section className="hero home">
        <div>
          <div className="badge"><span className="dot" />Three simple steps</div>
          <h1>How <em>LoadOps AI</em><br />works for you</h1>
          <p className="hero-sub">Enter your trip once. Get the route, weather, stops, fuel cost and profit in one plan.</p>
          <div className="btn-row">
            <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
            <Link href="/pricing" className="btn ghost">See Pricing</Link>
          </div>
        </div>
        <ProductVideo />
      </section>

      <section className="sec alt">
        <div className="sec-head">
          <div className="eyebrow">The process</div>
          <h2>Three steps to <em>a full trip plan</em></h2>
        </div>
        <ol className="shots">
          {STEPS.map((s, i) => (
            <li key={s.title} className="shot">
              <div className="shot-screen"><Image src={s.screen} alt={s.alt} sizes="(max-width: 960px) 80vw, 340px" /></div>
              <div className="shot-text"><span>Step {i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="sec split">
        <div>
          <div className="eyebrow">The numbers</div>
          <h2>How we work out <em>your profit</em></h2>
          <p className="sec-sub">No hidden guesses. Every cost comes from the route or from numbers you enter.</p>
          <p className="sec-sub">Truck tolls depend on your axles and passes, so you type them in. Your truck and its costs are saved in your account for the next load.</p>
        </div>
        <div className="panel bill">
          {BILL.map((b) => (
            <div key={b.title} className="bill-row">
              <i aria-hidden="true">{b.icon}</i>
              <div><h3>{b.title}</h3><p>{b.text}</p></div>
              <b>{b.amount}</b>
            </div>
          ))}
          <div className="bill-end">
            <div><h3>You keep about</h3><p>{usdPerMile(TRIP.profitPerMile)} for every mile you drive</p></div>
            <b>{usd(TRIP.profit)}</b>
          </div>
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

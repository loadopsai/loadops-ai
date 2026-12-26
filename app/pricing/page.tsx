import type { Metadata } from "next";
import Image from "next/image";
import { LuCloudSun, LuFuel, LuMap, LuWallet } from "react-icons/lu";
import Faq from "@/app/component/site/Faq";
import Plans from "@/app/component/site/Plans";
import Points from "@/app/component/site/Points";
import TrialBand from "@/app/component/site/TrialBand";
import { FAQ } from "@/app/lib/faq";
import planScreen from "@/app/screens/plan.webp";

export const metadata: Metadata = {
  title: "Pricing",
  description: "The full route planner from $15 a month. Free for 7 days, no card needed.",
};

export default function PricingPage() {
  return (
    <div className="lo">
      <section className="hero price-hero">
        <div className="badge green"><span className="dot" />Simple pricing</div>
        <h1>The full route planner,<br />from <em>$15 a month</em></h1>
        <p className="hero-sub">Start with 7 free days. Pay only if it helps you pick better loads.</p>
        <Plans />
        <div className="proof"><span><b>No</b> setup fee</span><span><b>No</b> card for the trial</span><span><b>Cancel</b> anytime</span></div>
        <p className="fine">Pay with the same email you use to log in, so your plan switches on by itself. Payments are handled by Gumroad.</p>
      </section>
      <section className="sec alt split">
        <div>
          <div className="eyebrow">In both plans</div>
          <h2>Everything you need <em>to check a load</em></h2>
          <p className="sec-sub">The only difference between the plans is how many trucks you run.</p>
          <Points items={[
            { icon: <LuWallet />, title: "Profit for each trip", text: "What is left after fuel, tolls and your own truck costs." },
            { icon: <LuMap />, title: "Route on Google Maps", text: "Miles, drive time and when you will need a break." },
            { icon: <LuFuel />, title: "Stops along the way", text: "Truck stops, rest areas and places to eat, each with its mile." },
            { icon: <LuCloudSun />, title: "Weather and traffic", text: "Weather at pickup and delivery, and traffic at pickup now." },
          ]} />
        </div>
        <Image className="screen" src={planScreen} alt="A finished trip plan with miles, drive time, fuel cost, tolls and estimated profit" sizes="(max-width: 960px) 92vw, 600px" />
      </section>
      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">Questions</div>
          <h2>Before you <em>pay</em></h2>
        </div>
        <Faq items={[
          FAQ.trialEnd,
          { q: "What is the difference between the plans?", a: "Both include the full planner. Solo is for one truck. Fleet and dispatcher is for up to 5 trucks." },
          { q: "Does it renew?", a: "Yes. Monthly plans renew each month and yearly plans each year, until you cancel." },
          { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co and we will help you." },
        ]} />
      </section>
      <TrialBand />
    </div>
  );
}

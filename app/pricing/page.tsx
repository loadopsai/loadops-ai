import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import Faq from "@/app/component/site/Faq";
import Plans from "@/app/component/site/Plans";
import TrialBand from "@/app/component/site/TrialBand";
import { FAQ } from "@/app/lib/faq";

export const metadata: Metadata = {
  title: "Pricing",
  description: "The full route planner from $15 a month. Free for 7 days, no card needed.",
};

export default function PricingPage() {
  return (
    <div className="lo">
      <section className="hero">
        <div className="badge green"><span className="dot" />Simple pricing</div>
        <h1>The full route planner,<br />from <em>$15 a month</em></h1>
        <p className="hero-sub">Start with 7 free days. Pay only if it helps you pick better loads.</p>
        <div className="btn-row"><Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link></div>
        <div className="proof"><span>No setup fee</span><span>No card for the trial</span><span>Cancel anytime</span></div>
      </section>
      <section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">Plans</div>
          <h2>Choose your <em>plan</em></h2>
          <p className="sec-sub">Both plans include the full planner. The only difference is how many trucks you run.</p>
        </div>
        <Plans />
        <p className="fine" style={{ textAlign: "center" }}>Pay with the same email you use to log in, so your plan switches on by itself. Payments are handled by Gumroad.</p>
      </section>
      <section className="sec">
        <div className="sec-head center">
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

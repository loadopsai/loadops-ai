import type { Metadata } from "next";
import Link from "next/link";
import Faq from "@/app/component/site/Faq";
import Plans from "@/app/component/site/Plans";
import { FAQ } from "@/app/lib/faq";

export const metadata: Metadata = {
  title: "Pricing",
  description: "The full route planner from $15 a month. Free for 7 days, no card needed.",
};

export default function PricingPage() {
  return (
    <div className="lo">
      <section className="lo-wrap">
        <div className="lo-stack" style={{ marginBottom: 56 }}>
          <h1>Pick better loads from $15 a month</h1>
          <p className="lo-lead">Start with the free trial. Pay only if it helps you pick better loads.</p>
          <Link href="/signup" className="lo-btn">Start 7-day free trial</Link>
        </div>
        <Plans checkout title="Ready to choose a plan?" />
        <p className="lo-muted" style={{ marginTop: 24 }}>Pay with the same email you use to log in, so your plan switches on by itself. Payments are handled by Gumroad.</p>
      </section>
      <section className="lo-wrap tight-top lo-two top">
        <h2>Before you pay</h2>
        <Faq items={[
          FAQ.trialEnd,
          { q: "What is the difference between the plans?", a: "Both include the full planner. Solo is for one truck. Fleet and dispatcher is for up to 5 trucks." },
          { q: "Does it renew?", a: "Yes. Monthly plans renew each month and yearly plans each year, until you cancel." },
          { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co and we will help you." },
        ]} />
      </section>
    </div>
  );
}

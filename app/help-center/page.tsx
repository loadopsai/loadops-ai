import type { Metadata } from "next";
import Link from "next/link";
import Faq from "@/app/component/site/Faq";
import { FAQ } from "@/app/lib/faq";

export const metadata: Metadata = { title: "Help", description: "Answers about the route planner, your trial, billing and your account." };

const SECTIONS = [
  { title: "Using the planner", items: [
    { q: "How do I plan a trip?", a: "Open the route planner, enter the pickup, delivery and what the load pays, then press Plan this trip." },
    { q: "What are other truck costs per mile?", a: "Everything except fuel and tolls: insurance, truck payment, repairs, tires and your own pay. Add up a month of these costs and divide by the miles you drove that month." },
    { q: "Why are tolls zero?", a: "The planner does not know your truck tolls. If your route has them, type the amount in and the profit updates." },
    FAQ.sources, FAQ.gps, FAQ.loadBoard,
  ] },
  { title: "Trial and billing", items: [
    FAQ.trialEnd,
    { q: "I paid but the planner is still locked", a: "Your plan is matched by email. If you paid with a different email from the one you log in with, write to support@loadopsai.co and we will fix it." },
    { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co." },
  ] },
  { title: "Your account", items: [
    { q: "How do I reset my password?", a: "On the log in page, type your email and choose Forgot password. We email you a link to set a new one." },
    { q: "How do I delete my account?", a: "Email support@loadopsai.co from the address on your account." },
  ] },
];

export default function HelpPage() {
  return (
    <div className="lo">
      <div className="lo-wrap">
        <div className="lo-stack">
          <h1>Help</h1>
          <p className="lo-lead">Can&apos;t find your answer? <Link href="/contact-us">Send us a message</Link>. We reply within 1 business day.</p>
        </div>
        {SECTIONS.map((s) => (
          <section key={s.title} className="lo-two top" style={{ marginTop: 64 }}>
            <h2>{s.title}</h2>
            <Faq items={s.items} />
          </section>
        ))}
      </div>
    </div>
  );
}

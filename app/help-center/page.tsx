import { LuCreditCard, LuRoute, LuUser } from "react-icons/lu";
import type { Metadata } from "next";
import { FAQ } from "@/app/lib/faq";
import HelpBrowser, { type HelpSection } from "./HelpBrowser";

export const metadata: Metadata = { title: "Help", description: "Answers about the route planner, your trial, billing and your account." };

const SECTIONS: HelpSection[] = [
  { icon: <LuRoute />, title: "Using the planner", items: [
    { q: "How do I plan a trip?", a: "Open the route planner, enter the pickup, delivery and what the load pays, then press Plan this trip." },
    { q: "What are other truck costs per mile?", a: "Everything except fuel and tolls: insurance, truck payment, repairs, tires and your own pay. Add up a month of these costs and divide by the miles you drove that month." },
    { q: "Where are my trucks saved?", a: "In your account, so you see them on your phone and your computer. Solo saves one truck. Fleet and dispatcher saves up to 5." },
    { q: "How do I compare trucks?", a: "Plan a trip, then open Trucks. Set how many empty miles each truck drives to the pickup. The truck that earns the most is marked. This is part of the Fleet plan." },
    { q: "How do I send a trip to my driver?", a: "Plan the trip, open Driver and copy the message. Paste it in a text or WhatsApp. It does not show what the load pays. This is part of the Fleet plan." },
    { q: "What does the mile number on a stop mean?", a: "It is how far into the trip the stop is, counted from your pickup. Always check that your truck can get in and park." },
    { q: "Why are tolls zero?", a: "The planner does not know your truck tolls. If your route has them, type the amount in and the profit updates." },
    FAQ.sources, FAQ.gps, FAQ.loadBoard,
  ] },
  { icon: <LuCreditCard />, title: "Trial and billing", items: [
    FAQ.trialEnd,
    { q: "I paid but the planner is still locked", a: "Your plan is matched by email. If you paid with a different email from the one you log in with, write to support@loadopsai.co and we will fix it." },
    { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co." },
  ] },
  { icon: <LuUser />, title: "Your account", items: [
    { q: "How do I reset my password?", a: "On the log in page, type your email and choose Forgot password. We email you a link to set a new one." },
    { q: "How do I delete my account?", a: "Email support@loadopsai.co from the address on your account." },
  ] },
];

export default function HelpPage() {
  return <div className="lo"><HelpBrowser sections={SECTIONS} /></div>;
}

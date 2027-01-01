import { LuCreditCard, LuRoute, LuUser } from "react-icons/lu";
import type { Metadata } from "next";
import { FAQ } from "@/app/lib/faq";
import { CANADA_OPEN } from "@/app/lib/countries";
import { PAID_TRIPS_DAYS, PLANS, SOLO_TRUCK_CHANGE_DAYS, SOLO_TRUCK_CHANGES } from "@/app/lib/plans";
import HelpBrowser, { type HelpSection } from "./HelpBrowser";

export const metadata: Metadata = { title: "Help", description: "Answers about the route planner, your trial, billing and your account." };

const SECTIONS: HelpSection[] = [
  { icon: <LuRoute />, title: "Using the planner", items: [
    { q: "How do I plan a trip?", a: "Open the route planner, enter the pickup, delivery and what the load pays, then press Plan this trip." },
    ...(CANADA_OPEN ? [{ q: "Can I use it in Canada?", a: "Yes. Choose Canada at the top of the planner. You then see Canadian dollars, kilometres, litres, kilograms and Celsius, and Canada's driving hours. Each country keeps its own truck costs, so check your fuel price and other costs after you switch. We do not change money from one currency to another. Trips between two places in Canada stay in Canada, unless you allow US roads or there is no other road." }] : []),
    { q: "What are other truck costs per mile?", a: "Everything except fuel and tolls: insurance, truck payment, repairs, tires and your own pay. Add up a month of these costs and divide by the miles you drove that month." },
    { q: "Where are my trucks saved?", a: "In your account, so you see them on your phone and your computer. Solo saves one truck. Fleet and dispatcher saves up to 5." },
    { q: "I got a new truck. Can I change it on Solo?", a: `Yes. Change the name or type in the planner and plan a trip. You can do this ${SOLO_TRUCK_CHANGES} times in ${SOLO_TRUCK_CHANGE_DAYS} days. If you run more than one truck, choose Fleet.` },
    { q: "How do I compare trucks?", a: "Plan a trip, then open Trucks. Set how many empty miles each truck drives to the pickup. The truck that earns the most is marked. This is part of the Fleet plan." },
    { q: "How do I compare loads?", a: "Plan a trip and press Save This Load. Do the same for the next one, then open My loads to see them side by side. This is part of the Fleet plan." },
    { q: "How does the weekly report work?", a: "In My loads, press I Took This Load and choose the day. Weekly report adds up the loads you took from Monday to Sunday for each truck. If the real miles, tolls or pay were different, press Edit and change them." },
    { q: "How many trips can I plan?", a: `Solo can plan ${PLANS[0].tripsPerMonth} trips and Fleet ${PLANS[1].tripsPerMonth} trips in any ${PAID_TRIPS_DAYS} days. The planner shows how many you have left.` },
    { q: "Does changing the price use another trip?", a: "No. If the pickup and delivery stay the same, you can change the price, load weight, truck costs and tolls for 30 minutes without using another trip. A truck of another size can need another road, so that uses a trip. Saved loads never use a trip." },
    { q: "How do I send a trip to my driver?", a: "Plan the trip, open Driver and copy the message. Paste it in a text or WhatsApp. It does not show what the load pays. This is part of the Fleet plan." },
    { q: "What does the mile number on a stop mean?", a: "It is how far into the trip the stop is, counted from your pickup. Always check that your truck can get in and park." },
    { q: "Why are tolls zero?", a: "The planner does not know your truck tolls. If your route has them, type the amount in and the profit updates." },
    FAQ.sources, FAQ.gps, FAQ.loadBoard,
  ] },
  { icon: <LuCreditCard />, title: "Trial and billing", items: [
    FAQ.trialEnd,
    { q: "I paid but the planner is still locked", a: "Your plan is matched by email. If you paid with a different email from the one you log in with, write to support@loadopsai.co and we will fix it." },
    { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co." },
    FAQ.refund,
  ] },
  { icon: <LuUser />, title: "Your account", items: [
    { q: "How do I reset my password?", a: "On the log in page, type your email and choose Forgot password. We email you a link to set a new one." },
    { q: "How do I delete my account?", a: "Email support@loadopsai.co from the address on your account." },
  ] },
];

export default function HelpPage() {
  return <div className="lo"><HelpBrowser sections={SECTIONS} /></div>;
}

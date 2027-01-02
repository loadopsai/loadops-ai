import type { Metadata } from "next";
import Image from "next/image";
import { LuCalendarDays, LuCloudSun, LuColumns3, LuFuel, LuHistory, LuMap, LuScale, LuSend, LuTruck, LuWallet } from "react-icons/lu";
import Faq from "@/app/component/site/Faq";
import Plans from "@/app/component/site/Plans";
import Points from "@/app/component/site/Points";
import TrialBand from "@/app/component/site/TrialBand";
import { FAQ } from "@/app/lib/faq";
import { PAID_TRIPS_DAYS, PLANS, REFUND_DAYS, TRIAL_OFFER } from "@/app/lib/plans";
import planScreen from "@/app/screens/plan.webp";
import trucksScreen from "@/app/screens/trucks.webp";
import weekScreen from "@/app/screens/week.webp";

export const metadata: Metadata = {
  title: "Pricing",
  description: `The full route planner from $${PLANS[0].monthly.price} a month. ${TRIAL_OFFER}, no card needed.`,
};

export default function PricingPage() {
  return (
    <div className="lo">
      <section className="hero price-hero">
        <div className="badge green"><span className="dot" />Simple pricing</div>
        <h1>The full route planner,<br />from <em>$15 a month</em></h1>
        <p className="hero-sub">One bad load can cost more than a month of Fleet. {TRIAL_OFFER}, then decide.</p>
        <Plans />
        <div className="proof"><span><b>No</b> card for the trial</span><span><b>Cancel</b> anytime</span><span><b>{REFUND_DAYS}-day</b> refund</span></div>
        <p className="fine">Get a full refund within {REFUND_DAYS} days of your first payment. Pay with the same email you use to log in, so your plan switches on by itself. No account yet? Pay first, then sign up with that email. Payments are handled by Gumroad.</p>
      </section>
      <section className="sec alt split">
        <div>
          <div className="eyebrow">In both plans</div>
          <h2>Everything you need <em>to check a load</em></h2>
          <p className="sec-sub">Every plan has the full planner. Fleet adds more trucks and tools for dispatchers.</p>
          <Points items={[
            { icon: <LuWallet />, title: "Profit for each trip", text: "What is left after fuel, tolls and your own truck costs." },
            { icon: <LuMap />, title: "Route on a map", text: "Miles, drive time and when you will need a break." },
            { icon: <LuFuel />, title: "Stops along the way", text: "Truck stops, rest areas and places to eat, each with its mile." },
            { icon: <LuCloudSun />, title: "Weather and traffic", text: "Weather at pickup and delivery, and traffic at pickup now." },
          ]} />
        </div>
        <Image className="screen" src={planScreen} alt="A finished trip plan with miles, drive time, fuel cost, tolls and estimated profit" sizes="(max-width: 960px) 92vw, 600px" />
      </section>
      <section className="sec split">
        <Image className="screen" src={trucksScreen} alt="Three trucks compared on one load, with the truck that earns the most marked" sizes="(max-width: 960px) 92vw, 600px" />
        <div>
          <div className="eyebrow">Only in Fleet</div>
          <h2>Send the truck <em>that earns the most</em></h2>
          <Points items={[
            { icon: <LuTruck />, title: "Up to 5 saved trucks", text: "Each truck keeps its own type, miles per gallon and cost per mile." },
            { icon: <LuScale />, title: "Compare trucks on each load", text: "Set how far each truck is from the pickup and see what each one keeps." },
            { icon: <LuSend />, title: "Send the trip to your driver", text: "The route and stops in one message. It leaves out what the load pays." },
          ]} />
        </div>
      </section>
      <section className="sec alt split">
        <div>
          <div className="eyebrow">Only in Fleet</div>
          <h2>See what each truck <em>earned this week</em></h2>
          <Points items={[
            { icon: <LuCalendarDays />, title: "Weekly profit report", text: "Loads, miles, costs and profit for every truck, next to the week before." },
            { icon: <LuColumns3 />, title: "Compare loads side by side", text: "Save the loads you are offered and see which one keeps you the most." },
            { icon: <LuHistory />, title: "Trip history", text: "The loads you took, with the real miles, tolls and pay you enter." },
          ]} />
        </div>
        <Image className="screen" src={weekScreen} alt="A weekly report with total profit, costs and miles, and what each of three trucks earned" sizes="(max-width: 960px) 92vw, 600px" />
      </section>
      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">Questions</div>
          <h2>Before you <em>pay</em></h2>
        </div>
        <Faq items={[
          FAQ.trialEnd,
          { q: "What is the difference between the plans?", a: "Both include the full planner. Solo saves one truck. Fleet and dispatcher saves up to 5 and shows which one earns the most on a load. It also compares loads, keeps your trip history, gives you a weekly profit report for each truck and makes a trip message for your driver." },
          { q: "What counts as a trip?", a: `Each new pickup and delivery you plan counts as one trip. Changing the price, truck costs, weight or tolls for the same trip does not, for 30 minutes. A truck of another size needs a new route, so it does. Opening saved loads never does. Solo has ${PLANS[0].tripsPerMonth} trips and Fleet has ${PLANS[1].tripsPerMonth} in any ${PAID_TRIPS_DAYS} days.` },
          { q: "Can I move from Solo to Fleet?", a: "Yes. Buy Fleet with the same email, then cancel Solo from its Gumroad receipt so you do not pay for both. Your truck stays saved." },
          { q: "Does it renew?", a: "Yes. Monthly plans renew each month and yearly plans each year, until you cancel." },
          { q: "How do I cancel?", a: "Use the link in your Gumroad receipt, or email support@loadopsai.co and we will help you." },
          FAQ.refund,
        ]} />
      </section>
      <TrialBand />
    </div>
  );
}

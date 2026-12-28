import Link from "next/link";
import { LuArrowRight, LuTruck, LuUndo2, LuUsers, LuWrench, LuZap } from "react-icons/lu";
import Faq from "./component/site/Faq";
import LoadCheck from "./component/site/LoadCheck";
import LoadCompare from "./component/site/LoadCompare";
import PlanMap from "./component/site/PlanMap";
import ProductVideo from "./component/site/ProductVideo";
import Points from "./component/site/Points";
import ProfitCalculator from "./component/site/ProfitCalculator";
import TrialBand from "./component/site/TrialBand";
import { FAQ } from "./lib/faq";
import { PLANS, TRIAL_OFFER, TRIAL_TRIPS } from "./lib/plans";

const [SOLO, FLEET] = PLANS;

export default function HomePage() {
  return (
    <div className="lo home-page">
      <section className="hero start">
        <div>
          <div className="badge"><span className="dot" />Route planner for truckers</div>
          <h1>See your real <em>profit</em><br />before you drive</h1>
          <p className="hero-sub">Enter the pickup, the delivery and what it pays. Get your route, fuel cost, weather, truck stops and the profit left for you.</p>
          <div className="btn-row">
            <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
            <Link href="/how-it-works" className="btn ghost">See How It Works</Link>
          </div>
          <div className="proof"><span><b>{TRIAL_TRIPS} trips</b> free</span><span><b>No</b> card needed</span><span><b>Cancel</b> anytime</span></div>
        </div>
        <PlanMap />
      </section>

      <section className="sec">
        <div className="sec-head center">
          <div className="eyebrow">Check a load</div>
          <h2>Move the price. <em>See what you keep.</em></h2>
          <p className="sec-sub">Pick a trip and change what it pays. The answer changes with it.</p>
        </div>
        <div className="front-show">
          <LoadCheck />
          <p className="fine">Worked out with 6.5 miles per gallon, diesel at $3.75 and $0.95 a mile for other truck costs.</p>
        </div>
      </section>

      <section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">See it work</div>
          <h2>See the whole drive <em>before you start the truck.</em></h2>
          <p className="sec-sub">Enter the load once. Your profit, costs, stops and weather are in one plan.</p>
        </div>
        <ProductVideo />
      </section>

      <section className="sec">
        <div className="sec-head center">
          <div className="eyebrow">Compare loads</div>
          <h2>The bigger check is not always <em>the better load.</em></h2>
          <p className="sec-sub">More miles, and more of them empty, can eat the difference.</p>
        </div>
        <LoadCompare />
      </section>

      <section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">Profit first</div>
          <h2>Now try it with <em>your own truck.</em></h2>
          <p className="sec-sub">Put in a load you were offered this week. No account needed.</p>
        </div>
        <div className="split">
          <Points items={[
            { icon: <LuWrench />, title: "Your truck, your costs", text: "Use your own miles per gallon, fuel price and cost per mile." },
            { icon: <LuUndo2 />, title: "Empty miles count too", text: "The miles you drive to reach the load are part of the cost." },
            { icon: <LuZap />, title: "The answer updates as you type", text: "Change the rate and see if the load is still worth it." },
          ]} />
          <ProfitCalculator />
        </div>
      </section>

      <section className="sec">
        <div className="sec-head center">
          <div className="eyebrow">Who it is for</div>
          <h2>Built for the people <em>who move freight.</em></h2>
          <p className="sec-sub">{TRIAL_OFFER}. Keep it if it helps you pick better loads.</p>
        </div>
        <div className="roles">
          <div className="role">
            <div className="role-top">
              <div className="role-row"><div className="tile" aria-hidden="true"><LuTruck /></div><div className="tag">Drivers and carriers</div></div>
              <h3>Built for truck owners</h3>
              <p>Check a load in the cab, before you call the broker back.</p>
              <div className="price"><b>${SOLO.monthly.price}</b> a month for one truck</div>
            </div>
            <ul className="ticks"><li>See profit before you accept</li><li>Know the weather at both ends</li><li>Find fuel, rest and food on the way</li><li>Plan your breaks</li></ul>
            <div className="role-foot"><Link href="/signup?role=carrier" className="btn wide">Join as Carrier<LuArrowRight aria-hidden="true" /></Link></div>
          </div>
          <div className="role purple">
            <div className="role-top">
              <div className="role-row"><div className="tile" aria-hidden="true"><LuUsers /></div><div className="tag">Dispatchers and fleets</div></div>
              <h3>Built for dispatchers</h3>
              <p>Show your carriers what a load leaves them.</p>
              <div className="price"><b>${FLEET.monthly.price}</b> a month for up to 5 trucks</div>
            </div>
            <ul className="ticks"><li>See which truck earns the most</li><li>Compare loads side by side</li><li>Get a weekly profit report for each truck</li><li>Send the trip to your driver</li></ul>
            <div className="role-foot"><Link href="/signup?role=dispatcher" className="btn wide purple">Join as Dispatcher<LuArrowRight aria-hidden="true" /></Link></div>
          </div>
        </div>
      </section>

      <section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">Questions</div>
          <h2>Before you <em>try it</em></h2>
        </div>
        <Faq items={[FAQ.gps, FAQ.loadBoard, FAQ.sources, FAQ.trialEnd]} />
        <p className="fine">All figures are estimates. Check height, weight and road limits before you drive.</p>
      </section>

      <TrialBand />
    </div>
  );
}

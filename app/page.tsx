import Link from "next/link";
import LoadCompare from "./component/site/LoadCompare";
import Points from "./component/site/Points";
import ProfitCalculator from "./component/site/ProfitCalculator";
import TrialBand from "./component/site/TrialBand";

const PLAN_PARTS = [
  { icon: "🗺️", tone: "", title: "Best route", text: "The route on a map, with total miles and drive time." },
  { icon: "🌤️", tone: "amber", title: "Weather", text: "Weather at your pickup and your delivery, so you know what you are driving into." },
  { icon: "⛽", tone: "green", title: "Fuel cost", text: "Worked out from your miles per gallon and fuel price, and checked against your fuel budget." },
  { icon: "🛣️", tone: "purple", title: "Tolls", text: "Add your truck tolls and they are counted in the cost of the trip." },
  { icon: "🛏️", tone: "", title: "Rest areas and fuel stops", text: "Truck stops, rest areas and places to eat along your route, mile by mile." },
  { icon: "💰", tone: "green", title: "Estimated profit", text: "What the load leaves you after fuel, tolls and your truck costs." },
];

const STEPS = [
  { title: "Enter your trip", text: "Add the pickup, delivery, truck type, load weight and fuel budget." },
  { title: "Add what it pays", text: "Enter the load rate and your truck costs. We remember the costs." },
  { title: "See your trip plan", text: "Route, weather, stops, fuel cost and profit, all in one place." },
  { title: "Decide and drive", text: "Take the load if the numbers work, and leave prepared." },
];

export default function HomePage() {
  return (
    <div className="lo">
      <section className="hero">
        <div className="badge"><span className="dot" />Route planner for truckers</div>
        <h1>Plan the best trip.<br />Know your <em>profit</em> first.</h1>
        <p className="hero-sub">Enter your pickup, delivery, truck and load. See the route, weather, fuel cost, rest areas and estimated profit before you drive.</p>
        <div className="btn-row">
          <Link href="/signup" className="btn">Start Free Trial →</Link>
          <Link href="/how-it-works" className="btn ghost">See How It Works</Link>
        </div>
        <div className="proof"><span><b>7-day</b> free trial</span><span><b>No</b> card needed</span><span><b>Cancel</b> anytime</span></div>
      </section>

      <div className="stats">
        <div><b>7<span>-day</span></b>Free trial</div>
        <div><b>$15<span>/mo</span></b>Plans start at</div>
        <div><b>9</b>Truck types</div>
        <div><b>1</b>Plan for the whole trip</div>
      </div>

      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">Your trip plan</div>
          <h2>One trip. One plan.<br /><em>Everything you need to know.</em></h2>
          <p className="sec-sub">No more jumping between maps, weather apps and a calculator. Enter the trip once.</p>
        </div>
        <div className="cards">
          {PLAN_PARTS.map((p) => (
            <div key={p.title} className="card"><div className={`tile ${p.tone}`} aria-hidden="true">{p.icon}</div><h3>{p.title}</h3><p>{p.text}</p></div>
          ))}
        </div>
      </section>

      <section className="sec alt split">
        <div>
          <div className="eyebrow">Profit first</div>
          <h2>Know what you keep<br /><em>before you book.</em></h2>
          <p className="sec-sub">Try it now with your own numbers. No account needed.</p>
          <Points items={[
            { icon: "🔧", title: "Your truck, your costs", text: "Use your own miles per gallon, fuel price and cost per mile." },
            { icon: "↩️", title: "Empty miles count too", text: "The miles you drive to reach the load are part of the cost." },
            { icon: "⚡", title: "The answer updates as you type", text: "Change the rate and see if the load is still worth it." },
          ]} />
        </div>
        <ProfitCalculator />
      </section>

      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">Compare loads</div>
          <h2>The bigger check is not always <em>the better load.</em></h2>
          <p className="sec-sub">More miles, and more of them empty, can eat the difference.</p>
        </div>
        <LoadCompare />
      </section>

      <section className="sec alt">
        <div className="sec-head">
          <div className="eyebrow">Who it is for</div>
          <h2>Built for the people <em>who move freight.</em></h2>
          <p className="sec-sub">Any driver can plan a trip. Carriers and dispatchers get the most from it.</p>
        </div>
        <div className="roles">
          <div className="role">
            <div className="role-top">
              <div className="role-row"><div className="tile" aria-hidden="true">🚛</div><div className="tag">Drivers and carriers</div></div>
              <h3>Built for truck owners</h3>
              <p>Check a load in the cab, before you call the broker back.</p>
            </div>
            <ul className="ticks"><li>See profit before you accept</li><li>Know the weather at both ends</li><li>Find fuel, rest and food on the way</li><li>Plan your breaks</li></ul>
            <div className="role-foot"><Link href="/signup?role=carrier" className="btn wide">Join as Carrier →</Link></div>
          </div>
          <div className="role purple">
            <div className="role-top">
              <div className="role-row"><div className="tile" aria-hidden="true">🎯</div><div className="tag">Dispatchers and fleets</div></div>
              <h3>Built for dispatchers</h3>
              <p>Show your carriers what a load leaves them, not only what it pays.</p>
            </div>
            <ul className="ticks"><li>Check loads for up to 5 trucks</li><li>Compare loads on real numbers</li><li>Send drivers out prepared</li><li>Works for 9 truck types</li></ul>
            <div className="role-foot"><Link href="/signup?role=dispatcher" className="btn wide purple">Join as Dispatcher →</Link></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div className="eyebrow">How it works</div>
          <h2>From load offer to <em>trip plan.</em></h2>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => <div key={s.title} className="step"><div className="step-n">0{i + 1}</div><h3>{s.title}</h3><p>{s.text}</p></div>)}
        </div>
        <p className="fine">All figures are estimates. LoadOps AI is not a truck GPS. Check height, weight and road limits before you drive.</p>
      </section>

      <TrialBand />
    </div>
  );
}

"use client";

import { LuArrowRight, LuTruck, LuUsers } from "react-icons/lu";
import { useEffect, useState } from "react";
import { PAID_TRIPS_DAYS, PLANS, type Billing } from "@/app/lib/plans";
import { supabase } from "@/app/lib/supabase";
import { MAX_TRUCKS } from "@/app/lib/trucks";
import { rememberPaying } from "@/app/lib/usePlan";

const LOOK = {
  solo: { icon: <LuTruck />, role: "main", button: "", promise: "Know your profit before you say yes.", points: ["Route, miles and drive time", "Fuel cost and profit for each load", "Truck stops, rest areas and weather", "Advice for your truck and load", "1 saved truck"] },
  fleet: { icon: <LuUsers />, role: "purple", button: " purple", promise: "Send the right truck, and see what each one earns.", points: ["Everything in Solo, for up to 5 trucks", "See which truck earns the most on a load", "Compare loads side by side", "Weekly profit report for each truck", "Trip history", "Send the trip to your driver"] },
};

/** The two plans, with a monthly and yearly switch. Buttons go to payment, with the login email filled in. */
export default function Plans() {
  const [billing, setBilling] = useState<Billing>("monthly");
  const [email, setEmail] = useState("");

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => active && setEmail(data.session?.user.email ?? ""), (err) => console.warn("The login could not be read:", err));
    return () => { active = false; };
  }, []);

  return (
    <>
      <div className="billing">
        <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>Monthly</button>
        <button type="button" aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>Yearly <span className="save">Save 4 months</span></button>
      </div>
      <div className="roles">
        {PLANS.map((plan) => {
          const look = LOOK[plan.id];
          return (
            <div key={plan.id} className={`role ${look.role}`}>
              <div className="role-top">
                <div className="role-row"><div className="tile" aria-hidden="true">{look.icon}</div>{plan.id === "fleet" && <div className="tag">Best value for 3 or more trucks</div>}</div>
                <h3>{plan.name}</h3>
                <p><strong>{look.promise}</strong> {plan.trucks}</p>
                <div className="price"><b>${plan[billing].price}</b> {billing === "monthly" ? "a month" : "a year"}</div>
                <p>{billing === "monthly" ? `or $${plan.yearly.price} a year` : `That is $${plan.yearly.price / 12} a month`}{plan.id === "fleet" && `, or $${(plan[billing].price / (billing === "monthly" ? 1 : 12) / MAX_TRUCKS).toFixed(2)} a month for each of 5 trucks`}</p>
              </div>
              <ul className="ticks"><li><strong>{plan.tripsPerMonth} trips every {PAID_TRIPS_DAYS} days</strong></li>{look.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="role-foot"><a className={`btn wide${look.button}`} href={plan[billing].url + (email && `?email=${encodeURIComponent(email)}`)} onClick={rememberPaying}>Choose {plan.id === "solo" ? "Solo" : "Fleet"}<LuArrowRight aria-hidden="true" /></a></div>
            </div>
          );
        })}
      </div>
    </>
  );
}

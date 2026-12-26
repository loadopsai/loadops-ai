"use client";

import { LuArrowRight, LuTruck, LuUsers } from "react-icons/lu";
import { useState } from "react";
import { PLANS, type Billing } from "@/app/lib/plans";

const LOOK = {
  solo: { icon: <LuTruck />, role: "main", button: "", points: ["The full route planner", "Weather, fuel stops and rest areas", "Fuel cost and profit for each trip", "For one truck"] },
  fleet: { icon: <LuUsers />, role: "purple", button: " purple", points: ["The full route planner", "Weather, fuel stops and rest areas", "Fuel cost and profit for each trip", "For up to 5 trucks"] },
};

/** The two plans, with a monthly and yearly switch. Buttons go to payment. */
export default function Plans() {
  const [billing, setBilling] = useState<Billing>("monthly");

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
                <div className="role-row"><div className="tile" aria-hidden="true">{look.icon}</div></div>
                <h3>{plan.name}</h3>
                <p>{plan.trucks}</p>
                <div className="price"><b>${plan[billing].price}</b> {billing === "monthly" ? "a month" : "a year"}</div>
                <p>{billing === "monthly" ? `or $${plan.yearly.price} a year` : `That is $${plan.yearly.price / 12} a month`}</p>
              </div>
              <ul className="ticks">{look.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="role-foot"><a className={`btn wide${look.button}`} href={plan[billing].url}>Choose {plan.id === "solo" ? "Solo" : "Fleet"}<LuArrowRight aria-hidden="true" /></a></div>
            </div>
          );
        })}
      </div>
    </>
  );
}

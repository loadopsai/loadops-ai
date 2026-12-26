"use client";

import { useState } from "react";
import { PLANS, type Billing } from "@/app/lib/plans";

/** With checkout, buttons go to payment. Without it, they go to the free trial. */
export default function Plans({ checkout = false, title = "Two plans, the full planner in both", note = "Try everything free for 7 days. No card needed." }: { checkout?: boolean; title?: string; note?: string }) {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <div>
      <div className="lo-plans-head">
        <div className="lo-stack" style={{ gap: 12 }}>
          <h2>{title}</h2>
          <p className="lo-muted">{note}</p>
        </div>
        <div className="lo-switch">
          {(["monthly", "yearly"] as const).map((b) => (
            <button key={b} type="button" aria-pressed={billing === b} onClick={() => setBilling(b)}>
              {b === "monthly" ? "Monthly" : "Yearly"}
            </button>
          ))}
        </div>
      </div>
      <div className="lo-plans">
        {PLANS.map((plan, i) => (
          <div key={plan.id} className={`lo-plan${i === 0 ? " main" : ""}`}>
            <h3>{plan.name}</h3>
            <div className="lo-price"><b>${plan[billing].price}</b> {billing === "monthly" ? "a month" : "a year"}</div>
            <p>{plan.trucks}{billing === "yearly" && ` That is $${plan.yearly.price / 12} a month.`}</p>
            <a className={`lo-btn${i === 0 ? "" : " dark"}`} href={checkout ? plan[billing].url : "/signup"}>
              {checkout ? `Choose ${plan.id === "solo" ? "Solo" : "Fleet"}` : "Start free trial"}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

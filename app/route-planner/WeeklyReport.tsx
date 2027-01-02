"use client";

import { useEffect, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { distance, distances, distanceText, money, moneyPerDistance, oneDistance } from "@/app/lib/countries";
import type { Garage } from "@/app/lib/trucks";
import FleetOnly from "./FleetOnly";
import { inCountry, takenLoads, type SavedLoad } from "./savedLoads";
import { addDays, addUp, byTruck, dayText, today, weekStart, type Totals } from "./week";
import { useCountry } from "./useCountry";

const whole = (n: number) => Math.round(n).toLocaleString("en-US");
const plural = (n: number, word: string) => `${whole(n)} ${word}${n === 1 ? "" : "s"}`;

function Change({ now, before }: { now: Totals; before: Totals }) {
  if (!before.loads) return <small>no loads the week before</small>;
  const change = now.profit - before.profit;
  if (!change) return <small>same as the week before</small>;
  return <small className={change > 0 ? "up" : "down"}>{money(Math.abs(change))} {change > 0 ? "more" : "less"} than the week before</small>;
}

export default function WeeklyReport({ hasFleet, garage }: { hasFleet: boolean; garage: Garage }) {
  if (!hasFleet) {
    return (
      <div className="panel"><div className="rp-body">
        <FleetOnly title="See what each truck earned this week">Loads, miles, costs and profit for every truck, next to the week before.</FleetOnly>
        <div className="ghosts" aria-hidden="true"><div /><div /><div /></div>
      </div></div>
    );
  }
  return <Report garage={garage} />;
}

function Report({ garage }: { garage: Garage }) {
  const country = useCountry();
  const thisWeek = weekStart(today());
  const [week, setWeek] = useState(thisWeek);
  const [data, setData] = useState<{ week: string; loads: SavedLoad[] | null } | null>(null);

  useEffect(() => {
    let active = true;
    takenLoads(addDays(week, -7), addDays(week, 7)).then((loads) => active && setData({ week, loads: inCountry(loads, country) }), (err) => {
      console.warn("Report did not open:", err);
      if (active) setData({ week, loads: null });
    });
    return () => { active = false; };
  }, [week, country]);

  return (
    <section className="panel">
      <div className="rp-bar">
        <div><small>Weekly report</small><h2>{dayText(week)} to {dayText(addDays(week, 6))}</h2></div>
        <div className="week-nav">
          <button type="button" aria-label="Week before" onClick={() => setWeek(addDays(week, -7))}><LuChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Next week" disabled={week >= thisWeek} onClick={() => setWeek(addDays(week, 7))}><LuChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      {data?.week !== week ? <div className="rp-empty"><div className="spinner" /><p>Adding up the week…</p></div>
        : !data.loads ? <div className="rp-empty"><p className="msg bad">The report could not be opened. Check your connection and reload the page.</p></div>
        : <Week key={week} garage={garage} now={data.loads.filter((x) => x.taken_on! >= week)} before={data.loads.filter((x) => x.taken_on! < week)} />}
    </section>
  );
}

function Week({ garage, now, before }: { garage: Garage; now: SavedLoad[]; before: SavedLoad[] }) {
  const country = useCountry();
  const total = addUp(now), last = addUp(before);
  const trucks = byTruck(garage.trucks, now, before);
  const best = trucks.length > 1 && trucks[0].now.profit > 0 && trucks[0].now.profit !== trucks[1].now.profit ? trucks[0].id : null;

  return (
    <div className="rp-body">
      <div className={`week-total${total.profit < 0 ? " loss" : ""}`}>
        <span>Estimated profit, all trucks</span>
        <b>{money(total.profit)}</b>
        <Change now={total} before={last} />
      </div>
      <div className="metrics four">
        <div className="metric"><b>{money(total.paid)}</b><span>Loads paid</span></div>
        <div className="metric"><b>{money(total.costs)}</b><span>All costs</span></div>
        <div className="metric"><b>{distance(country, total.miles)}</b><span>{country.metric ? "Kilometres" : "Miles"} driven</span></div>
        <div className="metric"><b>{total.miles ? `${Math.round((total.emptyMiles / total.miles) * 100)}%` : "–"}</b><span>Empty {distances(country)}</span></div>
      </div>
      <ul className="history week-trucks">
        {trucks.map(({ id, name, now, before }) => (
          <li key={id} className={id === best ? "best" : ""}>
            <div className="history-row">
              <div className="compare-name"><b>{name}</b>{id === best && <span className="compare-best">Earned the most</span>}</div>
              {now.loads ? (
                <>
                  <p>{plural(now.loads, "load")}, {distanceText(country, now.miles)}<br />Paid {money(now.paid)}, costs {money(now.costs)}</p>
                  <div className={`compare-sum${now.profit < 0 ? " loss" : ""}`}><b>{money(now.profit)}</b><small>{moneyPerDistance(country, now.miles ? now.profit / now.miles : 0)} a {oneDistance(country)}</small></div>
                </>
              ) : <p className="idle">No loads this week.</p>}
            </div>
            {now.loads > 0 && <Change now={now} before={before} />}
          </li>
        ))}
      </ul>
      <p className="fine">Counts the loads you marked as taken, by the day you took them. To change a number, open My loads and press Edit. All figures are estimates from the costs you entered.</p>
    </div>
  );
}

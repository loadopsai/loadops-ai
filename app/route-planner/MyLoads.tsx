"use client";

import { useEffect, useState } from "react";
import { LuArrowRight, LuPencil, LuRotateCcw, LuTrash2 } from "react-icons/lu";
import { distance, distances, distanceText, money, moneyPerDistance, oneDistance } from "@/app/lib/countries";
import FleetOnly from "./FleetOnly";
import LoadEditor from "./LoadEditor";
import { changeLoad, deleteLoad, inCountry, loadProfit, LOADS_SHOWN, newestLoads, type NewLoad, type SavedLoad } from "./savedLoads";
import { useCountry } from "./useCountry";
import { dayText, today } from "./week";

interface Props { hasFleet: boolean; onPlan: () => void; onPlanAgain: (load: SavedLoad) => void }

export default function MyLoads({ hasFleet, onPlan, onPlanAgain }: Props) {
  if (!hasFleet) {
    return (
      <div className="panel"><div className="rp-body">
        <FleetOnly title="Compare your loads side by side">Save the loads you are offered and see which one keeps you the most money. The loads you take stay in your trip history.</FleetOnly>
        <div className="ghosts" aria-hidden="true"><div /><div /><div /></div>
      </div></div>
    );
  }
  return <Loads onPlan={onPlan} onPlanAgain={onPlanAgain} />;
}

function Loads({ onPlan, onPlanAgain }: Omit<Props, "hasFleet">) {
  const country = useCountry();
  const [saved, setLoads] = useState<SavedLoad[] | null>(null);
  const [error, setError] = useState("");
  /** The load being changed. "take" also asks for the day. */
  const [open, setOpen] = useState<{ id: string; how: "edit" | "take" | "delete" } | null>(null);

  useEffect(() => {
    let active = true;
    newestLoads().then((rows) => active && setLoads(rows), (err) => {
      console.warn("Loads did not open:", err);
      if (active) setError("Your loads could not be opened. Check your connection and reload the page.");
    });
    return () => { active = false; };
  }, []);

  const loads = saved && inCountry(saved, country);
  if (!saved || !loads) return <div className="panel"><div className="rp-empty">{error ? <p className="msg bad">{error}</p> : <><div className="spinner" /><p>Opening your loads…</p></>}</div></div>;

  const update = async (work: Promise<void>, next: (rows: SavedLoad[]) => SavedLoad[]) => {
    setError("");
    try {
      await work;
      setLoads((rows) => next(rows ?? []));
      setOpen(null);
    } catch (err) {
      console.warn("Load was not changed:", err);
      setError("That change was not saved. Check your connection and try again.");
    }
  };
  const change = (id: string, changes: Partial<NewLoad>) => update(changeLoad(id, changes), (rows) => rows.map((x) => (x.id === id ? { ...x, ...changes } : x)));
  const remove = (id: string) => update(deleteLoad(id), (rows) => rows.filter((x) => x.id !== id));

  const actions = (load: SavedLoad) => {
    if (open?.id === load.id && open.how !== "delete") {
      return <LoadEditor load={load} takenOn={open.how === "take" ? today() : undefined} onSave={(changes) => change(load.id, changes)} onCancel={() => setOpen(null)} />;
    }
    if (open?.id === load.id) {
      return (
        <div className="load-actions">
          <span>Delete this load for good?</span>
          <button type="button" className="danger" onClick={() => remove(load.id)}>Yes, delete</button>
          <button type="button" onClick={() => setOpen(null)}>Keep it</button>
        </div>
      );
    }
    const name = `${load.pickup} to ${load.delivery}`;
    return (
      <>
        {!load.taken_on && <button type="button" className="btn wide" onClick={() => setOpen({ id: load.id, how: "take" })}>I Took This Load<LuArrowRight aria-hidden="true" /></button>}
        <div className="load-actions">
          <button type="button" aria-label={`Edit ${name}`} onClick={() => setOpen({ id: load.id, how: "edit" })}><LuPencil aria-hidden="true" />Edit</button>
          <button type="button" aria-label={`Plan ${name} again`} onClick={() => onPlanAgain(load)}><LuRotateCcw aria-hidden="true" />Plan again</button>
          <button type="button" aria-label={`Delete ${name}`} onClick={() => setOpen({ id: load.id, how: "delete" })}><LuTrash2 aria-hidden="true" />Delete</button>
        </div>
      </>
    );
  };

  const offers = loads.filter((x) => !x.taken_on).map((load) => ({ load, result: loadProfit(load) })).sort((a, b) => b.result.profit - a.result.profit);
  const taken = loads.filter((x) => x.taken_on).sort((a, b) => b.taken_on!.localeCompare(a.taken_on!));
  /** The one offer that is ahead of the others, or nothing when two are level. */
  const ahead = (key: "profit" | "profitPerMile") => {
    const top = Math.max(...offers.map((x) => x.result[key]));
    const winners = offers.filter((x) => x.result[key] === top);
    return offers.length > 1 && winners.length === 1 && top > 0 ? winners[0].load.id : null;
  };
  const most = ahead("profit"), perMile = ahead("profitPerMile");

  return (
    <div className="views-body">
      {error && <p role="alert" className="msg bad">{error}</p>}
      <section className="panel">
        <div className="rp-bar"><div><small>Side by side</small><h2>Loads to compare</h2></div></div>
        <div className="rp-body">
          {offers.length === 0 ? (
            <div className="none">
              <p>{taken.length ? "No loads to compare right now." : "You have no saved loads yet."} Plan a trip, then press Save This Load. Save two or more to see which one keeps you the most.</p>
              <button type="button" className="btn" onClick={onPlan}>Plan a Trip<LuArrowRight aria-hidden="true" /></button>
            </div>
          ) : (
            <>
              {offers.length === 1 && <p className="stops-note">Save another load to compare it with this one.</p>}
              <ul className="offers">
                {offers.map(({ load, result }) => (
                  <li key={load.id} className={load.id === most ? "best" : ""}>
                    <div className="offer-marks">
                      {load.id === most && <span className="compare-best">Earns the most</span>}
                      {load.id === perMile && <span className="compare-best mile">Best per {oneDistance(country)}</span>}
                    </div>
                    <h3>{load.pickup} → {load.delivery}</h3>
                    <small>{[load.truck_name, load.truck_type].filter(Boolean).join(" · ")}</small>
                    <div className={`offer-keep${result.profit < 0 ? " loss" : ""}`}><b>{money(result.profit)}</b><span>estimated profit</span></div>
                    <dl>
                      <div><dt>Load pays</dt><dd>{money(load.rate)}</dd></div>
                      <div><dt>All costs</dt><dd>{money(result.totalCost)}</dd></div>
                      <div><dt>Profit per {oneDistance(country)}</dt><dd>{moneyPerDistance(country, result.profitPerMile)}</dd></div>
                      <div><dt>Total {distances(country)}</dt><dd>{distance(country, result.totalMiles)}</dd></div>
                      <div><dt>Empty {distances(country)}</dt><dd>{distance(country, load.empty_miles)}</dd></div>
                    </dl>
                    {actions(load)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="rp-bar"><div><small>Trip history</small><h2>Loads you took</h2></div></div>
        <div className="rp-body">
          {taken.length === 0 ? <p className="stops-note">When you take a load, press I Took This Load. It moves here and counts in your weekly report.</p> : (
            <ul className="history">
              {taken.map((load) => {
                const result = loadProfit(load);
                return (
                  <li key={load.id}>
                    <div className="history-row">
                      <span className="history-day">{dayText(load.taken_on!)}</span>
                      <div className="compare-name"><b>{load.pickup} → {load.delivery}</b><small>{[load.truck_name, distanceText(country, result.totalMiles), `paid ${money(load.rate)}`].filter(Boolean).join(" · ")}</small></div>
                      <div className={`compare-sum${result.profit < 0 ? " loss" : ""}`}><b>{money(result.profit)}</b><small>{moneyPerDistance(country, result.profitPerMile)} a {oneDistance(country)}</small></div>
                    </div>
                    {actions(load)}
                  </li>
                );
              })}
            </ul>
          )}
          {loads.length < saved.length && <p className="fine">Loads you saved for another country are kept. Change your country to see them.</p>}
          {saved.length === LOADS_SHOWN && <p className="fine">Showing your newest {LOADS_SHOWN} loads. Older ones still count in the weekly report.</p>}
        </div>
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { TRIPS, type Drive } from "@/app/compare-maps/trips";
import { supabase } from "@/app/lib/supabase";
import { usePlan } from "@/app/lib/usePlan";
import type { TomTomSide, TomTomStop } from "./types";

type Answer = TomTomSide | { error: string };
const NAMES_SHOWN = 6;

const good = (answer?: Answer) => (answer && !("error" in answer) ? answer : undefined);
const done = (answer?: Answer) => {
  const x = good(answer);
  return !!(x?.car && x.truck && x.truckStops && x.fuel && x.rest);
};

function DriveCell({ drive }: { drive?: Drive | null }) {
  if (!drive) return <>–</>;
  const minutes = Math.round(drive.hours * 60);
  return <><b>{drive.miles.toLocaleString("en-US")} mi</b><br />{Math.floor(minutes / 60)} h {minutes % 60} min</>;
}

/** The longest stretch with no stop, counting the start and the end of the trip. */
function longestGap(stops: TomTomStop[], tripMiles: number): number {
  const marks = [0, ...stops.map((stop) => stop.mile), tripMiles];
  return Math.max(0, ...marks.slice(1).map((mile, i) => mile - marks[i]));
}

function StopsCell({ stops, tripMiles, names }: { stops?: TomTomStop[] | null; tripMiles: number; names?: boolean }) {
  if (!stops) return <>–</>;
  const step = Math.max(1, stops.length / NAMES_SHOWN);
  const some = stops.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step)).slice(0, NAMES_SHOWN);
  return <><b>{stops.length}</b><br />Longest gap: {longestGap(stops, tripMiles)} mi{names && some.map((stop) => <span key={`${stop.name} ${stop.mile}`}><br />{stop.name}, mile {stop.mile}</span>)}</>;
}

async function ask(trip: number): Promise<Answer> {
  const { data: { session } } = await supabase.auth.getSession();
  try {
    const res = await fetch("/api/tomtom-test", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
      body: JSON.stringify({ trip }),
    });
    return (await res.json().catch(() => null)) ?? { error: `No answer (${res.status}).` };
  } catch {
    return { error: "No answer. Check your connection." };
  }
}

export default function TomTomTest() {
  const { user, loading } = usePlan();
  const [answers, setAnswers] = useState<(Answer | undefined)[]>(TRIPS.map(() => undefined));
  const [refused, setRefused] = useState("");
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");

  const start = async () => {
    setState("busy");
    setRefused("");
    for (const i of TRIPS.keys()) {
      if (done(answers[i])) continue;
      const answer = await ask(i);
      // A later refusal must not wipe a result that is already on screen.
      if ("error" in answer && good(answers[i])) setRefused(answer.error);
      else setAnswers((now) => now.map((x, n) => (n === i ? answer : x)));
    }
    setState("done");
  };

  if (loading) return <div className="lo"><div className="rp" /></div>;
  const problems = answers.flatMap((answer, i) => (!answer ? [] : "error" in answer ? [answer.error] : answer.problems).map((x) => `${TRIPS[i].from} → ${TRIPS[i].to}: ${x}`));
  if (refused) problems.push(refused);
  const searches = answers.reduce((sum, answer) => sum + (good(answer)?.searches ?? 0), 0);

  return (
    <div className="lo"><div className="rp">
      <div className="rp-head"><div>
        <h1>TomTom <em>test</em></h1>
        <p>What TomTom finds for 5 trips. This does not use your trips, and nothing is saved.</p>
      </div></div>
      {!user ? <Link href="/login" className="btn">Log In</Link> : (
        <>
          {!answers.every(done) && <button type="button" className="btn" disabled={state === "busy"} onClick={start}>{state === "busy" ? "Testing… please wait about 1 minute" : state === "done" ? "Try the missing parts again" : "Start the test"}</button>}
          {state === "done" && <p className="map-test-done"><b>Test finished.</b> Take a screenshot before you refresh or close this page.</p>}
        </>
      )}
      <div className="panel map-test">
        <table>
          <thead><tr><th>Trip</th><th>By car</th><th>By truck</th><th>Truck stops</th><th>Fuel stops</th><th>Rest areas</th></tr></thead>
          <tbody>
            {TRIPS.map((trip, i) => {
              const x = good(answers[i]);
              const miles = (x?.truck ?? x?.car)?.miles ?? 0;
              return (
                <tr key={trip.from}>
                  <td><b>{trip.from} → {trip.to}</b><br />{trip.why}</td>
                  <td><DriveCell drive={x?.car} /></td>
                  <td><DriveCell drive={x?.truck} /></td>
                  <td><StopsCell stops={x?.truckStops} tripMiles={miles} names /></td>
                  <td><StopsCell stops={x?.fuel} tripMiles={miles} /></td>
                  <td><StopsCell stops={x?.rest} tripMiles={miles} names /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {searches > 0 && <p>TomTom searches used: {searches}. Each search gives at most 20 places.</p>}
      {answers.map((answer, i) => !!good(answer)?.checks.length && (
        <p key={TRIPS[i].from}><small><b>{TRIPS[i].from} → {TRIPS[i].to}</b>{good(answer)!.checks.map((x) => <span key={x}><br />{x}</span>)}</small></p>
      ))}
      {problems.length > 0 && <div className="msg bad">{problems.map((x) => <p key={x}>{x}</p>)}</div>}
      <p><small>© TomTom</small></p>
    </div></div>
  );
}

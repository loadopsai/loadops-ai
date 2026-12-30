"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";
import { usePlan } from "@/app/lib/usePlan";
import { TRIPS, type Drive, type GeoapifySide, type GoogleSide, type Place } from "./trips";

type Answer<T> = T | { error: string };
interface Row { google?: Answer<GoogleSide>; geoapify?: Answer<GeoapifySide> }

const googleDone = (x?: Answer<GoogleSide>) => !!x && !("error" in x) && !!x.fuel && !!x.rest;
const geoapifyDone = (x?: Answer<GeoapifySide>) => !!x && !("error" in x) && !!x.car && !!x.truck && !!x.fuel && !!x.rest;
/** A later refusal must not wipe a result that is already on screen. */
const better = <T extends object>(now: Answer<T>, before?: Answer<T>) => ("error" in now && before && !("error" in before) ? before : now);

const SAME_PLACE_MILES = 0.5;
const milesApart = (a: Place, b: Place) =>
  Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180)) * 69;
/** How many of Google's places the other map also has. Each place can be matched only once, closest first. */
function shared(google: Place[], other: Place[]): number {
  const pairs = google.flatMap((a, i) => other.map((b, j) => ({ i, j, apart: milesApart(a, b) }))).filter((x) => x.apart <= SAME_PLACE_MILES);
  const usedA = new Set<number>(), usedB = new Set<number>();
  for (const { i, j } of pairs.sort((x, y) => x.apart - y.apart)) {
    if (usedA.has(i) || usedB.has(j)) continue;
    usedA.add(i);
    usedB.add(j);
  }
  return usedA.size;
}

function StopsCell({ google, other }: { google?: Place[] | null; other?: Place[] | null }) {
  if (!google && !other) return <>–</>;
  return <>Google: {google ? google.length : "failed"}<br />Geoapify: {other ? other.length : "failed"}{google && other && <><br />Same places: {shared(google, other)}</>}</>;
}

const hours = (h: number) => {
  const minutes = Math.round(h * 60);
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};
const ok = <T extends object>(answer?: Answer<T>) => (answer && !("error" in answer) ? (answer as T) : undefined);

function DriveCell({ drive, google }: { drive?: Drive | null; google?: Drive }) {
  if (!drive) return <>–</>;
  const change = google && google !== drive ? ((drive.miles - google.miles) / google.miles) * 100 : null;
  return <><b>{drive.miles.toLocaleString("en-US")} mi</b>{change !== null && ` (${change > 0 ? "+" : ""}${change.toFixed(1)}%)`}<br />{hours(drive.hours)}</>;
}

async function ask<T>(trip: number, source: string): Promise<Answer<T>> {
  const { data: { session } } = await supabase.auth.getSession();
  try {
    const res = await fetch("/api/compare-maps", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
      body: JSON.stringify({ trip, source }),
    });
    return (await res.json().catch(() => null)) ?? { error: `No answer (${res.status}).` };
  } catch {
    return { error: "No answer. Check your connection." };
  }
}

export default function Compare() {
  const { user, loading } = usePlan();
  const [rows, setRows] = useState<Row[]>(TRIPS.map(() => ({})));
  const [refused, setRefused] = useState("");
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");

  const start = async () => {
    setState("busy");
    setRefused("");
    // Only what is still missing is asked for, so a second press uses as little as possible.
    // One trip at a time, to stay inside the free plan's speed limit.
    for (const i of TRIPS.keys()) {
      const old = rows[i];
      const [google, geoapify] = await Promise.all([
        googleDone(old.google) ? old.google! : ask<GoogleSide>(i, "google"),
        geoapifyDone(old.geoapify) ? old.geoapify! : ask<GeoapifySide>(i, "geoapify"),
      ]);
      const row = { google: better(google, old.google), geoapify: better(geoapify, old.geoapify) };
      if (row.google !== google && "error" in google) setRefused(google.error);
      if (row.geoapify !== geoapify && "error" in geoapify) setRefused(geoapify.error);
      setRows((now) => now.map((x, n) => (n === i ? row : x)));
    }
    setState("done");
  };

  if (loading) return <div className="lo"><div className="rp" /></div>;
  const problems = rows.flatMap(({ google, geoapify }, i) => {
    const name = `${TRIPS[i].from} → ${TRIPS[i].to}`;
    const words = [google && "error" in google ? google.error : "", ...(geoapify ? ("error" in geoapify ? [geoapify.error] : geoapify.problems) : [])];
    return [...new Set(words.filter(Boolean))].map((x) => `${name}: ${x}`);
  });
  if (refused) problems.push(refused);
  const complete = rows.every((row) => googleDone(row.google) && geoapifyDone(row.geoapify));
  const credits = rows.reduce((sum, row) => sum + (ok(row.geoapify)?.credits ?? 0), 0);

  return (
    <div className="lo"><div className="rp">
      <div className="rp-head"><div>
        <h1>Google and <em>Geoapify</em></h1>
        <p>The same 5 trips on both maps. This does not use your trips, and nothing is saved.</p>
      </div></div>
      {!user ? <Link href="/login" className="btn">Log In</Link> : (
        <>
          {!complete && <button type="button" className="btn" disabled={state === "busy"} onClick={start}>{state === "busy" ? "Testing… please wait about 2 minutes" : state === "done" ? "Try the missing parts again" : "Start the test"}</button>}
          {state === "done" && <p className="map-test-done"><b>Test finished.</b> Google gives at most 40 fuel stops for a trip, so its list can be shorter. Take a screenshot before you refresh or close this page.</p>}
        </>
      )}
      <div className="panel map-test">
        <table>
          <thead><tr><th>Trip</th><th>Google</th><th>Geoapify, car</th><th>Geoapify, truck</th><th>Truck stops</th><th>All fuel stops</th><th>Rest areas</th></tr></thead>
          <tbody>
            {rows.map((row, i) => {
              const google = ok(row.google), other = ok(row.geoapify);
              return (
                <tr key={TRIPS[i].from}>
                  <td><b>{TRIPS[i].from} → {TRIPS[i].to}</b><br />{TRIPS[i].why}</td>
                  <td><DriveCell drive={google?.drive} /></td>
                  <td><DriveCell drive={other?.car} google={google?.drive} /></td>
                  <td><DriveCell drive={other?.truck} google={google?.drive} /></td>
                  <td><StopsCell google={google?.fuel?.filter((x) => x.truck)} other={other?.fuel?.filter((x) => x.truck)} /></td>
                  <td><StopsCell google={google?.fuel} other={other?.fuel} /></td>
                  <td><StopsCell google={google?.rest} other={other?.rest} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {credits > 0 && <p>Geoapify credits used: about {credits.toLocaleString("en-US")} of 3,000 free each day.</p>}
      {problems.length > 0 && <div className="msg bad">{problems.map((x) => <p key={x}>{x}</p>)}</div>}
      <p><small>Results from Google Maps. Powered by <a href="https://www.geoapify.com/">Geoapify</a>, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</small></p>
    </div></div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Plans from "@/app/component/site/Plans";
import { calcProfit, toNumber, usd, usdPerMile } from "@/app/lib/profit";
import { supabase } from "@/app/lib/supabase";
import { usePlan } from "@/app/lib/usePlan";
import { buildAdvicePrompt, type Advice, type LiveData, type RouteInfo, type Stop, type Stops, type Traffic, type Weather, type WeatherPoint } from "./advice";

const EQUIPMENT = ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Box Truck", "Sprinter/Cargo Van", "HotShot", "Tanker", "Power Only"];
const TRUCK_KEY = "loadops-truck";
const START_TRIP = { pickup: "", delivery: "", rate: "", emptyMiles: "", weight: "", equipment: EQUIPMENT[0], tolls: "" };
// Starting points only. Drivers replace these with their own numbers.
const START_TRUCK = { mpg: "6.5", fuelPrice: "3.75", otherPerMile: "0.95" };

type Trip = typeof START_TRIP;
interface Result { trip: Trip; live: LiveData }

const milesFromKm = (km: number) => Math.round(km * 0.621371);

export default function RoutePlannerPage() {
  const { user, canUseRoutePlanner, trialEndsAt, loading } = usePlan();
  const [trip, setTrip] = useState(START_TRIP);
  const [truck, setTruck] = useState(START_TRUCK);
  const [result, setResult] = useState<Result | null>(null);
  const [advice, setAdvice] = useState<Advice | "loading" | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // On a phone the result is below the form, so move down to it.
  useEffect(() => {
    if (result && window.innerWidth <= 960) resultsRef.current?.scrollIntoView();
  }, [result]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TRUCK_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's storage can only be read after the first draw
      if (saved) setTruck({ ...START_TRUCK, ...saved });
    } catch { /* no saved truck costs */ }
    return () => current.current?.abort();
  }, []);

  const changeTruck = (key: keyof typeof START_TRUCK, value: string) => {
    const next = { ...truck, [key]: value };
    setTruck(next);
    try { localStorage.setItem(TRUCK_KEY, JSON.stringify(next)); } catch { /* storage is off */ }
  };

  const plan = async (e: React.FormEvent) => {
    e.preventDefault();
    current.current?.abort();
    const run = new AbortController();
    current.current = run;
    setBusy(true);
    setError("");

    const { data: { session } } = await supabase.auth.getSession();
    const post = async <T,>(path: string, body: object): Promise<T> => {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
        body: JSON.stringify(body),
        signal: run.signal,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) throw new Error(json?.error || "The planner could not be reached. Please try again.");
      return json;
    };
    const optional = <T,>(request: Promise<T>) => request.catch((err) => {
      if (!run.signal.aborted) console.warn("Part of the plan is missing:", err);
      return null;
    });

    try {
      const { pickup, delivery } = trip;
      const [route, weather, stops] = await Promise.all([
        post<RouteInfo>("/api/google-route", { origin: pickup, destination: delivery }),
        optional(post<Weather>("/api/route-weather", { pickup, delivery })),
        optional(post<Stops>("/api/route-stops", { pickup })),
      ]);
      const traffic = route.origin?.lat != null && route.origin?.lon != null
        ? await optional(post<Traffic>("/api/route-traffic", { lat: route.origin.lat, lon: route.origin.lon }))
        : null;
      if (run.signal.aborted) return;

      const live = { route, weather, stops, traffic };
      setResult({ trip, live });
      setAdvice("loading");
      setBusy(false);

      try {
        const { result: text } = await post<{ result: string }>("/api/route-ai", { prompt: buildAdvicePrompt(trip, live) });
        if (!run.signal.aborted) setAdvice(JSON.parse(text));
      } catch (err) {
        if (run.signal.aborted) return;
        console.warn("Advice is missing:", err);
        setAdvice("failed");
      }
    } catch (err) {
      if (run.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  if (loading) return <div className="lo lo-planner"><div className="lo-empty">Loading…</div></div>;

  if (!user) {
    return (
      <div className="lo lo-auth">
        <div className="lo-card">
          <h1>Log in to plan a trip</h1>
          <Link href="/login" className="lo-btn wide">Log in</Link>
          <p className="lo-small">New here? <Link href="/signup">Start your 7-day free trial</Link>. No card needed.</p>
        </div>
      </div>
    );
  }

  if (!canUseRoutePlanner) {
    return (
      <div className="lo"><div className="lo-wrap">
        <Plans checkout title="Choose a plan to keep planning trips" note="Your free trial has ended." />
        <p className="lo-muted" style={{ marginTop: 24 }}>Pay with <strong>{user.email}</strong> so your plan switches on by itself.</p>
      </div></div>
    );
  }

  const field = (key: keyof Trip) => ({ value: trip[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setTrip({ ...trip, [key]: e.target.value }) });
  const number = { type: "number", inputMode: "decimal", min: "0", step: "any" } as const;

  return (
    <div className="lo lo-planner">
      <div className="lo-planner-in">
        <div className="lo-planner-top">
          <h1>Plan a trip</h1>
          {trialEndsAt && <p>Your free trial ends {trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })}. <Link href="/pricing">See plans</Link></p>}
        </div>
        <div className="lo-planner-grid">
          <form onSubmit={plan} className="lo-sheet">
            <fieldset>
              <legend>The load</legend>
              <label className="lo-field full">Pickup<input required minLength={3} placeholder="Dallas, TX" {...field("pickup")} /></label>
              <label className="lo-field full">Delivery<input required minLength={3} placeholder="Atlanta, GA" {...field("delivery")} /></label>
              <label className="lo-field">Load pays ($)<input required {...number} {...field("rate")} /></label>
              <label className="lo-field">Empty miles<input {...number} placeholder="0" {...field("emptyMiles")} /></label>
              <label className="lo-field">Truck type<select {...field("equipment")}>{EQUIPMENT.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="lo-field">Weight (lbs)<input {...number} {...field("weight")} /></label>
              <label className="lo-field full">Tolls ($)<input {...number} placeholder="0" {...field("tolls")} /><small>We do not know your truck tolls. Add them if the route has any.</small></label>
            </fieldset>
            <fieldset>
              <legend>Your truck</legend>
              <label className="lo-field">Miles per gallon<input required {...number} value={truck.mpg} onChange={(e) => changeTruck("mpg", e.target.value)} /></label>
              <label className="lo-field">Fuel price ($)<input required {...number} value={truck.fuelPrice} onChange={(e) => changeTruck("fuelPrice", e.target.value)} /></label>
              <label className="lo-field full">Other costs per mile ($)<input required {...number} value={truck.otherPerMile} onChange={(e) => changeTruck("otherPerMile", e.target.value)} /><small>Insurance, truck payment, repairs and your pay. Use your own numbers. We remember them on this device.</small></label>
            </fieldset>
            <div role="status">{error && <p className="lo-msg bad">{error}</p>}</div>
            <button className="lo-btn wide" disabled={busy}>{busy ? "Planning…" : "Plan this trip"}</button>
          </form>

          <div ref={resultsRef} className="lo-results-anchor">{result ? (
            <Results key={`${result.trip.pickup}|${result.trip.delivery}`} result={result} inputs={trip} truck={truck} advice={advice} />
          ) : (
            <div className="lo-sheet lo-empty">
              <h2>What does this load really pay?</h2>
              <p>Enter the load and your truck costs. You will see the profit, map, weather and stops here.</p>
            </div>
          )}</div>
        </div>
      </div>
    </div>
  );
}

function Results({ result, inputs, truck, advice }: { result: Result; inputs: Trip; truck: typeof START_TRUCK; advice: Advice | "loading" | "failed" | null }) {
  const { trip, live: { route, weather, stops, traffic } } = result;
  // Money fields update the result as they are typed. Places need a new plan.
  const profit = calcProfit({
    rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles: toNumber(inputs.emptyMiles),
    tolls: toNumber(inputs.tolls), mpg: toNumber(truck.mpg), fuelPrice: toNumber(truck.fuelPrice), otherPerMile: toNumber(truck.otherPerMile),
  });

  return (
    <div className="lo-results">
      <section className="lo-sheet">
        <div className="lo-sheet-head"><h2>{trip.pickup} to {trip.delivery}</h2><span className="lo-small lo-muted">Estimate</span></div>
        <dl className="lo-facts">
          <div><dt>Loaded miles</dt><dd>{route.distanceMiles.toLocaleString("en-US")}</dd></div>
          <div><dt>Drive time by car</dt><dd>{route.driveHoursFormatted}</dd></div>
          {profit && <div><dt>Load pays per mile</dt><dd>{usdPerMile(toNumber(inputs.rate) / profit.totalMiles)}</dd></div>}
        </dl>
        <div className="lo-lines" aria-live="polite">
          {profit ? (
            <>
              <div className="lo-line"><span>Fuel for {profit.totalMiles.toLocaleString("en-US")} miles</span><span>{usd(profit.fuel)}</span></div>
              <div className="lo-line"><span>Tolls you entered</span><span>{usd(profit.tolls)}</span></div>
              <div className="lo-line"><span>Other truck costs</span><span>{usd(profit.other)}</span></div>
              <div className="lo-total">
                <div><strong>{profit.profit < 0 ? "You lose about" : "You keep about"}</strong><div className="lo-small lo-muted">{usdPerMile(profit.profitPerMile)} for every mile you drive</div></div>
                <b>{usd(Math.abs(profit.profit))}</b>
              </div>
            </>
          ) : <span>Enter your miles per gallon to see the profit.</span>}
        </div>
      </section>

      <p className="lo-msg"><strong>Breaks:</strong> {route.compliance.hosWarningMessage} A truck is slower than a car, so allow extra time.</p>

      <iframe className="lo-map" title={`Map from ${trip.pickup} to ${trip.delivery}`} src={`https://www.google.com/maps?q=${encodeURIComponent(trip.pickup)}+to+${encodeURIComponent(trip.delivery)}&output=embed`} />

      <div className="lo-pair">
        <WeatherCard title="Weather at pickup" point={weather?.pickup} />
        <WeatherCard title="Weather at delivery" point={weather?.delivery} />
        <StopsCard title="Fuel near pickup" stops={stops?.fuelStops} />
        <StopsCard title="Rest areas near pickup" stops={stops?.restStops} />
      </div>

      {traffic && (
        <p className="lo-msg">
          <strong>Traffic at pickup now:</strong>{" "}
          {traffic.roadClosure ? "The road is closed. Check another way in." : `${milesFromKm(traffic.currentSpeed)} mph. It is ${milesFromKm(traffic.freeFlowSpeed)} mph when the road is clear.`}
        </p>
      )}

      <section className="lo-sheet">
        <div className="lo-sheet-head"><h2>Tips for this trip</h2><span className="lo-small lo-muted">Written by AI. Check before you rely on it.</span></div>
        {advice === "loading" && <p>Writing tips…</p>}
        {advice === "failed" && <p>Tips are not available right now. The rest of your plan is complete.</p>}
        {advice && typeof advice === "object" && (
          <dl style={{ display: "grid", gap: 14 }}>
            {([["Our advice", advice.recommendation], ["When to leave", advice.best_depart_time], ["Saving fuel", advice.fuel_tip], ["Finding a load back", advice.backhaul]] as const)
              .filter(([, text]) => text)
              .map(([label, text]) => <div key={label}><dt style={{ fontWeight: 700 }}>{label}</dt><dd>{String(text)}</dd></div>)}
          </dl>
        )}
      </section>

      <p className="lo-small lo-muted">Not a truck GPS. This route does not check height, weight or road limits. Check them before you drive.</p>
    </div>
  );
}

function WeatherCard({ title, point }: { title: string; point?: WeatherPoint | null }) {
  return (
    <section className="lo-sheet">
      <h2>{title}</h2>
      {point ? (
        <p style={{ marginTop: 8 }}>
          {point.condition}{point.tempF != null && `, ${Math.round(point.tempF)}°F`}{point.windMph != null && `, wind ${Math.round(point.windMph)} mph`}
          {point.alert && <strong style={{ display: "block" }}>{point.alert}</strong>}
        </p>
      ) : <p className="lo-muted" style={{ marginTop: 8 }}>Not available right now.</p>}
    </section>
  );
}

function StopsCard({ title, stops }: { title: string; stops?: Stop[] }) {
  return (
    <section className="lo-sheet">
      <h2 style={{ marginBottom: 10 }}>{title}</h2>
      {stops?.length ? (
        <ul className="lo-list">
          {stops.slice(0, 5).map((s, i) => <li key={i}><span>{s.name}</span><span>{(s.distanceKm * 0.621371).toFixed(1)} mi</span></li>)}
        </ul>
      ) : <p className="lo-muted">{stops ? "None found within 30 miles." : "Not available right now."}</p>}
    </section>
  );
}

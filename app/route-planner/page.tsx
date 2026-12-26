"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AuthShell from "@/app/component/site/AuthShell";
import Plans from "@/app/component/site/Plans";
import ProfitLines from "@/app/component/site/ProfitLines";
import { calcProfit, toNumber, usd, usdPerMile } from "@/app/lib/profit";
import { supabase } from "@/app/lib/supabase";
import { usePlan } from "@/app/lib/usePlan";
import { buildAdvicePrompt, type Advice, type LiveData, type RouteInfo, type Stop, type Stops, type Traffic, type Weather, type WeatherPoint } from "./advice";

const EQUIPMENT = ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Box Truck", "Sprinter/Cargo Van", "HotShot", "Tanker", "Power Only"];
const TRUCK_KEY = "loadops-truck";
const START_TRIP = { pickup: "", delivery: "", rate: "", emptyMiles: "", weight: "", fuelBudget: "", equipment: EQUIPMENT[0], tolls: "" };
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
      const weatherRequest = optional(post<Weather>("/api/route-weather", { pickup, delivery }));
      const route = await post<RouteInfo>("/api/google-route", { origin: pickup, destination: delivery });
      const [weather, stops, traffic] = await Promise.all([
        weatherRequest,
        optional(post<Stops>("/api/route-stops", { polyline: route.polyline, distanceMiles: route.distanceMiles })),
        route.origin?.lat != null && route.origin?.lon != null
          ? optional(post<Traffic>("/api/route-traffic", { lat: route.origin.lat, lon: route.origin.lon }))
          : null,
      ]);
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

  if (loading) return <div className="lo"><div className="rp" /></div>;

  if (!user) {
    return (
      <AuthShell title="Log in to plan a trip" note="Your route, weather, stops, fuel cost and profit in one plan.">
        <Link href="/login" className="btn wide">Log In →</Link>
        <p className="auth-swap">New here? <Link href="/signup">Start your 7-day free trial →</Link></p>
      </AuthShell>
    );
  }

  if (!canUseRoutePlanner) {
    return (
      <div className="lo"><section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">Your free trial has ended</div>
          <h2>Choose a plan to <em>keep planning trips</em></h2>
          <p className="sec-sub">Pay with <strong>{user.email}</strong> so your plan switches on by itself.</p>
        </div>
        <Plans />
      </section></div>
    );
  }

  const field = (key: keyof Trip) => ({ value: trip[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setTrip({ ...trip, [key]: e.target.value }) });
  const number = { type: "number", inputMode: "decimal", min: "0", step: "any" } as const;

  return (
    <div className="lo"><div className="rp">
      <div className="rp-head">
        <div>
          <div className="eyebrow"><span className="dot" />Route planner</div>
          <h1>Plan your <em>next trip</em></h1>
          <p>Enter the load and your truck. Get the route, weather, stops, fuel cost and profit.</p>
        </div>
        {trialEndsAt && <div className="trial">Your free trial ends {trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })}. <Link href="/pricing">See plans</Link></div>}
      </div>
      <div className="rp-grid">
        <form onSubmit={plan} className="panel rp-form">
          <fieldset>
            <legend>The load</legend>
            <label className="field full">📍 Pickup<input required minLength={3} placeholder="Dallas, TX" {...field("pickup")} /></label>
            <label className="field full">🏁 Delivery<input required minLength={3} placeholder="Atlanta, GA" {...field("delivery")} /></label>
            <label className="field">Truck type<select {...field("equipment")}>{EQUIPMENT.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="field">Weight (lbs)<input {...number} placeholder="44000" {...field("weight")} /></label>
            <label className="field">Load pays ($)<input required {...number} placeholder="2400" {...field("rate")} /></label>
            <label className="field">Fuel budget ($)<input {...number} placeholder="800" {...field("fuelBudget")} /></label>
            <label className="field">Empty miles<input {...number} placeholder="0" {...field("emptyMiles")} /></label>
            <label className="field">Tolls ($)<input {...number} placeholder="0" {...field("tolls")} /></label>
          </fieldset>
          <fieldset>
            <legend>Your truck costs</legend>
            <label className="field">Miles / gallon<input required {...number} value={truck.mpg} onChange={(e) => changeTruck("mpg", e.target.value)} /></label>
            <label className="field">Fuel price ($)<input required {...number} value={truck.fuelPrice} onChange={(e) => changeTruck("fuelPrice", e.target.value)} /></label>
            <label className="field full">Other costs per mile ($)<input required {...number} value={truck.otherPerMile} onChange={(e) => changeTruck("otherPerMile", e.target.value)} /><small>Insurance, truck payment, repairs and your pay. Saved on this device.</small></label>
          </fieldset>
          <div className="rp-foot">
            <div role="status">{error && <p className="msg bad">{error}</p>}</div>
            <button className="btn wide" disabled={busy}>{busy ? "Planning…" : "Plan This Trip →"}</button>
          </div>
        </form>

        <div ref={resultsRef} className="rp-anchor">
          <div className="panel">
            <div className="rp-bar">
              <div>
                <small>Trip plan</small>
                <h2>{result ? `${result.trip.pickup} → ${result.trip.delivery}` : "Your trip plan"}</h2>
                {result && <p>{result.trip.equipment}{result.trip.weight && ` · ${toNumber(result.trip.weight).toLocaleString("en-US")} lbs`}</p>}
              </div>
              <div className={`state${busy ? " busy" : result ? " ready" : ""}`}>{busy ? "Planning" : result ? "Plan ready" : "Ready to plan"}</div>
            </div>
            {busy ? (
              <div className="rp-empty"><div className="spinner" /><p>Getting your route, weather and stops…</p></div>
            ) : result ? (
              <Results key={`${result.trip.pickup}|${result.trip.delivery}`} result={result} inputs={trip} truck={truck} advice={advice} />
            ) : (
              <div className="rp-empty"><i aria-hidden="true">🗺️</i><p>Enter your pickup, delivery and what the load pays. Your full trip plan will show here.</p></div>
            )}
          </div>
        </div>
      </div>
    </div></div>
  );
}

const TABS = ["📊 Overview", "🗺️ Map", "💵 Profit", "🛏️ Stops", "🌤️ Weather"];

function Results({ result, inputs, truck, advice }: { result: Result; inputs: Trip; truck: typeof START_TRUCK; advice: Advice | "loading" | "failed" | null }) {
  const [tab, setTab] = useState(0);
  const { trip, live: { route, weather, stops, traffic } } = result;
  // Money fields update the result as they are typed. Places need a new plan.
  const profit = calcProfit({
    rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles: toNumber(inputs.emptyMiles),
    tolls: toNumber(inputs.tolls), mpg: toNumber(truck.mpg), fuelPrice: toNumber(truck.fuelPrice), otherPerMile: toNumber(truck.otherPerMile),
  });
  const tips = advice && typeof advice === "object" ? advice : null;

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Trip plan">
        {TABS.map((name, i) => <button key={name} type="button" role="tab" aria-selected={tab === i} aria-controls="trip-panel" onClick={() => setTab(i)}>{name}</button>)}
      </div>
      <div className="rp-body" id="trip-panel" role="tabpanel">
        {tab === 0 && (
          <>
            <div className="metrics">
              <Metric icon="📏" value={`${route.distanceMiles.toLocaleString("en-US")} mi`} label="Loaded miles" />
              <Metric icon="⏱️" value={route.driveHoursFormatted} label="Drive time by car" />
              <Metric icon="⛽" value={profit ? usd(profit.fuel) : "–"} label="Fuel cost" />
              <Metric icon="🛣️" value={usd(toNumber(inputs.tolls))} label="Tolls you entered" />
              <Metric icon="💵" value={profit ? usdPerMile(toNumber(inputs.rate) / profit.totalMiles) : "–"} label="Load pays per mile" />
              <Metric icon="💰" value={profit ? usd(profit.profit) : "–"} label="Estimated profit" tone={!profit ? "" : profit.profit < 0 ? "bad" : "good"} />
            </div>
            {profit && <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />}
            <div className="advice">
              <small>🤖 AI trip advice</small>
              <p>{advice === "loading" ? "Writing advice for this trip…" : tips ? String(tips.recommendation) : "Advice is not available right now. The rest of your plan is complete."}</p>
            </div>
            {tips?.best_depart_time && <Info icon="🕐" title="When to leave">{String(tips.best_depart_time)}</Info>}
            <Info icon="🛑" title="Breaks" tone="amber">{route.compliance.hosWarningMessage} A truck is slower than a car, so allow extra time.</Info>
            {tips?.fuel_tip && <Info icon="💡" title="Saving fuel" tone="green">{String(tips.fuel_tip)}</Info>}
            {tips?.backhaul && <Info icon="↩️" title="Finding a load back" tone="purple">{String(tips.backhaul)}</Info>}
          </>
        )}
        {tab === 1 && <iframe className="map" title={`Map from ${trip.pickup} to ${trip.delivery}`} src={`https://www.google.com/maps?q=${encodeURIComponent(trip.pickup)}+to+${encodeURIComponent(trip.delivery)}&output=embed`} />}
        {tab === 2 && (profit ? (
          <>
            <div className="two">
              <Metric icon="💵" value={usd(toNumber(inputs.rate))} label="Load pays" />
              <Metric icon="💰" value={usd(profit.profit)} label="Estimated profit" tone={profit.profit < 0 ? "bad" : "good"} />
            </div>
            <ProfitLines trip={profit} />
            <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />
          </>
        ) : <p>Enter your miles per gallon to see the profit.</p>)}
        {tab === 3 && (
          <>
            <p className="stops-note">Stops in the order you reach them. Tap a name to open it in Google Maps, and check that your truck can park there.</p>
            <StopsCard title="⛽ Fuel and truck stops" stops={stops?.fuelStops} />
            <StopsCard title="🛏️ Rest areas" stops={stops?.restStops} />
            <StopsCard title="🍽️ Places to eat, rated 4 stars or more" stops={stops?.foodStops} />
          </>
        )}
        {tab === 4 && (
          <>
            <div className="two">
              <WeatherCard title="Pickup" place={trip.pickup} point={weather?.pickup} />
              <WeatherCard title="Delivery" place={trip.delivery} point={weather?.delivery} />
            </div>
            <Info icon="🚦" title="Traffic at pickup now" tone={traffic?.roadClosure ? "red" : "amber"}>
              {!traffic ? "Not available right now." : traffic.roadClosure ? "The road is closed. Check another way in." : `${milesFromKm(traffic.currentSpeed)} mph. It is ${milesFromKm(traffic.freeFlowSpeed)} mph when the road is clear.`}
            </Info>
          </>
        )}
        <p className="fine">All figures are estimates. This is not a truck GPS, so check height, weight and road limits before you drive.</p>
      </div>
    </>
  );
}

function Metric({ icon, value, label, tone = "" }: { icon: string; value: string; label: string; tone?: string }) {
  return <div className={`metric ${tone}`}><i aria-hidden="true">{icon}</i><b>{value}</b><span>{label}</span></div>;
}

function Info({ icon, title, tone = "", children }: { icon: string; title: string; tone?: string; children: React.ReactNode }) {
  return <div className={`info ${tone}`}><i aria-hidden="true">{icon}</i><div><h3>{title}</h3><p>{children}</p></div></div>;
}

function FuelBudget({ fuel, budget }: { fuel: number; budget: number }) {
  if (!budget) return null;
  const over = fuel - Math.round(budget);
  return over > 0
    ? <Info icon="⛽" title="Fuel budget" tone="red">This trip needs about {usd(over)} more than your {usd(budget)} fuel budget.</Info>
    : <Info icon="⛽" title="Fuel budget" tone="green">Fuel fits your {usd(budget)} budget, with about {usd(-over)} left.</Info>;
}

function WeatherCard({ title, place, point }: { title: string; place: string; point?: WeatherPoint | null }) {
  return (
    <Info icon="🌤️" title={`${title}: ${place}`} tone={point?.alert ? "red" : ""}>
      {point ? (
        <>
          {point.condition}{point.tempF != null && `, ${Math.round(point.tempF)}°F`}{point.windMph != null && `, wind ${Math.round(point.windMph)} mph`}
          {point.alert && <strong style={{ display: "block" }}>{point.alert}</strong>}
        </>
      ) : "Not available right now."}
    </Info>
  );
}

function StopsCard({ title, stops }: { title: string; stops?: Stop[] | null }) {
  return (
    <section className="stop-card">
      <h3>{title}</h3>
      {stops?.length ? (
        <ul>{stops.map((s) => (
          <li key={s.mapUrl || `${s.name} ${s.mile}`}>
            <span>Mile {s.mile.toLocaleString("en-US")}</span>
            <div>{s.mapUrl ? <a href={s.mapUrl} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name}<small>{s.address}</small></div>
          </li>
        ))}</ul>
      ) : <p>{stops ? "None found close to this route." : "Not available right now."}</p>}
    </section>
  );
}

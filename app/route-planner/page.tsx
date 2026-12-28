"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuBanknote, LuBedDouble, LuCircleCheck, LuClock, LuCloudSun, LuCoffee, LuFlag, LuFuel, LuLayoutDashboard, LuMap, LuMapPin, LuMilestone, LuRuler, LuSparkles, LuSend, LuTrafficCone, LuTruck, LuLock, LuUndo2, LuUtensils, LuWallet } from "react-icons/lu";
import AuthShell from "@/app/component/site/AuthShell";
import Plans from "@/app/component/site/Plans";
import ProfitLines from "@/app/component/site/ProfitLines";
import { routeMapUrl } from "@/app/lib/mapEmbed";
import { calcProfit, toNumber, usd, usdPerMile, type TripProfit } from "@/app/lib/profit";
import { supabase } from "@/app/lib/supabase";
import { readGarage, saveGarage, TRUCK_TYPES, type Garage, type Truck } from "@/app/lib/trucks";
import type { User } from "@supabase/supabase-js";
import { usePlan } from "@/app/lib/usePlan";
import { buildAdvicePrompt, readAdvice, type LiveData, type RouteInfo, type Stop, type Stops, type Traffic, type Weather, type WeatherPoint } from "./advice";
import { loadPoints } from "./loadPoints";
import DriverMessage, { driverText } from "./DriverMessage";
import TruckCompare from "./TruckCompare";
import { clock, forecastText, hoursText, loadVerdict, lookBy, mileText, planTrip, roadStep, tripForecast, TRUCK_MPH, weatherWarning, type PlannedStop, type TripPlan } from "./tripPlan";
import TruckForm from "./TruckForm";

const SAVE_AFTER_MS = 700;
const START_TRIP = { pickup: "", delivery: "", rate: "", emptyMiles: "", weight: "", fuelBudget: "", tolls: "" };

type Trip = typeof START_TRIP;
interface Result { trip: Trip & { equipment: string }; live: LiveData }

const milesFromKm = (km: number) => Math.round(km * 0.621371);

function forecastLines(trip: { pickup: string; delivery: string }, weather: Weather | null, arriveDay: number) {
  const { pickup, delivery } = tripForecast(weather?.pickup?.days, weather?.delivery?.days, arriveDay);
  return {
    text: [pickup && forecastText(trip.pickup, pickup), delivery && forecastText(trip.delivery, delivery)].filter(Boolean).join(" "),
    warning: weatherWarning([pickup, delivery]),
  };
}

function pointsFor(trip: Result["trip"], weather: Weather | null, { leave }: TripPlan) {
  const { pickup, delivery } = tripForecast(weather?.pickup?.days, weather?.delivery?.days, leave.arriveDay);
  const days = [{ place: trip.pickup, forecast: pickup }, { place: trip.delivery, forecast: delivery }];
  return loadPoints(trip.equipment, toNumber(trip.weight), days, leave.arriveDay * 24 + leave.arriveHour - leave.startHour);
}

export default function RoutePlannerPage() {
  const { user, canUseRoutePlanner, hasFleet, trialEndsAt, loading } = usePlan();

  if (loading) return <div className="lo"><div className="rp" /></div>;

  if (!user) {
    return (
      <AuthShell title="Log in to plan a trip" note="Your route, weather, stops, fuel cost and profit in one plan.">
        <Link href="/login" className="btn wide">Log In<LuArrowRight aria-hidden="true" /></Link>
        <p className="auth-swap">New here? <Link href="/signup">Start your 7-day free trial →</Link></p>
      </AuthShell>
    );
  }

  if (!canUseRoutePlanner) {
    return (
      <div className="lo"><section className="sec alt">
        <div className="sec-head center">
          <div className="eyebrow">Your trial or plan has ended</div>
          <h2>Choose a plan to <em>keep planning trips</em></h2>
          <p className="sec-sub">Pay with <strong>{user.email}</strong> so your plan switches on by itself.</p>
        </div>
        <Plans />
      </section></div>
    );
  }

  return <Planner user={user} hasFleet={hasFleet} trialEndsAt={trialEndsAt} />;
}

function Planner({ user, hasFleet, trialEndsAt }: { user: User; hasFleet: boolean; trialEndsAt: Date | null }) {
  const [trip, setTrip] = useState(START_TRIP);
  const [garage, setGarage] = useState(() => readGarage(user));
  const [truckId, setTruckId] = useState(garage.trucks[0].id);
  const [saveNote, setSaveNote] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const truck = (hasFleet && garage.trucks.find((t) => t.id === truckId)) || garage.trucks[0];
  const [result, setResult] = useState<Result | null>(null);
  // What the AI wrote. "loading" while it writes, null when it has nothing we can use.
  const [advice, setAdvice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // On a phone the result is below the form, so move down to it.
  useEffect(() => {
    if (result && window.innerWidth <= 960) resultsRef.current?.scrollIntoView();
  }, [result]);

  useEffect(() => () => current.current?.abort(), []);

  const changeGarage = (next: Garage) => {
    setGarage(next);
    setSaveNote("Saving…");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveGarage(next).then(() => setSaveNote("Saved to your account."), (err) => {
        console.warn("Trucks were not saved:", err);
        setSaveNote("Not saved. Check your connection and change a number to try again.");
      });
    }, SAVE_AFTER_MS);
  };
  const changeType = (type: string) => changeGarage({ ...garage, trucks: garage.trucks.map((t) => (t.id === truck.id ? { ...t, type } : t)) });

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
      const planned = { ...trip, equipment: truck.type };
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
      setResult({ trip: planned, live });
      setAdvice("loading");
      setBusy(false);

      try {
        const points = pointsFor(planned, weather, planTrip(route, toNumber(trip.emptyMiles), stops));
        if (!points.length) return setAdvice(null);
        const { result: text } = await post<{ result: string }>("/api/route-ai", { prompt: buildAdvicePrompt(planned.equipment, points) });
        if (!run.signal.aborted) setAdvice(readAdvice(text, points));
      } catch (err) {
        if (run.signal.aborted) return;
        console.warn("Advice is missing:", err);
        setAdvice(null);
      }
    } catch (err) {
      if (run.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const field = (key: keyof Trip) => ({ value: trip[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTrip({ ...trip, [key]: e.target.value }) });
  const number = { type: "number", inputMode: "decimal", min: "0", step: "any" } as const;

  return (
    <div className="lo"><div className="rp">
      <div className="rp-head">
        <div>
          <div className="eyebrow"><span className="dot" />Route planner</div>
          <h1>Plan your <em>next trip</em></h1>
          <p>Enter the load and your truck. Get the route, weather, stops, fuel cost and profit.</p>
        </div>
        {trialEndsAt && <div className="trial">Your free trial ends {trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })}. It includes everything in Fleet. <Link href="/pricing">See plans</Link></div>}
      </div>
      <div className="rp-grid">
        <form onSubmit={plan} className="panel rp-form">
          <fieldset>
            <legend>The load</legend>
            <label className="field full"><span><LuMapPin aria-hidden="true" />Pickup</span><input required minLength={3} placeholder="Dallas, TX" {...field("pickup")} /></label>
            <label className="field full"><span><LuFlag aria-hidden="true" />Delivery</span><input required minLength={3} placeholder="Atlanta, GA" {...field("delivery")} /></label>
            <label className="field">Truck type<select value={truck.type} onChange={(e) => changeType(e.target.value)}>{TRUCK_TYPES.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="field">Weight (lbs)<input {...number} placeholder="44000" {...field("weight")} /></label>
            <label className="field">Load pays ($)<input required {...number} placeholder="2400" {...field("rate")} /></label>
            <label className="field">Fuel budget ($)<input {...number} placeholder="800" {...field("fuelBudget")} /></label>
            <label className="field">Empty miles<input {...number} placeholder="0" {...field("emptyMiles")} /></label>
            <label className="field">Tolls ($)<input {...number} placeholder="0" {...field("tolls")} /></label>
          </fieldset>
          <TruckForm garage={garage} truck={truck} hasFleet={hasFleet} saveNote={saveNote} onPick={setTruckId} onChange={changeGarage} />
          <div className="rp-foot">
            <div role="status">{error && <p className="msg bad">{error}</p>}</div>
            <button className="btn wide" disabled={busy}>{busy ? "Planning…" : <>Plan This Trip<LuArrowRight aria-hidden="true" /></>}</button>
          </div>
        </form>

        <div ref={resultsRef} className="rp-anchor">
          <div className="panel">
            <div className="rp-bar">
              <div>
                <small>Trip plan</small>
                <h2>{result ? `${result.trip.pickup} → ${result.trip.delivery}` : "Your trip plan"}</h2>
                {result && <p>{truck.name && `${truck.name} · `}{truck.type}{result.trip.weight && ` · ${toNumber(result.trip.weight).toLocaleString("en-US")} lbs`}</p>}
              </div>
              <div className={`state${busy ? " busy" : result ? " ready" : ""}`}>{busy ? "Planning" : result ? "Plan ready" : "Ready to plan"}</div>
            </div>
            {busy ? (
              <div className="rp-empty"><div className="spinner" /><p>Getting your route, weather and stops…</p></div>
            ) : result ? (
              <Results key={`${result.trip.pickup}|${result.trip.delivery}`} result={result} inputs={trip} truck={truck} garage={garage} hasFleet={hasFleet} onPickTruck={setTruckId} advice={advice} />
            ) : (
              <div className="rp-empty"><div className="tile" aria-hidden="true"><LuMap /></div><p>Enter your pickup, delivery and what the load pays. Your full trip plan will show here.</p></div>
            )}
          </div>
        </div>
      </div>
    </div></div>
  );
}

const TABS = [[LuLayoutDashboard, "Overview"], [LuMap, "Map"], [LuBanknote, "Profit"], [LuBedDouble, "Stops"], [LuCloudSun, "Weather"], [LuTruck, "Trucks"], [LuSend, "Driver"]] as const;
const FLEET_TABS = 5;

function Results({ result, inputs, truck, garage, hasFleet, onPickTruck, advice }: { result: Result; inputs: Trip; truck: Truck; garage: Garage; hasFleet: boolean; onPickTruck: (id: string) => void; advice: string | null }) {
  const [tab, setTab] = useState(0);
  const { trip, live: { route, weather, stops, traffic } } = result;
  // Money fields update the result as they are typed. Places need a new plan.
  const profit = calcProfit({
    rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles: toNumber(inputs.emptyMiles),
    tolls: toNumber(inputs.tolls), mpg: toNumber(truck.mpg), fuelPrice: toNumber(garage.fuelPrice), otherPerMile: toNumber(truck.otherPerMile),
  });
  const plan = planTrip(route, toNumber(inputs.emptyMiles), stops);
  const points = pointsFor(trip, weather, plan);

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Trip plan">
        {TABS.map(([Icon, name], i) => <button key={name} type="button" role="tab" aria-selected={tab === i} aria-controls="trip-panel" onClick={() => setTab(i)}><Icon aria-hidden="true" />{name}{i >= FLEET_TABS && !hasFleet && <LuLock aria-label="Fleet plan" className="tab-lock" />}</button>)}
      </div>
      <div className="rp-body" id="trip-panel" role="tabpanel">
        {tab === 0 && (
          <>
            <div className="metrics">
              <Metric icon={<LuRuler />} value={`${route.distanceMiles.toLocaleString("en-US")} mi`} label="Loaded miles" />
              <Metric icon={<LuClock />} value={route.driveHoursFormatted} label="Drive time by car" />
              <Metric icon={<LuFuel />} value={profit ? usd(profit.fuel) : "–"} label="Fuel cost" />
              <Metric icon={<LuMilestone />} value={usd(toNumber(inputs.tolls))} label="Tolls you entered" />
              <Metric icon={<LuBanknote />} value={profit ? usdPerMile(toNumber(inputs.rate) / profit.totalMiles) : "–"} label="Load pays per mile" />
              <Metric icon={<LuWallet />} value={profit ? usd(profit.profit) : "–"} label="Estimated profit" tone={!profit ? "" : profit.profit < 0 ? "bad" : "good"} />
            </div>
            {profit && <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />}
            <div className="advice">
              <small><LuCircleCheck aria-hidden="true" />Best recommendation</small>
              <p className="best">{profit && loadVerdict(toNumber(inputs.rate), profit)} {(!profit || profit.profit > 0) && roadStep(plan)}</p>
              {points.length > 0 && (
                <>
                  <small><LuSparkles aria-hidden="true" />{advice ? "AI advice for your truck and load" : "For your truck and load"}</small>
                  <p>{advice === "loading" ? "Writing advice for this trip…" : advice ?? points.join(" ")}</p>
                </>
              )}
            </div>
            <TripAdvice trip={trip} plan={plan} weather={weather} />
            {profit && <MoneyAdvice trip={trip} miles={route.distanceMiles} profit={profit} mpg={toNumber(truck.mpg)} fuelPrice={toNumber(garage.fuelPrice)} otherPerMile={toNumber(truck.otherPerMile)} fuelStop={plan.fuelStop} />}
          </>
        )}
        {tab === 1 && <iframe className="map" title={`Map from ${trip.pickup} to ${trip.delivery}`} src={routeMapUrl(trip.pickup, trip.delivery)} referrerPolicy="strict-origin-when-cross-origin" />}
        {tab === 2 && (profit ? (
          <>
            <div className="two">
              <Metric icon={<LuBanknote />} value={usd(toNumber(inputs.rate))} label="Load pays" />
              <Metric icon={<LuWallet />} value={usd(profit.profit)} label="Estimated profit" tone={profit.profit < 0 ? "bad" : "good"} />
            </div>
            <ProfitLines trip={profit} />
            <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />
          </>
        ) : <p>Enter your miles per gallon to see the profit.</p>)}
        {tab === 3 && (
          <>
            <p className="stops-note">Stops in the order you reach them. Tap a name to open it in Google Maps, and check that your truck can park there.</p>
            <StopsCard icon={<LuFuel />} title="Fuel and truck stops" stops={stops?.fuelStops} />
            <StopsCard icon={<LuBedDouble />} title="Rest areas" stops={stops?.restStops} />
            <StopsCard icon={<LuUtensils />} title="Places to eat, rated 4 stars or more" stops={stops?.foodStops} />
          </>
        )}
        {tab === 4 && (
          <>
            <div className="two">
              <WeatherCard title="Pickup" place={trip.pickup} point={weather?.pickup} />
              <WeatherCard title="Delivery" place={trip.delivery} point={weather?.delivery} />
            </div>
            <Info icon={<LuTrafficCone />} title="Traffic at pickup now" tone={traffic?.roadClosure ? "red" : "amber"}>
              {!traffic ? "Not available right now." : traffic.roadClosure ? "The road is closed. Check another way in." : `${milesFromKm(traffic.currentSpeed)} mph. It is ${milesFromKm(traffic.freeFlowSpeed)} mph when the road is clear.`}
            </Info>
          </>
        )}
        {tab === 5 && <TruckCompare garage={garage} pickedId={truck.id} hasFleet={hasFleet} onPick={onPickTruck}
          load={{ rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles: inputs.emptyMiles, tolls: toNumber(inputs.tolls) }} />}
        {tab === 6 && <DriverMessage hasFleet={hasFleet} text={driverText({ ...trip, equipment: truck.type }, truck.name, result.live, plan)} />}
        <p className="fine">All figures are estimates. This is not a truck GPS, so check height, weight and road limits before you drive.</p>
      </div>
    </>
  );
}

const StopLink = ({ stop }: { stop: Stop }) => (stop.mapUrl ? <a href={stop.mapUrl} target="_blank" rel="noopener noreferrer">{stop.name}</a> : <>{stop.name}</>);

function StopPick({ stop }: { stop: PlannedStop }) {
  const hours = `about ${hoursText(stop.hoursIn)} of driving`;
  return stop.place
    ? <><StopLink stop={stop.place} /> ({mileText(stop.mile)}), after {hours}</>
    : <>We found no truck stop or rest area at the right distance. Look for one {lookBy(stop.mile)}, after {hours}</>;
}

function TripAdvice({ trip, plan, weather }: { trip: { pickup: string; delivery: string; equipment: string }; plan: TripPlan; weather: Weather | null }) {
  const { leave, nights, breakStop, driveHours } = plan;
  const forecast = forecastLines(trip, weather, leave.arriveDay);
  const day = ["the same day", "the next day"][leave.arriveDay] ?? `${leave.arriveDay} days later`;
  return (
    <>
      <Info icon={<LuClock />} title="When to leave">
        Start around {clock(leave.startHour)}. {leave.nightHour != null && `You would stop for the ${nights.length > 1 ? "first " : ""}night about ${clock(leave.nightHour)}${leave.nightHour <= 18 ? ", before truck parking gets busy" : ""}. `}
        You would deliver about {clock(leave.arriveHour)} {day}. Add time for loading, fuel and traffic, and check this against your appointments.
      </Info>
      {nights.length > 0 && (
        <Info icon={<LuBedDouble />} title={nights.length > 1 ? "Where to stop each night" : "Where to stop overnight"} tone="amber">
          {nights.map((night, i) => <span key={night.mile} className="night">{nights.length > 1 && `Night ${i + 1}: `}<StopPick stop={night} />.</span>)}
          The 11-hour driving limit comes at about {mileText(nights[0].limitMile)}{nights.length > 1 && " on the first day"}. We cannot see free parking, so call ahead.
        </Info>
      )}
      <Info icon={<LuCoffee />} title="Breaks" tone="amber">
        {breakStop
          ? <>You need a 30-minute break before 8 hours of driving are up. A good place: <StopPick stop={breakStop} />.</>
          : `${nights.length ? "Your first day" : "This trip"} is under 8 hours of driving, so the 30-minute break rule does not apply${nights.length ? " that day" : ""}. Rest when you are tired.`}
        {" "}This is for one rested driver, at about {TRUCK_MPH} mph on average: {hoursText(driveHours)} of driving in all, with your empty miles.
        {trip.equipment === "Sprinter/Cargo Van" && " These limits may not apply to a small van, but they are a safe guide."}
      </Info>
      {forecast.text && <Info icon={<LuCloudSun />} title="Weather if you leave tomorrow" tone={forecast.warning ? "red" : ""}>{forecast.text} {forecast.warning}</Info>}
    </>
  );
}

function MoneyAdvice({ trip, miles, profit, mpg, fuelPrice, otherPerMile, fuelStop }: { trip: { pickup: string; delivery: string }; miles: number; profit: TripProfit; mpg: number; fuelPrice: number; otherPerMile: number; fuelStop: Stop | null }) {
  const saved = profit.fuel - (profit.totalMiles / (mpg + 0.5)) * fuelPrice;
  const emptyReturn = miles * (fuelPrice / mpg + otherPerMile);
  const left = profit.profit - emptyReturn;
  return (
    <>
      <Info icon={<LuFuel />} title="Fuel plan" tone="green">
        You need about {Math.ceil(profit.totalMiles / mpg).toLocaleString("en-US")} gallons.{" "}
        {fuelStop && <>You can fill up at <StopLink stop={fuelStop} /> ({mileText(fuelStop.mile)}) while you are stopped there anyway. </>}
        {saved >= 1 && `Each half mile per gallon you gain saves about ${usd(saved)} on this trip. Slower speed and less idling help most.`}
      </Info>
      <Info icon={<LuUndo2 />} title="Finding a load back" tone="purple">
        Driving back empty would cost about {usd(emptyReturn)} before tolls{profit.profit > 0 && (left > 0 ? `, and leave you about ${usd(left)} from both ways` : ", which is more than you keep from this load")}. Look for a load from {trip.delivery} before you leave {trip.pickup}.
      </Info>
    </>
  );
}

function Metric({ icon, value, label, tone = "" }: { icon: React.ReactNode; value: string; label: string; tone?: string }) {
  return <div className={`metric ${tone}`}><i aria-hidden="true">{icon}</i><b>{value}</b><span>{label}</span></div>;
}

function Info({ icon, title, tone = "", children }: { icon: React.ReactNode; title: string; tone?: string; children: React.ReactNode }) {
  return <div className={`info ${tone}`}><i aria-hidden="true">{icon}</i><div><h3>{title}</h3><p>{children}</p></div></div>;
}

function FuelBudget({ fuel, budget }: { fuel: number; budget: number }) {
  if (!budget) return null;
  const over = fuel - Math.round(budget);
  return over > 0
    ? <Info icon={<LuFuel />} title="Fuel budget" tone="red">This trip needs about {usd(over)} more than your {usd(budget)} fuel budget.</Info>
    : <Info icon={<LuFuel />} title="Fuel budget" tone="green">Fuel fits your {usd(budget)} budget, with about {usd(-over)} left.</Info>;
}

function WeatherCard({ title, place, point }: { title: string; place: string; point?: WeatherPoint | null }) {
  return (
    <Info icon={<LuCloudSun />} title={`${title}: ${place}`} tone={point?.alert ? "red" : ""}>
      {point ? (
        <>
          {point.condition}{point.tempF != null && `, ${Math.round(point.tempF)}°F`}{point.windMph != null && `, wind ${Math.round(point.windMph)} mph`}
          {point.alert && <strong style={{ display: "block" }}>{point.alert}</strong>}
        </>
      ) : "Not available right now."}
    </Info>
  );
}

function StopsCard({ icon, title, stops }: { icon: React.ReactNode; title: string; stops?: Stop[] | null }) {
  return (
    <section className="stop-card">
      <h3>{icon}{title}</h3>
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

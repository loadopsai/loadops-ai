"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuBanknote, LuBookmark, LuChartColumn, LuBedDouble, LuCircleCheck, LuClock, LuCloudSun, LuCoffee, LuFlag, LuFuel, LuLayoutDashboard, LuMap, LuMapPin, LuMilestone, LuRuler, LuSparkles, LuSend, LuTrafficCone, LuTruck, LuLock, LuUndo2, LuUtensils, LuWallet } from "react-icons/lu";
import AuthShell from "@/app/component/site/AuthShell";
import Plans from "@/app/component/site/Plans";
import ProfitLines from "@/app/component/site/ProfitLines";
import { routeMapUrl } from "@/app/lib/mapEmbed";
import { betterMpg, CHOICES, distance, distances, distanceText, fuelUseWords, hoursFor, milesAsTyped, money, moneyPerDistance, oneDistance, readCountry, speedText, tempText, typedLbs, typedMiles, volumeText, weightText, type Country } from "@/app/lib/countries";
import { MAP_SERVICE, vehicleFor } from "@/app/lib/mapService";
import { askForCity, onlyState } from "@/app/lib/places";
import { calcProfit, toNumber, type TripProfit } from "@/app/lib/profit";
import { PAID_TRIPS_DAYS, PLANS, TRIAL_TRIPS } from "@/app/lib/plans";
import { supabase } from "@/app/lib/supabase";
import { moveGarage, readGarage, saveCountry, saveGarage, TRUCK_TYPES, truckCosts, type Garage, type Truck } from "@/app/lib/trucks";
import type { User } from "@supabase/supabase-js";
import { heightWarning, sameSize, sizeOf, sizeProblem, sizeText, type TruckSize } from "@/app/lib/truckSize";
import { usePlan } from "@/app/lib/usePlan";
import { buildAdvicePrompt, readAdvice, type LiveData, type RouteInfo, type Stop, type Stops, type Traffic, type Weather, type WeatherPoint } from "./advice";
import { loadPoints } from "./loadPoints";
import type { NewLoad, SavedLoad } from "./savedLoads";
import MyLoads from "./MyLoads";
import SaveLoad from "./SaveLoad";
import WeeklyReport from "./WeeklyReport";
import DriverMessage, { driverText } from "./DriverMessage";
import TruckCompare from "./TruckCompare";
import { clock, drivingText, forecastText, hoursText, loadVerdict, lookBy, mileText, needsStops, planFuel, planTrip, roadStep, stopReasons, stopsToList, tripForecast, weatherWarning, type FuelPlan, type PlannedStop, type TripPlan } from "./tripPlan";
import TripMap from "./TripMap";
import TruckForm from "./TruckForm";
import { CountryContext, useCountry } from "./useCountry";

const SAVE_AFTER_MS = 700;
const START_TRIP = { pickup: "", delivery: "", rate: "", emptyMiles: "", weight: "", fuelBudget: "", tolls: "" };

type Trip = typeof START_TRIP;
interface Result {
  trip: Trip & { equipment: string; truckName: string; /** null for a van. */ size: TruckSize | null; /** A trip inside Canada may use roads in the United States. */ crossBorder: boolean };
  live: LiveData;
  /** The planned trip that paid lookups are counted against. */
  tripId: string | null;
  plannedAt: number;
}
type StopKind = "stops" | "food";
interface Failure { message: string; choosePlan?: boolean; keepTruck?: { name: string; type: string } }

class PlannerError extends Error {
  choosePlan?: boolean;
  keepTruck?: Failure["keepTruck"];
  constructor(message: string, { choosePlan, keepTruck }: Partial<Failure> = {}) {
    super(message);
    this.choosePlan = choosePlan;
    this.keepTruck = keepTruck;
  }
}

const TOMTOM = MAP_SERVICE === "tomtom";

// Changing only the money, weight or truck keeps the route on screen, so it does not use up another trip.
const REUSE_FOR_MS = 30 * 60 * 1000;
const samePlace = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
// With TomTom, trucks of another size can need different roads.
const sameRoad = (old: Result, size: TruckSize | null) => !TOMTOM || sameSize(old.trip.size, size);
// The choice changes only trips inside Canada, and a road that already stays in Canada suits a "no" too.
const sameBorder = ({ trip, live: { route } }: Result, crossBorder: boolean) =>
  !TOMTOM || !route.insideCanada || trip.crossBorder === crossBorder || (!crossBorder && route.countries?.length === 1);
const canReuse = (old: Result, trip: Trip, size: TruckSize | null, crossBorder: boolean) =>
  sameRoad(old, size) && sameBorder(old, crossBorder) &&
  samePlace(old.trip.pickup, trip.pickup) && samePlace(old.trip.delivery, trip.delivery) && Date.now() - old.plannedAt < REUSE_FOR_MS;

const VIEWS = [["plan", LuMap, "Plan a trip"], ["loads", LuBookmark, "My loads"], ["week", LuChartColumn, "Weekly report"]] as const;
type View = (typeof VIEWS)[number][0];

async function callPlanner<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
    body: body && JSON.stringify(body),
    signal,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) throw new PlannerError(json?.error || "The planner could not be reached. Please try again.", json ?? {});
  return json;
}

const findStops = (kind: StopKind, tripId: string | null, route: RouteInfo, signal?: AbortSignal) =>
  callPlanner<Stops>("/api/route-stops", { kind, tripId, polyline: route.polyline, distanceMiles: route.distanceMiles }, signal)
    .catch((err): Stops => {
      if (!signal?.aborted) console.warn("Stops are missing:", err);
      return kind === "food" ? { foodStops: null } : { fuelStops: null, restStops: null };
    });

/** How many hours the clocks at delivery are ahead of pickup. */
const zoneShift = (weather: Weather | null) => (weather?.delivery?.utcHours ?? 0) - (weather?.pickup?.utcHours ?? weather?.delivery?.utcHours ?? 0);
const milesFromKm = (km: number) => km * 0.621371;

function forecastLines(trip: { pickup: string; delivery: string }, weather: Weather | null, arriveDay: number, country: Country) {
  const { pickup, delivery } = tripForecast(weather?.pickup?.days, weather?.delivery?.days, arriveDay);
  return {
    text: [pickup && forecastText(trip.pickup, pickup, country), delivery && forecastText(trip.delivery, delivery, country)].filter(Boolean).join(" "),
    warning: [
      ...([[trip.pickup, weather?.pickup], [trip.delivery, weather?.delivery]] as const).flatMap(([place, now]) => (now?.alert ? [`Official warning in ${place.split(",")[0]}. ${now.alert}`] : [])),
      weatherWarning([pickup, delivery]),
    ].filter(Boolean).join(" "),
  };
}

function pointsFor(trip: Result["trip"], { route, weather }: LiveData, { leave }: TripPlan, country: Country) {
  const { pickup, delivery } = tripForecast(weather?.pickup?.days, weather?.delivery?.days, leave.arriveDay);
  const days = [{ place: trip.pickup, forecast: pickup }, { place: trip.delivery, forecast: delivery }];
  return loadPoints(trip.equipment, typedLbs(country, trip.weight), days, leave.hours, country, country.code !== "US" && (route.countries ?? []).includes("US"));
}

export default function RoutePlannerPage() {
  const { user, canUseRoutePlanner, hasFleet, trialEndsAt, loading, failed, checkPayment } = usePlan();

  if (loading) return <div className="lo"><div className="rp" /></div>;

  if (failed) return <div className="lo"><div className="rp"><p className="msg bad" role="alert">Your plan could not be checked. Refresh the page to try again.</p></div></div>;

  if (!user) {
    return (
      <AuthShell title="Log in to plan a trip" note="Your route, weather, stops, fuel cost and profit in one plan.">
        <Link href="/login" className="btn wide">Log In<LuArrowRight aria-hidden="true" /></Link>
        <p className="auth-swap">New here? <Link href="/signup">Start your free trial →</Link></p>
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
        <HavePaid email={user.email} checkPayment={checkPayment} />
      </section></div>
    );
  }

  return <PlannerForCountry user={user} hasFleet={hasFleet} trialEndsAt={trialEndsAt} checkPayment={checkPayment} />;
}

/** For someone whose plan has not switched on after paying. Asks Gumroad for the payment. */
function HavePaid({ email, checkPayment, quiet = false }: { email?: string; checkPayment: () => Promise<boolean>; quiet?: boolean }) {
  const [state, setState] = useState<"" | "busy" | "none" | "error">("");
  const check = async () => {
    setState("busy");
    try {
      if (!await checkPayment()) setState("none");
    } catch (err) {
      console.warn("The payment could not be checked:", err);
      setState("error");
    }
  };
  return (
    <div className="have-paid">
      <button type="button" className={quiet ? "paid-link" : "btn ghost"} disabled={state === "busy"} onClick={check}>{state === "busy" ? "Checking…" : "I have already paid"}</button>
      <div role="status">
        {state === "none" && <p className="msg warn">Gumroad shows no running plan for <b>{email}</b>. If you just paid, wait a minute and check again. If you paid with another email, send your Gumroad receipt to support@loadopsai.co and we will switch on your plan.</p>}
        {state === "error" && <p className="msg bad">Your payment could not be checked. Wait a minute and try again.</p>}
      </div>
    </div>
  );
}

interface PlannerProps { user: User; hasFleet: boolean; trialEndsAt: Date | null; checkPayment: () => Promise<boolean> }

/** Starts the planner again when the country changes, because every number on it changes too. */
function PlannerForCountry(props: PlannerProps) {
  const [country, setCountry] = useState(() => readCountry(props.user));
  const [garages, setGarages] = useState<Partial<Record<Country["code"], Garage>>>(() => ({ [country.code]: readGarage(props.user, country) }));
  const [error, setError] = useState("");

  const change = async (code: string) => {
    const next = CHOICES.find((c) => c.code === code);
    if (!next) return;
    setError("");
    try {
      await saveCountry(next);
      const saved = props.user.user_metadata?.garage && next.code === "US" ? readGarage(props.user) : props.user.user_metadata?.[`garage_${next.code}`] && readGarage(props.user, next);
      setGarages((all) => ({ ...all, [next.code]: all[next.code] ?? (saved || moveGarage(all[country.code]!, country, next)) }));
      setCountry(next);
    } catch (err) {
      console.warn("The country was not saved:", err);
      setError("Your country was not saved. Check your connection and try again.");
    }
  };

  return (
    <CountryContext.Provider value={country}>
      <Planner key={country.code} {...props} start={garages[country.code]!} onGarage={(garage) => setGarages((all) => ({ ...all, [country.code]: garage }))}>
        {CHOICES.length > 1 && (
          <label className="field country">Country and units<select value={country.code} onChange={(e) => change(e.target.value)}>{CHOICES.map((c) => <option key={c.code} value={c.code}>{c.name}: {c.currency}, {distances(c)}</option>)}</select>{error && <small role="alert">{error}</small>}</label>
        )}
      </Planner>
    </CountryContext.Provider>
  );
}

function Planner({ user, hasFleet, trialEndsAt, checkPayment, start, onGarage, children }: PlannerProps & { start: Garage; onGarage: (garage: Garage) => void; children: React.ReactNode }) {
  const country = useCountry();
  const [trip, setTrip] = useState(START_TRIP);
  const [crossBorder, setCrossBorder] = useState(false);
  const [garage, setGarage] = useState(start);
  const [truckId, setTruckId] = useState(garage.trucks[0].id);
  const [saveNote, setSaveNote] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const truck = (hasFleet && garage.trucks.find((t) => t.id === truckId)) || garage.trucks[0];
  const [result, setResult] = useState<Result | null>(null);
  // What the AI wrote. "loading" while it writes, null when it has nothing we can use.
  const [advice, setAdvice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const [view, setView] = useState<View>("plan");
  const [tripsLeft, setTripsLeft] = useState<number | null>(null);
  const onTrial = trialEndsAt !== null;
  const current = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // On a phone the result is below the form, so move down to it.
  useEffect(() => {
    if (result && window.innerWidth <= 960) resultsRef.current?.scrollIntoView();
  }, [result]);

  useEffect(() => () => current.current?.abort(), []);

  useEffect(() => {
    let active = true;
    callPlanner<{ tripsLeft: number | null }>("/api/trips-left").then((x) => active && setTripsLeft(x.tripsLeft), (err) => console.warn("Trips left could not be read:", err));
    return () => { active = false; };
  }, [onTrial]);

  // Each search is paid for or limited, so stops are looked up only when they are shown.
  const asked = useRef(new Set<string>());
  const showStops = async (kind: StopKind, from: Result) => {
    const key = `${kind} ${from.plannedAt}`;
    if (asked.current.has(key)) return;
    asked.current.add(key);
    const found = await findStops(kind, from.tripId, from.live.route);
    setResult((now) => (now?.plannedAt === from.plannedAt ? { ...now, live: { ...now.live, stops: { ...now.live.stops, ...found } } } : now));
  };

  const changeGarage = (next: Garage) => {
    setGarage(next);
    onGarage(next);
    setSaveNote("Saving…");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveGarage(next, country).then(() => setSaveNote("Saved to your account."), (err) => {
        console.warn("Trucks were not saved:", err);
        setSaveNote("Not saved. Check your connection and change a number to try again.");
      });
    }, SAVE_AFTER_MS);
  };
  const changeTruck = (part: Partial<Truck>) => changeGarage({ ...garage, trucks: garage.trucks.map((t) => (t.id === truck.id ? { ...t, ...part } : t)) });

  const plan = async (e: React.FormEvent) => {
    e.preventDefault();
    current.current?.abort();
    const run = new AbortController();
    current.current = run;
    setError(null);
    setAdvice(null);
    const size = sizeOf(truck.type, truck.size, country);
    const planned = { ...trip, equipment: truck.type, truckName: truck.name, size, crossBorder };

    try {
      for (const place of [trip.pickup, trip.delivery]) {
        const state = onlyState(place);
        if (state) throw new PlannerError(askForCity(state));
      }
      const problem = TOMTOM && size && sizeProblem(size, country);
      if (problem) throw new PlannerError(problem);
      if (TOMTOM && size && typedLbs(country, trip.weight) >= size.weightLbs) throw new PlannerError("This load weighs as much as your whole loaded truck. Check the load weight, and the full weight under Your truck.");
      let next: Result;
      if (result && canReuse(result, trip, size, crossBorder)) {
        const sameTruck = result.trip.truckName === truck.name && result.trip.equipment === truck.type;
        if (!hasFleet && !sameTruck) await callPlanner("/api/solo-truck", { truck: { name: truck.name, type: truck.type } }, run.signal);
        next = { ...result, trip: planned };
      } else {
        setBusy(true);
        next = await lookUp(planned, run.signal);
      }
      if (run.signal.aborted) return;
      setResult(next);
      setBusy(false);
      // The free trial shows the planner's own advice, which costs nothing to make.
      if (!onTrial) await writeAdvice(next, run.signal);
    } catch (err) {
      if (run.signal.aborted) return;
      setError(err instanceof PlannerError ? err : { message: "The planner could not be reached. Please try again." });
      setBusy(false);
    }
  };

  const lookUp = async (planned: Result["trip"], signal: AbortSignal): Promise<Result> => {
    const { pickup, delivery } = planned;
    const optional = <T,>(request: Promise<T>) => request.catch((err) => {
      if (!signal.aborted) console.warn("Part of the plan is missing:", err);
      return null;
    });

    const { tripId, tripsLeft, ...route } = await callPlanner<RouteInfo & { tripId: string | null; tripsLeft: number | null }>("/api/google-route", { origin: pickup, destination: delivery, crossBorder: planned.crossBorder, truck: { name: planned.truckName, type: planned.equipment, size: TOMTOM ? planned.size : undefined } }, signal);
    setTripsLeft(tripsLeft);
    const plannedAt = Date.now();
    const { origin } = route;
    const [weather, stops, traffic] = await Promise.all([
      optional(callPlanner<Weather>("/api/route-weather", { from: route.origin, to: route.destination }, signal)),
      needsStops(planTrip(route, typedMiles(country, planned.emptyMiles), {}, 0, hoursFor(country, route.countries))) ? findStops("stops", tripId, route, signal) : {},
      origin?.lat != null && origin?.lon != null ? optional(callPlanner<Traffic>("/api/route-traffic", { tripId, lat: origin.lat, lon: origin.lon }, signal)) : null,
    ]);
    if ("fuelStops" in stops) asked.current.add(`stops ${plannedAt}`);
    return { trip: planned, live: { route, weather, stops, traffic }, tripId, plannedAt };
  };

  const writeAdvice = async ({ trip, live, tripId }: Result, signal: AbortSignal) => {
    const points = pointsFor(trip, live, planTrip(live.route, typedMiles(country, trip.emptyMiles), live.stops, zoneShift(live.weather), hoursFor(country, live.route.countries)), country);
    if (!points.length) return;
    setAdvice("loading");
    try {
      const { result: text } = await callPlanner<{ result: string }>("/api/route-ai", { tripId, prompt: buildAdvicePrompt(trip.equipment, points, country.code === "US" ? "the United States" : country.name) }, signal);
      if (!signal.aborted) setAdvice(readAdvice(text, points));
    } catch (err) {
      if (signal.aborted) return;
      console.warn("Advice is missing:", err);
      setAdvice(null);
    }
  };

  // Only fills the form. Nothing is looked up until they press the button.
  const planAgain = (load: SavedLoad) => {
    const amount = (n: number) => (n ? String(n) : "");
    setTrip({ ...START_TRIP, pickup: load.pickup, delivery: load.delivery, rate: amount(load.rate), emptyMiles: milesAsTyped(country, load.empty_miles), tolls: amount(load.tolls) });
    if (garage.trucks.some((t) => t.id === load.truck_id)) setTruckId(load.truck_id);
    setView("plan");
    window.scrollTo({ top: 0 });
  };

  const field = (key: keyof Trip) => ({ value: trip[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTrip({ ...trip, [key]: e.target.value }) });
  const number = { type: "number", inputMode: "decimal", min: "0", step: "any" } as const;

  return (
    <div className="lo"><div className="rp">
      <div className="rp-head">
        <div>
          <div className="eyebrow"><span className="dot" />Route planner</div>
          {view === "plan" && <><h1>Plan your <em>next trip</em></h1><p>Enter the load and your truck. Get the route, weather, stops, fuel cost and profit.</p></>}
          {view === "loads" && <><h1>Pick your <em>best load</em></h1><p>See your saved loads side by side, and keep a history of the ones you took.</p></>}
          {view === "week" && <><h1>See what each truck <em>earned</em></h1><p>Loads, {country.metric ? "kilometres" : "miles"}, costs and profit, from Monday to Sunday.</p></>}
        </div>
        {children}
        {trialEndsAt && <div className="trial">{tripsLeft !== null && <><b>{tripsLeft} of {TRIAL_TRIPS} free trips left.</b> </>}Your trial ends {trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })}. <Link href="/pricing">{tripsLeft === 0 ? "Choose a plan to keep planning" : "See plans"}</Link></div>}
        {onTrial && <HavePaid email={user.email} checkPayment={checkPayment} quiet={tripsLeft !== 0} />}
        {!onTrial && tripsLeft !== null && <div className="trial"><b>{tripsLeft} of {PLANS[hasFleet ? 1 : 0].tripsPerMonth} trips left.</b> Each trip comes back {PAID_TRIPS_DAYS} days after you plan it.</div>}
      </div>
      <nav className="views" aria-label="Planner">
        {VIEWS.map(([id, Icon, name]) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}><Icon aria-hidden="true" />{name}{id !== "plan" && !hasFleet && <LuLock aria-label="Fleet plan" className="tab-lock" />}</button>)}
      </nav>
      {view === "loads" && <MyLoads hasFleet={hasFleet} onPlan={() => setView("plan")} onPlanAgain={planAgain} />}
      {view === "week" && <WeeklyReport hasFleet={hasFleet} garage={garage} />}
      <div className="rp-grid" hidden={view !== "plan"}>
        <form onSubmit={plan} className="panel rp-form">
          <fieldset>
            <legend>The load</legend>
            <label className="field full"><span><LuMapPin aria-hidden="true" />Pickup</span><input required minLength={3} placeholder={country.places.pickup} {...field("pickup")} /></label>
            <label className="field full"><span><LuFlag aria-hidden="true" />Delivery</span><input required minLength={3} placeholder={country.places.delivery} {...field("delivery")} /></label>
            <label className="field">Truck type<select value={truck.type} onChange={(e) => changeTruck({ type: e.target.value, ...(vehicleFor(e.target.value) !== vehicleFor(truck.type) && { size: {} }) })}>{TRUCK_TYPES.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="field">Weight ({country.metric ? "kg" : "lbs"})<input {...number} placeholder={country.metric ? "20000" : "44000"} {...field("weight")} /></label>
            <label className="field">Load pays ($)<input required {...number} placeholder="2400" {...field("rate")} /></label>
            <label className="field">Fuel budget ($)<input {...number} placeholder="800" {...field("fuelBudget")} /></label>
            <label className="field">Empty {distances(country)}<input {...number} placeholder="0" {...field("emptyMiles")} /></label>
            <label className="field">Tolls ($)<input {...number} placeholder="0" {...field("tolls")} /></label>
            {TOMTOM && country.code === "CA" && <label className="check full"><input type="checkbox" checked={crossBorder} onChange={(e) => setCrossBorder(e.target.checked)} /><span>Allow US roads on trips inside Canada. They can be faster, but you need the papers to cross the border.</span></label>}
          </fieldset>
          <TruckForm garage={garage} truck={truck} hasFleet={hasFleet} saveNote={saveNote} onPick={setTruckId} onChange={changeGarage} />
          <div className="rp-foot">
            <div role="status">{error && <p className="msg bad">{error.message}{error.choosePlan && <> <Link href="/pricing">See plans</Link></>}</p>}
              {error?.keepTruck && <button type="button" className="btn ghost wide keep-truck" onClick={() => { changeTruck(error.keepTruck!); setError(null); }}>Go back to {error.keepTruck.name}</button>}</div>
            <button className="btn wide" disabled={busy}>{busy ? "Planning…" : <>Plan This Trip<LuArrowRight aria-hidden="true" /></>}</button>
          </div>
        </form>

        <div ref={resultsRef} className="rp-anchor">
          <div className="panel">
            <div className="rp-bar">
              <div>
                <small>Trip plan</small>
                <h2>{result ? `${result.trip.pickup} → ${result.trip.delivery}` : "Your trip plan"}</h2>
                {result && <p>{truck.name && `${truck.name} · `}{truck.type}{result.trip.weight && ` · ${weightText(country, typedLbs(country, result.trip.weight))}`}</p>}
              </div>
              <div className={`state${busy ? " busy" : result ? " ready" : ""}`}>{busy ? "Planning" : result ? "Plan ready" : "Ready to plan"}</div>
            </div>
            {busy ? (
              <div className="rp-empty"><div className="spinner" /><p>Getting your route, weather and stops…</p></div>
            ) : result ? (
              <Results key={`${result.trip.pickup}|${result.trip.delivery}`} result={result} inputs={trip} crossBorder={crossBorder} truck={truck} garage={garage} hasFleet={hasFleet} onPickTruck={setTruckId} advice={advice} onShowStops={showStops} onOpenLoads={() => { setView("loads"); window.scrollTo({ top: 0 }); }} />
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
const MAP_TAB = 1, STOPS_TAB = 3, DRIVER_TAB = 6;

interface ResultsProps {
  result: Result;
  inputs: Trip;
  crossBorder: boolean;
  truck: Truck;
  garage: Garage;
  hasFleet: boolean;
  advice: string | null;
  onPickTruck: (id: string) => void;
  onShowStops: (kind: StopKind, from: Result) => void;
  onOpenLoads: () => void;
}

function Results({ result, inputs, crossBorder, truck, garage, hasFleet, advice, onPickTruck, onShowStops, onOpenLoads }: ResultsProps) {
  const country = useCountry();
  const [tab, setTab] = useState(0);
  const { trip, live: { route, weather, stops, traffic } } = result;
  // Money fields update the result as they are typed. Places need a new plan.
  const emptyMiles = typedMiles(country, inputs.emptyMiles), costs = truckCosts(country, garage, truck);
  const profit = calcProfit({ rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles, tolls: toNumber(inputs.tolls), ...costs });
  const plan = planTrip(route, emptyMiles, stops, zoneShift(weather), hoursFor(country, route.countries));
  const fuel = planFuel(route.distanceMiles, emptyMiles, costs.mpg, truck.type, stops, plan);
  const listed = stopsToList(stops, plan, fuel.fills);
  const reasons = stopReasons(plan, fuel.fills, listed.restStops, route.distanceMiles, emptyMiles);
  const emptyReturn = route.distanceMiles * (costs.fuelPrice / costs.mpg + costs.otherPerMile);
  const misread = [trip.pickup, trip.delivery].flatMap((typed, i) => {
    const found = route.places?.[i ? route.places.length - 1 : 0];
    return found && !found.toLowerCase().includes(typed.split(",")[0].trim().toLowerCase()) ? [`We read "${typed.trim()}" as ${found}.`] : [];
  });
  const points = pointsFor(trip, result.live, plan, country);

  const tooTall = trip.size && heightWarning(trip.size, route.countries, country);

  const listsStops = tab === STOPS_TAB || (tab === DRIVER_TAB && hasFleet);
  const wantsStops = stops.fuelStops === undefined && (listsStops || (TOMTOM && tab === MAP_TAB) || needsStops(plan));
  const wantsFood = stops.foodStops === undefined && listsStops;
  useEffect(() => {
    if (wantsStops) onShowStops("stops", result);
    if (wantsFood) onShowStops("food", result);
  });

  const load: Omit<NewLoad, "loaded_miles"> = {
    taken_on: null, pickup: trip.pickup.trim(), delivery: trip.delivery.trim(), truck_id: truck.id, truck_name: truck.name, truck_type: truck.type,
    rate: toNumber(inputs.rate), empty_miles: emptyMiles, tolls: toNumber(inputs.tolls),
    mpg: costs.mpg, fuel_price: costs.fuelPrice, other_per_mile: costs.otherPerMile,
    // Left out for the United States, so saving works there before the database has the new column.
    ...(country.code !== "US" && { country: country.code }),
  };

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Trip plan">
        {TABS.map(([Icon, name], i) => <button key={name} type="button" role="tab" aria-selected={tab === i} aria-controls="trip-panel" onClick={() => setTab(i)}><Icon aria-hidden="true" />{name}{i >= FLEET_TABS && !hasFleet && <LuLock aria-label="Fleet plan" className="tab-lock" />}</button>)}
      </div>
      <div className="rp-body" id="trip-panel" role="tabpanel">
        {!sameRoad(result, sizeOf(truck.type, truck.size, country)) && <Info icon={<LuTruck />} title="This route is for another truck size" tone="red">It was planned for {trip.size ? `a truck ${sizeText(trip.size, country)}` : "a van"}. Press Plan This Trip to find the road for {truck.name || "this truck"}. That uses one trip.</Info>}
        {!sameBorder(result, crossBorder) && <Info icon={<LuMilestone />} title="This route is for your other choice" tone="red">It was planned {trip.crossBorder ? "with" : "without"} US roads allowed. Press Plan This Trip to find the road again. That uses one trip.</Info>}
        {(tab === 0 || tab === MAP_TAB) && (
          <>
            {route.countries?.length === 2 && <Info icon={<LuMilestone />} title="This trip crosses the border" tone="amber">{route.insideCanada && !trip.crossBorder ? "We could not find a road that stays in Canada. This one also uses the United States" : "The road uses both Canada and the United States"}, so your plan uses the stricter US driving hours. Check that you, your truck and the load have the papers to cross.</Info>}
            {route.insideCanada && !route.countries && <Info icon={<LuMilestone />} title="Check the border" tone="amber">We could not check if this road stays in Canada. Look at the map before you go.</Info>}
          </>
        )}
        {tab === 0 && (
          <>
            {misread.length > 0 && <Info icon={<LuMapPin />} title="Check your places" tone="amber">{misread.join(" ")} If that is wrong, add the city, {country.code === "US" ? "state or ZIP" : "province or postal"} code and plan again.</Info>}
            {TOMTOM && tooTall && <Info icon={<LuTruck />} title="Check the height rules" tone="amber">{tooTall}</Info>}
            {TOMTOM && <p className="stops-note">{trip.size ? `Route for a truck ${sizeText(trip.size, country)}. If yours is different, change it under Your truck.` : "Route for a van, planned like a car. Check height signs if your van is tall."}</p>}
            <div className="metrics">
              <Metric icon={<LuRuler />} value={`${distance(country, route.distanceMiles)} ${country.metric ? "km" : "mi"}`} label={`Loaded ${distances(country)}`} />
              <Metric icon={<LuClock />} value={drivingText(plan)} label="Estimated drive time" />
              <Metric icon={<LuFuel />} value={profit ? money(profit.fuel) : "–"} label="Fuel cost" />
              <Metric icon={<LuMilestone />} value={money(toNumber(inputs.tolls))} label="Tolls you entered" />
              <Metric icon={<LuBanknote />} value={profit ? moneyPerDistance(country, toNumber(inputs.rate) / profit.totalMiles) : "–"} label={`Load pays per ${oneDistance(country)}`} />
              <Metric icon={<LuWallet />} value={profit ? money(profit.profit) : "–"} label="Estimated profit" tone={!profit ? "" : profit.profit < 0 ? "bad" : "good"} />
            </div>
            {profit && <SaveLoad load={load} plannedMiles={route.distanceMiles} hasFleet={hasFleet} onOpen={onOpenLoads} />}
            {profit && <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />}
            <div className="advice">
              <small><LuCircleCheck aria-hidden="true" />Best recommendation</small>
              <p className="best">{profit && loadVerdict(toNumber(inputs.rate), profit, plan.leave.arriveDay + 1, emptyReturn, route.tollMiles, country)} {(!profit || profit.profit > 0) && roadStep(plan, country)}</p>
              {points.length > 0 && (
                <>
                  <small><LuSparkles aria-hidden="true" />{advice ? "AI advice for your truck and load" : "For your truck and load"}</small>
                  <p>{advice === "loading" ? "Writing advice for this trip…" : advice ?? points.join(" ")}</p>
                </>
              )}
            </div>
            <TripAdvice trip={trip} route={route} plan={plan} weather={weather} />
            {profit && <MoneyAdvice trip={trip} profit={profit} mpg={costs.mpg} fuelPrice={costs.fuelPrice} emptyReturn={emptyReturn} fuel={fuel} stopsKnown={stops.fuelStops !== undefined} />}
          </>
        )}
        {tab === MAP_TAB && TOMTOM && <TripMap route={route} stops={listed} pickup={trip.pickup} delivery={trip.delivery} />}
        {tab === MAP_TAB && !TOMTOM && <iframe className="map" title={`Map from ${trip.pickup} to ${trip.delivery}`} src={routeMapUrl(trip.pickup, trip.delivery)} referrerPolicy="strict-origin-when-cross-origin" />}
        {tab === 2 && (profit ? (
          <>
            <div className="two">
              <Metric icon={<LuBanknote />} value={money(toNumber(inputs.rate))} label="Load pays" />
              <Metric icon={<LuWallet />} value={money(profit.profit)} label="Estimated profit" tone={profit.profit < 0 ? "bad" : "good"} />
            </div>
            <ProfitLines trip={profit} country={country} />
            <FuelBudget fuel={profit.fuel} budget={toNumber(inputs.fuelBudget)} />
          </>
        ) : <p>Enter your {fuelUseWords(country)} to see the profit.</p>)}
        {tab === 3 && (
          <>
            <p className="stops-note">Stops in the order you reach them. {TOMTOM ? "You can also see them on the Map tab. Check that your truck fits and can park, and that a rest area is on your side of the road." : "Tap a name to open it in Google Maps, and check that your truck can park there."}</p>
            <StopsCard icon={<LuFuel />} title="Fuel and truck stops" fuel stops={listed.fuelStops} reasons={reasons} note="The highlighted stops are the ones your plan uses." />
            <StopsCard icon={<LuBedDouble />} title="Rest areas" stops={listed.restStops} reasons={reasons} note="The highlighted ones fit your plan best, such as for a short rest between your main stops." />
            <StopsCard icon={<LuUtensils />} title={TOMTOM ? "Places to eat" : "Places to eat, rated 4 stars or more"} stops={stops.foodStops} />
          </>
        )}
        {tab === 4 && (
          <>
            <div className="two">
              <WeatherCard title="Pickup now" place={trip.pickup} point={weather?.pickup} />
              <WeatherCard title="Delivery now" place={trip.delivery} point={weather?.delivery} />
            </div>
            {(route.insideCanada || route.countries?.includes("CA")) && <p className="stops-note">Weather in Canada: Data Source: <a href="https://eccc-msc.github.io/open-data/licence/readme_en" target="_blank" rel="noopener noreferrer">Environment and Climate Change Canada</a>.</p>}
            <Info icon={<LuTrafficCone />} title="Traffic at pickup now" tone={traffic?.roadClosure ? "red" : "amber"}>
              {!traffic ? "Not available right now." : traffic.roadClosure ? "The road is closed. Check another way in." : `${speedText(country, milesFromKm(traffic.currentSpeed))}. It is ${speedText(country, milesFromKm(traffic.freeFlowSpeed))} when the road is clear.`}
            </Info>
          </>
        )}
        {tab === 5 && <TruckCompare garage={garage} pickedId={truck.id} hasFleet={hasFleet} onPick={onPickTruck}
          load={{ rate: toNumber(inputs.rate), loadedMiles: route.distanceMiles, emptyMiles: inputs.emptyMiles, tolls: toNumber(inputs.tolls) }} />}
        {tab === 6 && <DriverMessage hasFleet={hasFleet} loading={wantsStops || wantsFood} text={driverText({ ...trip, equipment: truck.type }, truck.name, { ...result.live, stops: listed }, plan, country)} />}
        <p className="fine">All figures are estimates. This is not a truck GPS, so check height, weight and road limits before you drive.</p>
      </div>
    </>
  );
}

const StopLink = ({ stop }: { stop: Stop }) => (stop.mapUrl ? <a href={stop.mapUrl} target="_blank" rel="noopener noreferrer">{stop.name}</a> : <>{stop.name}</>);

function StopPick({ stop }: { stop: PlannedStop }) {
  const country = useCountry();
  const hours = `about ${hoursText(stop.hoursIn)} of driving`;
  return stop.place
    ? <><StopLink stop={stop.place} /> ({mileText(stop.mile, country)}), after {hours}</>
    : <>We found no truck stop or rest area at the right distance. Look for one {lookBy(stop.mile, country)}, after {hours}</>;
}

function TripAdvice({ trip, route, plan, weather }: { trip: { pickup: string; delivery: string; equipment: string }; route: RouteInfo; plan: TripPlan; weather: Weather | null }) {
  const country = useCountry();
  const { leave, nights, breakStop, breaks, mph, hours } = plan;
  const [firstNight] = leave.nights;
  // In a trip across time zones, say whose clock the nights are in. An address starts with a number, so it is not a city.
  const city = (route.places?.[0] ?? trip.pickup).split(",")[0].trim();
  const pickupClock = leave.nights.length && zoneShift(weather) ? ` (${/^\d/.test(city) ? "by the clock where you start" : `${city} time`})` : "";
  const slowerThanMap = route.distanceMiles / route.driveHours > mph + 1;
  const forecast = forecastLines(trip, weather, leave.arriveDay, country);
  const day = ["the same day", "the next day"][leave.arriveDay] ?? `${leave.arriveDay} days later`;
  return (
    <>
      <Info icon={<LuClock />} title="When to leave">
        Start around {clock(leave.startHour)}. {firstNight && `You would stop for the ${nights.length > 1 ? "first " : ""}night about ${clock(firstNight.stopHour)}${firstNight.stopHour <= 18 ? ", before truck parking gets busy" : ""}. `}
        {nights.length === 1 && `Set off again about ${clock(firstNight.setOffHour)}${pickupClock}. `}
        {nights.length === 1 && firstNight.setOffHour - firstNight.restedHour >= 1 && `If you must deliver sooner, your 10 hours off end about ${clock(firstNight.restedHour, true)}. `}
        You would deliver about {clock(leave.arriveHour, true)} {day}, {weather?.pickup && weather?.delivery ? "local time" : "by the clock where you start"}. Add time for loading, fuel and traffic, and check this against your appointments.
      </Info>
      {nights.length > 0 && (
        <Info icon={<LuBedDouble />} title={nights.length > 1 ? "Where to stop each night" : "Where to stop overnight"} tone="amber">
          {nights.map((night, i) => <span key={night.mile} className="night">{nights.length > 1 && `Night ${i + 1}: `}<StopPick stop={night} />.{nights.length > 1 && ` Stop about ${clock(leave.nights[i].stopHour)}, set off again about ${clock(leave.nights[i].setOffHour)}${pickupClock}.`}</span>)}
          The {hours.drive}-hour driving limit comes at about {mileText(nights[0].limitMile, country)}{nights.length > 1 && " on the first day"}. We cannot see free parking, so {nights.some((n) => n.isRestArea) ? `have a second place ready. Some ${hours.breakAfter === null ? "provinces" : "states"} limit how long you can stay at a rest area` : "call ahead"}.
        </Info>
      )}
      <Info icon={<LuCoffee />} title="Breaks" tone="amber">
        {breakStop
          ? <>You need a 30-minute break before 8 hours of driving are up. {breakStop.place && "A good place: "}<StopPick stop={breakStop} />.</>
          : hours.breakAfter === null ? "You can drive up to 13 hours in a day, and be on duty for up to 14. You also need 10 hours off in each day, with 8 of them in a row. Canada sets no 30-minute break, so rest when you are tired."
          : `${nights.length ? "Your first day" : "This trip"} is under 8 hours of driving, so the 30-minute break rule does not apply${nights.length ? " that day" : ""}. Rest when you are tired.`}
        {breaks.filter((s) => s.day > 1).map((s) => <span key={s.day} className="night">Day {s.day} needs a 30-minute break too: <StopPick stop={s} />.</span>)}
        {" "}This is for one rested driver, at about {speedText(country, mph)} on average: {drivingText(plan)} of driving in all, counting any empty {distances(country)}.{slowerThanMap && ` With no delays the map says ${route.driveHoursFormatted}, but hills, slow roads and traffic add time.`}
        {trip.equipment === "Sprinter/Cargo Van" && " These limits may not apply to a small van, but they are a safe guide."}
      </Info>
      {forecast.text && <Info icon={<LuCloudSun />} title="Weather if you leave tomorrow" tone={forecast.warning ? "red" : ""}>{forecast.text} {forecast.warning}</Info>}
    </>
  );
}

function MoneyAdvice({ trip, profit, mpg, fuelPrice, emptyReturn, fuel, stopsKnown }: { trip: { pickup: string; delivery: string }; profit: TripProfit; mpg: number; fuelPrice: number; emptyReturn: number; fuel: FuelPlan; stopsKnown: boolean }) {
  const country = useCountry();
  const saved = profit.fuel - (profit.totalMiles / betterMpg(country, mpg)) * fuelPrice;
  const left = profit.profit - emptyReturn;
  return (
    <>
      <Info icon={<LuFuel />} title="Fuel plan" tone="green">
        You need about {volumeText(country, profit.totalMiles / mpg)}.{" "}
{fuel.fills.length === 0 ? "If you start with a full tank, you should not need to fill up on the way. "
          : stopsKnown && <>Start with a full tank and fill up {fuel.fills.length === 1 ? "once" : `${fuel.fills.length} times`}: {fuel.fills.map((s, i) => <span key={s.mile}>{i > 0 && ", then "}{s.place ? <><StopLink stop={s.place} /> ({mileText(s.mile, country)})</> : `at a fuel stop ${lookBy(s.mile, country)}`}</span>)}. This counts on about {distanceText(country, fuel.legMiles)} from a tank, so stop sooner if yours is smaller. </>}
        {saved >= 1 && `${country.metric ? "Each litre per 100 km you cut" : "Each half mile per gallon you gain"} saves about ${money(saved)} on this trip. Slower speed and less idling help most.`}
      </Info>
      <Info icon={<LuUndo2 />} title="Finding a load back" tone="purple">
        Driving back empty would cost about {money(emptyReturn)} before tolls{profit.profit > 0 && (left > 0 ? `, and leave you about ${money(left)} from both ways` : ", which is more than you keep from this load")}. Look for a load from {trip.delivery} before you leave {trip.pickup}.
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
    ? <Info icon={<LuFuel />} title="Fuel budget" tone="red">This trip needs about {money(over)} more than your {money(budget)} fuel budget.</Info>
    : <Info icon={<LuFuel />} title="Fuel budget" tone="green">Fuel fits your {money(budget)} budget, with about {money(-over)} left.</Info>;
}

function WeatherCard({ title, place, point }: { title: string; place: string; point?: WeatherPoint | null }) {
  const country = useCountry();
  return (
    <Info icon={<LuCloudSun />} title={`${title}: ${place}`} tone={point?.alert ? "red" : ""}>
      {point ? (
        <>
          {point.condition}{point.tempF != null && `, ${tempText(country, point.tempF)}`}{point.windMph != null && `, wind ${speedText(country, point.windMph)}`}
          {point.alert && <strong style={{ display: "block" }}>{point.alert}</strong>}
        </>
      ) : "Not available right now."}
    </Info>
  );
}

function StopsCard({ icon, title, stops, fuel, reasons, note }: { icon: React.ReactNode; title: string; stops?: Stop[] | null; fuel?: boolean; reasons?: Map<Stop, string[]>; note?: string }) {
  const country = useCountry();
  return (
    <section className="stop-card">
      <h3>{icon}{title}</h3>
      {note && stops?.some((s) => reasons?.has(s)) && <p className="pick-note">{note}</p>}
      {stops?.length ? (
        <ul>{stops.map((s) => (
          <li key={s.mapUrl || `${s.name} ${s.mile}`} className={reasons?.has(s) ? "pick" : undefined}>
            <span>{country.metric ? "Km" : "Mile"} {distance(country, s.mile)}</span>
            <div>{s.mapUrl ? <a href={s.mapUrl} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name}<small>{s.address}{s.truckStop === false && fuel && <> · <b>Fuel station, not a known truck stop</b></>}</small>
              {reasons?.get(s)?.map((why) => <em key={why}>{why}</em>)}</div>
          </li>
        ))}</ul>
      ) : <p>{stops ? "None found close to this route." : stops === undefined ? "Looking along your route…" : "Not available right now."}</p>}
    </section>
  );
}

"use client";

import { useRef, useState } from "react";
import { LuArrowRight, LuBookmark, LuCheck, LuLock } from "react-icons/lu";
import { distance, distances, typedMiles } from "@/app/lib/countries";
import { saveLoad, type NewLoad } from "./savedLoads";
import { useCountry } from "./useCountry";

const MAX_MILES = 20000;
/** Paperwork often counts a few miles more or less than the map. This far apart is more likely a typing slip. */
const FAR_SHARE = 0.25, FAR_MILES = 25;
const isFar = (typed: number, planned: number) => Math.abs(typed - planned) > Math.max(FAR_MILES, planned * FAR_SHARE);

/**
 * Saves the load on screen, so it can be compared with others. The driver types the miles,
 * because map services do not allow us to keep theirs. Never fill them in from the route.
 * `plannedMiles` is only compared with what was typed, and is not saved.
 */
export default function SaveLoad({ load, plannedMiles, hasFleet, onOpen }: { load: Omit<NewLoad, "loaded_miles">; plannedMiles: number; hasFleet: boolean; onOpen: () => void }) {
  const country = useCountry();
  const [open, setOpen] = useState(false);
  const [miles, setMiles] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const version = JSON.stringify([load, miles]);

  if (!hasFleet) return <div className="btn-row"><button type="button" className="btn ghost" onClick={onOpen}><LuLock aria-hidden="true" />Save and compare loads</button></div>;

  if (!open) return <div className="btn-row"><button type="button" className="btn ghost" onClick={() => setOpen(true)}><LuBookmark aria-hidden="true" />Save This Load</button></div>;

  const save = async () => {
    setAsking(false);
    setBusy(true);
    setError("");
    try {
      await saveLoad({ ...load, loaded_miles: typedMiles(country, miles) });
      setSaved(version);
    } catch (err) {
      console.warn("Load was not saved:", err);
      setError("This load was not saved. Check your connection and try again.");
    }
    setBusy(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFar(typedMiles(country, miles), plannedMiles)) setAsking(true);
    else save();
  };

  return (
    <form className="save-load" onSubmit={submit}>
      <label className="field">{country.metric ? "Kilometres" : "Miles"} on your load paperwork<input ref={input} type="number" inputMode="decimal" autoFocus required min="1" max={country.metric ? 30000 : MAX_MILES} step="any" value={miles} onChange={(e) => { setMiles(e.target.value); setAsking(false); }} /></label>
      <div role="status">{asking && <p className="msg warn"><b>Is this right?</b> You typed {distance(country, typedMiles(country, miles))} {distances(country)}, but this trip is about {distance(country, plannedMiles)} {distances(country)}.</p>}</div>
      {asking ? (
        <div className="btn-row">
          <button type="button" className="btn ghost" onClick={() => { setAsking(false); input.current?.select(); }}>Change it</button>
          <button type="button" className="btn ghost" onClick={save}>Yes, save it</button>
        </div>
      ) : <div className="btn-row">
        <button className="btn ghost" disabled={busy || saved === version}>
          {saved === version ? <LuCheck aria-hidden="true" /> : <LuBookmark aria-hidden="true" />}{busy ? "Saving…" : saved === version ? "Saved" : "Save"}
        </button>
        {saved && <button type="button" className="btn ghost" onClick={onOpen}>Compare in My Loads<LuArrowRight aria-hidden="true" /></button>}
      </div>}
      <div role="status">{error && <p className="msg bad save-error">{error}</p>}</div>
    </form>
  );
}

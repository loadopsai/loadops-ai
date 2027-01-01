"use client";

import { useState } from "react";
import { LuArrowRight, LuBookmark, LuCheck, LuLock } from "react-icons/lu";
import { typedMiles } from "@/app/lib/countries";
import { saveLoad, type NewLoad } from "./savedLoads";
import { useCountry } from "./useCountry";

const MAX_MILES = 20000;

/**
 * Saves the load on screen, so it can be compared with others. The driver types the miles,
 * because map services do not allow us to keep theirs. Never fill them in from the route.
 */
export default function SaveLoad({ load, hasFleet, onOpen }: { load: Omit<NewLoad, "loaded_miles">; hasFleet: boolean; onOpen: () => void }) {
  const country = useCountry();
  const [open, setOpen] = useState(false);
  const [miles, setMiles] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const version = JSON.stringify([load, miles]);

  if (!hasFleet) return <div className="btn-row"><button type="button" className="btn ghost" onClick={onOpen}><LuLock aria-hidden="true" />Save and compare loads</button></div>;

  if (!open) return <div className="btn-row"><button type="button" className="btn ghost" onClick={() => setOpen(true)}><LuBookmark aria-hidden="true" />Save This Load</button></div>;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <form className="save-load" onSubmit={save}>
      <label className="field">{country.metric ? "Kilometres" : "Miles"} on your load paperwork<input type="number" inputMode="decimal" autoFocus required min="1" max={country.metric ? 30000 : MAX_MILES} step="any" value={miles} onChange={(e) => setMiles(e.target.value)} /></label>
      <div className="btn-row">
        <button className="btn ghost" disabled={busy || saved === version}>
          {saved === version ? <LuCheck aria-hidden="true" /> : <LuBookmark aria-hidden="true" />}{busy ? "Saving…" : saved === version ? "Saved" : "Save"}
        </button>
        {saved && <button type="button" className="btn ghost" onClick={onOpen}>Compare in My Loads<LuArrowRight aria-hidden="true" /></button>}
      </div>
      <div role="status">{error && <p className="msg bad save-error">{error}</p>}</div>
    </form>
  );
}

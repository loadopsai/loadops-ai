"use client";

import { useState } from "react";
import { LuArrowRight, LuBookmark, LuCheck, LuLock } from "react-icons/lu";
import { saveLoad, type NewLoad } from "./savedLoads";

/** Saves the load on screen, so it can be compared with others. */
export default function SaveLoad({ load, hasFleet, onOpen }: { load: NewLoad; hasFleet: boolean; onOpen: () => void }) {
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const version = JSON.stringify(load);

  if (!hasFleet) return <div className="btn-row"><button type="button" className="btn ghost" onClick={onOpen}><LuLock aria-hidden="true" />Save and compare loads</button></div>;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await saveLoad(load);
      setSaved(version);
    } catch (err) {
      console.warn("Load was not saved:", err);
      setError("This load was not saved. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="btn-row">
        <button type="button" className="btn ghost" disabled={busy || saved === version} onClick={save}>
          {saved === version ? <LuCheck aria-hidden="true" /> : <LuBookmark aria-hidden="true" />}{busy ? "Saving…" : saved === version ? "Saved" : "Save This Load"}
        </button>
        {saved && <button type="button" className="btn ghost" onClick={onOpen}>Compare in My Loads<LuArrowRight aria-hidden="true" /></button>}
      </div>
      <div role="status">{error && <p className="msg bad save-error">{error}</p>}</div>
    </div>
  );
}

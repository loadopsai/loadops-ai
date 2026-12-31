"use client";

import { useState } from "react";
import { toNumber } from "@/app/lib/profit";
import type { NewLoad, SavedLoad } from "./savedLoads";

interface Props {
  load: SavedLoad;
  /** Set when they are marking the load as taken. */
  takenOn?: string;
  onSave: (changes: Partial<NewLoad>) => Promise<void>;
  onCancel: () => void;
}

/** Changes a saved load to what really happened. */
export default function LoadEditor({ load, takenOn, onSave, onCancel }: Props) {
  const [day, setDay] = useState(takenOn ?? load.taken_on ?? "");
  const [money, setMoney] = useState({ rate: String(load.rate), loaded_miles: String(load.loaded_miles), empty_miles: String(load.empty_miles), tolls: String(load.tolls) });
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await onSave({
      taken_on: day || null, rate: toNumber(money.rate), loaded_miles: toNumber(money.loaded_miles),
      empty_miles: toNumber(money.empty_miles), tolls: toNumber(money.tolls),
    });
    setBusy(false);
  };
  const field = (key: keyof typeof money, max: number) => ({
    type: "number", inputMode: "decimal", min: "0", max, step: "any", required: true,
    value: money[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setMoney({ ...money, [key]: e.target.value }),
  } as const);

  return (
    <form className="load-edit" onSubmit={save}>
      <label className="field wide">{takenOn ? "Day you took it" : "Day you took it (empty if you did not)"}<input type="date" required={!!takenOn} value={day} onChange={(e) => setDay(e.target.value)} /></label>
      <label className="field">Load pays ($)<input {...field("rate", 1000000)} /></label>
      <label className="field">Tolls ($)<input {...field("tolls", 100000)} /></label>
      <label className="field">Loaded miles<input {...field("loaded_miles", 20000)} /></label>
      <label className="field">Empty miles<input {...field("empty_miles", 20000)} /></label>
      <div className="btn-row wide">
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

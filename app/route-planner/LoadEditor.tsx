"use client";

import { useState } from "react";
import { distances, milesAsTyped, typedMiles } from "@/app/lib/countries";
import { toNumber } from "@/app/lib/profit";
import type { NewLoad, SavedLoad } from "./savedLoads";
import { useCountry } from "./useCountry";

interface Props {
  load: SavedLoad;
  /** Set when they are marking the load as taken. */
  takenOn?: string;
  onSave: (changes: Partial<NewLoad>) => Promise<void>;
  onCancel: () => void;
}

/** Changes a saved load to what really happened. */
export default function LoadEditor({ load, takenOn, onSave, onCancel }: Props) {
  const country = useCountry();
  const [day, setDay] = useState(takenOn ?? load.taken_on ?? "");
  const [money, setMoney] = useState({ rate: String(load.rate), loaded_miles: milesAsTyped(country, load.loaded_miles) || "0", empty_miles: milesAsTyped(country, load.empty_miles) || "0", tolls: String(load.tolls) });
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await onSave({
      taken_on: day || null, rate: toNumber(money.rate), loaded_miles: typedMiles(country, money.loaded_miles),
      empty_miles: typedMiles(country, money.empty_miles), tolls: toNumber(money.tolls),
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
      <label className="field">Loaded {distances(country)}<input {...field("loaded_miles", country.metric ? 30000 : 20000)} /></label>
      <label className="field">Empty {distances(country)}<input {...field("empty_miles", country.metric ? 30000 : 20000)} /></label>
      <div className="btn-row wide">
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

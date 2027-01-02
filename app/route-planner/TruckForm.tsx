"use client";

import { useState } from "react";
import { LuLock, LuPlus, LuTruck } from "react-icons/lu";
import { SOLO_TRUCK_CHANGE_DAYS, SOLO_TRUCK_CHANGES } from "@/app/lib/plans";
import { makeTruck, MAX_TRUCKS, type Garage, type Truck } from "@/app/lib/trucks";
import { fuelUseName, kgFromLbs, oneDistance } from "@/app/lib/countries";
import { MAP_SERVICE } from "@/app/lib/mapService";
import { metres, usualSize, type SizeText } from "@/app/lib/truckSize";
import FleetOnly from "./FleetOnly";
import { useCountry } from "./useCountry";

const NUMBER = { type: "number", inputMode: "decimal", min: "0", step: "any" } as const;

interface Props {
  garage: Garage;
  truck: Truck;
  hasFleet: boolean;
  saveNote: string;
  onPick: (id: string) => void;
  onChange: (garage: Garage) => void;
}

/** The truck part of the planner form: pick, add, change or remove a truck. */
export default function TruckForm({ garage, truck, hasFleet, saveNote, onPick, onChange }: Props) {
  const country = useCountry();
  const [showFleet, setShowFleet] = useState(false);
  const { trucks } = garage;
  const hidden = hasFleet ? 0 : trucks.length - 1;

  const change = (part: Partial<Truck>) => onChange({ ...garage, trucks: trucks.map((t) => (t.id === truck.id ? { ...t, ...part } : t)) });
  const usual = MAP_SERVICE === "tomtom" ? usualSize(truck.type, country) : null;
  const size = (key: keyof SizeText, usually: number | string) => ({
    ...NUMBER, placeholder: String(usually), value: truck.size?.[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => change({ size: { ...truck.size, [key]: e.target.value } }),
  });
  const add = () => {
    if (!hasFleet) { setShowFleet(!showFleet); return; }
    let number = trucks.length + 1;
    while (trucks.some((t) => t.name === `Truck ${number}`)) number++;
    const added = makeTruck(number, { type: truck.type }, country);
    onChange({ ...garage, trucks: [...trucks, added] });
    onPick(added.id);
  };
  const remove = () => {
    const left = trucks.filter((t) => t.id !== truck.id);
    onChange({ ...garage, trucks: left });
    onPick(left[0].id);
  };

  return (
    <fieldset>
      <legend>Your truck</legend>
      <div className="full trucks" role="group" aria-label="Choose a truck">
        {(hasFleet ? trucks : [truck]).map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === truck.id} onClick={() => onPick(t.id)}><LuTruck aria-hidden="true" />{t.name || "Truck"}</button>
        ))}
        {(!hasFleet || trucks.length < MAX_TRUCKS) && (
          <button type="button" className="add" aria-expanded={hasFleet ? undefined : showFleet} onClick={add}>{hasFleet ? <LuPlus aria-hidden="true" /> : <LuLock aria-hidden="true" />}Add truck</button>
        )}
      </div>
      {showFleet && !hasFleet && (
        <div className="full"><FleetOnly title="Save up to 5 trucks">
          Pick a truck for each load, and see which one earns the most.{hidden > 0 && ` Your ${hidden === 1 ? "other truck is" : `other ${hidden} trucks are`} still saved.`}
        </FleetOnly></div>
      )}
      <label className="field full">Truck name<input required maxLength={24} value={truck.name} onChange={(e) => change({ name: e.target.value })} />{!hasFleet && <small>Solo is for one truck. You can change its name or type {SOLO_TRUCK_CHANGES} times in {SOLO_TRUCK_CHANGE_DAYS} days.</small>}</label>
      <label className="field">{fuelUseName(country)}<input required {...NUMBER} value={truck.mpg} onChange={(e) => change({ mpg: e.target.value })} /></label>
      <label className="field">{country.metric ? "Fuel per litre ($)" : "Fuel price ($)"}<input required {...NUMBER} value={garage.fuelPrice} onChange={(e) => onChange({ ...garage, fuelPrice: e.target.value })} /></label>
      <label className="field full">Other costs per {oneDistance(country)} ($)<input required {...NUMBER} value={truck.otherPerMile} onChange={(e) => change({ otherPerMile: e.target.value })} /><small>Insurance, truck payment, repairs and your pay.</small></label>
      {usual && (
        <>
          <p className="full size-note"><b>Truck size</b>The route uses this to avoid low bridges and weight limits it knows about. Measure with the trailer. Empty boxes use the usual size shown in gray.</p>
          {country.metric ? (
            <>
              <label className="field">Height (m)<input {...size("heightM", metres(usual.heightIn))} /></label>
              <label className="field">Length (m)<input {...size("lengthM", metres(usual.lengthFt * 12))} /></label>
              <label className="field">Width (m)<input {...size("widthM", metres(usual.widthIn))} /></label>
              <label className="field">Full weight (kg)<input {...size("weightKg", Math.round(kgFromLbs(usual.weightLbs)))} /></label>
            </>
          ) : (
            <>
              <label className="field">Height (ft)<input {...size("heightFt", Math.floor(usual.heightIn / 12))} /></label>
              <label className="field">Plus inches<input {...size("heightIn", truck.size?.heightFt ? 0 : usual.heightIn % 12)} max="11.9" /></label>
              <label className="field">Length (ft)<input {...size("lengthFt", usual.lengthFt)} /></label>
              <label className="field">Width (in)<input {...size("widthIn", usual.widthIn)} /></label>
              <label className="field">Full weight (lbs)<input {...size("weightLbs", usual.weightLbs)} /></label>
            </>
          )}
          <label className="field">Axles<input {...size("axles", usual.axles)} step="1" /></label>
          <p className="full size-note">Full weight is the most your truck, trailer and load weigh together.</p>
        </>
      )}
      <div className="full trucks-foot">
        <span role="status">{saveNote}</span>
        {hasFleet && trucks.length > 1 && <button type="button" onClick={remove}>Remove {truck.name || "this truck"}</button>}
      </div>
    </fieldset>
  );
}

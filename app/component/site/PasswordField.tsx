"use client";

import { useId, useState } from "react";

type Props = { label: string; value: string; onChange: (value: string) => void; isNew?: boolean };

export default function PasswordField({ label, value, onChange, isNew }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password">
        <input id={id} type={shown ? "text" : "password"} required minLength={isNew ? 6 : undefined} autoComplete={isNew ? "new-password" : "current-password"} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" aria-controls={id} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
      </div>
      {isNew && <small>At least 6 characters</small>}
    </div>
  );
}

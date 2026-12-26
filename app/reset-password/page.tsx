"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.name === "AuthSessionMissingError" ? "This link has expired. Ask for a new one from the log in page." : error.message);
    else setDone(true);
  };

  return (
    <div className="lo lo-auth">
      {done ? (
        <div className="lo-card">
          <h1>Password changed</h1>
          <Link href="/route-planner" className="lo-btn wide">Open the route planner</Link>
        </div>
      ) : (
        <form onSubmit={save}>
          <h1>Choose a new password</h1>
          <label className="lo-field">New password<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><small>At least 6 characters</small></label>
          <div role="status">{error && <p className="lo-msg bad">{error} <Link href="/login">Log in</Link></p>}</div>
          <button className="lo-btn wide" disabled={busy}>{busy ? "Please wait…" : "Save password"}</button>
        </form>
      )}
    </div>
  );
}

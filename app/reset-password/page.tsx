"use client";

import { useState } from "react";
import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import AuthShell from "@/app/component/site/AuthShell";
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

  if (done) {
    return <AuthShell title="Password changed"><Link href="/route-planner" className="btn wide">Open the route planner<LuArrowRight aria-hidden="true" /></Link></AuthShell>;
  }

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={save} className="form-stack">
        <label className="field">New password<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><small>At least 6 characters</small></label>
        <div role="status">{error && <p className="msg bad">{error} <Link href="/login">Log in</Link></p>}</div>
        <button className="btn wide" disabled={busy}>{busy ? "Please wait…" : "Save password"}</button>
      </form>
    </AuthShell>
  );
}

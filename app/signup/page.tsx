"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";

type WithPixel = Window & { fbq?: (action: string, event: string) => void };

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("carrier");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { role } } });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    if (data.user) (window as WithPixel).fbq?.("track", "CompleteRegistration");
    if (data.session) router.push("/route-planner");
    else setSentTo(email);
  };

  if (sentTo) {
    return (
      <div className="lo lo-auth">
        <div className="lo-card">
          <h1>Check your email</h1>
          <p>We sent a link to <strong>{sentTo}</strong>. Open it to confirm your account, then log in.</p>
          <p className="lo-small lo-muted">Nothing there after a few minutes? Check your spam folder.</p>
          <Link href="/login" className="lo-btn wide">Go to log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="lo lo-auth">
      <form onSubmit={signUp}>
        <h1>Start your free trial</h1>
        <p>The full route planner, free for 7 days. No card needed.</p>
        <label className="lo-field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="lo-field">Password<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><small>At least 6 characters</small></label>
        <label className="lo-field">I am a
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="carrier">Truck owner or driver</option>
            <option value="dispatcher">Dispatcher</option>
          </select>
        </label>
        <label className="lo-check"><input type="checkbox" required /><span>I am 18 or older and agree to the <Link href="/terms-of-service">Terms</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
        <div role="status">{error && <p className="lo-msg bad">{error}</p>}</div>
        <button className="lo-btn wide" disabled={busy}>{busy ? "Please wait…" : "Create my account"}</button>
        <p className="lo-small">Already have an account? <Link href="/login">Log in</Link></p>
      </form>
    </div>
  );
}

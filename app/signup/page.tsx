"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuCloudSun, LuRoute, LuTruck, LuUsers, LuWallet } from "react-icons/lu";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "@/app/component/site/AuthShell";
import Points from "@/app/component/site/Points";
import { supabase } from "@/app/lib/supabase";

type WithPixel = Window & { fbq?: (action: string, event: string) => void };

const ROLES = [
  { value: "carrier", icon: <LuTruck />, label: "Driver or carrier" },
  { value: "dispatcher", icon: <LuUsers />, label: "Dispatcher" },
];

// The role can come from the address, so this part has to load in the browser.
export default function SignupPage() {
  return <Suspense><SignupForm /></Suspense>;
}

function SignupForm() {
  const wanted = useSearchParams().get("role");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(wanted === "dispatcher" ? "dispatcher" : "carrier");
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
      <AuthShell title="Check your email">
        <p>We sent a link to <strong>{sentTo}</strong>. Open it to confirm your account, then log in.</p>
        <p className="fine" style={{ margin: 0 }}>Nothing there after a few minutes? Check your spam folder.</p>
        <Link href="/login" className="btn wide">Go to log in<LuArrowRight aria-hidden="true" /></Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Start your free trial" note="Free for 7 days. No card needed." side={(
      <>
        <h2>The smarter way<br />to plan <em>a trip</em></h2>
        <p>Everything you need to know about a load, before you say yes.</p>
        <Points items={[
          { icon: <LuRoute />, title: "Route and drive time", text: "See the trip on a map, with miles, hours and breaks." },
          { icon: <LuCloudSun />, title: "Weather and stops", text: "Weather at both ends, with fuel, rest and food along the route." },
          { icon: <LuWallet />, title: "Fuel cost and profit", text: "Worked out from your own truck costs." },
        ]} />
      </>
    )}>
      <form onSubmit={signUp} className="form-stack">
        <fieldset className="choice">
          <legend>I am a</legend>
          {ROLES.map((r) => (
            <label key={r.value}><input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} /><i aria-hidden="true">{r.icon}</i>{r.label}</label>
          ))}
        </fieldset>
        <label className="field">Email<input type="email" required autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">Password<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><small>At least 6 characters</small></label>
        <label className="check"><input type="checkbox" required /><span>I am 18 or older and agree to the <Link href="/terms-of-service">Terms</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
        <div role="status">{error && <p className="msg bad">{error}</p>}</div>
        <button className="btn wide" disabled={busy}>{busy ? "Please wait…" : <>Create My Account<LuArrowRight aria-hidden="true" /></>}</button>
      </form>
      <p className="auth-swap">Already have an account? <Link href="/login">Log in →</Link></p>
    </AuthShell>
  );
}

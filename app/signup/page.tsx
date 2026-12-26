"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuTruck, LuUsers } from "react-icons/lu";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "@/app/component/site/AuthShell";
import PasswordField from "@/app/component/site/PasswordField";
import { Recording } from "@/app/component/site/ProductVideo";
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
  const [taken, setTaken] = useState(false);

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setTaken(false);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { role }, emailRedirectTo: `${window.location.origin}/route-planner` } });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    // For an email that already has an account, Supabase reports success with no identities and creates nothing.
    if (data.user?.identities?.length === 0) {
      setTaken(true);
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
        <h2>Know the profit<br /><em>before you say yes</em></h2>
        <p>Enter a load. See the route, fuel cost, weather, stops and what is left for you.</p>
        <Recording screen="computer" />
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
        <PasswordField label="Password" value={password} onChange={setPassword} isNew />
        <label className="check"><input type="checkbox" required /><span>I am 18 or older and agree to the <Link href="/terms-of-service">Terms</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
        <div role="status">
          {error && <p className="msg bad">{error}</p>}
          {taken && <p className="msg bad">This email already has an account, so your new password was not saved. <Link href="/login">Log in</Link> with your old password, or choose Forgot password there.</p>}
        </div>
        <button className="btn wide" disabled={busy}>{busy ? "Please wait…" : <>Create My Account<LuArrowRight aria-hidden="true" /></>}</button>
      </form>
      <p className="auth-swap">Already have an account? <Link href="/login">Log in →</Link></p>
    </AuthShell>
  );
}

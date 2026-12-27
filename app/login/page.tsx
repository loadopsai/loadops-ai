"use client";

import { useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuRoute, LuWallet } from "react-icons/lu";
import { useRouter } from "next/navigation";
import AuthShell from "@/app/component/site/AuthShell";
import PasswordField from "@/app/component/site/PasswordField";
import Points from "@/app/component/site/Points";
import { supabase } from "@/app/lib/supabase";

const PROBLEMS: Record<string, string> = {
  invalid_credentials: "This email and password do not match, or this email has no account yet. Check your typing, sign up, or choose Forgot password.",
  email_not_confirmed: "Your email is not confirmed yet. Open the link we emailed you, then log in.",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);

  const logIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    setUnconfirmed(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setNote({ text: PROBLEMS[error.code ?? ""] ?? error.message, bad: true });
      setUnconfirmed(error.code === "email_not_confirmed");
      setBusy(false);
      return;
    }
    router.push("/route-planner");
  };

  const forgot = async () => {
    if (!email) { setNote({ text: "Type your email first, then choose Forgot password.", bad: true }); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    setNote(error ? { text: error.message, bad: true } : { text: "Check your email for a link to set a new password.", bad: false });
  };

  const resend = async () => {
    setBusy(true);
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/route-planner` } });
    setBusy(false);
    setUnconfirmed(!!error);
    setNote(error ? { text: error.message, bad: true } : { text: "We sent a new link. Check your email and your spam folder.", bad: false });
  };

  return (
    <AuthShell title="Log in to LoadOps AI" note="Open your route planner" side={(
      <>
        <h2>Welcome back to<br /><em>LoadOps AI</em></h2>
        <p>Your planner is ready for the next load.</p>
        <Points items={[
          { icon: <LuRoute />, title: "Plan a trip", text: "Route, drive time, weather and stops in one place." },
          { icon: <LuWallet />, title: "Check the profit", text: "See what a load leaves you before you take it." },
        ]} />
      </>
    )}>
      <form onSubmit={logIn} className="form-stack">
        <label className="field">Email<input type="email" required autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <PasswordField label="Password" value={password} onChange={setPassword} />
        <button type="button" className="link" onClick={forgot} disabled={busy}>Forgot password?</button>
        <div role="status">{note && <p className={`msg${note.bad ? " bad" : ""}`}>{note.text}</p>}</div>
        {unconfirmed && <button type="button" className="btn ghost wide" onClick={resend} disabled={busy}>Send the link again</button>}
        <button className="btn wide" disabled={busy}>{busy ? "Please wait…" : <>Log In<LuArrowRight aria-hidden="true" /></>}</button>
      </form>
      <p className="auth-swap">New here? <Link href="/signup">Start your free trial →</Link></p>
    </AuthShell>
  );
}

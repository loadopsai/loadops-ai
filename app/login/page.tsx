"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);

  const logIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setNote({ text: error.message, bad: true });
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

  return (
    <div className="lo lo-auth">
      <form onSubmit={logIn}>
        <h1>Log in</h1>
        <label className="lo-field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="lo-field">Password<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="button" className="lo-link" onClick={forgot} disabled={busy}>Forgot password?</button>
        <div role="status">{note && <p className={`lo-msg${note.bad ? " bad" : ""}`}>{note.text}</p>}</div>
        <button className="lo-btn wide" disabled={busy}>{busy ? "Please wait…" : "Log in"}</button>
        <p className="lo-small">New here? <Link href="/signup">Start your free trial</Link></p>
      </form>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";

export default function Header() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  const close = () => setOpen(false);
  const logOut = async () => {
    close();
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <header className="lo hd">
      <div className="hd-in">
        <Link href="/" className="logo" onClick={close}>Load<span>Ops</span> AI</Link>
        <button className="hd-toggle" aria-label="Menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}><span /><span /><span /></button>
        <nav id="site-menu" aria-label="Main" className={`hd-menu${open ? " open" : ""}`}>
          <Link href="/route-planner" onClick={close}>Route Planner</Link>
          <Link href="/how-it-works" onClick={close}>How It Works</Link>
          <Link href="/pricing" onClick={close}>Pricing</Link>
          <Link href="/help-center" onClick={close}>Help</Link>
          {signedIn ? (
            <button className="btn ghost push" onClick={logOut}>Log Out</button>
          ) : (
            <>
              <Link href="/login" className="btn ghost push" onClick={close}>Log In</Link>
              <Link href="/signup" className="btn" onClick={close}>Get Started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

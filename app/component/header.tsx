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
    <header className="lo lo-head">
      <div className="lo-head-in">
        <Link href="/" className="lo-logo" onClick={close}>LoadOps AI</Link>
        <button className="lo-burger" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav id="site-menu" aria-label="Main" className={`lo-nav${open ? " open" : ""}`}>
          <Link href="/how-it-works" onClick={close}>How it works</Link>
          <Link href="/pricing" onClick={close}>Pricing</Link>
          <Link href="/help-center" onClick={close}>Help</Link>
          {signedIn ? (
            <>
              <button onClick={logOut}>Log out</button>
              <Link href="/route-planner" className="cta" onClick={close}>Route planner</Link>
            </>
          ) : (
            <>
              <Link href="/login" onClick={close}>Log in</Link>
              <Link href="/signup" className="cta" onClick={close}>Start free trial</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

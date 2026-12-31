"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";

const LINKS = [["/route-planner", "Route Planner"], ["/how-it-works", "How It Works"], ["/pricing", "Pricing"], ["/help-center", "Help"]];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const close = () => setOpen(false);
  const logOut = async () => {
    close();
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <header className={`lo hd${scrolled ? " scrolled" : ""}`}>
      <div className="hd-in">
        <Link href="/" className="logo" onClick={close}>Load<span>Ops</span> AI</Link>
        <button className="hd-toggle" aria-label="Menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}><span /><span /><span /></button>
        <nav id="site-menu" aria-label="Main" className={`hd-menu${open ? " open" : ""}`}>
          <div className="hd-links">
            {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={close}>{label}</Link>)}
          </div>
          <div className="hd-user">
            {signedIn ? (
              <button className="btn ghost" onClick={logOut}>Log Out</button>
            ) : (
              <>
                <Link href="/login" className="btn ghost" onClick={close}>Log In</Link>
                <Link href="/signup" className="btn" onClick={close}>Get Started</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

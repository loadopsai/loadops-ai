"use client";

import { useState } from "react";
import Link from "next/link";

export interface HelpSection { icon: React.ReactNode; title: string; items: { q: string; a: string }[] }

export default function HelpBrowser({ sections }: { sections: HelpSection[] }) {
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState("");

  const words = search.trim().toLowerCase();
  const shown = words
    ? sections.flatMap((s) => s.items).filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(words))
    : sections[active].items;

  return (
    <>
      <section className="hero left">
        <div className="eyebrow">Support</div>
        <h1>LoadOps AI <em>Help Center</em></h1>
        <p className="hero-sub">Find answers about the planner, your trial and your account.</p>
        <input className="search" type="search" aria-label="Search help" placeholder="Search all questions" value={search} onChange={(e) => setSearch(e.target.value)} />
      </section>
      <div className="cols">
        <div className="side">
          <div className="box">
            <div className="box-head">Topics</div>
            {sections.map((s, i) => (
              <button key={s.title} type="button" className="box-row" aria-pressed={!words && active === i} onClick={() => { setActive(i); setSearch(""); }}>
                <span aria-hidden="true">{s.icon}</span>{s.title}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div aria-live="polite">
            {shown.map((f) => <details key={f.q} className="qa"><summary>{f.q}</summary><p>{f.a}</p></details>)}
            {shown.length === 0 && <p className="msg">Nothing found for “{search}”. Try another word, or send us a message.</p>}
          </div>
          <div className="darkbox" style={{ marginTop: 16 }}>
            <h2>Still need help?</h2>
            <p>We reply within 1 business day.</p>
            <Link href="/contact-us">Send us a message →</Link>
          </div>
        </div>
      </div>
    </>
  );
}

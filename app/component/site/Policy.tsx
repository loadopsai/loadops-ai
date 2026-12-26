import type { ReactNode } from "react";
import Link from "next/link";
import { COMPANY, SUPPORT_EMAIL } from "@/app/lib/company";

export interface PolicySection { id: string; title: string; body: ReactNode }

/** A company detail, or a marked gap when it has not been filled in yet. */
export function Detail({ of }: { of: keyof typeof COMPANY }) {
  const gap = { legalName: "Add: legal company name", address: "Add: company address", policyDate: "Add: date these go live" };
  return COMPANY[of] || <mark className="policy-gap">[{gap[of]}]</mark>;
}

export const Support = () => <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

export function Items({ children }: { children: ReactNode[] }) {
  return <ul className="policy-items">{children.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}

export default function Policy({ title, intro, summary, sections }: { title: ReactNode; intro: string; summary: ReactNode; sections: PolicySection[] }) {
  return (
    <div className="lo policy">
      <section className="hero left">
        <div className="eyebrow">Legal</div>
        <h1>{title}</h1>
        <p className="hero-sub">{intro}</p>
        <div className="policy-date">Last updated: <Detail of="policyDate" /></div>
      </section>
      <div className="policy-layout">
        <nav className="policy-toc" aria-label="On this page">
          <div className="policy-toc-header">On this page</div>
          <div className="policy-toc-list">
            {sections.map((s, i) => <a key={s.id} href={`#${s.id}`} className="policy-toc-item"><span className="policy-toc-num">{i + 1}</span>{s.title}</a>)}
          </div>
        </nav>
        <div className="policy-content">
          <div className="policy-highlight">{summary}</div>
          {sections.map((s, i) => (
            <section key={s.id} className="policy-section" id={s.id}>
              <div className="policy-section-header"><span className="policy-section-num">{i + 1}</span><h2>{s.title}</h2></div>
              <div className="policy-section-body">{s.body}</div>
            </section>
          ))}
          <div className="policy-contact-card">
            <h2>Questions?</h2>
            <p className="policy-contact-sub">Write to us and a person will answer.</p>
            <div className="btn-row">
              <a className="btn" href={`mailto:${SUPPORT_EMAIL}`}>Email Support</a>
              <Link className="btn ghost" href="/contact-us">Contact Page</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

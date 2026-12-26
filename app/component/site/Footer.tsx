import Link from "next/link";
import { LuMail } from "react-icons/lu";
import { SUPPORT_EMAIL } from "@/app/lib/company";

const COLUMNS = [
  { title: "Product", links: [["/route-planner", "Route Planner"], ["/how-it-works", "How It Works"], ["/pricing", "Pricing"]] },
  { title: "Support", links: [["/help-center", "Help Center"], ["/contact-us", "Contact Us"]] },
  { title: "Policies", wide: true, links: [["/privacy-policy", "Privacy Policy"], ["/terms-of-service", "Terms of Service"], ["/refund-policy", "Refund Policy"], ["/cookie-policy", "Cookie Policy"]] },
];

export default function Footer() {
  return (
    <footer className="lo ft">
      <div className="ft-grid">
        <div className="ft-brand">
          <Link href="/" className="logo">Load<span>Ops</span> AI</Link>
          <p>The route and profit planner for truck drivers, carriers and dispatchers.</p>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="ft-mail"><LuMail aria-hidden="true" />{SUPPORT_EMAIL}</a>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className={col.wide ? "ft-wide" : undefined}>
            <h2>{col.title}</h2>
            <ul>{col.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="ft-end">
        <p>© 2026 LoadOps AI. All rights reserved.</p>
        <p>We use cookies and the Meta Pixel to measure visits and sign-ups. <Link href="/cookie-policy">Learn more or turn them off</Link>.</p>
      </div>
    </footer>
  );
}

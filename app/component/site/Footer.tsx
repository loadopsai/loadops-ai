import Link from "next/link";

const COLUMNS = [
  { title: "Product", links: [["/route-planner", "Route Planner"], ["/how-it-works", "How It Works"], ["/pricing", "Pricing"]] },
  { title: "Policies", links: [["/privacy-policy", "Privacy Policy"], ["/terms-of-service", "Terms of Service"], ["/refund-policy", "Refund Policy"], ["/cookie-policy", "Cookie Policy"]] },
  { title: "Support", links: [["/help-center", "Help Center"], ["/contact-us", "Contact Us"]] },
];

export default function Footer() {
  return (
    <footer className="lo ft">
      <div className="ft-grid">
        <div>
          <Link href="/" className="logo">Load<span>Ops</span> AI</Link>
          <p>The route and profit planner for truck drivers, carriers and dispatchers.</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2>{col.title}</h2>
            <ul>{col.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="ft-end">© 2026 LoadOps AI. All rights reserved. We use cookies and the Meta Pixel to measure visits and sign-ups. <Link href="/cookie-policy">Learn more or turn them off</Link>.</div>
    </footer>
  );
}

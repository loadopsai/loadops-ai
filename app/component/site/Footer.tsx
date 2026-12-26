import Link from "next/link";

const LINKS = [
  ["/help-center", "Help"],
  ["/contact-us", "Contact"],
  ["/terms-of-service", "Terms"],
  ["/privacy-policy", "Privacy"],
  ["/refund-policy", "Refunds"],
  ["/cookie-policy", "Cookies"],
];

export default function Footer() {
  return (
    <footer className="lo lo-dark">
      <div className="lo-foot-in">
        <div>
          <Link href="/" className="lo-logo">LoadOps AI</Link>
          <div>© 2026 LoadOps AI</div>
        </div>
        <nav aria-label="Footer">
          {LINKS.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}

import Link from "next/link";

export default function TrialBand() {
  return (
    <section className="cta">
      <div>
        <h2>Plan your next trip<br /><em>before you book it</em></h2>
        <p>Free for 7 days. No card needed.</p>
      </div>
      <div className="btn-row">
        <Link href="/signup" className="btn">Start Free Trial →</Link>
        <Link href="/contact-us" className="btn ghost">Talk to Us</Link>
      </div>
    </section>
  );
}

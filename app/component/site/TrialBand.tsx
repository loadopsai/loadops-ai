import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import ProductVideo from "./ProductVideo";

export default function TrialBand() {
  return (
    <section className="cta">
      <div>
        <h2>Plan your next trip<br /><em>before you book it</em></h2>
        <p>Free for 7 days. No card needed. Works on your phone and computer.</p>
        <div className="btn-row">
          <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
          <Link href="/contact-us" className="btn ghost">Talk to Us</Link>
        </div>
      </div>
      <ProductVideo screen="phone" />
    </section>
  );
}

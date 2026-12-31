import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import { TRIAL_OFFER } from "@/app/lib/plans";
import { Recording } from "./ProductVideo";

export default function TrialBand() {
  return (
    <section className="cta">
      <div>
        <h2>Plan your next trip<br /><em>before you book it</em></h2>
        <p>{TRIAL_OFFER}. No card needed. Works on your phone and computer.</p>
        <div className="btn-row">
          <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
          <Link href="/contact-us" className="btn ghost">Talk to Us</Link>
        </div>
      </div>
      <Recording screen="phone" />
    </section>
  );
}

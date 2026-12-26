import Image from "next/image";
import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import truck from "@/app/photos/truck-at-dusk.jpg";

export default function TrialBand() {
  return (
    <section className="cta">
      <Image src={truck} alt="" placeholder="blur" sizes="(max-width: 640px) 100vw, 900px" />
      <div>
        <h2>Plan your next trip<br /><em>before you book it</em></h2>
        <p>Free for 7 days. No card needed.</p>
        <div className="btn-row">
          <Link href="/signup" className="btn">Start Free Trial<LuArrowRight aria-hidden="true" /></Link>
          <Link href="/contact-us" className="btn ghost">Talk to Us</Link>
        </div>
      </div>
    </section>
  );
}

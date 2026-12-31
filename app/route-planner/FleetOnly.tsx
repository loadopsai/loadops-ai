import Link from "next/link";
import { LuArrowRight, LuLock } from "react-icons/lu";
import { PLANS } from "@/app/lib/plans";

const FLEET = PLANS[1];

/** Shows people on Solo what the Fleet plan adds. */
export default function FleetOnly({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="locked">
      <i aria-hidden="true"><LuLock /></i>
      <h3>{title}</h3>
      <p>{children}</p>
      <Link href="/pricing" className="btn purple">Get Fleet for ${FLEET.monthly.price} a Month<LuArrowRight aria-hidden="true" /></Link>
      <small>After you buy Fleet, cancel Solo from its Gumroad receipt so you do not pay for both.</small>
    </div>
  );
}

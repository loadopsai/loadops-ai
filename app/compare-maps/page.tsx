import type { Metadata } from "next";
import "./compare.css";
import Compare from "./Compare";

// TEMPORARY, see trips.ts.
export const metadata: Metadata = { title: "Map test", robots: { index: false, follow: false } };

export default function Page() {
  return <Compare />;
}

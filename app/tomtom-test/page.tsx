import type { Metadata } from "next";
import "../compare-maps/compare.css";
import TomTomTest from "./TomTomTest";

// TEMPORARY, see app/api/tomtom-test/route.ts.
export const metadata: Metadata = { title: "TomTom test", robots: { index: false, follow: false } };

export default function Page() {
  return <TomTomTest />;
}

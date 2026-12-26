import Link from "next/link";

export default function TrialBand() {
  return (
    <section className="lo-blue">
      <div className="lo-wrap" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 28 }}>
        <h2 style={{ maxWidth: "15em" }}>Check your next load before you book it</h2>
        <Link href="/signup" className="lo-btn">Start 7-day free trial</Link>
      </div>
    </section>
  );
}

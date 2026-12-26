import { LuBedDouble, LuCloudRain, LuFuel, LuSun, LuUtensils } from "react-icons/lu";

const STOPS = [
  { mile: 0, icon: <LuSun />, tone: "amber", title: "Dallas, TX", text: "Pickup. 61°F and clear." },
  { mile: 189, icon: <LuFuel />, tone: "", title: "Truck stop", text: "Shreveport, LA. Fuel up here." },
  { mile: 405, icon: <LuUtensils />, tone: "", title: "Place to eat", text: "Jackson, MS. Take your 30‑minute break." },
  { mile: 640, icon: <LuBedDouble />, tone: "purple", title: "Rest area", text: "Birmingham, AL. Stop for your 10‑hour rest." },
  { mile: 780, icon: <LuCloudRain />, tone: "", title: "Atlanta, GA", text: "Delivery. 48°F with rain, so slow down." },
];

/** One example trip from pickup to delivery. The columns in site.css are to scale with these miles. */
export default function TripTimeline() {
  return (
    <ol className="timeline">
      {STOPS.map((s) => (
        <li key={s.mile}>
          <span className="mile">{s.mile === 0 ? "Start" : `Mile ${s.mile}`}</span>
          <div className={`tile ${s.tone}`} aria-hidden="true">{s.icon}</div>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

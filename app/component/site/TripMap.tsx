import { BORDERS, CITIES, HIGHWAYS, LAND, MAP_HEIGHT, MAP_WIDTH, ROUTE } from "./tripMapData";

const STOPS = ["Shreveport", "Jackson", "Birmingham"] as const;
const OTHER_CITIES = ["LittleRock", "Memphis", "Nashville"] as const;
const LABELS: Partial<Record<keyof typeof CITIES, string>> = { LittleRock: "Little Rock" };

/** An illustrated map of the example trip from Dallas to Atlanta. `plain` leaves out the names. */
export default function TripMap({ plain = false }: { plain?: boolean }) {
  return (
    <svg className={`trip-map${plain ? " plain" : ""}`} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path className="land" d={LAND} />
      <path className="borders" d={BORDERS} />
      <path className="highways" d={HIGHWAYS} />
      {!plain && OTHER_CITIES.map((city) => {
        const [x, y] = CITIES[city];
        return <g key={city} className="town"><circle cx={x} cy={y} r="3" /><text x={x + 9} y={y + 4}>{LABELS[city] ?? city}</text></g>;
      })}
      <path className="route-glow" d={ROUTE} />
      <path className="route-line" d={ROUTE} pathLength="1" />
      {STOPS.map((city) => {
        const [x, y] = CITIES[city];
        return <g key={city} className="stop"><circle cx={x} cy={y} r="7" />{!plain && <text x={x + 12} y={y + 30}>{city}</text>}</g>;
      })}
      {(["Dallas", "Atlanta"] as const).map((city) => {
        const [x, y] = CITIES[city];
        return <g key={city} className="end"><circle className="halo" cx={x} cy={y} r="17" /><circle cx={x} cy={y} r="8" />{!plain && <text x={x} y={y - 27}>{city}</text>}</g>;
      })}
    </svg>
  );
}

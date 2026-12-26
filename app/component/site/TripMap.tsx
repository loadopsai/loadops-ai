import { BORDERS, HIGHWAYS, LAND, LANES } from "./tripMapData";

export type LaneId = keyof typeof LANES;

/** An illustrated map with an example route. Changing `lane` moves the map to the new route. */
export default function TripMap({ lane = "dallas", from, to }: { lane?: LaneId; from?: string; to?: string }) {
  const { camera, route, from: [x1, y1], to: [x2, y2] } = LANES[lane];
  return (
    <svg className="trip-map" viewBox="0 0 640 290" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className="ground" style={{ transform: camera }}>
        <path className="land" d={LAND} />
        <path className="borders" d={BORDERS} />
        <path className="highways" d={HIGHWAYS} />
      </g>
      {/* The key draws the route again when the trip changes. */}
      <g key={lane}>
        <path className="route-glow" d={route} />
        <path className="route-line" d={route} pathLength="1" />
        <g className="end"><circle className="halo" cx={x1} cy={y1} r="13" /><circle cx={x1} cy={y1} r="6" />{from && <text x={x1} y={y1 - 20}>{from}</text>}</g>
        <g className="end last"><circle className="halo" cx={x2} cy={y2} r="13" /><circle cx={x2} cy={y2} r="6" />{to && <text x={x2} y={y2 - 20}>{to}</text>}</g>
      </g>
    </svg>
  );
}

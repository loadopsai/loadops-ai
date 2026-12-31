import type { ExpressionSpecification, LayerSpecification, StyleSpecification, VectorSourceSpecification } from "maplibre-gl";

// The look of the planner map: quiet land, water and roads, so the trip stands out.
// The map data is OpenStreetMap, in the OpenMapTiles layout, from OpenFreeMap. It is free,
// needs no key and allows business use. https://openfreemap.org

export const MAP_HOST = "https://tiles.openfreemap.org";
/** The trip is drawn under the first layer with words, so town names stay readable. */
export const FIRST_WORDS = "water-name";

const LAND = "#f7f8fa", WATER = "#b8dcf0", GREEN = "#dcefdc", TOWN = "#eef0f4";
const ROAD = "#ffffff", ROAD_EDGE = "#d5dbe5", HIGHWAY = "#c3cddd", HIGHWAY_EDGE = "#a9b6ca";
const TEXT = "#4a5568", TEXT_STRONG = "#2d3748", HALO = "#ffffff";

const name: ExpressionSpecification = ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name"]];
const kind = (...classes: string[]): ExpressionSpecification => ["match", ["get", "class"], classes, true, false];
const byZoom = (...steps: number[]): ExpressionSpecification => ["interpolate", ["exponential", 1.4], ["zoom"], ...steps] as unknown as ExpressionSpecification;

const road = (id: string, filter: ExpressionSpecification, color: string, width: ExpressionSpecification, minzoom: number): LayerSpecification => ({
  id, type: "line", source: "map", "source-layer": "transportation", minzoom, filter,
  layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": width },
});
const words = (size: ExpressionSpecification | number, color: string, halo = 1.6) => ({
  layout: { "text-field": name, "text-size": size, "text-max-width": 8 },
  paint: { "text-color": color, "text-halo-color": HALO, "text-halo-width": halo },
});
const place = (id: string, filter: ExpressionSpecification, zooms: [number, number], size: ExpressionSpecification, bold = false): LayerSpecification => {
  const { layout, paint } = words(size, bold ? TEXT_STRONG : TEXT);
  return {
    id, type: "symbol", source: "map", "source-layer": "place", minzoom: zooms[0], maxzoom: zooms[1], filter,
    layout: { ...layout, "text-font": [bold ? "Noto Sans Bold" : "Noto Sans Regular"], "symbol-sort-key": ["coalesce", ["get", "rank"], 99], "text-padding": 6, "text-variable-anchor": ["center", "top", "bottom", "left", "right"], "text-radial-offset": 0.8 }, paint,
  };
};
const shield = (id: string, filter: ExpressionSpecification, image: string, color: string): LayerSpecification => ({
  id, type: "symbol", source: "map", "source-layer": "transportation_name", minzoom: 7, filter: ["all", ["has", "ref"], ["<=", ["length", ["get", "ref"]], 5], filter],
  layout: {
    "symbol-placement": ["step", ["zoom"], "point", 9, "line"], "symbol-spacing": 420, "text-rotation-alignment": "viewport", "icon-rotation-alignment": "viewport",
    "icon-image": image, "icon-text-fit": "both", "icon-text-fit-padding": [2, 5, 2, 5], "text-field": ["get", "ref"], "text-font": ["Noto Sans Bold"], "text-size": 10, "text-padding": 24,
  },
  paint: { "text-color": color },
});

const MAIN = kind("motorway", "trunk"), BIG = kind("primary", "secondary"), SMALL = kind("tertiary", "minor", "service");
const INTERSTATE: ExpressionSpecification = ["==", ["get", "network"], "us-interstate"];
const US_ROAD: ExpressionSpecification = ["==", ["get", "network"], "us-highway"];

export const cleanMap = (map: VectorSourceSpecification): StyleSpecification => ({
  version: 8,
  sources: { map },
  glyphs: `${MAP_HOST}/fonts/{fontstack}/{range}.pbf`,
  layers: [
    { id: "land", type: "background", paint: { "background-color": LAND } },
    { id: "towns", type: "fill", source: "map", "source-layer": "landuse", filter: kind("residential", "suburb", "neighbourhood"), paint: { "fill-color": TOWN, "fill-opacity": 0.8 } },
    { id: "woods", type: "fill", source: "map", "source-layer": "landcover", filter: kind("wood", "grass"), paint: { "fill-color": GREEN, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.35, 10, 0.6] } },
    { id: "parks", type: "fill", source: "map", "source-layer": "park", minzoom: 5, paint: { "fill-color": GREEN, "fill-opacity": 0.6 } },
    { id: "water", type: "fill", source: "map", "source-layer": "water", paint: { "fill-color": WATER } },
    { id: "rivers", type: "line", source: "map", "source-layer": "waterway", minzoom: 8, paint: { "line-color": WATER, "line-width": byZoom(8, 0.6, 14, 2.5) } },
    { id: "buildings", type: "fill", source: "map", "source-layer": "building", minzoom: 14, paint: { "fill-color": "#e6e9ef" } },
    { id: "states", type: "line", source: "map", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#b4bdcb", "line-width": byZoom(4, 0.7, 10, 1.4), "line-dasharray": [4, 3] } },
    { id: "countries", type: "line", source: "map", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#8c97a8", "line-width": byZoom(3, 0.8, 10, 2) } },
    road("small-roads-edge", SMALL, ROAD_EDGE, byZoom(12, 0.8, 17, 12), 12),
    road("big-roads-edge", BIG, ROAD_EDGE, byZoom(8, 0.6, 12, 3, 17, 18), 8),
    road("highways-edge", MAIN, HIGHWAY_EDGE, byZoom(7, 0.4, 9, 2.6, 13, 6, 17, 24), 7),
    road("small-roads", SMALL, ROAD, byZoom(13, 0.8, 17, 10), 13),
    road("big-roads", BIG, ROAD, byZoom(10, 0.8, 12, 2, 17, 15), 10),
    road("highways", MAIN, HIGHWAY, byZoom(4, 0.6, 7, 1.3, 9, 1.8, 13, 4.4, 17, 20), 4),
    {
      id: FIRST_WORDS, type: "symbol", source: "map", "source-layer": "water_name", filter: ["==", ["geometry-type"], "Point"],
      layout: { "text-field": name, "text-font": ["Noto Sans Italic"], "text-size": 12, "text-max-width": 6 }, paint: { "text-color": "#5b8fb0", "text-halo-color": WATER, "text-halo-width": 1 },
    },
    {
      id: "road-names", type: "symbol", source: "map", "source-layer": "transportation_name", minzoom: 13,
      layout: { "symbol-placement": "line", "text-field": name, "text-font": ["Noto Sans Regular"], "text-size": 11 }, paint: { "text-color": TEXT, "text-halo-color": HALO, "text-halo-width": 1.4 },
    },
    shield("us-roads", US_ROAD, "shield-us", TEXT_STRONG),
    shield("interstates", INTERSTATE, "shield-interstate", "#ffffff"),
    place("villages", kind("village", "suburb"), [11, 18], byZoom(11, 10.5, 15, 14)),
    place("towns-names", kind("town"), [8.5, 18], byZoom(8, 11, 14, 16)),
    {
      id: "state-names", type: "symbol", source: "map", "source-layer": "place", minzoom: 4.3, maxzoom: 7.5, filter: kind("state"),
      layout: { "text-field": ["upcase", name], "text-font": ["Noto Sans Regular"], "text-size": byZoom(4, 9, 7, 11.5), "text-letter-spacing": 0.14, "text-max-width": 7, "text-padding": 10 },
      paint: { "text-color": "#8a94a6", "text-halo-color": HALO, "text-halo-width": 1.2 },
    },
    place("cities", kind("city"), [3, 16], byZoom(3, 10.5, 4, 11, 7, 12.5, 12, 18), true),
    place("country-names", kind("country"), [2, 5], byZoom(2, 11, 5, 14), true),
  ],
});

/** Used when the clean map cannot be reached: TomTom's own map, through our server. */
export const backupMap = (mapPass: string): StyleSpecification => ({
  version: 8,
  sources: { map: { type: "raster", tiles: [`${location.origin}/map-tile/{z}/{x}/{y}?pass=${encodeURIComponent(mapPass)}`], tileSize: 256, maxzoom: 17, attribution: "© OpenStreetMap contributors" } },
  layers: [{ id: FIRST_WORDS, type: "raster", source: "map", paint: { "raster-saturation": -0.55, "raster-contrast": -0.1, "raster-brightness-min": 0.12 } }],
});

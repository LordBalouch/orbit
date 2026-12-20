/* The countries and cities for the place card on level 1.

     node pipeline/places.ts fetch | build

   Natural Earth 1:50m: the countries' outlines (to find the country under the pointer and draw
   it lit) and the populated places (the nearest city, with its time zone). They seldom change,
   so this is run by hand, not in the daily job.

   Writes public/data/earth/places.json:
   - countries: [{iso, name, box: [west, south, east, north], rings: [[lon, lat, …], …]}], all
     the rings of each country (outer rings and holes; the page counts crossings, so holes work);
   - cities: [[name, lon, lat, population, time zone or "", iso, 1 if capital]]. */

import { readFileSync, writeFileSync } from "node:fs";
import { NATURAL_EARTH, RAW, OUT } from "./earth.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getBytes } from "./shared/http.ts";

const FILES = {
  "countries.geojson": "ne_50m_admin_0_countries.geojson",
  "populated-places.geojson": "ne_50m_populated_places.geojson",
};

type Properties = Record<string, string | number | null | undefined>;
interface Feature<C> {
  properties: Properties;
  geometry: { type: string; coordinates: C };
}

/** A ring as flat [lon, lat, …], dropping points closer than `step` degrees, closed. */
export function ring(points: readonly number[][], step: number): number[] {
  const flat: number[] = [];
  let last: number[] | null = null;
  for (const [lon, lat] of points) {
    if (last && Math.abs(lon - last[0]) < step && Math.abs(lat - last[1]) < step) continue;
    flat.push(round(lon, 2), round(lat, 2));
    last = [lon, lat];
  }
  if (flat.length >= 6 && (flat[0] !== flat[flat.length - 2] || flat[1] !== flat[flat.length - 1]))
    flat.push(flat[0], flat[1]);
  return flat.length >= 8 ? flat : [];
}

export interface Country {
  iso: string;
  name: string;
  box: [number, number, number, number];
  rings: number[][];
}

/** A ring thinned to nothing keeps every point instead. */
const orAll = (thinned: number[], points: readonly number[][]) =>
  thinned.length ? thinned : ring(points, 0);
const missing = (code: unknown) => code === undefined || code === null || code === "-99";
const text = (value: unknown) => (typeof value === "string" ? value : "");

export function countries(
  features: readonly Feature<number[][][] | number[][][][]>[],
  step = 0.15,
): Country[] {
  const out: Country[] = [];
  for (const { properties: p, geometry: g } of features) {
    const iso = missing(p.ISO_A2) ? p.ISO_A2_EH : p.ISO_A2;
    const polygons =
      g.type === "Polygon" ? [g.coordinates as number[][][]] : (g.coordinates as number[][][][]);
    // Small islands and states keep every point rather than vanish.
    const rings = polygons
      .flatMap((polygon) => polygon.map((x) => orAll(ring(x, step), x)))
      .filter((r) => r.length);
    if (!rings.length) continue;
    const lons = rings.flatMap((r) => r.filter((_, k) => k % 2 === 0));
    const lats = rings.flatMap((r) => r.filter((_, k) => k % 2 === 1));
    out.push({
      iso: iso && iso !== "-99" ? String(iso) : "",
      name: text(p.NAME_EN) || text(p.NAME),
      box: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)],
      rings,
    });
  }
  return out;
}

export type City = [
  name: string,
  lon: number,
  lat: number,
  population: number,
  zone: string,
  iso: string,
  capital: 0 | 1,
];

export function cities(features: readonly Feature<number[]>[]): City[] {
  return features
    .map(({ properties: p, geometry }): City => {
      const [lon, lat] = geometry.coordinates;
      const capital = p.ADM0CAP || p.FEATURECLA === "Admin-0 capital" ? 1 : 0;
      return [
        text(p.NAME),
        round(lon, 3),
        round(lat, 3),
        Math.trunc(Number(p.POP_MAX) || 0),
        text(p.TIMEZONE),
        missing(p.ISO_A2) ? "" : String(p.ISO_A2),
        capital,
      ];
    })
    .sort((a, b) => b[3] - a[3]);
}

export async function fetchRaw(): Promise<void> {
  ensureDir(RAW);
  for (const [name, source] of Object.entries(FILES)) {
    const data = await getBytes(NATURAL_EARTH + source);
    writeFileSync(`${RAW}${name}`, data);
    console.log(`  ${name}: ${(data.length / 1e6).toFixed(1)} MB`);
  }
}

/** The features of a raw GeoJSON file. */
const features = <C>(name: string) =>
  (JSON.parse(readFileSync(`${RAW}${name}`, "utf8")) as { features: Feature<C>[] }).features;

export function build(): void {
  const data = {
    countries: countries(features("countries.geojson")),
    cities: cities(features("populated-places.geojson")),
  };
  ensureDir(OUT);
  writeJson(`${OUT}places.json`, data);
  console.log(`places.json: ${data.countries.length} countries, ${data.cities.length} cities`);
}

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw();
  else if (command === "build") build();
  else {
    console.error("Usage: node pipeline/places.ts fetch | build");
    process.exitCode = 1;
  }
}

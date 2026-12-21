/* Mars for level 2: the weather in Gale crater and the routes of the two rovers still driving.

    node pipeline/mars.ts      # to public/data/mars.json

The weather is the REMS station on Curiosity (Centro de Astrobiología, through NASA's feed):
one row a sol, kept for the last Mars year and a little more, so the page can draw a whole
year of seasons. The routes are the traverse maps from NASA's MMGIS (planetocentric degrees
and metres of height), thinned to a point every 80 m: the page draws them as a small map. */

import type { MarsFile, MarsRoute, MarsWeather } from "../src/scripts/solar-system/data.ts";
import { writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";
import { DATA_DIR } from "./shared/paths.ts";

const OUT = `${DATA_DIR}mars.json`;
const WEATHER = "https://mars.nasa.gov/rss/api/?feed=weather&category=msl&feedtype=json";
const ROUTES = {
  curiosity: "https://mars.nasa.gov/mmgis-maps/MSL/Layers/json/MSL_traverse.json",
  perseverance: "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_traverse.json",
} as const;
/** A Mars year is 668.6 sols; a few more so the same season last year is there. */
const SOLS_KEPT = 700;
const STEP_M = 80;
const MARS_R = 3389500;

const num = (v: unknown): number | null => {
  const x = typeof v === "number" ? v : Number.parseFloat(String(v));
  return Number.isFinite(x) ? x : null;
};

interface Sol {
  terrestrial_date: string;
  sol: string;
  ls: string;
  min_temp: string;
  max_temp: string;
  pressure: string;
  atmo_opacity?: string;
  sunrise?: string;
  sunset?: string;
  local_uv_irradiance_index?: string;
  min_gts_temp?: string;
  max_gts_temp?: string;
}

/** Values more than `limit` from the median of their neighbours (three on each side) are
    taken out: the feed has a few readings that are plainly wrong, 30 °C off for one sol. */
export function despike(values: (number | null)[], limit = 20): (number | null)[] {
  return values.map((v, k) => {
    if (v === null) return null;
    const near = values
      .slice(Math.max(0, k - 3), k + 4)
      .filter((a, j): a is number => a !== null && j !== Math.min(3, k));
    if (near.length < 3) return v;
    near.sort((a, b) => a - b);
    const median = near[Math.floor(near.length / 2)];
    return Math.abs(v - median) > limit ? null : v;
  });
}

/** The newest sols first in the feed; out in time order, with the newest also in full. */
export function weather(feed: { soles: Sol[] }): MarsWeather {
  const rows = feed.soles
    .filter((s) => num(s.sol) !== null && /^\d{4}-\d\d-\d\d$/.test(s.terrestrial_date))
    .sort((a, b) => Number(a.sol) - Number(b.sol));
  const last = rows[rows.length - 1]!;
  const newest = Number(last.sol);
  const kept = rows.filter((s) => Number(s.sol) > newest - SOLS_KEPT);
  const lows = despike(kept.map((s) => num(s.min_temp)));
  const highs = despike(kept.map((s) => num(s.max_temp)));
  return {
    station: "Curiosity REMS",
    latest: {
      date: last.terrestrial_date,
      sol: newest,
      ls: num(last.ls),
      min: num(last.min_temp),
      max: num(last.max_temp),
      pressure: num(last.pressure),
      groundMin: num(last.min_gts_temp),
      groundMax: num(last.max_gts_temp),
      sky: last.atmo_opacity && last.atmo_opacity !== "--" ? last.atmo_opacity : null,
      uv:
        last.local_uv_irradiance_index && last.local_uv_irradiance_index !== "--"
          ? last.local_uv_irradiance_index
          : null,
      sunrise: last.sunrise ?? null,
      sunset: last.sunset ?? null,
    },
    sols: kept.map((s, k) => [Number(s.sol), num(s.ls), lows[k], highs[k], num(s.pressure)]),
  };
}

type Point = [number, number, number];

/** Metres along the surface between two points given in degrees. */
export function metres(a: readonly number[], b: readonly number[]): number {
  const rad = Math.PI / 180;
  const x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad);
  const y = (b[1] - a[1]) * rad;
  return Math.hypot(x, y) * MARS_R;
}

/** The route as one line, a point every STEP_M metres, plus its length and newest sol. */
export function route(geo: {
  features: {
    properties: Record<string, unknown>;
    geometry: { type: string; coordinates: unknown };
  }[];
}): MarsRoute {
  const points: Point[] = [];
  let km = 0;
  let sol: number | null = null;
  for (const f of geo.features) {
    km += (num(f.properties.length) ?? num(f.properties.Length) ?? 0) / 1000;
    const s = num(f.properties.sol);
    if (s !== null) sol = Math.max(sol ?? 0, s);
    const lines = (
      f.geometry.type === "MultiLineString" ? f.geometry.coordinates : [f.geometry.coordinates]
    ) as number[][][];
    for (const line of lines) for (const p of line) points.push([p[0], p[1], p[2] ?? 0]);
  }
  const kept: Point[] = [];
  for (const p of points) {
    const prev = kept[kept.length - 1];
    if (!prev || metres(prev, p) >= STEP_M) kept.push(p);
  }
  const end = points[points.length - 1];
  if (end && kept[kept.length - 1] !== end) kept.push(end);
  return {
    km: Math.round(km * 100) / 100,
    sol,
    points: kept.map(([lon, lat, z]) => [
      Math.round(lon * 1e5) / 1e5,
      Math.round(lat * 1e5) / 1e5,
      Math.round(z),
    ]),
  };
}

export async function fetchMars(now = new Date()): Promise<MarsFile> {
  const feed = JSON.parse(await getText(WEATHER, { timeoutSeconds: 90 })) as { soles: Sol[] };
  const routes: MarsFile["routes"] = {};
  for (const [id, url] of Object.entries(ROUTES))
    routes[id as keyof typeof ROUTES] = route(
      JSON.parse(await getText(url, { timeoutSeconds: 90 })),
    );
  return { fetched: `${now.toISOString().slice(0, 16)}Z`, weather: weather(feed), routes };
}

if (import.meta.main) {
  const data = await fetchMars();
  writeJson(OUT, data);
  const r = data.routes;
  console.error(
    `Mars: weather to sol ${data.weather.latest.sol} (${data.weather.latest.date}), ` +
      `Curiosity ${r.curiosity?.km} km in ${r.curiosity?.points.length} points, ` +
      `Perseverance ${r.perseverance?.km} km to sol ${r.perseverance?.sol}`,
  );
}

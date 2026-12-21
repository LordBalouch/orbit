/* The sea in motion on level 1: the surface currents and the waves.

     node pipeline/currents.ts   # to public/data/earth/currents.{json,bin} and waves.{json,bin}

   The currents are the geostrophic currents from satellite altimetry (NOAA CoastWatch, from the
   height of the sea surface measured by the altimetry satellites), the last day there is, on a
   1 degree grid. Close to the equator the method does not work, so a band of 3 degrees on each
   side is left out. The waves are the WaveWatch III model (NOAA/NCEP) at PacIOOS ERDDAP, for the
   three-hour step we are in, on a 1 degree grid from 77.5° S to 77.5° N. Both are free and
   without a key. Each is fetched on its own: if one fails, the other is still written.

   currents.bin, rows from the north, one byte per point in each layer:
     east, north   signed, 0.02 m/s per step (±2.54 m/s); -128 is land or no data
   waves.bin, the same way:
     height        significant wave height, 0.1 m per step; 255 is land or ice
     direction     where the waves come from, 0 to 255 for a whole turn
     period        the peak period, 0.25 s per step */

import { writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { griddap, value } from "./shared/erddap.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

const CURRENTS = "https://coastwatch.pfeg.noaa.gov/erddap/griddap/nesdisSSH1day";
const WAVES = "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global";
const R_KM = 6371;
const RAD = Math.PI / 180;

export interface Grid {
  rows: number;
  columns: number;
  lat0: number;
  lon0: number;
}
export const CURRENT_GRID: Grid = { rows: 180, columns: 360, lat0: 89.125, lon0: -179.875 };
export const WAVE_GRID: Grid = { rows: 156, columns: 360, lat0: 77.5, lon0: 0 };
const EQUATOR_GAP = 3;

const iso = (ms: number) => `${new Date(ms).toISOString().slice(0, 19)}Z`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
const where = (lat: number, lon: number) => ({
  lat: round(lat, 1),
  lon: round(lon > 180 ? lon - 360 : lon, 1),
});

export const currentsQuery = (base: string) =>
  griddap(base, ["ugos", "vgos"], "[(last)][(-89.875):4:(89.875)][(-179.875):4:(179.875)]");
export const wavesQuery = (base: string, t: number) =>
  griddap(base, ["Thgt", "Tdir", "Tper"], `[(${iso(t)})][(0.0)][(-77.5):2:(77.5)][(0):2:(359.5)]`);

/** The index of a point in a grid, or throws if it is not on it. */
function index(g: Grid, lat: number, lon: number): number {
  const r = Math.round(g.lat0 - lat),
    c = Math.round(lon - g.lon0);
  if (!(r >= 0 && r < g.rows && c >= 0 && c < g.columns))
    throw new Error(`punkt utenfor rutenettet: ${lat} ${lon}`);
  return r * g.columns + c;
}

export interface CurrentStats {
  day: string;
  fastest: { ms: number; lat: number; lon: number };
  meanMs: number;
}

/** The CSV rows (time, lat, lon, u, v) into the two byte layers and the numbers for the panel. */
export function packCurrents(text: string): [Uint8Array, CurrentStats] {
  const n = CURRENT_GRID.rows * CURRENT_GRID.columns;
  const out = new Uint8Array(2 * n).fill(0x80);
  let day = "",
    seen = 0,
    area = 0,
    sum = 0;
  let best = { ms: -1, lat: 0, lon: 0 };
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const [t, latText, lonText, uText, vText] = line.split(",");
    day ||= t.slice(0, 10);
    const lat = Number(latText),
      lon = Number(lonText);
    const i = index(CURRENT_GRID, lat, lon);
    seen++;
    const u = value(uText),
      v = value(vText);
    if (u === null || v === null || Math.abs(lat) < EQUATOR_GAP) continue;
    out[i] = clamp(u / 0.02, -127, 127) & 0xff;
    out[n + i] = clamp(v / 0.02, -127, 127) & 0xff;
    const s = Math.min(Math.hypot(u, v), 2.54);
    const a = Math.cos(lat * RAD);
    area += a;
    sum += s * a;
    if (s > best.ms) best = { ms: round(s, 2), ...where(lat, lon) };
  }
  if (seen !== n) throw new Error(`fikk ${seen} punkter, ventet ${n}`);
  if (!area) throw new Error("ingen strømmer i dataene");
  return [out, { day, fastest: best, meanMs: round(sum / area, 3) }];
}

export interface WaveStats {
  time: string;
  highest: { m: number; lat: number; lon: number };
  meanM: number;
  over4: number;
}

/** The CSV rows (time, depth, lat, lon, height, direction, period) into the byte layers. */
export function packWaves(text: string): [Uint8Array, WaveStats] {
  const n = WAVE_GRID.rows * WAVE_GRID.columns;
  const out = new Uint8Array(3 * n);
  out.fill(0xff, 0, n);
  let time = "",
    seen = 0,
    area = 0,
    sum = 0,
    rough = 0;
  let best = { m: -1, lat: 0, lon: 0 };
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const [t, , latText, lonText, hText, dText, pText] = line.split(",");
    time ||= t;
    const lat = Number(latText),
      lon = Number(lonText);
    const i = index(WAVE_GRID, lat, lon);
    seen++;
    const h = value(hText);
    if (h === null) continue;
    out[i] = clamp(h * 10, 0, 254);
    out[n + i] = clamp(((value(dText) ?? 0) / 360) * 256, 0, 255) % 256;
    out[2 * n + i] = clamp((value(pText) ?? 0) * 4, 0, 255);
    const a = (R_KM * RAD) ** 2 * Math.cos(lat * RAD);
    area += a;
    sum += h * a;
    if (h >= 4) rough += a;
    if (h > best.m) best = { m: round(h, 1), ...where(lat, lon) };
  }
  if (seen !== n) throw new Error(`fikk ${seen} punkter, ventet ${n}`);
  if (!area) throw new Error("ingen bølger i dataene");
  return [out, { time, highest: best, meanM: round(sum / area, 2), over4: round(rough / area, 3) }];
}

const stamp = () => iso(Date.now());

async function currents(): Promise<void> {
  const text = await getText(currentsQuery(CURRENTS), { timeoutSeconds: 300 });
  writeFileSync(`${RAW}currents.csv`, text);
  const [data, stats] = packCurrents(text);
  writeFileSync(`${OUT}currents.bin`, data);
  writeJson(`${OUT}currents.json`, {
    ...stats,
    ...CURRENT_GRID,
    source: "NOAA CoastWatch, geostrofiske strømmer fra satellittmålt havhøyde",
    fetched: stamp(),
  });
  console.log(`Strømmene ${stats.day}: snitt ${stats.meanMs} m/s, raskest ${stats.fastest.ms} m/s`);
}

async function waves(now = Date.now()): Promise<void> {
  const t = now - (now % (3 * 3600e3));
  const text = await getText(wavesQuery(WAVES, t), { timeoutSeconds: 300 });
  writeFileSync(`${RAW}waves.csv`, text);
  const [data, stats] = packWaves(text);
  writeFileSync(`${OUT}waves.bin`, data);
  writeJson(`${OUT}waves.json`, {
    ...stats,
    ...WAVE_GRID,
    source: "WaveWatch III (NOAA/NCEP), PacIOOS ERDDAP",
    fetched: stamp(),
  });
  console.log(`Bølgene ${stats.time}: snitt ${stats.meanM} m, høyest ${stats.highest.m} m`);
}

if (import.meta.main) {
  ensureDir(RAW);
  ensureDir(OUT);
  const failed: string[] = [];
  for (const [name, job] of [
    ["strømmene", currents],
    ["bølgene", waves],
  ] as const)
    await job().catch((error: Error) => failed.push(`${name}: ${error.message}`));
  if (failed.length) throw new Error(`Fikk ikke hentet ${failed.join("; ")}`);
}

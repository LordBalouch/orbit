/* The weather on the globe on level 1: wind, temperature and rain over the whole Earth, from
   the American weather model GFS (NOAA), every three hours for the next day. The page draws the
   wind as streams and colours the Earth by temperature or rain.

     node pipeline/weather.ts   # to public/data/earth/weather.json and weather.bin

   The model is fetched from ERDDAP at PacIOOS (University of Hawaii), which serves GFS on a
   0.5 degree grid as plain text, with NOAA CoastWatch as a reserve. Every third point is kept,
   so the grid is 1.5 degrees: 121 rows from the North Pole to the South Pole and 240 columns
   east from Greenwich. Free and without a key; the data may be used and shared freely.

   weather.bin is STEPS blocks of four layers, each layer one byte per grid point, row by row
   from the north:

     wind east   signed, 0.5 m/s per step
     wind north  signed, 0.5 m/s per step
     temperature signed, whole degrees Celsius at 2 m
     rain        unsigned, round(40 * sqrt(mm per hour)), so 255 is about 40 mm per hour */

import { writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { griddap, value } from "./shared/erddap.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

const SERVERS = [
  ["https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global", "PacIOOS ERDDAP"],
  ["https://coastwatch.pfeg.noaa.gov/erddap/griddap/NCEP_Global_Best", "NOAA CoastWatch ERDDAP"],
] as const;
const VARIABLES = ["ugrd10m", "vgrd10m", "tmp2m", "pratesfc"];
const STRIDE = 3; // of the 0.5 degree grid: 1.5 degrees
const STEP_H = 3;
export const STEPS = 9; // now and every three hours for a day
export const NLAT = 121;
export const NLON = 240;
export const DEG = 0.5 * STRIDE;

const iso = (ms: number) => `${new Date(ms).toISOString().slice(0, 19)}Z`;

/** The start of the three-hour step `ms` is in. */
export const floor3h = (ms: number): number => ms - (ms % (STEP_H * 3600e3));

export function query(base: string, t0: number): string {
  const t1 = t0 + STEP_H * (STEPS - 1) * 3600e3;
  return griddap(
    base,
    VARIABLES,
    `[(${iso(t0)}):1:(${iso(t1)})][(-90):${STRIDE}:(90)][(0):${STRIDE}:(359.5)]`,
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, round(v, 0)));

/** The CSV rows (time, lat, lon, u, v, T, rain) into the byte layers. Every point of every step
    must be there and be a number; otherwise this throws, and nothing is written. */
export function pack(text: string, t0: number): [Uint8Array, string[]] {
  const n = NLAT * NLON;
  const layers = Array.from({ length: STEPS }, () => new Uint8Array(n * 4));
  const seen = Array.from({ length: STEPS }, () => new Uint8Array(n));
  const times = new Map<string, number>();
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const [t, lat, lon, ...rest] = line.split(",");
    if (!times.has(t)) times.set(t, times.size);
    const k = times.get(t)!;
    if (k >= STEPS) throw new Error(`flere tidspunkt enn ${STEPS}`);
    const row = round((90 - Number(lat)) / DEG, 0);
    const col = ((round(Number(lon) / DEG, 0) % NLON) + NLON) % NLON;
    const values = rest.map(value);
    if (values.length < 4 || values.some((x) => x === null))
      throw new Error(`mangler verdi i ${t} ${lat} ${lon}`);
    const [u, v, temperature, rain] = values as number[];
    const i = row * NLON + col;
    const block = layers[k];
    block[i] = clamp(u * 2, -127, 127) & 0xff;
    block[n + i] = clamp(v * 2, -127, 127) & 0xff;
    block[2 * n + i] = clamp(temperature - 273.15, -127, 127) & 0xff;
    block[3 * n + i] = clamp(40 * Math.sqrt(Math.max(0, rain) * 3600), 0, 255);
    seen[k][i] = 1;
  }
  if (times.size !== STEPS) throw new Error(`fikk ${times.size} tidspunkt, ventet ${STEPS}`);
  if (seen.some((s) => s.reduce((a, b) => a + b, 0) !== n))
    throw new Error("ikke alle punktene i rutenettet kom");
  const order = [...times.keys()];
  if (order[0] !== iso(t0)) throw new Error(`første tidspunkt er ${order[0]}, ventet ${iso(t0)}`);
  const data = new Uint8Array(STEPS * 4 * n);
  layers.forEach((block, k) => data.set(block, k * 4 * n));
  return [data, order];
}

export interface WeatherMeta {
  from: string;
  stepHours: number;
  steps: number;
  rows: number;
  columns: number;
  degrees: number;
  model: string;
  source: string;
  fetched: string;
}

/** The first server that gives a whole day, written to `dir`; the next one if it fails. */
export async function fetchWeather({
  now = Date.now(),
  get = (u: string) => getText(u, { timeoutSeconds: 300 }),
  dir = OUT,
}: {
  now?: number;
  get?: (url: string) => Promise<string>;
  dir?: string;
} = {}): Promise<WeatherMeta> {
  const t0 = floor3h(now);
  const errors: string[] = [];
  for (const [base, name] of SERVERS) {
    let data: Uint8Array;
    let times: string[];
    try {
      const text = await get(query(base, t0));
      if (dir === OUT) {
        ensureDir(RAW);
        writeFileSync(`${RAW}weather.csv`, text);
      }
      [data, times] = pack(text, t0);
    } catch (error) {
      errors.push(`${name}: ${(error as Error).message}`);
      continue;
    }
    const meta: WeatherMeta = {
      from: times[0],
      stepHours: STEP_H,
      steps: STEPS,
      rows: NLAT,
      columns: NLON,
      degrees: DEG,
      model: "GFS (NOAA/NCEP)",
      source: name,
      fetched: iso(Date.now()),
    };
    ensureDir(dir);
    writeFileSync(`${dir}weather.bin`, data);
    writeJson(`${dir}weather.json`, meta);
    console.log(
      `Været fra ${times[0]}, ${STEPS} steg, ${Math.trunc(data.length / 1000)} kB, fra ${name}`,
    );
    return meta;
  }
  throw new Error(`Fikk ikke hentet været: ${errors.join("; ")}`);
}

if (import.meta.main) await fetchWeather();

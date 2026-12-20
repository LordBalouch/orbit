/* The sea on the globe on level 1: the temperature of the sea surface, how far it is from
   normal for the time of year (marine heatwaves), and the sea ice, from NOAA Coral Reef
   Watch's daily satellite analysis (5 km). The page colours the sea by one of the three, in
   the weather view.

     node pipeline/sea.ts   # to public/data/earth/sea.json and sea.bin

   The analysis is fetched from ERDDAP at PacIOOS (University of Hawaii) as plain text, every
   tenth point (0.5 degrees), free and without a key. The sea ice extent (the area of sea with
   at least 15 % ice, as the ice services count it) is worked out from that grid; the page gets
   every other point of it, 1 degree: 180 rows from the north and 360 columns from 180° W.

   sea.bin is three layers, one byte per grid point, row by row from the north:

     temperature  round((°C + 2) * 7), 0 to 254; 255 is land
     anomaly      signed, tenths of a degree from normal, ±12.7; -128 is land
     ice          per cent of the sea covered by ice, 0 to 100; 255 is open sea or land */

import { writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { griddap, value } from "./shared/erddap.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

const SERVER = ["https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km", "PacIOOS ERDDAP"];
const VARIABLES = ["CRW_SST", "CRW_SSTANOMALY", "CRW_SEAICE"];
const STRIDE = 10; // of the 0.05 degree grid: 0.5 degrees
export const STEP = 0.05 * STRIDE;
export const FETCH_ROWS = 360;
export const FETCH_COLS = 720;
export const NLAT = 180; // what the page gets: every other point, 1 degree
export const NLON = 360;
export const LAT0 = 89.975;
export const LON0 = -179.975;
const R_KM = 6371;
const RAD = Math.PI / 180;

export const query = (base: string): string =>
  griddap(
    base,
    VARIABLES,
    `[(last)][(${LAT0}):${STRIDE}:(${-LAT0})][(${LON0}):${STRIDE}:(${-LON0})]`,
  );

export interface SeaStats {
  day: string;
  iceNorthMkm2: number;
  iceSouthMkm2: number;
  meanC: number;
  anomalyC: number;
  warmest: { c: number; lat: number; lon: number };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, round(v, 0)));

/** The CSV rows (time, lat, lon, sst, anomaly, ice) into the page's byte layers and the
    numbers for the panel. Every point of the 0.5 degree grid must be there; otherwise this
    throws, and nothing is written. */
export function pack(text: string): [Uint8Array, SeaStats] {
  const n = NLAT * NLON;
  const out = new Uint8Array(n * 3);
  out.fill(0xff, 0, n);
  out.fill(0x80, n, 2 * n);
  out.fill(0xff, 2 * n);
  let seen = 0;
  let day: string | null = null;
  const ice = { north: 0, south: 0 };
  const sea = { area: 0, sst: 0, anomaly: 0 };
  let warm: [number, number, number] | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const [t, latText, lonText, sstText, anomalyText, iceText] = line.split(",");
    day ??= t;
    const lat = Number(latText);
    const lon = Number(lonText);
    const row = round((LAT0 - lat) / STEP, 0);
    const col = round((lon - LON0) / STEP, 0);
    if (!(row >= 0 && row < FETCH_ROWS && col >= 0 && col < FETCH_COLS))
      throw new Error(`punkt utenfor rutenettet: ${lat} ${lon}`);
    seen++;
    const sst = value(sstText);
    const anomaly = value(anomalyText);
    const share = value(iceText);
    const area = (R_KM * STEP * RAD) ** 2 * Math.cos(lat * RAD);
    if (share !== null && share >= 0.15) ice[lat > 0 ? "north" : "south"] += area;
    if (sst !== null && (share === null || share < 0.15)) {
      sea.area += area;
      sea.sst += sst * area;
      if (anomaly !== null) sea.anomaly += anomaly * area;
      if (warm === null || sst > warm[0]) warm = [sst, round(lat, 2), round(lon, 2)];
    }
    if (row % 2 || col % 2) continue;
    const i = (row / 2) * NLON + col / 2;
    if (sst !== null) out[i] = clamp((sst + 2) * 7, 0, 254);
    if (anomaly !== null) out[n + i] = clamp(anomaly * 10, -127, 127) & 0xff;
    if (share !== null && share > 0) out[2 * n + i] = clamp(share * 100, 0, 100);
  }
  if (seen !== FETCH_ROWS * FETCH_COLS)
    throw new Error(`fikk ${seen} punkter, ventet ${FETCH_ROWS * FETCH_COLS}`);
  if (!sea.area || !warm || !day) throw new Error("ingen hav med temperatur");
  return [
    out,
    {
      day: day.slice(0, 10),
      iceNorthMkm2: round(ice.north / 1e6, 2),
      iceSouthMkm2: round(ice.south / 1e6, 2),
      meanC: round(sea.sst / sea.area, 2),
      anomalyC: round(sea.anomaly / sea.area, 2),
      warmest: { c: round(warm[0], 1), lat: warm[1], lon: warm[2] },
    },
  ];
}

export async function fetchSea(): Promise<void> {
  const [base, name] = SERVER;
  const text = await getText(query(base), { timeoutSeconds: 300 });
  ensureDir(RAW);
  writeFileSync(`${RAW}sea.csv`, text);
  const [data, stats] = pack(text);
  ensureDir(OUT);
  writeFileSync(`${OUT}sea.bin`, data);
  writeJson(`${OUT}sea.json`, {
    ...stats,
    rows: NLAT,
    columns: NLON,
    degrees: 1,
    lat0: LAT0,
    lon0: LON0,
    source: "NOAA Coral Reef Watch (5 km, daglig)",
    server: name,
    fetched: `${new Date().toISOString().slice(0, 19)}Z`,
  });
  const sign = stats.anomalyC >= 0 ? "+" : "";
  console.log(
    `Havet ${stats.day}: snitt ${stats.meanC} °C, avvik ${sign}${stats.anomalyC} °C, is ${stats.iceNorthMkm2} / ${stats.iceSouthMkm2} mill. km², ${Math.trunc(data.length / 1000)} kB`,
  );
}

if (import.meta.main) await fetchSea();

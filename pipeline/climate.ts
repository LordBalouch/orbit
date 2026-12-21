/* The climate on level 1: how much warmer or colder each year since 1880 was than 1951–1980,
   over the whole Earth, with the carbon dioxide in the air and the Arctic sea ice beside it.

     node pipeline/climate.ts

   - The temperature anomalies are NASA's GISTEMP v4 (1200 km smoothing, land and sea), from
     NOAA PSL's OPeNDAP server as binary DAP2, every other point of its 2° grid (4°), ten years
     of months at a time. Each year is the mean of its months, for the years that are complete.
   - The carbon dioxide is the yearly mean at Mauna Loa (NOAA GML, Keeling's series), from 1959.
   - The sea ice is the Arctic's extent in September, when it is smallest (NSIDC Sea Ice Index
     v4), from 1979.

   Writes public/data/earth/climate.bin: for each year from the first, the grid as signed bytes
   in tenths of a degree, rows from 89° N, columns from 1° E (−128 where there is no value); and
   public/data/earth/climate.json with the grid, the global mean of each year (weighted by the
   area of the cells), the carbon dioxide and the ice. Changes once a month at the source, so
   this is run by hand now and then. */

import { writeFileSync } from "node:fs";
import { OUT } from "./earth.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { getBytes, getText } from "./shared/http.ts";

const BASE =
  "https://psl.noaa.gov/thredds/dodsC/Datasets/gistemp/combined/1200km/air.2x2.1200.mon.anom.comb.nc";
const CO2_URL = "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_mlo.csv";
const ICE_URL =
  "https://noaadata.apps.nsidc.org/NOAA/G02135/north/monthly/data/N_09_extent_v4.0.csv";
const FIRST_YEAR = 1880;
const STRIDE = 2; // every other point of the 2° grid
const ROWS = 45,
  COLUMNS = 90;
const MISSING = -128;

/** The first array of a binary DAP2 answer (the part after «Data:»), as numbers. */
export function parseDods(bytes: Uint8Array): Float32Array {
  const mark = new TextEncoder().encode("\nData:\n");
  let at = -1;
  for (let k = 0; k + mark.length <= bytes.length && at < 0; k++)
    if (mark.every((b, j) => bytes[k + j] === b)) at = k + mark.length;
  if (at < 0) throw new Error("DAP: fant ikke «Data:»");
  const view = new DataView(bytes.buffer, bytes.byteOffset + at);
  const n = view.getUint32(0);
  if (view.getUint32(4) !== n) throw new Error("DAP: lengdene stemmer ikke");
  const out = new Float32Array(n);
  for (let k = 0; k < n; k++) out[k] = view.getFloat32(8 + 4 * k);
  return out;
}

/**
 * The mean of each cell over 12 months (the values month by month, ROWS × COLUMNS each), in
 * tenths of a degree as signed bytes. A cell needs six months with values, else MISSING.
 */
export function yearMean(months: Float32Array, cells = ROWS * COLUMNS): Int8Array {
  const out = new Int8Array(cells);
  for (let c = 0; c < cells; c++) {
    let sum = 0,
      n = 0;
    for (let m = 0; m < 12; m++) {
      const v = months[m * cells + c];
      if (Math.abs(v) < 100) {
        sum += v;
        n++;
      }
    }
    out[c] = n >= 6 ? Math.max(-127, Math.min(127, Math.round((sum / n) * 10))) : MISSING;
  }
  return out;
}

/** The mean over the globe of one year's grid, each cell weighted by its area (cos latitude). */
export function globalMean(grid: Int8Array, lat0 = 89, step = 4, columns = COLUMNS): number {
  let sum = 0,
    weight = 0;
  for (let k = 0; k < grid.length; k++) {
    if (grid[k] === MISSING) continue;
    const w = Math.cos(((lat0 - Math.floor(k / columns) * step) * Math.PI) / 180);
    sum += grid[k] * w;
    weight += w;
  }
  return weight ? round(sum / weight / 10, 2) : Number.NaN;
}

/** Rows of a small CSV («#» lines skipped) as numbers in the columns asked for. */
export function csvColumns(text: string, columns: number[]): number[][] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split(",").map((v) => Number(v.trim())))
    .filter((r) => columns.every((c) => Number.isFinite(r[c])))
    .map((r) => columns.map((c) => r[c]));
}

async function main() {
  ensureDir(OUT);
  // How many months there are: from the DDS, «time = 1763».
  const dds = await getText(`${BASE}.dds`);
  const months = Number(/time = (\d+)/.exec(dds)?.[1]);
  if (!(months > 1700)) throw new Error(`GISTEMP: uventet antall måneder (${months})`);
  const years = Math.floor(months / 12);
  const grids: Int8Array[] = [];
  for (let y0 = 0; y0 < years; y0 += 10) {
    const y1 = Math.min(years, y0 + 10);
    const sel = `[${y0 * 12}:1:${y1 * 12 - 1}][0:${STRIDE}:89][0:${STRIDE}:179]`;
    const values = parseDods(await getBytes(`${BASE}.dods?air${encodeURIComponent(sel)}`));
    if (values.length !== (y1 - y0) * 12 * ROWS * COLUMNS)
      throw new Error(`GISTEMP: feil lengde for ${FIRST_YEAR + y0}`);
    for (let y = 0; y < y1 - y0; y++) {
      const cells = ROWS * COLUMNS;
      grids.push(yearMean(values.subarray(y * 12 * cells, (y + 1) * 12 * cells)));
    }
    console.log(`GISTEMP: ${FIRST_YEAR + y0}–${FIRST_YEAR + y1 - 1}`);
  }
  const bin = new Int8Array(grids.length * ROWS * COLUMNS);
  grids.forEach((g, k) => bin.set(g, k * g.length));
  writeFileSync(`${OUT}climate.bin`, new Uint8Array(bin.buffer));
  const co2 = csvColumns(await getText(CO2_URL), [0, 1]);
  const ice = csvColumns(await getText(ICE_URL), [0, 4]);
  const global = grids.map((g) => globalMean(g));
  writeJson(`${OUT}climate.json`, {
    first: FIRST_YEAR,
    last: FIRST_YEAR + grids.length - 1,
    rows: ROWS,
    columns: COLUMNS,
    lat0: 89,
    lon0: 1,
    step: 4,
    unit: 0.1,
    base: "1951–1980",
    global,
    co2: { first: co2[0][0], ppm: co2.map((r) => r[1]) },
    ice: { first: ice[0][0], extent: ice.map((r) => r[1]) },
    source: "NASA GISTEMP v4 via NOAA PSL; NOAA GML Mauna Loa; NSIDC Sea Ice Index v4",
  });
  console.log(
    `klima: ${FIRST_YEAR}–${FIRST_YEAR + grids.length - 1}, ${global.at(-1)} °C sist, CO2 ${co2.at(-1)?.join(" ")}, is ${ice.at(-1)?.join(" ")}`,
  );
}

if (import.meta.main) await main();

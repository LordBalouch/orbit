/* The Earth's magnetic field on level 1: the coefficients of the International Geomagnetic
   Reference Field, 14th generation (IGRF-14, IAGA), from 1900 to 2025 every five years, and how
   fast they change towards 2030. The page works out the field from them itself.

     node pipeline/magnetic.ts fetch | build

   The file changes every five years, when IAGA releases a new generation, so this is run by
   hand. Writes public/data/earth/igrf.json:
   - epochs: [1900, 1905, …, 2025];
   - n: the largest degree;
   - g: for each epoch, the coefficients in nT in the order the page reads them: for n = 1, 2, …
     and m = 0 … n, first g(n, m) and then, for m > 0, h(n, m);
   - sv: the change per year after the last epoch, in the same order. */

import { readFileSync, writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { ensureDir, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

const URL = "https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt";

interface Igrf {
  epochs: number[];
  n: number;
  g: number[][];
  sv: number[];
}

/** The coefficient file into the page's layout. */
export function parse(text: string): Igrf {
  const lines = text.split(/\r?\n/).filter((l) => /^[gh]\s/.test(l));
  const head = text.split(/\r?\n/).find((l) => l.startsWith("g/h"));
  if (!head) throw new Error("fant ikke kolonnenavnene");
  const epochs = head
    .trim()
    .split(/\s+/)
    .slice(3, -1)
    .map((e) => Math.round(Number(e)));
  const rows = new Map<string, number[]>();
  let n = 0;
  for (const l of lines) {
    const f = l.trim().split(/\s+/);
    const values = f.slice(3).map(Number);
    if (values.length !== epochs.length + 1 || values.some(Number.isNaN))
      throw new Error(`kan ikke lese: ${l}`);
    rows.set(`${f[0]} ${f[1]} ${f[2]}`, values);
    n = Math.max(n, Number(f[1]));
  }
  const order: string[] = [];
  for (let d = 1; d <= n; d++)
    for (let m = 0; m <= d; m++) order.push(`g ${d} ${m}`, ...(m ? [`h ${d} ${m}`] : []));
  const missing = order.find((k) => !rows.has(k));
  if (missing) throw new Error(`mangler ${missing}`);
  const g = epochs.map((_, e) => order.map((k) => rows.get(k)![e]));
  const sv = order.map((k) => rows.get(k)![epochs.length]);
  if (epochs[0] !== 1900 || Math.abs(g[0][0] + 31543) > 1) throw new Error("uventet første epoke");
  return { epochs, n, g, sv };
}

if (import.meta.main) {
  const what = process.argv[2];
  if (what === "fetch") {
    ensureDir(RAW);
    writeFileSync(`${RAW}igrf.txt`, await getText(URL));
  } else if (what === "build") {
    const igrf = parse(readFileSync(`${RAW}igrf.txt`, "utf8"));
    writeJson(`${OUT}igrf.json`, { ...igrf, source: "IGRF-14 (IAGA), via NOAA NCEI" });
    console.log(
      `IGRF: ${igrf.epochs.length} epoker ${igrf.epochs[0]}–${igrf.epochs.at(-1)}, grad ${igrf.n}`,
    );
  } else throw new Error("bruk: node pipeline/magnetic.ts fetch | build");
}

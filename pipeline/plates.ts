/* The tectonic plates on level 1: the boundaries between them today, and the coastlines of the
   continents back to Pangea.

     node pipeline/plates.ts fetch | build

   The boundaries are Peter Bird's PB2002 model (Geochemistry Geophysics Geosystems 4(3), 1027,
   2003): 5,819 short steps, each with its class (spreading ridge, transform fault, subduction
   zone, …) and how fast the two plates move against each other there, from the Euler poles of
   the model. The coastlines back in time are the plate model of Müller et al. (2019, Tectonics,
   CC BY 4.0), from the GPlates Web Service (EarthByte, University of Sydney), every ten million
   years from 10 to 250. They do not change, so this is run by hand.

   Writes public/data/earth/plates.json:
   - classes: the class codes, in the order `c` counts them;
   - lines: [{c, a: plate code, b: plate code, xy: [lon, lat, …], v: [mm/year for each step]}],
     consecutive steps of the same class between the same two plates joined into one line;
   - km: the length of each class in km.

   and public/data/earth/pangea/{ma}.json: the coastlines that many million years ago, as rings
   of whole tenths of a degree, each point after the first as the change from the one before
   ([lon0, lat0, dlon, dlat, …] times 10), thinned to about 20 km. */

import { readFileSync, writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";

const STEPS_URL = "http://peterbird.name/oldFTP/PB2002/PB2002_steps.dat.txt";
const GPLATES = "https://gws.gplates.org/reconstruct/coastlines/";
const MODEL = "MULLER2019";
const CLASSES = ["OSR", "CRB", "SUB", "OCB", "CCB", "OTF", "CTF"] as const;
const TIMES = Array.from({ length: 25 }, (_, k) => (k + 1) * 10);
const THIN = 0.2; // degrees
const MIN_BOX = 0.5; // square degrees: smaller islands are left out

interface PlateLine {
  c: number;
  a: string;
  b: string;
  xy: number[];
  v: number[];
}

/** One step of PB2002_steps.dat: the plates, the ends, the length, the speed and the class. */
interface Step {
  a: string;
  b: string;
  xy: [number, number, number, number];
  km: number;
  v: number;
  c: number;
}

const lon180 = (lon: number) => (lon > 180 ? lon - 360 : lon);

export function parseSteps(text: string): Step[] {
  const out: Step[] = [];
  for (const line of text.split(/\r?\n/)) {
    const f = line.trim().split(/\s+/);
    if (f.length < 15) continue;
    const [a, b] = f[1].replace(":", "").split(/[-/\\]/);
    const c = CLASSES.indexOf(f[f.length - 1].replace(/[:*]/g, "") as (typeof CLASSES)[number]);
    if (!a || !b || c < 0) throw new Error(`kan ikke lese steget: ${line}`);
    const [x0, y0, x1, y1] = f.slice(2, 6).map(Number);
    out.push({
      a,
      b,
      xy: [lon180(x0), y0, lon180(x1), y1],
      km: Number(f[6]),
      v: Number(f[8]),
      c,
    });
  }
  if (out.length < 5000) throw new Error(`bare ${out.length} steg`);
  return out;
}

/** Consecutive steps of the same class between the same plates, end to end, as one line. A
    jump across the date line starts a new one. */
export function joinSteps(steps: readonly Step[]): PlateLine[] {
  const lines: PlateLine[] = [];
  let cur: PlateLine | null = null;
  for (const s of steps) {
    const [x0, y0, x1, y1] = s.xy.map((v) => round(v, 2));
    const n: number = cur?.xy.length ?? 0;
    const joins =
      cur &&
      cur.c === s.c &&
      cur.a === s.a &&
      cur.b === s.b &&
      cur.xy[n - 2] === x0 &&
      cur.xy[n - 1] === y0 &&
      Math.abs(x1 - x0) < 180;
    if (!joins) {
      cur = { c: s.c, a: s.a, b: s.b, xy: [x0, y0], v: [] };
      lines.push(cur);
    }
    cur!.xy.push(x1, y1);
    cur!.v.push(Math.round(s.v));
  }
  return lines;
}

/** Douglas–Peucker on lon/lat: the points that keep the line within `tol` degrees. */
export function thin(points: readonly number[][], tol: number): number[][] {
  if (points.length < 3) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    const [ax, ay] = points[i],
      [bx, by] = points[j];
    const dx = bx - ax,
      dy = by - ay,
      len = dx * dx + dy * dy;
    let far = 0,
      at = -1;
    for (let k = i + 1; k < j; k++) {
      const [px, py] = points[k];
      const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
      const d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
      if (d > far) [far, at] = [d, k];
    }
    if (far > tol) {
      keep[at] = 1;
      stack.push([i, at], [at, j]);
    }
  }
  return points.filter((_, k) => keep[k]);
}

/** The outer rings of the coastline polygons, thinned, as tenths of a degree, delta-coded. */
export function packCoast(geojson: {
  features: { geometry: { type: string; coordinates: number[][][] } }[];
}): number[][] {
  const out: number[][] = [];
  for (const f of geojson.features) {
    if (f.geometry.type !== "Polygon") continue;
    const ring = f.geometry.coordinates[0];
    let [w, s, e, n] = [180, 90, -180, -90];
    for (const [x, y] of ring)
      [w, s, e, n] = [Math.min(w, x), Math.min(s, y), Math.max(e, x), Math.max(n, y)];
    if ((e - w) * (n - s) < MIN_BOX) continue;
    const kept = thin(ring, THIN);
    if (kept.length < 4) continue;
    const packed: number[] = [];
    let [px, py] = [0, 0];
    for (const [x, y] of kept) {
      const [qx, qy] = [Math.round(x * 10), Math.round(y * 10)];
      packed.push(qx - px, qy - py);
      [px, py] = [qx, qy];
    }
    out.push(packed);
  }
  return out;
}

async function fetchAll(): Promise<void> {
  ensureDir(`${RAW}pangea/`);
  writeFileSync(`${RAW}PB2002_steps.dat`, await getText(STEPS_URL));
  for (const t of TIMES) {
    const text = await getText(`${GPLATES}?time=${t}&model=${MODEL}`, { timeoutSeconds: 120 });
    writeFileSync(`${RAW}pangea/${t}.json`, text);
    console.log(`kystlinjer for ${t} millioner år siden: ${Math.round(text.length / 1000)} kB`);
  }
}

function build(): void {
  const steps = parseSteps(readFileSync(`${RAW}PB2002_steps.dat`, "utf8"));
  const km = CLASSES.map(() => 0);
  for (const s of steps) km[s.c] += s.km;
  const lines = joinSteps(steps);
  writeJson(`${OUT}plates.json`, {
    classes: CLASSES,
    lines,
    km: km.map((k) => Math.round(k)),
    source: "PB2002 (Bird 2003)",
  });
  ensureDir(`${OUT}pangea/`);
  for (const t of TIMES) {
    const coast = packCoast(JSON.parse(readFileSync(`${RAW}pangea/${t}.json`, "utf8")));
    writeJson(`${OUT}pangea/${t}.json`, coast);
  }
  console.log(`${steps.length} steg i ${lines.length} linjer. ${sizesIn(`${OUT}pangea/`)}`);
}

if (import.meta.main) {
  const what = process.argv[2];
  if (what === "fetch") await fetchAll();
  else if (what === "build") build();
  else throw new Error("bruk: node pipeline/plates.ts fetch | build");
}

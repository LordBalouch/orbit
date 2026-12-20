/* Close calls on level 1: the closest approaches between objects in orbit over the next week,
   from CelesTrak's SOCRATES, and what is about to fall back to Earth, from CelesTrak's list of
   decaying objects.

     node pipeline/encounters.ts   # to public/data/earth/encounters.json

   SOCRATES works out every approach within 5 km for the next seven days, twice a day, sorted by
   how close. Only the start of the list (about 20 MB in all) is read, down to 1 km. Two objects
   that pass each other slower than 1 km/s fly side by side (satellites just launched together,
   or docked), not across each other's path, and are left out.

   When a decaying object comes down is worked out from how fast its orbit is shrinking, as the
   elements say (the change in mean motion), in an atmosphere that thickens tenfold every
   SCALE_KM * ln 10 km on the way down. It is rough: the Sun's activity changes the air from day
   to day, so the page gives it as about so many days. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { type CsvRow, csvLines, csvRows } from "./shared/csv.ts";
import { ensureDir, round } from "./shared/files.ts";
import { USER_AGENT, getText } from "./shared/http.ts";

const SOCRATES = "https://celestrak.org/SOCRATES/sort-minRange.csv";
const DECAYING = "https://celestrak.org/NORAD/elements/gp.php?SPECIAL=DECAYING&FORMAT=csv";
const MAX_KM = 1;
const MIN_SPEED = 1; // km/s
const KEEP = 40;
const KEEP_DECAY = 20;
const RE = 6378.137;
const MU = 398600.4418;
const SCALE_KM = 30; // density scale height, about right between 150 and 250 km
const END_KM = 120; // below this an object is gone within a turn or two

/** SOCRATES puts the status after the name: "ISS (ZARYA) [+]". */
export const nameOf = (s: string): string => {
  const at = s.lastIndexOf(" [");
  return s.trimEnd().endsWith("]") && at >= 0 ? s.slice(0, at).trim() : s.trim();
};

export interface Side {
  norad: number;
  name: string;
  onMap: boolean;
}

export interface Encounter {
  time: string;
  km: number;
  kms: number;
  probability: number;
  a: Side;
  b: Side;
}

export interface Approaches {
  encounters: Encounter[];
  under1km: number;
  under100m: number;
  withStarlink: number;
}

const utc = (text: string) => Date.parse(`${text.trim().replace(" ", "T")}Z`);

/** The rows of sort-minRange.csv (sorted by distance) into the closest crossings still to come,
    within MAX_KM, and the counts. */
export function approaches(rows: Iterable<CsvRow>, now: number, have: Set<number>): Approaches {
  const out: Encounter[] = [];
  const seen = new Set<string>();
  let count = 0;
  let near = 0;
  let starlink = 0;
  for (const row of rows) {
    const km = Number(row.TCA_RANGE);
    if (km >= MAX_KM) break;
    const tca = utc(row.TCA);
    const speed = Number(row.TCA_RELATIVE_SPEED);
    if (tca < now || speed < MIN_SPEED) continue;
    const a = Number(row.NORAD_CAT_ID_1);
    const b = Number(row.NORAD_CAT_ID_2);
    count++;
    if (km < 0.1) near++;
    const n1 = nameOf(row.OBJECT_NAME_1);
    const n2 = nameOf(row.OBJECT_NAME_2);
    if (n1.includes("STARLINK") || n2.includes("STARLINK")) starlink++;
    const key = `${Math.min(a, b)} ${Math.max(a, b)}`;
    if (out.length >= KEEP || seen.has(key)) continue;
    seen.add(key);
    out.push({
      time: new Date(tca).toISOString(),
      km,
      kms: speed,
      probability: Number(row.MAX_PROB),
      a: { norad: a, name: n1, onMap: have.has(a) },
      b: { norad: b, name: n2, onMap: have.has(b) },
    });
  }
  return { encounters: out, under1km: count, under100m: near, withStarlink: starlink };
}

/** Mean motion (rev/day), eccentricity and the TLE's first derivative (half the change in mean
    motion, rev/day²) into [perigee km, apogee km, days left from now], or null for an orbit that
    is not shrinking. */
export function daysLeft(
  n: number,
  e: number,
  halfDot: number,
  epoch: number,
  now: number,
): [number, number, number] | null {
  const w = (n * 2 * Math.PI) / 86400;
  const a = (MU / (w * w)) ** (1 / 3);
  const perigee = a * (1 - e) - RE;
  const apogee = a * (1 + e) - RE;
  const dot = 2 * halfDot;
  if (dot <= 0) return null;
  const shrink = ((2 / 3) * a * dot) / n; // km/day
  const h = (perigee + apogee) / 2;
  let days = (SCALE_KM / shrink) * (1 - Math.exp(-Math.max(0, h - END_KM) / SCALE_KM));
  days -= (now - epoch) / 864e5;
  return [round(perigee, 0), round(apogee, 0), Math.max(0, round(days, 1))];
}

export interface Falling {
  norad: number;
  name: string;
  cospar: string;
  perigee: number;
  apogee: number;
  days: number;
  onMap: boolean;
}

export function decaying(text: string, now: number, have: Set<number>): Falling[] {
  const out: Falling[] = [];
  for (const row of csvRows(text)) {
    // Microseconds are more than Date reads.
    const got = daysLeft(
      Number(row.MEAN_MOTION),
      Number(row.ECCENTRICITY),
      Number(row.MEAN_MOTION_DOT),
      utc(row.EPOCH.slice(0, 23)),
      now,
    );
    if (!got) continue;
    const norad = Number(row.NORAD_CAT_ID);
    out.push({
      norad,
      name: row.OBJECT_NAME.trim(),
      cospar: row.OBJECT_ID.trim(),
      perigee: got[0],
      apogee: got[1],
      days: got[2],
      onMap: have.has(norad),
    });
  }
  out.sort((x, y) => x.days - y.days || x.perigee - y.perigee);
  return out.slice(0, KEEP_DECAY);
}

/** The sorted list read only as far as it is needed, not the whole 20 MB. */
async function socratesStart(): Promise<string> {
  const response = await fetch(SOCRATES, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status} from ${SOCRATES}`);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  let column = -1;
  let checked = 0;
  for (;;) {
    const { done, value: chunk } = await reader.read();
    if (done) return text;
    text += chunk;
    const end = text.lastIndexOf("\n");
    if (end < 0) continue;
    if (column < 0) column = csvLines(text.slice(0, text.indexOf("\n")))[0].indexOf("TCA_RANGE");
    // The last whole line read: once it is past MAX_KM, the rest is not needed.
    const last = text.slice(text.lastIndexOf("\n", end - 1) + 1, end);
    if (end > checked && column >= 0 && Number(csvLines(last)[0]?.[column]) >= MAX_KM) {
      await reader.cancel();
      return text.slice(0, end + 1);
    }
    checked = end;
  }
}

export async function fetchEncounters(): Promise<void> {
  const now = Date.now();
  const objects = `${OUT}objects.json`;
  const have = new Set<number>(
    existsSync(objects)
      ? (JSON.parse(readFileSync(objects, "utf8")) as { norad: number[] }).norad
      : [],
  );
  const start = await socratesStart();
  ensureDir(RAW);
  writeFileSync(`${RAW}socrates.csv`, start);
  const found = approaches(csvRows(start), now, have);
  if (!found.encounters.length) throw new Error("SOCRATES gave no close approaches");
  const falling = await getText(DECAYING);
  writeFileSync(`${RAW}decaying.csv`, falling);
  const data = {
    fetched: `${new Date(now).toISOString().slice(0, 16)}Z`,
    ...found,
    falling: decaying(falling, now, have),
  };
  ensureDir(OUT);
  writeFileSync(`${OUT}encounters.json`, `${JSON.stringify(data)}\n`);
  const m = data.encounters[0];
  console.log(
    `  encounters.json: ${data.under1km} under 1 km (${data.under100m} under 100 m), nærmest ${m.a.name} – ${m.b.name} ${Math.round(m.km * 1000)} m; ${data.falling.length} som faller`,
  );
}

if (import.meta.main) await fetchEncounters();

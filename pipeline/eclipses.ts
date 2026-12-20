/* The coming eclipses of the Sun and the Moon, for level 1, from NASA's eclipse pages (Fred
   Espenak, GSFC). Static data: run by hand when the years run out, not in the daily job.

     node pipeline/eclipses.ts fetch | build

   Writes public/data/earth/eclipses.json: each solar eclipse with its type, time of greatest
   eclipse, the longest duration, where it is seen, and the path of the Moon's shadow (northern
   and southern limits and the central line every two minutes); each lunar eclipse with its
   type, time, how much of the Moon is in the Earth's shadow, and where it is seen.

   NASA gives greatest eclipse in dynamical time (TD); it is turned into UTC here with
   ΔT = 70 seconds (about right for 2027 to 2035). The path tables are in UTC already. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { OUT, RAW } from "./earth.ts";
import { ensureDir, round, writeJson } from "./shared/files.ts";
import { stripTags, unescapeHtml } from "./shared/html.ts";
import { getBytes } from "./shared/http.ts";

const BASE = "https://eclipse.gsfc.nasa.gov";
const DIR = `${RAW}eclipses/`;
const YEARS = [2026, 2035];
const DECADES = [2021, 2031];
const DELTA_T = 70; // seconds, TD − UT
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LUNAR: Record<string, string> = { Penumbral: "N", Partial: "P", Total: "T" };

const cellText = (html: string) => unescapeHtml(stripTags(html, " ")).trim();
const spaces = (text: string) => text.replace(/\s+/g, " ");

function tableRows(page: string): string[][] {
  const rows: string[][] = [];
  for (const [, tr] of page.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (cells.length) rows.push(cells);
  }
  return rows;
}

/** "2027 Aug 02" and TD "10:07:49" to UTC. NASA can write 60 seconds. */
function when(date: string, td: string): string {
  const [y, month, d] = date.split(" ");
  const [h, m, s] = td.split(":").map(Number);
  const ms = Date.UTC(Number(y), MONTHS.indexOf(month), Number(d), h, m, s - DELTA_T);
  return `${new Date(ms).toISOString().slice(0, 19)}Z`;
}

const isDateRow = (cells: readonly string[]) =>
  cells.length >= 7 && /^\s*\d{4} \w{3} \d\d/.test(cellText(cells[0]));

export interface SolarEclipse {
  date: string;
  time: string;
  type: string;
  magnitude: number;
  duration: string | null;
  seen: string;
  central: string | null;
  path: PathRow[];
}

/** The decade table of solar eclipses: date, TD of greatest eclipse, type, saros, magnitude,
    the longest duration (with a link to the path table), and where it is seen. The link is
    returned beside each eclipse. */
export function parseSolar(page: string): [SolarEclipse, string | null][] {
  return tableRows(page)
    .filter(isDateRow)
    .map((c) => {
      const date = cellText(c[0]);
      const path = /href="\.\.\/(SEpath\/[^"]+)"/.exec(c[5]);
      const seen = spaces(cellText(c[6]));
      const central = /\[(?:Total|Annular|Hybrid)\s*:\s*([^\]]+)\]/.exec(seen);
      return [
        {
          date,
          time: when(date, cellText(c[1])),
          type: cellText(c[2])[0],
          magnitude: Number(cellText(c[4])),
          duration: path ? cellText(c[5]) : null,
          seen: seen.replace(/\s*\[[^\]]*\]\s*/g, "").trim(),
          central: central ? central[1].trim() : null,
          path: [],
        },
        path ? `${BASE}/${path[1]}` : null,
      ];
    });
}

export interface LunarEclipse {
  date: string;
  time: string;
  type: string;
  magnitude: number;
  seen: string;
}

/** The decade table of lunar eclipses: date, TD of greatest eclipse, type, saros, umbral
    magnitude, the length of totality (or of the partial phase), and where it is seen. */
export function parseLunar(page: string): LunarEclipse[] {
  return tableRows(page)
    .filter(isDateRow)
    .map((c) => {
      const date = cellText(c[0]);
      return {
        date,
        time: when(date, cellText(c[1])),
        type: LUNAR[cellText(c[2]).split(/\s+/)[0]],
        magnitude: Number(cellText(c[4])),
        seen: spaces(cellText(c[6])),
      };
    });
}

function degrees(text: string): number | null {
  const m = /^(\d+) (\d+\.\d)([NSEW])$/.exec(text.trim());
  if (!m) return null;
  const v = Number(m[1]) + Number(m[2]) / 60;
  return round("SW".includes(m[3]) ? -v : v, 3);
}

export type PathRow = [
  utc: string,
  northLat: number | null,
  northLon: number | null,
  southLat: number | null,
  southLon: number | null,
  centralLat: number,
  centralLon: number,
  width: number | null,
  seconds: number | null,
];

/** The rows of a path table: [UTC "HH:MM", northern lat, lon, southern lat, lon, central lat,
    lon, path width km, central duration s]. A limit the shadow does not touch is null. */
export function parsePath(page: string): PathRow[] {
  const out: PathRow[] = [];
  for (const line of unescapeHtml(stripTags(page)).split(/\r?\n/)) {
    const m = /^ (\d\d:\d\d) {2}/.exec(line);
    if (!m) continue;
    // Fixed columns: each limit and the central line take 20 characters.
    const points = [0, 1, 2].flatMap((k) => {
      const parts = line
        .slice(8 + 20 * k, 8 + 20 * k + 19)
        .split(/\s+/)
        .filter(Boolean);
      return parts.length >= 4
        ? [degrees(parts.slice(0, 2).join(" ")), degrees(parts.slice(2, 4).join(" "))]
        : [null, null];
    });
    const rest = line.slice(68).split(/\s+/).filter(Boolean);
    const duration = rest.length ? /^(\d+)m(\d+\.\d)s$/.exec(rest[rest.length - 1]) : null;
    const width =
      rest.length >= 2 && /^\d+$/.test(rest[rest.length - 2])
        ? Number(rest[rest.length - 2])
        : null;
    if (points[4] === null) continue;
    out.push([
      m[1],
      ...(points as [number | null, number | null, number | null, number | null, number, number]),
      width,
      duration ? round(Number(duration[1]) * 60 + Number(duration[2]), 1) : null,
    ]);
  }
  return out;
}

// ---------- the raw pages ----------

const fileOf = (url: string) => `${DIR}${url.split("/").pop()}`;
const decadeUrls = (decade: number) => [
  `${BASE}/SEdecade/SEdecade${decade}.html`,
  `${BASE}/LEdecade/LEdecade${decade}.html`,
];
// NASA's pages are Latin-1.
const read = (url: string) => new TextDecoder("latin1").decode(readFileSync(fileOf(url)));
const inYears = (e: { date: string }) => {
  const year = Number(e.date.slice(0, 4));
  return year >= YEARS[0] && year <= YEARS[1];
};

async function download(url: string): Promise<void> {
  writeFileSync(fileOf(url), await getBytes(url));
  console.log(`  ${url.split("/").pop()}`);
}

export async function fetchRaw(): Promise<void> {
  ensureDir(DIR);
  for (const decade of DECADES) for (const url of decadeUrls(decade)) await download(url);
  // The path tables of the eclipses in our years.
  for (const decade of DECADES)
    for (const [e, url] of parseSolar(read(decadeUrls(decade)[0])))
      if (url && inYears(e)) await download(url);
}

export function build(): void {
  const solar: SolarEclipse[] = [];
  const lunar: LunarEclipse[] = [];
  for (const decade of DECADES) {
    const [se, le] = decadeUrls(decade);
    for (const [e, url] of parseSolar(read(se)))
      if (inYears(e)) {
        if (url && !existsSync(fileOf(url))) throw new Error(`No path table ${url}: fetch first`);
        e.path = url ? parsePath(read(url)) : [];
        solar.push(e);
      }
    lunar.push(...parseLunar(read(le)).filter(inYears));
  }
  ensureDir(OUT);
  writeJson(`${OUT}eclipses.json`, {
    source: "NASA Eclipse Web Site, Fred Espenak (GSFC)",
    deltaT: DELTA_T,
    solar,
    lunar,
  });
  console.log(`${solar.length} solar eclipses, ${lunar.length} lunar eclipses`);
}

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw();
  else if (command === "build") build();
  else {
    console.error("Usage: node pipeline/eclipses.ts fetch | build");
    process.exitCode = 1;
  }
}

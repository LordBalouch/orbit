/* Level 1, the Earth: the satellites, the debris, the catalogue's history and the coastlines.

     node pipeline/earth.ts fetch [celestrak wikidata launches lines active]
     node pipeline/earth.ts build
     node pipeline/earth.ts check https://…/data/earth/meta.json

   Sources, all open:
   - CelesTrak: orbital elements (TLE) for every active satellite, and for the debris of three
     events, fetched by launch designator; the full satellite catalogue (SATCAT) and the lists
     of owner and launch-site codes.
   - Wikidata: which catalogue numbers have an item, with operator, image and Wikipedia titles.
   - The Space Devs (Launch Library 2): the next launches.
   - Natural Earth: coastlines, the borders between countries and the outline of Norway
     (public domain).

   CelesTrak asks that the same data is not downloaded more often than it changes (about every
   two hours), so this runs twice a day in the "Ferske data" workflow, or by hand, never in a
   loop. Everything the page shows as a number is computed here or in the browser from these
   files; nothing is typed in by hand. */

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { csvRows, type CsvRow } from "./shared/csv.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { stripTags, unescapeHtml } from "./shared/html.ts";
import { HttpError, USER_AGENT, getBytes } from "./shared/http.ts";
import { DATA_DIR, RAW_DIR } from "./shared/paths.ts";

export const RAW = `${RAW_DIR}earth/`;
export const OUT = `${DATA_DIR}earth/`;
const EARTH_RADIUS = 6378.137; // km, WGS-72 as used by SGP4
const MU = 398600.8; // km^3/s^2, WGS-72
const CELESTRAK = "https://celestrak.org";
export const NATURAL_EARTH =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";

/** Debris events: the launch designators the pieces came from. The page has their story. */
export const EVENTS: Record<string, { date: string; from: string[] }> = {
  fengyun: { date: "2007-01-11", from: ["1999-025"] }, // Chinese anti-satellite test
  collision: { date: "2009-02-10", from: ["1993-036", "1997-051"] }, // Iridium 33 and Kosmos 2251
  kosmos1408: { date: "2021-11-15", from: ["1982-092"] }, // Russian anti-satellite test
};
const EVENT_OF = new Map(
  Object.entries(EVENTS).flatMap(([key, e]) => e.from.map((intdes) => [intdes, key] as const)),
);

/** Constellations by name. Order matters: the first rule that matches wins. */
export const FAMILIES: readonly [string, RegExp][] = [
  ["Starlink", /^STARLINK/],
  ["OneWeb", /^ONEWEB/],
  ["Kuiper", /^KUIPER/],
  ["Qianfan", /^QIANFAN/],
  ["Guowang", /^HULIANWANG/],
  ["Iridium", /^IRIDIUM/],
  ["Globalstar", /^GLOBALSTAR/],
  ["Orbcomm", /^ORBCOMM/],
  ["GPS", /^NAVSTAR|^GPS\b/],
  ["GLONASS", /GLONASS/],
  ["Galileo", /GALILEO/],
  ["BeiDou", /^BEIDOU/],
  ["NavIC", /^IRNSS|NAVIC/],
  ["QZSS", /^QZS/],
  ["Planet", /^FLOCK|^SKYSAT|^PELICAN|^TANAGER/],
  ["Spire", /^LEMUR/],
  ["Yaogan", /^YAOGAN/],
  ["Space stations", /^ISS \(|^CSS \(|^TIANHE|^TIANGONG/],
];
/** The four colours on the globe: Starlink, other broadband swarms, navigation, the rest. */
const GROUP_OF: Record<string, number> = {
  Starlink: 0,
  OneWeb: 1,
  Kuiper: 1,
  Qianfan: 1,
  Guowang: 1,
  GPS: 2,
  GLONASS: 2,
  Galileo: 2,
  BeiDou: 2,
  NavIC: 2,
  QZSS: 2,
};
const OTHER_GROUP = 3;

/** Short English names for the owners most objects belong to; the rest keep CelesTrak's. The
    page has the same codes in Norwegian. */
const OWNER_EN: Record<string, string> = {
  US: "USA",
  PRC: "China",
  CIS: "Soviet Union / Russia",
  UK: "United Kingdom",
  FR: "France",
  JPN: "Japan",
  IND: "India",
  ESA: "European Space Agency (ESA)",
  NOR: "Norway",
  GER: "Germany",
  IT: "Italy",
  CA: "Canada",
  SPN: "Spain",
  ISS: "International Space Station",
  SKOR: "South Korea",
  ISRA: "Israel",
  AUS: "Australia",
  SWED: "Sweden",
  FIN: "Finland",
  DEN: "Denmark",
  NETH: "Netherlands",
  BRAZ: "Brazil",
  ARGN: "Argentina",
  TURK: "Turkey",
  UAE: "United Arab Emirates",
  SAUD: "Saudi Arabia",
  SWTZ: "Switzerland",
  LUXE: "Luxembourg",
  LTU: "Lithuania",
  TBD: "Not yet decided",
  ROC: "Taiwan",
  GREC: "Greece",
  ITSO: "Intelsat",
  EUTE: "Eutelsat",
  O3B: "O3b (SES)",
  POL: "Poland",
  MEX: "Mexico",
  INDO: "Indonesia",
};

const WIKIDATA_QUERY = `
SELECT ?item ?norad ?label_nb ?label_en ?operatorLabel ?image ?nowiki ?enwiki WHERE {
  ?item wdt:P377 ?norad .
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item wdt:P137 ?operator .
             ?operator rdfs:label ?operatorLabel FILTER(LANG(?operatorLabel) = "en") }
  OPTIONAL { ?item wdt:P18 ?image }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
`;

// ---------- fetch ----------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function save(name: string, data: Uint8Array | string): void {
  writeFileSync(`${RAW}${name}`, data);
  const size = typeof data === "string" ? Buffer.byteLength(data) : data.length;
  console.log(`  ${name}: ${(size / 1e6).toFixed(1)} MB`);
}

async function tle(query: string): Promise<Uint8Array> {
  const data = await getBytes(`${CELESTRAK}/NORAD/elements/gp.php?${query}&FORMAT=tle`);
  // CelesTrak answers an empty or refused request with a short text, not an error code.
  const text = new TextDecoder().decode(data);
  if (!text.trimStart().startsWith("1 ") && text.split("\n").length - 1 < 3)
    throw new Error(`CelesTrak gave no elements for ${query}: ${text.slice(0, 120)}`);
  return data;
}

/** CelesTrak refuses (403) the same data again before it has changed: keep the copy we have. */
async function polite(name: string, fetchIt: () => Promise<Uint8Array>): Promise<void> {
  try {
    save(name, await fetchIt());
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 403) throw error;
    const have = existsSync(`${RAW}${name}`)
      ? "keeping the copy from before"
      : "no copy yet, try later";
    console.log(`  ${name}: refused, not updated since the last download (${have})`);
  }
  await sleep(3000);
}

const active = () => polite("active.tle", () => tle("GROUP=active"));

const STEPS: Record<string, () => Promise<void>> = {
  async celestrak() {
    await active();
    for (const intdes of EVENT_OF.keys())
      await polite(`debris-${intdes}.tle`, () => tle(`INTDES=${intdes}`));
    for (const [name, path] of [
      ["satcat.csv", "/pub/satcat.csv"],
      ["sources.html", "/satcat/sources.php"],
      ["launchsites.html", "/satcat/launchsites.php"],
    ])
      await polite(name, () => getBytes(CELESTRAK + path));
  },
  async wikidata() {
    const query = new URLSearchParams({ query: WIKIDATA_QUERY, format: "json" });
    save(
      "wikidata.json",
      await getBytes(`https://query.wikidata.org/sparql?${query}`, { timeoutSeconds: 300 }),
    );
  },
  async launches() {
    save(
      "launches.json",
      await getBytes("https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=12"),
    );
  },
  async lines() {
    save("coastline.geojson", await getBytes(`${NATURAL_EARTH}ne_50m_coastline.geojson`));
    save(
      "borders.geojson",
      await getBytes(`${NATURAL_EARTH}ne_50m_admin_0_boundary_lines_land.geojson`),
    );
    const countries = JSON.parse(
      new TextDecoder().decode(await getBytes(`${NATURAL_EARTH}ne_50m_admin_0_countries.geojson`)),
    ) as { features: Feature[] };
    const norway = countries.features.filter((f) => f.properties?.ADMIN === "Norway");
    save("norway.geojson", JSON.stringify({ type: "FeatureCollection", features: norway }));
  },
};
/** Only the active satellites, for refreshing positions without the rest. */
const EXTRA: Record<string, () => Promise<void>> = { active };

export async function fetchRaw(steps: readonly string[]): Promise<void> {
  ensureDir(RAW);
  for (const name of steps.length ? steps : Object.keys(STEPS)) {
    const step = STEPS[name] ?? EXTRA[name];
    if (!step) throw new Error(`Unknown step ${name}`);
    console.log(name);
    await step();
  }
}

// ---------- reading ----------

export type Tle = [name: string, line1: string, line2: string];

/** Name, line 1, line 2 for each object in a three-line TLE file. */
export function readTle(text: string): Tle[] {
  const rows = text
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .map((x) => x.trimEnd());
  const out: Tle[] = [];
  for (let i = 0; i + 2 < rows.length; i += 3) {
    const [name, l1, l2] = rows.slice(i, i + 3);
    if (!(l1.startsWith("1 ") && l2.startsWith("2 ")))
      throw new Error(`Not a TLE at line ${i}: ${name}`);
    out.push([name.trim(), l1, l2]);
  }
  return out;
}

export interface Elements {
  inclination: number;
  eccentricity: number;
  period: number;
  height: number;
  perigee: number;
  apogee: number;
  epoch: number;
}

/** Orbit facts from the two element lines (fixed columns, see the TLE format). */
export function elements(l1: string, l2: string): Elements {
  const inclination = Number(l2.slice(8, 16));
  const eccentricity = Number(`0.${l2.slice(26, 33).trim()}`);
  const revs = Number(l2.slice(52, 63)); // revolutions per day
  const n = (revs * 2 * Math.PI) / 86400;
  const a = (MU / n ** 2) ** (1 / 3);
  const year = Number(l1.slice(18, 20));
  const epoch =
    Date.UTC(year < 57 ? 2000 + year : 1900 + year, 0, 1) / 1000 +
    (Number(l1.slice(20, 32)) - 1) * 86400;
  return {
    inclination: round(inclination, 2),
    eccentricity,
    period: round(1440 / revs, 2),
    height: round(a - EARTH_RADIUS, 0),
    perigee: round(a * (1 - eccentricity) - EARTH_RADIUS, 0),
    apogee: round(a * (1 + eccentricity) - EARTH_RADIUS, 0),
    epoch: round(epoch, 0),
  };
}

/** LEO below 2 000 km, GEO near a sidereal day and round, HEO very elongated, MEO between. */
export function orbitClass(e: Elements): string {
  if (e.eccentricity > 0.25) return "HEO";
  if (e.apogee < 2000) return "LEO";
  if (Math.abs(e.period - 1436.1) < 30 && e.eccentricity < 0.05) return "GEO";
  return "MEO";
}

export const family = (name: string): string =>
  FAMILIES.find(([, pattern]) => pattern.test(name))?.[0] ?? "";

export function readSatcat(text: string): Map<number, CsvRow> {
  return new Map(csvRows(text).map((r) => [Number(r.NORAD_CAT_ID), r]));
}

/** Code -> name from CelesTrak's owner or launch-site table. */
export function readCodes(page: string): Record<string, string> {
  const out: Record<string, string> = {};
  const rows = page.matchAll(
    /<td>(?:<a [^>]*>)?\s*([A-Z0-9/]+)\s*(?:<\/a>)?\s*<\/td>\s*<td>([\s\S]*?)<\/td>/g,
  );
  for (const [, code, cell] of rows) {
    const name = unescapeHtml(stripTags(cell.replace(/<br>[\s\S]*/, ""))).trim();
    if (name) out[code] = name;
  }
  return out;
}

type Binding = Record<string, { value: string } | undefined>;

export interface WikiRow {
  wikidata: string;
  nameNo?: string;
  nameEn?: string;
  image?: string;
  wikiNo?: string;
  wikiEn?: string;
  operator?: string;
}

/** What follows the last `mark`, or all of it (as Python's rsplit). */
const afterLast = (text: string, mark: string) => {
  const at = text.lastIndexOf(mark);
  return at < 0 ? text : text.slice(at + mark.length);
};
const qNumber = (r: Binding) => Number(afterLast(r.item!.value, "/Q"));
const noradOf = (r: Binding) => {
  const text = r.norad?.value ?? "";
  return /^\s*[+-]?\d+\s*$/.test(text) ? Number(text) : null;
};

/** NORAD number -> the facts we show, merged when an item has several operators or images.

    A few numbers belong to more than one item (the ISS and its first module Zarya both carry
    25544). The facts then come from one item only, never a mix: the one with the lowest Q
    number, which is usually the main article. */
export function readWikidata(rows: readonly Binding[]): Map<number, WikiRow> {
  const chosen = new Map<number, number>();
  for (const r of rows) {
    const norad = noradOf(r);
    if (norad !== null) chosen.set(norad, Math.min(chosen.get(norad) ?? qNumber(r), qNumber(r)));
  }
  const out = new Map<number, WikiRow>();
  const operators = new Map<number, string[]>();
  for (const r of rows) {
    const norad = noradOf(r);
    if (norad === null || qNumber(r) !== chosen.get(norad)) continue;
    const v = (key: string) => r[key]?.value;
    let e = out.get(norad);
    if (!e) {
      e = { wikidata: v("item")!.split("/").pop()! };
      out.set(norad, e);
      operators.set(norad, []);
    }
    const fields: [keyof WikiRow, string, boolean][] = [
      ["nameNo", "label_nb", false],
      ["nameEn", "label_en", false],
      ["image", "image", false],
      ["wikiNo", "nowiki", true],
      ["wikiEn", "enwiki", true],
    ];
    for (const [key, source, title] of fields) {
      const value = v(source);
      if (value && !(key in e)) e[key] = title ? afterLast(value, "/wiki/") : value;
    }
    const op = v("operatorLabel");
    const ops = operators.get(norad)!;
    if (op && !ops.includes(op)) ops.push(op);
  }
  for (const [norad, e] of out) {
    const op = operators.get(norad)!.slice(0, 2).join(", ");
    if (op) e.operator = op;
  }
  return out;
}

// ---------- the catalogue through time ----------

/* The catalogue's orbit types for anything that has been in orbit round the Earth: still in
   orbit (ORB), docked (DOC), fallen down (IMP, for "impact") and landed (LAN). Leaving out IMP
   and LAN would leave out everything that has since come down, and the past would look
   emptier. */
const WAS_IN_ORBIT = new Set(["ORB", "DOC", "IMP", "LAN"]);
/** The catalogue's object types, and their names in the files. */
export const TYPES: Record<string, string> = {
  PAY: "payloads",
  "R/B": "rocketBodies",
  DEB: "debris",
  UNK: "unknown",
};
const TYPE_CODES = Object.keys(TYPES);
const inEarthOrbit = (r: CsvRow) =>
  r.ORBIT_CENTER === "EA" && Boolean(r.LAUNCH_DATE) && WAS_IN_ORBIT.has(r.ORBIT_TYPE);

export interface History {
  years: number[];
  inOrbit: Record<string, number[]>;
  launched: number[];
}

/** Objects in Earth orbit at the end of each year, by type, from the whole catalogue (also
    objects that have since fallen down); and payloads launched per year. */
export function history(satcat: Map<number, CsvRow>, lastYear: number): History {
  const years = Array.from({ length: lastYear - 1957 + 1 }, (_, k) => 1957 + k);
  const inOrbit = Object.fromEntries(
    Object.values(TYPES).map((t) => [t, years.map(() => 0)] as const),
  );
  const launched = years.map(() => 0);
  for (const r of satcat.values()) {
    if (!inEarthOrbit(r)) continue;
    const start = Number(r.LAUNCH_DATE.slice(0, 4));
    const end = r.DECAY_DATE ? Number(r.DECAY_DATE.slice(0, 4)) : null;
    const counts = inOrbit[TYPES[r.OBJECT_TYPE] ?? TYPES.UNK];
    // In orbit at the end of year y: launched by then, not fallen down within it.
    years.forEach((y, i) => {
      if (start <= y && (end === null || end > y)) counts[i]++;
    });
    if (r.OBJECT_TYPE === "PAY" && start >= 1957 && start <= lastYear) launched[start - 1957]++;
  }
  return { years, inOrbit, launched };
}

const TIME_START = "1957-01-01";
const dayOf = (iso: string) =>
  (Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${TIME_START}T00:00:00Z`)) / 864e5;
const STILL_UP = 65535;

export interface TimeMachineMeta {
  n: number;
  start: string;
  types: string[];
  withoutOrbit: number;
  columns: string[];
}

/** A catalogue number, NaN when the field is empty. */
const numberOrNaN = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

/** Everything that has been in orbit round the Earth, for the time machine on level 1: when it
    went up and came down (days from 1957), its inclination, apogee and perigee, and its type.

    Columns, little-endian: launch and decay (uint16 days; 65535 = still up), inclination
    (uint16, hundredths of a degree), apogee and perigee (uint16, units of 10 km), then type
    (uint8, index in `types`). The orbit is the last one the catalogue has: for anything that
    has come down, its final orbit, which may be lower than where it spent most of its time. */

export function timeMachine(satcat: Map<number, CsvRow>): [Uint8Array, TimeMachineMeta] {
  const rows: number[][] = [];
  let missing = 0;
  for (const [, r] of [...satcat].sort((a, b) => a[0] - b[0])) {
    if (!inEarthOrbit(r)) continue;
    const inc = numberOrNaN(r.INCLINATION);
    let apo = numberOrNaN(r.APOGEE);
    let peri = numberOrNaN(r.PERIGEE);
    if ([inc, apo, peri].some(Number.isNaN)) {
      missing++;
      continue;
    }
    const up = dayOf(r.LAUNCH_DATE);
    const down = r.DECAY_DATE ? dayOf(r.DECAY_DATE) : STILL_UP;
    peri = Math.max(peri, 100); // a few catalogue orbits dip below the ground
    apo = Math.max(apo, peri);
    const type = TYPE_CODES.indexOf(r.OBJECT_TYPE);
    rows.push([
      up,
      Math.min(down, STILL_UP),
      round(inc * 100, 0),
      Math.min(STILL_UP, round(apo / 10, 0)),
      Math.min(STILL_UP, round(peri / 10, 0)),
      type >= 0 ? type : 3,
    ]);
  }
  const n = rows.length;
  const data = new Uint8Array(n * 11);
  const view = new DataView(data.buffer);
  for (let k = 0; k < 5; k++)
    rows.forEach((row, i) => view.setUint16((k * n + i) * 2, row[k], true));
  rows.forEach((row, i) => view.setUint8(10 * n + i, row[5]));
  return [
    data,
    {
      n,
      start: TIME_START,
      types: TYPE_CODES.map((t) => TYPES[t]),
      withoutOrbit: missing,
      columns: ["up", "down", "inclination", "apogee", "perigee", "type"],
    },
  ];
}

// ---------- lines on the globe ----------

interface Feature {
  properties?: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown };
}

const partsOf = (geometry: Feature["geometry"]): number[][][] => {
  const c = geometry.coordinates;
  switch (geometry.type) {
    case "LineString":
      return [c as number[][]];
    case "MultiLineString":
    case "Polygon":
      return c as number[][][];
    case "MultiPolygon":
      return (c as number[][][][]).flat();
    default:
      throw new Error(`Unknown geometry ${geometry.type}`);
  }
};

/** Polylines as flat [lon, lat, lon, lat, …], dropping points closer than `step` degrees. */
export function lines(features: readonly Feature[], step = 0.04): number[][] {
  const out: number[][] = [];
  for (const f of features)
    for (const part of partsOf(f.geometry)) {
      const flat: number[] = [];
      let last: number[] | null = null;
      for (const [lon, lat] of part) {
        if (last && Math.abs(lon - last[0]) < step && Math.abs(lat - last[1]) < step) continue;
        flat.push(round(lon, 2), round(lat, 2));
        last = [lon, lat];
      }
      if (flat.length >= 4) out.push(flat);
    }
  return out;
}

// ---------- launches ----------

export interface LaunchRow {
  name?: string;
  net?: string;
  url?: string;
  image?: string | null;
  status?: { abbrev?: string } | null;
  rocket?: { configuration?: { full_name?: string } | null } | null;
  launch_service_provider?: { name?: string } | null;
  pad?: {
    name?: string;
    latitude?: string | null;
    longitude?: string | null;
    location?: { name?: string } | null;
  } | null;
  mission?: { name?: string; description?: string | null; orbit?: { name?: string } | null } | null;
}

export interface Launch {
  name: string | null;
  time: string | null;
  status: string | null;
  rocket: string | null;
  provider: string | null;
  pad: string | null;
  area: string | null;
  lat: number | null;
  lon: number | null;
  mission: string | null;
  orbit: string | null;
  about: string;
  image: string | null;
  url: string | null;
}

/** The next launches, in the page's own shape (the page reads the live list the same way). */
export function launches(data: { results?: LaunchRow[] }, keep = 12): Launch[] {
  return (data.results ?? []).slice(0, keep).map((r) => {
    const pad = r.pad ?? {};
    const mission = r.mission ?? {};
    return {
      name: r.name ?? null,
      time: r.net ?? null,
      status: r.status?.abbrev ?? null,
      rocket: r.rocket?.configuration?.full_name ?? null,
      provider: r.launch_service_provider?.name ?? null,
      pad: pad.name ?? null,
      area: pad.location?.name ?? null,
      lat: pad.latitude ? Number(pad.latitude) : null,
      lon: pad.longitude ? Number(pad.longitude) : null,
      mission: mission.name ?? null,
      orbit: mission.orbit?.name ?? null,
      about: (mission.description ?? "").slice(0, 400),
      image: r.image ?? null,
      url: r.url ?? null,
    };
  });
}

// ---------- the objects ----------

export type TleRow = [...Tle, event: string];

export interface Objects {
  name: string[];
  norad: number[];
  cospar: string[];
  l1: string[];
  l2: string[];
  type: string[];
  owner: string[];
  launch: string[];
  site: string[];
  rcs: (number | null)[];
  family: string[];
  group: number[];
  event: string[];
  class: string[];
  height: number[];
  perigee: number[];
  apogee: number[];
  inclination: number[];
  period: number[];
  epoch: number[];
  wiki: number[];
}

/** Columns for every object: one list per field, the same index in each. */
export function objects(
  tles: readonly TleRow[],
  satcat: Map<number, CsvRow>,
  wiki: Map<number, WikiRow>,
): [Objects, WikiRow[]] {
  const cols: Objects = {
    name: [],
    norad: [],
    cospar: [],
    l1: [],
    l2: [],
    type: [],
    owner: [],
    launch: [],
    site: [],
    rcs: [],
    family: [],
    group: [],
    event: [],
    class: [],
    height: [],
    perigee: [],
    apogee: [],
    inclination: [],
    period: [],
    epoch: [],
    wiki: [],
  };
  const wikiRows: WikiRow[] = [];
  const wikiIndex = new Map<number, number>();
  for (const [name, l1, l2, event] of tles) {
    const norad = Number(l1.slice(2, 7));
    const cat = satcat.get(norad);
    const e = elements(l1, l2);
    const fam = family(name);
    const facts = wiki.get(norad);
    if (facts && !wikiIndex.has(norad)) {
      wikiIndex.set(norad, wikiRows.length);
      wikiRows.push(facts);
    }
    cols.name.push(name);
    cols.norad.push(norad);
    cols.cospar.push(cat?.OBJECT_ID ?? "");
    cols.l1.push(l1);
    cols.l2.push(l2);
    cols.type.push(cat?.OBJECT_TYPE || (name.includes(" DEB") ? "DEB" : "UNK"));
    cols.owner.push(cat?.OWNER ?? "");
    cols.launch.push(cat?.LAUNCH_DATE ?? "");
    cols.site.push(cat?.LAUNCH_SITE ?? "");
    cols.rcs.push(cat?.RCS ? Number(cat.RCS) : null);
    cols.family.push(fam);
    cols.group.push(event ? -1 : (GROUP_OF[fam] ?? OTHER_GROUP));
    cols.event.push(event);
    cols.class.push(orbitClass(e));
    cols.height.push(e.height);
    cols.perigee.push(e.perigee);
    cols.apogee.push(e.apogee);
    cols.inclination.push(e.inclination);
    cols.period.push(e.period);
    cols.epoch.push(e.epoch);
    cols.wiki.push(wikiIndex.get(norad) ?? -1);
  }
  return [cols, wikiRows];
}

export interface EventCounts {
  date: string;
  inCatalogue: number;
  inOrbit: number;
  shown: number;
}

export interface EarthMeta {
  fetched: string;
  count: number;
  active: number;
  families: string[];
  events: Record<string, EventCounts>;
  owners: Record<string, string>;
  sites: Record<string, string>;
  wiki: WikiRow[];
}

const readText = (name: string) => readFileSync(`${RAW}${name}`, "utf8");
const readJson = <T>(name: string) => JSON.parse(readText(name)) as T;
const pick = (all: Record<string, string>, keys: Set<string>) =>
  Object.fromEntries(Object.entries(all).filter(([k]) => keys.has(k)));
const isoMinutes = (ms: number) => `${new Date(ms).toISOString().slice(0, 16)}+00:00`;

/** How many of each value, most first. */
const count = (values: readonly (string | number)[]) =>
  [...values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<string | number, number>())]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");

export function build(): void {
  ensureDir(OUT);
  const satcat = readSatcat(readText("satcat.csv"));
  const wiki = readWikidata(
    readJson<{ results: { bindings: Binding[] } }>("wikidata.json").results.bindings,
  );
  const seen = new Set<number>();
  const tles: TleRow[] = [];
  for (const [name, l1, l2] of readTle(readText("active.tle"))) {
    seen.add(Number(l1.slice(2, 7)));
    tles.push([name, l1, l2, ""]);
  }
  for (const [intdes, event] of EVENT_OF)
    for (const [name, l1, l2] of readTle(readText(`debris-${intdes}.tle`))) {
      const norad = Number(l1.slice(2, 7));
      if (seen.has(norad)) continue;
      seen.add(norad);
      tles.push([name, l1, l2, event]);
    }
  const [cols, wikiRows] = objects(tles, satcat, wiki);

  const usedOwners = new Set(cols.owner);
  const owners = { ...readCodes(readText("sources.html")), ...OWNER_EN };
  const sites = readCodes(readText("launchsites.html"));
  const events = Object.fromEntries(
    Object.entries(EVENTS).map(([key, e]) => {
      const rows = [...satcat.values()].filter((r) =>
        e.from.some((p) => r.OBJECT_ID.startsWith(p)),
      );
      return [
        key,
        {
          date: e.date,
          inCatalogue: rows.length,
          inOrbit: rows.filter((r) => !r.DECAY_DATE).length,
          shown: cols.event.filter((h) => h === key).length,
        },
      ];
    }),
  );
  const meta: EarthMeta = {
    fetched: isoMinutes(statSync(`${RAW}active.tle`).mtimeMs),
    count: cols.norad.length,
    active: cols.event.filter((h) => !h).length,
    families: FAMILIES.map(([f]) => f),
    events,
    owners: pick(owners, usedOwners),
    sites: pick(sites, new Set(cols.site)),
    wiki: wikiRows,
  };
  const lineFile = (name: string) => readJson<{ features: Feature[] }>(name).features;
  const globe: Record<string, number[][]> = {
    coast: lines(lineFile("coastline.geojson")),
    norway: lines(lineFile("norway.geojson"), 0.02),
  };
  if (existsSync(`${RAW}borders.geojson`)) globe.borders = lines(lineFile("borders.geojson"), 0.05);
  const [machine, machineMeta] = timeMachine(satcat);
  writeJson(`${OUT}objects.json`, cols);
  writeJson(`${OUT}meta.json`, meta);
  writeJson(`${OUT}history.json`, history(satcat, new Date().getUTCFullYear()));
  // The page fetches the launches itself; this copy is only for when that fails, so a missing
  // download (the API has a quota) leaves it empty instead of stopping the build.
  writeJson(
    `${OUT}launches.json`,
    existsSync(`${RAW}launches.json`) ? launches(readJson("launches.json")) : [],
  );
  writeJson(`${OUT}lines.json`, globe);
  writeJson(`${OUT}time-machine.json`, machineMeta);
  writeFileSync(`${OUT}time-machine.bin`, machine);
  console.log(
    `${meta.count} objects (${meta.active} active), ${wikiRows.length} with Wikidata; ${sizesIn(OUT)}`,
  );
  console.log(`  groups: ${count(cols.group)}`);
  console.log(`  classes: ${count(cols.class)}`);
}

// ---------- check ----------

/* A download can succeed and still be incomplete (a short answer, an empty group). Publishing
   that would make most of the satellites vanish from the globe, so the new build has to hold
   at least nine tenths of what is live now, and never less than a fixed floor. */
const FLOOR = 5000; // active satellites; there have been more than this since 2022
const SHARE = 0.9;

type Comparable = Pick<EarthMeta, "active" | "count" | "events" | "wiki">;

/** The live meta in the shape of ours: the files before 2026-12 had Norwegian keys. */
export function comparable(live: Record<string, unknown>): Comparable {
  if ("active" in live) return live as unknown as Comparable;
  const old = live as {
    aktive: number;
    antall: number;
    wiki?: unknown[];
    hendelser?: Record<string, { vist: number }>;
  };
  const events = Object.fromEntries(
    Object.entries(old.hendelser ?? {}).map(([k, e]) => [
      k === "kollisjon" ? "collision" : k,
      { date: "", inCatalogue: 0, inOrbit: 0, shown: e.vist },
    ]),
  );
  return { active: old.aktive, count: old.antall, events, wiki: (old.wiki ?? []) as WikiRow[] };
}

export function problems(fresh: Comparable, live: Comparable | null): string[] {
  const out: string[] = [];
  if (fresh.active < FLOOR) out.push(`bare ${fresh.active} aktive satellitter (minst ${FLOOR})`);
  if (!live) return out;
  for (const [key, what] of [
    ["active", "aktive satellitter"],
    ["count", "objekter i alt"],
  ] as const)
    if (fresh[key] < SHARE * live[key])
      out.push(`${fresh[key]} ${what}, mot ${live[key]} i dataene som er ute nå`);
  for (const [k, e] of Object.entries(fresh.events)) {
    const before = live.events[k]?.shown ?? 0;
    if (e.shown < SHARE * before) out.push(`${e.shown} ruskbiter fra ${k}, mot ${before} nå`);
  }
  if (!fresh.wiki.length && live.wiki.length) out.push("ingen Wikidata-oppføringer");
  return out;
}

/** Exit code 1 with the reasons when the fresh build looks incomplete, so the workflow keeps
    the live data instead. */
export async function check(liveUrl?: string): Promise<number> {
  const fresh = JSON.parse(readFileSync(`${OUT}meta.json`, "utf8")) as EarthMeta;
  let live: Comparable | null = null;
  if (liveUrl)
    try {
      const response = await fetch(liveUrl, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) throw new HttpError(response.status, liveUrl);
      live = comparable((await response.json()) as Record<string, unknown>);
    } catch (error) {
      console.log(
        `Fikk ikke lest dataene som er ute nå (${(error as Error).message}); sjekker bare minstekravet.`,
      );
    }
  const found = problems(fresh, live);
  for (const p of found) console.log(`Stopper: ${p}`);
  if (!found.length)
    console.log(
      `Ser komplett ut: ${fresh.count} objekter, ${fresh.active} aktive, hentet ${fresh.fetched}.`,
    );
  return found.length ? 1 : 0;
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") build();
  else if (command === "check") process.exitCode = await check(rest[0]);
  else {
    console.error(
      "Usage: node pipeline/earth.ts fetch [celestrak wikidata launches lines active] | build | check [live meta URL]",
    );
    process.exitCode = 1;
  }
}

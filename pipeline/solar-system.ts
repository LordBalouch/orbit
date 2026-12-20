/* The solar system (level 2): download the sources and build the files the page reads.

    node pipeline/solar-system.ts fetch [planets small craft wikidata moons near]   # to data/raw/solar-system/
    node pipeline/solar-system.ts build     # to public/data/solar-system/
    node pipeline/solar-system.ts near      # only the near-Earth lists, fresh (the daily job)

Sources, all open:
- JPL, "Approximate Positions of the Planets" (Standish): Keplerian elements and their rates for
  the planets, valid 1800-2050. The page computes the planets from these.
- JPL Small-Body Database: orbital elements and sizes for a selection of asteroids, comets and
  objects beyond Neptune (see SELECTION).
- JPL Horizons: the actual trajectories of 16 spacecraft, from launch to the end of their data,
  and the orbits of the large moons.
- Wikidata: mass, radius and Wikipedia titles for the Sun and planets; launch date, operator
  and Wikipedia titles for the spacecraft.
- NASA's Sentry risk list and JPL's close approaches (the near-Earth lists).

The level 2 data changes slowly (elements of small bodies, finished trajectories), so it is
built by hand now and then, and committed; the daily job refreshes only the near-Earth lists. */

import { readFileSync, statSync, writeFileSync } from "node:fs";

import type {
  Approach,
  BodyFacts,
  ListItem,
  Moon,
  NearEarth,
  NearObject,
  Planet,
  SmallBodies,
  SolarMeta,
  Spacecraft,
} from "../src/scripts/solar-system/data.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { getBytes, getText } from "./shared/http.ts";
import { DATA_DIR, RAW_DIR } from "./shared/paths.ts";

export const RAW = `${RAW_DIR}solar-system/`;
export const OUT = `${DATA_DIR}solar-system/`;
export const J2000 = 2451545.0;

const SBDB = "https://ssd-api.jpl.nasa.gov/sbdb_query.api";
const SBDB_ONE = "https://ssd-api.jpl.nasa.gov/sbdb.api";
const HORIZONS = "https://ssd.jpl.nasa.gov/api/horizons.api";
const SENTRY = "https://ssd-api.jpl.nasa.gov/sentry.api";
const CAD = "https://ssd-api.jpl.nasa.gov/cad.api";
const FIELDS =
  "spkid,full_name,pdes,name,prefix,kind,class,neo,pha,a,e,i,om,w,ma,tp,epoch,H,diameter,albedo";
// What is drawn: the brighter (larger) asteroids, the near-Earth objects down to a few hundred
// metres, everything known beyond Neptune and among the centaurs, and the numbered comets.
const SELECTION: Record<string, Record<string, string>> = {
  large: { "sb-kind": "a", "sb-cdata": '{"AND":["H|LT|14"]}' },
  "near-earth": { "sb-group": "neo", "sb-cdata": '{"AND":["H|LT|20"]}' },
  kuiper: { "sb-class": "TNO" },
  centaurs: { "sb-class": "CEN" },
  comets: { "sb-kind": "c", "sb-ns": "n" },
};
/** The groups the page colours by: near Earth, main belt, Jupiter trojans, centaurs, Kuiper
    belt, comets, other. Their names are on the page. */
export const GROUP_COUNT = 7;
const COMETS = 5;
const OTHER = 6;
const GROUP_OF_CLASS: Record<string, number> = {
  APO: 0, ATE: 0, AMO: 0, IEO: 0,
  MBA: 1, IMB: 1, OMB: 1,
  TJN: 2, CEN: 3, TNO: 4,
}; // prettier-ignore
/** The five dwarf planets the IAU recognises, by SPK-ID. */
export const DWARFS: Record<number, string> = {
  20000001: "Ceres",
  20134340: "Pluto",
  20136199: "Eris",
  20136108: "Haumea",
  20136472: "Makemake",
};

/** Spacecraft in Horizons: id, name, COSPAR designation, sampling step. Parker and Solar
    Orbiter pass close to the Sun at high speed, so they are sampled more often. */
const CRAFT: [number, string, string, string][] = [
  [-31, "Voyager 1", "1977-084A", "1 d"],
  [-32, "Voyager 2", "1977-076A", "1 d"],
  [-23, "Pioneer 10", "1972-012A", "1 d"],
  [-24, "Pioneer 11", "1973-019A", "1 d"],
  [-98, "New Horizons", "2006-001A", "1 d"],
  [-96, "Parker Solar Probe", "2018-065A", "6 h"],
  [-144, "Solar Orbiter", "2020-010A", "6 h"],
  [-61, "Juno", "2011-040A", "1 d"],
  [-82, "Cassini", "1997-061A", "1 d"],
  [-77, "Galileo", "1989-084B", "1 d"],
  [-226, "Rosetta", "2004-006A", "1 d"],
  [-203, "Dawn", "2007-043A", "1 d"],
  [-49, "Lucy", "2021-093A", "1 d"],
  [-255, "Psyche", "2023-157A", "1 d"],
  [-28, "JUICE", "2023-053A", "1 d"],
  [-159, "Europa Clipper", "2024-182A", "1 d"],
];
/** The article to use when the spacecraft's Wikidata item has none (Cassini's item is the
    orbiter alone; the article is about the mission). */
const CRAFT_WIKI: Record<string, string> = { Cassini: "Cassini–Huygens" };
/** The large moons: JPL code, name, the body they orbit, its Horizons centre, and the
    Wikipedia titles (Norwegian, English). */
const MOONS: [number, string, string, number, string, string][] = [
  [301, "Moon", "Earth", 399, "Månen", "Moon"],
  [401, "Phobos", "Mars", 499, "Phobos (måne)", "Phobos (moon)"],
  [402, "Deimos", "Mars", 499, "Deimos (måne)", "Deimos (moon)"],
  [501, "Io", "Jupiter", 599, "Io (måne)", "Io (moon)"],
  [502, "Europa", "Jupiter", 599, "Europa (måne)", "Europa (moon)"],
  [503, "Ganymede", "Jupiter", 599, "Ganymedes (måne)", "Ganymede (moon)"],
  [504, "Callisto", "Jupiter", 599, "Kallisto (måne)", "Callisto (moon)"],
  [601, "Mimas", "Saturn", 699, "Mimas (måne)", "Mimas (moon)"],
  [602, "Enceladus", "Saturn", 699, "Enceladus (måne)", "Enceladus"],
  [603, "Tethys", "Saturn", 699, "Tethys (måne)", "Tethys (moon)"],
  [604, "Dione", "Saturn", 699, "Dione (måne)", "Dione (moon)"],
  [605, "Rhea", "Saturn", 699, "Rhea (måne)", "Rhea (moon)"],
  [606, "Titan", "Saturn", 699, "Titan (måne)", "Titan (moon)"],
  [608, "Iapetus", "Saturn", 699, "Iapetus (måne)", "Iapetus (moon)"],
  [705, "Miranda", "Uranus", 799, "Miranda (måne)", "Miranda (moon)"],
  [701, "Ariel", "Uranus", 799, "Ariel (måne)", "Ariel (moon)"],
  [702, "Umbriel", "Uranus", 799, "Umbriel", "Umbriel (moon)"],
  [703, "Titania", "Uranus", 799, "Titania (måne)", "Titania (moon)"],
  [704, "Oberon", "Uranus", 799, "Oberon (måne)", "Oberon (moon)"],
  [801, "Triton", "Neptune", 899, "Triton (måne)", "Triton (moon)"],
  [901, "Charon", "Pluto", 999, "Charon (måne)", "Charon (moon)"],
];
const MOON_STEP = 73; // days between the sampled orbits: five a year

/** The near-Earth lists: the highest impact risk (Sentry, by the cumulative Palermo scale), the
    closest approaches in the next hundred years by objects of about 50 m or more (H up to 24),
    and the next approaches within 0.05 AU (19 times the Moon's distance), whatever the size. */
const NEAR_N = 20;
const CAD_CLOSEST = {
  "dist-max": "0.02",
  "date-min": "now",
  "date-max": "+36525",
  body: "Earth",
  sort: "dist",
  "h-max": "24",
  fullname: "true",
};
const CAD_NEXT = {
  "dist-max": "0.05",
  "date-min": "now",
  "date-max": "+730",
  body: "Earth",
  sort: "date",
  fullname: "true",
};
/** Wikidata items for the Sun and the planets. */
const BODIES: Record<string, string> = {
  Q525: "Sun",
  Q308: "Mercury",
  Q313: "Venus",
  Q2: "Earth",
  Q111: "Mars",
  Q319: "Jupiter",
  Q193: "Saturn",
  Q324: "Uranus",
  Q332: "Neptune",
  Q339: "Pluto",
};
/** Rows in JPL's table, and the planet each is. */
const PLANET_ROWS: Record<string, string> = {
  Mercury: "Mercury",
  Venus: "Venus",
  "EM Bary": "Earth",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturn",
  Uranus: "Uranus",
  Neptune: "Neptune",
};

// ---------- small helpers ----------

/** The remainder as Python gives it: never negative for a positive divisor. */
export const modulo = (x: number, m: number): number => {
  const r = x % m;
  return r && r < 0 !== m < 0 ? r + m : r;
};

const numberOrNull = (x: unknown): number | null =>
  x === null || x === undefined || x === "" ? null : Number(x);

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  pm: "±",
  plusmn: "±",
  times: "×",
  mdash: "—",
  ndash: "–",
  dagger: "†",
  lambda: "λ",
  rho: "ρ",
  straightphi: "φ",
};

/** HTML entities to characters (the ones JPL's pages use, and numeric ones). */
export const unescapeHtml = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code =
        name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return String.fromCodePoint(code);
    }
    return ENTITIES[name] ?? whole;
  });

const stripTags = (html: string, by = ""): string => html.replace(/<[^>]+>/g, by);

/** Text between $$SOE and $$EOE in a Horizons answer, one line per sample. */
const horizonsLines = (result: string): string[] =>
  result
    .slice(result.indexOf("$$SOE") + 5, result.indexOf("$$EOE"))
    .trim()
    .split(/\r?\n/);

// ---------- fetch ----------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function save(name: string, data: Uint8Array | string): void {
  writeFileSync(`${RAW}${name}`, data);
  const size = typeof data === "string" ? Buffer.byteLength(data) : data.length;
  console.log(`  ${name}: ${(size / 1e6).toFixed(2)} MB`);
}

const query = (params: Record<string, string>) => new URLSearchParams(params).toString();

async function fetchPlanets(): Promise<void> {
  save("approx.html", await getBytes("https://ssd.jpl.nasa.gov/planets/approx_pos.html"));
}

async function fetchSmallBodies(): Promise<void> {
  for (const [name, params] of Object.entries(SELECTION)) {
    save(
      `sbdb-${name}.json`,
      await getBytes(`${SBDB}?${query({ fields: FIELDS, "full-prec": "1", ...params })}`),
    );
    await sleep(2000);
  }
  save("sbdb-count.json", await getBytes(`${SBDB}?info=count`));
}

interface HorizonsAnswer {
  result?: string;
  error?: string;
}

async function horizons(params: Record<string, string>): Promise<HorizonsAnswer> {
  const quoted = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, key === "format" ? value : `'${value}'`]),
  );
  return JSON.parse(await getText(`${HORIZONS}?${query(quoted)}`, { timeoutSeconds: 300 }));
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Horizons answers a request outside a spacecraft's data with the date the data starts or
    ends: 'No ephemeris for target ... prior to A.D. 1997-OCT-15 09:27:11.5724 TDB'. */
export function coverageLimit(message: string): ["prior to" | "after", string] | null {
  const m = /(prior to|after) A\.D\. (\d{4})-([A-Z]{3})-(\d{2}) (\d{2}:\d{2})/.exec(message);
  if (!m) return null;
  const month = String(MONTHS.indexOf(m[3]) + 1).padStart(2, "0");
  return [m[1] as "prior to" | "after", `${m[2]}-${month}-${m[4]} ${m[5]}`];
}

/** "2026-01-02 03:04" moved by some hours. */
function shiftHours(text: string, hours: number): string {
  const ms = Date.parse(`${text.replace(" ", "T")}:00Z`) + hours * 3600e3;
  return new Date(ms).toISOString().slice(0, 16).replace("T", " ");
}

async function fetchCraft(): Promise<void> {
  for (const [target, name, , step] of CRAFT) {
    let [start, stop] = ["1960-01-01", "2050-01-01"];
    let answer: HorizonsAnswer | null = null;
    for (let tries = 0; tries < 4; tries++) {
      const d = await horizons({
        format: "json",
        COMMAND: String(target),
        OBJ_DATA: "NO",
        MAKE_EPHEM: "YES",
        EPHEM_TYPE: "VECTORS",
        CENTER: "500@10",
        START_TIME: start,
        STOP_TIME: stop,
        STEP_SIZE: step,
        VEC_TABLE: "1",
        OUT_UNITS: "AU-D",
        CSV_FORMAT: "YES",
        REF_PLANE: "ECLIPTIC",
      });
      if (d.result?.includes("$$SOE")) {
        answer = d;
        break;
      }
      const limit = coverageLimit(d.error ?? "") ?? coverageLimit((d.result ?? "").slice(0, 2000));
      if (!limit)
        throw new Error(`Horizons, ${name}: ${(d.error ?? d.result ?? "").slice(0, 300)}`);
      // Start an hour inside the data, so the boundary itself is not refused again.
      if (limit[0] === "prior to") start = shiftHours(limit[1], 1);
      else stop = shiftHours(limit[1], -1);
      await sleep(2000);
    }
    if (!answer) throw new Error(`Horizons, ${name}: no data after four tries`);
    save(`craft${target}.json`, JSON.stringify(answer));
    await sleep(2000);
  }
}

const WIKIDATA_BODIES = `
SELECT ?item ?label_nb ?label_en ?mass ?radius ?nowiki ?enwiki WHERE {
  VALUES ?item { %s }
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item p:P2067/psn:P2067/wikibase:quantityAmount ?mass }
  OPTIONAL { ?item p:P2120/psn:P2120/wikibase:quantityAmount ?radius }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
`;
const WIKIDATA_CRAFT = `
SELECT ?item ?cospar ?label_nb ?label_en ?operatorLabel ?launch ?nowiki ?enwiki WHERE {
  VALUES ?cospar { %s }
  ?item wdt:P247 ?cospar .
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item wdt:P137 ?operator .
             ?operator rdfs:label ?operatorLabel FILTER(LANG(?operatorLabel) = "en") }
  OPTIONAL { ?item wdt:P619 ?launch }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
`;

const sparql = (text: string) =>
  getBytes(`https://query.wikidata.org/sparql?${query({ query: text, format: "json" })}`, {
    timeoutSeconds: 120,
  });

async function fetchWikidata(): Promise<void> {
  const items = Object.keys(BODIES).map((q) => `wd:${q}`);
  save("wikidata-bodies.json", await sparql(WIKIDATA_BODIES.replace("%s", items.join(" "))));
  await sleep(2000);
  const designations = CRAFT.map(([, , cospar]) => `"${cospar}"`);
  save("wikidata-craft.json", await sparql(WIKIDATA_CRAFT.replace("%s", designations.join(" "))));
}

/** Each moon's orbit round its planet (ecliptic J2000), five times a year from 1957 to 2050. */
async function fetchMoons(): Promise<void> {
  for (const [code, name, , centre] of MOONS) {
    const d = await horizons({
      format: "json",
      COMMAND: String(code),
      OBJ_DATA: "NO",
      MAKE_EPHEM: "YES",
      EPHEM_TYPE: "ELEMENTS",
      CENTER: `500@${centre}`,
      START_TIME: "1957-01-01",
      STOP_TIME: "2051-03-01",
      STEP_SIZE: `${MOON_STEP} d`,
      OUT_UNITS: "KM-D",
      CSV_FORMAT: "YES",
      REF_PLANE: "ECLIPTIC",
    });
    if (!d.result?.includes("$$SOE"))
      throw new Error(`Horizons, ${name}: ${(d.error ?? d.result ?? "").slice(0, 300)}`);
    save(`moon${code}.json`, JSON.stringify(d));
    await sleep(1000);
  }
  save("moons-physical.html", await getBytes("https://ssd.jpl.nasa.gov/sats/phys_par/"));
}

interface SentryRow {
  des: string;
  ps_cum: string;
  ip: string;
  ts_max: string | null;
  range: string;
  n_imp: string | number;
  v_inf?: string | null;
  last_obs: string;
  h?: string;
  diameter?: string;
}
interface CadAnswer {
  fields: string[];
  data: string[][];
}
interface SbdbObject {
  object: { fullname: string; pha?: boolean };
  orbit?: { epoch: string; elements: { name: string; value: string }[] };
  phys_par?: { name: string; value: string }[];
}
/** The raw near-Earth file: the risk list, the two lists of approaches, and the orbits. */
export interface NearRaw {
  sentry: { data: SentryRow[] };
  closest: CadAnswer;
  next: CadAnswer;
  orbits: Record<string, SbdbObject>;
}

/** The designations on each list, in order. */
export function nearLists(
  sentry: NearRaw["sentry"],
  closest: CadAnswer,
  next: CadAnswer,
): { risk: string[]; closest: string[]; next: string[] } {
  const risk = [...sentry.data].sort((a, b) => Number(b.ps_cum) - Number(a.ps_cum));
  const first = (rows: string[][]) => [...new Set(rows.map((r) => r[0]))].slice(0, NEAR_N);
  return {
    risk: risk.slice(0, NEAR_N).map((r) => r.des),
    closest: first(closest.data),
    next: first(next.data),
  };
}

/** The risk list, the close approaches, and the orbit of every object on the lists. */
async function fetchNear(): Promise<void> {
  const sentry = JSON.parse(await getText(SENTRY));
  const closest = JSON.parse(await getText(`${CAD}?${query(CAD_CLOSEST)}`));
  const next = JSON.parse(await getText(`${CAD}?${query(CAD_NEXT)}`));
  const lists = nearLists(sentry, closest, next);
  const orbits: Record<string, SbdbObject> = {};
  for (const des of [...new Set(Object.values(lists).flat())].sort()) {
    orbits[des] = JSON.parse(
      await getText(`${SBDB_ONE}?${query({ sstr: des, "phys-par": "1", "full-prec": "1" })}`),
    );
    await sleep(500);
  }
  save("near.json", JSON.stringify({ sentry, closest, next, orbits }));
}

export async function fetchRaw(steps: string[] = []): Promise<void> {
  ensureDir(RAW);
  const all: Record<string, () => Promise<void>> = {
    planets: fetchPlanets,
    small: fetchSmallBodies,
    craft: fetchCraft,
    wikidata: fetchWikidata,
    moons: fetchMoons,
    near: fetchNear,
  };
  for (const name of steps.length ? steps : Object.keys(all)) {
    if (!all[name]) throw new Error(`Unknown step: ${name}`);
    console.log(name);
    await all[name]();
  }
}

// ---------- build ----------

/** Table 1 of JPL's approximate positions: for each planet the elements a, e, I, L, long.peri,
    long.node at J2000 and their rates per century (12 numbers). */
export function planetElements(page: string): Record<string, number[]> {
  const text = unescapeHtml(stripTags(page));
  const start = text.indexOf("Table 1");
  const lines = text.slice(start, text.indexOf("Table 2a", start)).split(/\r?\n/);
  const out: Record<string, number[]> = {};
  lines.forEach((line, k) => {
    for (const [row, name] of Object.entries(PLANET_ROWS)) {
      // The row starts with the name and has six numbers ('EM Bary = Earth/Moon ...' does not).
      if (!line.startsWith(`${row} `) || !/^(\s+-?\d+\.\d+){6}\s*$/.test(line.slice(row.length)))
        continue;
      const values = `${line.slice(row.length)} ${lines[k + 1]}`.trim().split(/\s+/);
      if (values.length !== 12) throw new Error(`${row}: expected 12 numbers, got ${values}`);
      out[name] = values.map(Number);
    }
  });
  const found = Object.keys(out);
  if (found.length !== Object.keys(PLANET_ROWS).length) throw new Error(`Table 1: found ${found}`);
  // In the order of the table's rows, as the page wants them.
  return Object.fromEntries(Object.values(PLANET_ROWS).map((name) => [name, out[name]]));
}

/** '     1 Ceres (A801 AA)' -> '1 Ceres'; '       (2021 AN28)' -> '2021 AN28'; a number without a
    name keeps its designation, '65407 (2002 RP120)'; comets stay. */
export function displayName(fullName: string): string {
  const s = fullName.trim();
  if (s.startsWith("(") && s.endsWith(")")) return s.slice(1, -1);
  if (/^\d+ \([^)]*\)$/.test(s)) return s;
  return s.replace(/\s+\([^)]*\)$/, "");
}

interface SbdbAnswer {
  fields: string[];
  data: (string | number | null)[][];
}

/** One column per field, one row per body; duplicates across the queries are dropped. */
export function smallBodies(answers: SbdbAnswer[]): SmallBodies {
  const cols: SmallBodies = {
    name: [], spk: [], designation: [], class: [], group: [], a: [], e: [], i: [], om: [],
    w: [], ma: [], epoch: [], H: [], diameter: [], albedo: [], neo: [], pha: [], dwarf: [],
    wiki: [],
  }; // prettier-ignore
  const seen = new Set<number>();
  for (const answer of answers) {
    const at = Object.fromEntries(answer.fields.map((f, k) => [f, k]));
    for (const row of answer.data) {
      const v = (field: string) => row[at[field]];
      const text = (field: string) => (v(field) ?? "") as string;
      const spk = Number(v("spkid"));
      const a = numberOrNull(v("a"));
      const e = numberOrNull(v("e"));
      if (seen.has(spk) || a === null || e === null || a <= 0 || e >= 1) continue;
      seen.add(spk);
      const epoch = Number(v("epoch"));
      let ma = numberOrNull(v("ma"));
      if (ma === null) {
        // Some comets carry only the time of perihelion.
        const n = 0.9856076686 / a ** 1.5;
        ma = modulo(n * (epoch - Number(v("tp"))), 360);
      }
      const cls = text("class");
      const kind = text("kind");
      const comet = kind.startsWith("c");
      const name = text("name");
      // Wikipedia titles: '433 Eros', '1P/Halley'; only bodies with a name have articles.
      let wiki = "";
      if (name && comet) wiki = `${v("pdes")}/${name}`;
      else if (name && kind.endsWith("n")) wiki = `${v("pdes")} ${name}`;
      const H = numberOrNull(v("H"));
      const diameter = numberOrNull(v("diameter"));
      const albedo = numberOrNull(v("albedo"));
      cols.name.push(displayName(text("full_name")));
      cols.spk.push(spk);
      cols.designation.push(text("pdes"));
      cols.class.push(cls);
      cols.group.push(comet ? COMETS : (GROUP_OF_CLASS[cls] ?? OTHER));
      cols.a.push(round(a, 6));
      cols.e.push(round(e, 6));
      cols.i.push(round(Number(v("i")), 4));
      cols.om.push(round(Number(v("om")), 4));
      cols.w.push(round(Number(v("w")), 4));
      cols.ma.push(round(ma, 4));
      cols.epoch.push(round(epoch - J2000, 1));
      cols.H.push(H === null ? null : round(H, 2));
      cols.diameter.push(diameter === null ? null : round(diameter, 2));
      cols.albedo.push(albedo === null ? null : round(albedo, 3));
      cols.neo.push(v("neo") === "Y" ? 1 : 0);
      cols.pha.push(v("pha") === "Y" ? 1 : 0);
      cols.dwarf.push(spk in DWARFS ? 1 : 0);
      cols.wiki.push(wiki.replaceAll(" ", "_"));
    }
  }
  return cols;
}

/** A sample of a trajectory: Julian day, x, y, z (AU). */
export type Sample = [number, number, number, number];

/** (Julian day, x, y, z) in AU, from the text between $$SOE and $$EOE. */
export const horizonsVectors = (result: string): Sample[] =>
  horizonsLines(result).map((line) => {
    const parts = line.split(",").map((p) => p.trim());
    return [Number(parts[0]), Number(parts[2]), Number(parts[3]), Number(parts[4])];
  });

/** Indices of the samples to keep so that straight lines between kept samples, followed at
    the same pace in time, never stray more than `tolerance` AU from the real trajectory
    (Douglas-Peucker on position as a function of time). */
export function simplify(points: Sample[], tolerance: number): number[] {
  const n = points.length;
  if (n <= 2) return [...Array(n).keys()];
  const keep = new Set([0, n - 1]);
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    const [t0, x0, y0, z0] = points[lo];
    const [t1, x1, y1, z1] = points[hi];
    let worst = 0;
    let at = -1;
    for (let k = lo + 1; k < hi; k++) {
      const [t, x, y, z] = points[k];
      const f = (t - t0) / (t1 - t0);
      const d = Math.hypot(
        x - (x0 + (x1 - x0) * f),
        y - (y0 + (y1 - y0) * f),
        z - (z0 + (z1 - z0) * f),
      );
      if (d > worst) {
        worst = d;
        at = k;
      }
    }
    if (worst > tolerance) {
      keep.add(at);
      stack.push([lo, at], [at, hi]);
    }
  }
  return [...keep].sort((a, b) => a - b);
}

interface WikidataAnswer {
  results: { bindings: Record<string, { value: string }>[] };
}
type WikidataRow = Record<string, string | undefined>;

const wikidataRows = (raw: WikidataAnswer): WikidataRow[] =>
  raw.results.bindings.map((r) =>
    Object.fromEntries(Object.entries(r).map(([key, value]) => [key, value.value])),
  );

const title = (url: string) => url.slice(url.lastIndexOf("/wiki/") + 6);
const lastPart = (url: string) => url.slice(url.lastIndexOf("/") + 1);

/** English name -> mass (kg), equatorial radius (m, the largest value given) and titles. */
export function bodiesFacts(raw: WikidataAnswer): Record<string, BodyFacts> {
  const out: Record<string, BodyFacts> = {};
  for (const r of wikidataRows(raw)) {
    const q = lastPart(r.item!);
    const facts = (out[BODIES[q]] ??= { wikidata: q });
    if (r.mass) facts.mass = Number(r.mass);
    if (r.radius) facts.radius = Math.max(facts.radius ?? 0, Number(r.radius));
    if (r.nowiki) facts.wikiNo = title(r.nowiki);
    if (r.enwiki) facts.wikiEn = title(r.enwiki);
  }
  return out;
}

const qNumber = (r: WikidataRow) => Number(r.item!.slice(r.item!.lastIndexOf("/Q") + 2));

type CraftFacts = Pick<
  Spacecraft,
  "wikidata" | "operator" | "launch" | "nameNo" | "wikiNo" | "wikiEn"
>;

/** COSPAR designation -> launch date, operator and titles, from one item per designation (the
    one with an English article, then the lowest Q number), never a mix of several. */
export function craftFacts(raw: WikidataAnswer): Record<string, CraftFacts> {
  const rows = wikidataRows(raw);
  const best: Record<string, [number, number]> = {};
  for (const r of rows) {
    const rank: [number, number] = [r.enwiki ? 0 : 1, qNumber(r)];
    const old = best[r.cospar!];
    if (!old || rank[0] < old[0] || (rank[0] === old[0] && rank[1] < old[1]))
      best[r.cospar!] = rank;
  }
  const operators: Record<string, string[]> = {};
  const out: Record<string, CraftFacts> = {};
  for (const r of rows) {
    const cospar = r.cospar!;
    if (qNumber(r) !== best[cospar][1]) continue;
    const facts = (out[cospar] ??= { wikidata: lastPart(r.item!) });
    const ops = (operators[cospar] ??= []);
    if (r.operatorLabel && !ops.includes(r.operatorLabel)) ops.push(r.operatorLabel);
    if (r.launch) facts.launch ??= r.launch.slice(0, 10);
    if (r.label_nb) facts.nameNo ??= r.label_nb;
    if (r.nowiki) facts.wikiNo ??= title(r.nowiki);
    if (r.enwiki) facts.wikiEn ??= title(r.enwiki);
  }
  for (const [cospar, facts] of Object.entries(out))
    facts.operator = operators[cospar].slice(0, 2).join(", ");
  return out;
}

/** The cells of every table row in an HTML page, as text. */
export const htmlRows = (page: string): string[][] =>
  [...page.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(([, cell]) =>
      unescapeHtml(stripTags(cell, " ")).replace(/\s+/g, " ").trim(),
    ),
  );

/** Osculating elements from a Horizons ELEMENTS table. */
export interface Elements {
  jd: number;
  e: number;
  i: number;
  om: number;
  w: number;
  n: number;
  ma: number;
  a: number;
}

/** From the CSV: JD, e, i, node, peri, M, n, a. */
export const horizonsElements = (result: string): Elements[] =>
  horizonsLines(result).map((line) => {
    const f = line.split(",").map((x) => x.trim());
    return {
      jd: Number(f[0]),
      e: Number(f[2]),
      i: Number(f[4]),
      om: Number(f[5]),
      w: Number(f[6]),
      n: Number(f[8]),
      ma: Number(f[9]),
      a: Number(f[11]),
    };
  });

const roundAll = (values: number[], decimals: number) => values.map((x) => round(x, decimals));

const column = (rows: Elements[], key: keyof Elements, decimals: number) =>
  rows.map((r) => round(r[key], decimals));

type MoonOrbit = Pick<Moon, "t0" | "dt" | "a" | "e" | "i" | "om" | "w" | "l">;

/** Make the angles continuous between samples. The mean longitude goes round many times
    between two samples (Phobos some 230 times in 73 days): the number of turns comes from the
    mean motion, the rest from the two longitudes. */
export function unwrapMoon(rows: Elements[]): MoonOrbit {
  const lambda: number[] = [];
  const om: number[] = [];
  const w: number[] = [];
  rows.forEach((r, k) => {
    const longitude = modulo(r.om + r.w + r.ma, 360);
    if (!k) {
      lambda.push(longitude);
      om.push(r.om);
      w.push(r.w);
      return;
    }
    const prev = rows[k - 1];
    const expected = ((prev.n + r.n) / 2) * (r.jd - prev.jd);
    const step = modulo(longitude - lambda[k - 1], 360);
    lambda.push(lambda[k - 1] + step + 360 * round((expected - step) / 360, 0));
    om.push(om[k - 1] + (modulo(r.om - prev.om + 180, 360) - 180));
    w.push(w[k - 1] + (modulo(r.w - prev.w + 180, 360) - 180));
  });
  return {
    t0: round(rows[0].jd - J2000, 4),
    dt: round(rows[1].jd - rows[0].jd, 4),
    a: column(rows, "a", 1),
    e: column(rows, "e", 6),
    i: column(rows, "i", 5),
    om: roundAll(om, 5),
    w: roundAll(w, 4),
    l: roundAll(lambda, 5),
  };
}

const readRaw = (name: string) => readFileSync(`${RAW}${name}`, "utf8");
const readRawJson = <T>(name: string): T => JSON.parse(readRaw(name)) as T;

function moons(): Moon[] {
  const radius: Record<number, number | null> = {};
  for (const r of htmlRows(readRaw("moons-physical.html")))
    if (r.length >= 5 && /^\d+$/.test(r[2]))
      radius[Number(r[2])] = r[4] ? Number(r[4].split(/\s+/)[0].replace("±", "")) : null;
  return MOONS.map(([code, name, parent, , wikiNo, wikiEn]) =>
    Object.assign(
      { name, code, parent, radius: radius[code] ?? null, wikiNo, wikiEn },
      unwrapMoon(horizonsElements(readRawJson<HorizonsAnswer>(`moon${code}.json`).result!)),
    ),
  );
}

/** Diameter in km from absolute magnitude and albedo (the usual relation). */
const diameterFromH = (h: number, albedo: number) => (1329 / Math.sqrt(albedo)) * 10 ** (-h / 5);

/** The near-Earth file: each object on the lists with its orbit, its risk entry and its
    close approaches, and the three lists as indices into the objects. */
export function nearObjects(raw: NearRaw, fetched: string): NearEarth {
  const lists = nearLists(raw.sentry, raw.closest, raw.next);
  const risks = new Map(raw.sentry.data.map((r) => [r.des, r]));
  const approaches = new Map<string, Approach[]>();
  for (const answer of [raw.closest, raw.next]) {
    for (const row of answer.data) {
      const r = Object.fromEntries(answer.fields.map((f, k) => [f, row[k]]));
      const a: Approach = {
        jd: Number(r.jd),
        date: r.cd,
        distance: Number(r.dist),
        distanceMin: Number(r.dist_min),
        distanceMax: Number(r.dist_max),
        speed: Number(r.v_rel),
      };
      if (!approaches.has(r.des)) approaches.set(r.des, []);
      const known = approaches.get(r.des)!;
      if (known.every((x) => Math.abs(x.jd - a.jd) > 0.01)) known.push(a);
    }
  }
  const objects: NearObject[] = [];
  const index = new Map<string, number>();
  for (const des of [...new Set(Object.values(lists).flat())].sort()) {
    const sb = raw.orbits[des];
    if (!sb?.orbit) continue;
    const el = Object.fromEntries(sb.orbit.elements.map((x) => [x.name, x.value]));
    const e = Number(el.e);
    if (e >= 1) continue;
    const phys = Object.fromEntries((sb.phys_par ?? []).map((p) => [p.name, p.value]));
    const rk = risks.get(des);
    // A zero or missing value falls through to the next source, as in the old pipeline.
    const h = numberOrNull(phys.H) || numberOrNull(rk?.h);
    const diameter = numberOrNull(phys.diameter) || numberOrNull(rk?.diameter);
    index.set(des, objects.length);
    objects.push({
      designation: des,
      name: displayName(sb.object.fullname),
      pha: Boolean(sb.object.pha),
      elements: [
        Number(el.a), e, Number(el.i), Number(el.om), Number(el.w), Number(el.ma),
        round(Number(sb.orbit.epoch) - J2000, 4),
      ], // prettier-ignore
      H: h,
      diameter,
      // Without a measured size: the range for a dark (5 %) to a bright (25 %) surface.
      diameterRange:
        diameter || h === null
          ? null
          : [round(diameterFromH(h, 0.25), 4), round(diameterFromH(h, 0.05), 4)],
      risk: rk
        ? {
            probability: Number(rk.ip),
            palermo: Number(rk.ps_cum),
            torino: Number(rk.ts_max || 0),
            years: rk.range,
            impacts: Number(rk.n_imp),
            speed: numberOrNull(rk.v_inf),
            lastSeen: rk.last_obs,
          }
        : null,
      approaches: [...(approaches.get(des) ?? [])].sort((a, b) => a.jd - b.jd),
    });
  }

  const pick = (designations: string[], source?: CadAnswer): ListItem[] =>
    designations
      .filter((des) => index.has(des))
      .map((des) => {
        const item: ListItem = { index: index.get(des)! };
        if (source) {
          // The approach that put it on the list.
          const jd = Number(source.data.find((r) => r[0] === des)![source.fields.indexOf("jd")]);
          item.approach = objects[item.index].approaches.findIndex(
            (a) => Math.abs(a.jd - jd) < 0.01,
          );
        }
        return item;
      });

  return {
    fetched,
    objects,
    lists: {
      risk: pick(lists.risk),
      closest: pick(lists.closest, raw.closest),
      next: pick(lists.next, raw.next),
    },
    sentryCount: raw.sentry.data.length,
  };
}

/** When a raw file was written, as ISO time to the minute. */
const fetchedAt = (name: string) =>
  `${new Date(statSync(`${RAW}${name}`).mtimeMs).toISOString().slice(0, 16)}+00:00`;

export function buildNear(): NearEarth {
  const near = nearObjects(readRawJson<NearRaw>("near.json"), fetchedAt("near.json"));
  if (near.objects.length < 20)
    throw new Error(`Only ${near.objects.length} objects near the Earth. Keeping the old ones.`);
  ensureDir(OUT);
  writeJson(`${OUT}near-earth.json`, near);
  const counts = Object.entries(near.lists).map(([k, v]) => `${k} ${v.length}`);
  console.log(`  near-earth.json: ${near.objects.length} objects, ${counts.join(", ")}`);
  return near;
}

const isoDay = (jd: number) =>
  new Date(Date.UTC(2000, 0, 1, 12) + (jd - J2000) * 864e5).toISOString().slice(0, 10);

export function build(): void {
  ensureDir(OUT);
  const elements = planetElements(readRaw("approx.html"));
  const facts = bodiesFacts(readRawJson("wikidata-bodies.json"));
  const planets: Planet[] = Object.entries(elements).map(([name, el]) =>
    Object.assign({ name, elements: el }, facts[name]),
  );

  const small = smallBodies(
    Object.keys(SELECTION).map((k) => readRawJson<SbdbAnswer>(`sbdb-${k}.json`)),
  );
  const count = readRawJson<{ info: { count: Record<string, string | number> } }>("sbdb-count.json")
    .info.count;

  const cFacts = craftFacts(readRawJson("wikidata-craft.json"));
  const craft: Spacecraft[] = CRAFT.map(([target, name, cospar]) => {
    const points = horizonsVectors(readRawJson<HorizonsAnswer>(`craft${target}.json`).result!);
    const keep = simplify(points, 2e-4);
    const t0 = points[0][0];
    const f = cFacts[cospar] ?? {};
    return {
      name,
      id: target,
      cospar,
      wikidata: f.wikidata,
      operator: f.operator,
      launch: f.launch,
      nameNo: f.nameNo,
      wikiNo: f.wikiNo,
      wikiEn: f.wikiEn ?? (CRAFT_WIKI[name]?.replaceAll(" ", "_") || null),
      jplStart: isoDay(t0),
      t0: t0 - J2000,
      t1: points[points.length - 1][0] - J2000,
      t: keep.map((k) => round(points[k][0] - t0, 3)),
      p: keep.flatMap((k) => points[k].slice(1).map((c) => round(c, 5))),
      samples: points.length,
    };
  });

  const n = small.name.length;
  const perGroup = Array.from(
    { length: GROUP_COUNT },
    (_, g) => small.group.filter((x) => x === g).length,
  );
  const meta: SolarMeta = {
    fetched: fetchedAt("sbdb-large.json"),
    count: n,
    perGroup,
    known: Object.values(count).reduce<number>((sum, v) => sum + Number(v), 0),
    sun: facts.Sun ?? {},
    pluto: facts.Pluto ?? {},
    dwarfs: DWARFS,
  };
  writeJson(`${OUT}meta.json`, meta);
  writeJson(`${OUT}planets.json`, planets);
  writeJson(`${OUT}small-bodies.json`, small);
  writeJson(`${OUT}spacecraft.json`, craft);
  writeJson(`${OUT}moons.json`, moons());
  console.log(`${n} minor planets of ${meta.known} known, ${craft.length} spacecraft`);
  console.log(`  per group: ${perGroup.join(", ")}`);
  console.log(
    `  spacecraft: ${craft.map((c) => `${c.name} ${c.t.length}/${c.samples}`).join(", ")}`,
  );
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") {
    build();
    buildNear();
    console.log(sizesIn(OUT));
  } else if (command === "near") {
    // The near-Earth lists alone, as the daily job does.
    ensureDir(RAW);
    await fetchRaw(["near"]);
    buildNear();
  } else {
    console.error(
      "Usage: node pipeline/solar-system.ts fetch [planets small craft wikidata moons near] | build | near",
    );
    process.exitCode = 1;
  }
}

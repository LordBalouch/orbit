/* The stars (level 3): download the sources and build the files the page reads.

    node pipeline/stars.ts fetch [gaia hipparcos names far visible exoplanets]   # to data/raw/stars/
    node pipeline/stars.ts build      # to public/data/stars/
    node pipeline/stars.ts planets    # only the exoplanets, fresh (the daily job)

Sources, all open:
- ESA Gaia DR3: every star within 100 parsecs (parallax of at least 10 mas) whose distance is
  measured to within 10 %, with good astrometry (RUWE below 1.4) and a measured colour.
- Hipparcos (the 2007 reduction): the brightest stars, which Gaia does not measure (Sirius,
  Vega, Alpha Centauri …), when they are within 100 parsecs and not already in the Gaia set.
- Hipparcos again: every star brighter than magnitude 7 farther out than 100 parsecs, so the
  sky seen from a star (or from the Earth) has all the stars the eye can see. Only that view
  uses them; they are not part of the sample or the charts.
- IAU Catalog of Star Names (WGSN): the official proper names.
- NASA Exoplanet Archive, Planetary Systems Composite Parameters: every confirmed exoplanet.

Coordinates are galactic: x towards the centre of the Milky Way, y in the direction the Sun
moves round it, z towards the north galactic pole. Units: parsec, km/s.

The stars change only with a new Gaia release and are built by hand; the exoplanets are
refreshed by the daily job. */

import { readFileSync, statSync, writeFileSync } from "node:fs";

import {
  type Block,
  type Exoplanets,
  POSITION_SCALES,
  type StarMeta,
  type StarName,
} from "../src/scripts/stars/data.ts";
import { type CsvRow, csvRows } from "./shared/csv.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { getBytes, getText } from "./shared/http.ts";
import { DATA_DIR, RAW_DIR, ROOT } from "./shared/paths.ts";
import { type Vector, equatorialUnit, galacticOfEquatorial, toGalactic } from "./shared/sky.ts";

export const RAW = `${RAW_DIR}stars/`;
export const OUT = `${DATA_DIR}stars/`;
/** Hipparcos number to star index, kept for the daily refresh (the page does not need it). */
export const HIP_MAP = `${ROOT}data/stars-hip.json`;

const GAIA_TAP = "https://gea.esac.esa.int/tap-server/tap";
const EXOPLANET_TAP = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const NAMES_URL = "https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt";

const GAIA_QUERY = `
SELECT g.source_id, g.ra, g.dec, g.parallax, g.pmra, g.pmdec, g.radial_velocity,
       g.phot_g_mean_mag, g.bp_rp, h.original_ext_source_id AS hip
FROM gaiadr3.gaia_source AS g
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS h ON h.source_id = g.source_id
WHERE g.parallax >= 10 AND g.parallax_over_error >= 10 AND g.ruwe < 1.4 AND g.bp_rp IS NOT NULL
`;
const HIPPARCOS_SELECT = `
SELECT h.hip, h.ra, h.dec, h.plx, h.pm_ra, h.pm_de, h.hp_mag, h.b_v, h.v_i, n.source_id
FROM public.hipparcos_newreduction AS h
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS n ON n.original_ext_source_id = h.hip
`;
const HIPPARCOS_QUERY = `${HIPPARCOS_SELECT}WHERE h.plx >= 10 AND h.e_plx <= 0.1 * h.plx
`;
// Every star the eye can see (and a little fainter) farther out than 100 parsecs, for the sky
// seen from a star. A parallax off by up to a half still puts it in the right direction.
const VISIBLE_QUERY = `${HIPPARCOS_SELECT}WHERE h.hp_mag < 7 AND h.plx > 0 AND h.plx < 10 AND h.e_plx <= 0.5 * h.plx
`;
const EXOPLANET_COLUMNS =
  "pl_name,hostname,sy_snum,sy_pnum,discoverymethod,disc_year,disc_facility,pl_orbper," +
  "pl_orbsmax,pl_orbeccen,pl_rade,pl_bmasse,pl_bmassprov,pl_eqt,pl_insol,st_teff,st_rad," +
  "st_mass,st_lum,st_spectype,sy_dist,ra,dec,sy_vmag,gaia_dr3_id,hip_name,tran_flag";

// ---------- fetch ----------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function save(name: string, data: Uint8Array | string): void {
  writeFileSync(`${RAW}${name}`, data);
  console.log(`  ${name}: ${(data.length / 1e6).toFixed(2)} MB`);
}

/** Run an ADQL query as an asynchronous job in the Gaia archive and return the CSV. */
async function gaiaJob(query: string, timeoutSeconds = 1800): Promise<string> {
  const form = {
    REQUEST: "doQuery",
    LANG: "ADQL",
    FORMAT: "csv",
    PHASE: "RUN",
    QUERY: query,
    // The archive stops at 50 000 rows unless asked for more.
    MAXREC: "5000000",
  };
  // The archive answers 303 to the job, which fetch follows.
  const started = await fetch(`${GAIA_TAP}/async`, {
    method: "POST",
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(120_000),
  });
  if (!started.ok) throw new Error(`The Gaia archive answered ${started.status}`);
  const job = started.url;
  const start = Date.now();
  for (;;) {
    const phase = (await getText(`${job}/phase`)).trim();
    if (phase === "COMPLETED") return getText(`${job}/results/result`, { timeoutSeconds: 900 });
    if (phase === "ERROR" || phase === "ABORTED") {
      const error = await getText(`${job}/error`).catch(() => "");
      throw new Error(`The Gaia job ended with ${phase}: ${error.slice(0, 500)}`);
    }
    if (Date.now() - start > timeoutSeconds * 1000)
      throw new Error(`The Gaia job did not finish: ${job}`);
    await sleep(10_000);
  }
}

/** How many rows the query gives, so a cut-off answer is caught. */
async function gaiaCount(query: string): Promise<number> {
  const where = query.slice(query.indexOf("FROM"));
  const answer = await getText(`${GAIA_TAP}/sync`, {
    timeoutSeconds: 300,
    form: { REQUEST: "doQuery", LANG: "ADQL", FORMAT: "json", QUERY: `SELECT COUNT(*) ${where}` },
  });
  return Number((JSON.parse(answer) as { data: number[][] }).data[0][0]);
}

async function complete(name: string, query: string): Promise<void> {
  const [want, data] = await Promise.all([gaiaCount(query), gaiaJob(query)]);
  const got = data.split("\n").length - 2;
  if (got !== want) throw new Error(`${name}: got ${got} rows, but the query gives ${want}`);
  save(name, data);
}

const STEPS: Record<string, () => Promise<void>> = {
  gaia: () => complete("gaia.csv", GAIA_QUERY),
  hipparcos: () => complete("hipparcos.csv", HIPPARCOS_QUERY),
  names: async () => save("iau-csn.txt", await getBytes(NAMES_URL)),
  // Named stars farther away than 100 parsecs (Polaris, Rigel, Deneb …), from Hipparcos.
  far: () => {
    const hips = [
      ...new Set(
        iauNames(readFileSync(`${RAW}iau-csn.txt`, "utf8")).flatMap((r) => (r.hip ? [r.hip] : [])),
      ),
    ].sort((a, b) => a - b);
    return complete(
      "named-far.csv",
      `${HIPPARCOS_SELECT}WHERE h.plx > 0 AND h.plx < 10 AND h.e_plx <= 0.2 * h.plx AND h.hip IN (${hips.join(",")})
`,
    );
  },
  visible: () => complete("visible-far.csv", VISIBLE_QUERY),
  exoplanets: async () => {
    const query = new URLSearchParams({
      query: `select ${EXOPLANET_COLUMNS} from pscomppars`,
      format: "csv",
    });
    save("exoplanets.csv", await getBytes(`${EXOPLANET_TAP}?${query}`));
  },
};

export async function fetchRaw(steps: string[]): Promise<void> {
  ensureDir(RAW);
  for (const step of steps.length ? steps : Object.keys(STEPS)) {
    console.log(`Fetching ${step} …`);
    const run = STEPS[step];
    if (!run) throw new Error(`No such step: ${step}`);
    // One query at a time: the archives do not like many at once.
    // oxlint-disable-next-line no-await-in-loop
    await run();
  }
}

// ---------- build ----------

/** km/s for a proper motion of 1 mas/yr at a parallax of 1 mas. */
export const K_KMS = 4.740470446;
const GAIA_EPOCH = 2016.0;
const HIPPARCOS_EPOCH = 1991.25;
/** 1 km/s in parsecs per year. */
const KMS_PC_YR = 1.0227121650537078e-6;
/** Star types from the place in the colour-magnitude diagram (approximate, see typeOf). */
export const STAR_TYPES = [
  "B and hotter",
  "A",
  "F",
  "G (like the Sun)",
  "K",
  "M and cooler",
  "Giants",
  "White dwarfs",
] as const;
/** How the planets were found, in the order of the method index in the files. */
export const METHODS = ["Transit", "Radial Velocity", "Microlensing", "Imaging"] as const;
// Flags, one byte per star (bits 0-2 hold the type).
const FLAGS = { hipparcos: 8, radialVelocity: 16, host: 32, named: 64, outside: 128 } as const;

export const galactic = galacticOfEquatorial;

/** Galactic space velocity in km/s relative to the Sun. pmra includes cos(dec); without a
    radial velocity (null) only the motion across the line of sight is known. */
export function velocity(
  ra: number,
  dec: number,
  parallax: number,
  pmra: number,
  pmdec: number,
  radial: number | null,
): Vector {
  const a = (ra * Math.PI) / 180;
  const d = (dec * Math.PI) / 180;
  const east = [-Math.sin(a), Math.cos(a), 0];
  const north = [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)];
  const p = equatorialUnit(ra, dec);
  const ve = (K_KMS * pmra) / parallax;
  const vn = (K_KMS * pmdec) / parallax;
  const vr = radial || 0;
  return toGalactic([0, 1, 2].map((k) => vr * p[k] + ve * east[k] + vn * north[k]));
}

/** Index in STAR_TYPES from absolute magnitude G and colour BP-RP. The two lines split off the
    white dwarfs (far below the main sequence) and the giants (far above it); the rest is the
    main sequence (with the subgiants), divided by colour at the boundaries of the spectral
    classes for dwarfs (Pecaut & Mamajek): B9/A0 -0.03, F0 0.37, G0 0.73, K0 0.98, M0 1.84. */
export function typeOf(magnitude: number, colour: number): number {
  if (magnitude > 3.5 * colour + 9.0) return 7;
  if (colour > 0.7 && magnitude < 3.4 * colour - 1.5) return 6;
  const edge = [-0.03, 0.37, 0.73, 0.98, 1.84].findIndex((e) => colour < e);
  return edge < 0 ? 5 : edge;
}

const num = (text: string | undefined): number | null => {
  if (text === undefined || text === "") return null;
  const value = Number(text);
  return Number.isNaN(value) ? null : value;
};
/** Round as Python does: a tie goes to the even number. */
const roundEven = (x: number) => {
  const r = Math.round(x);
  return r - x === 0.5 && r % 2 !== 0 ? r - 1 : r;
};
const roundOrNull = (x: number | null, decimals: number) =>
  x === null ? null : round(x, decimals);
const clamp16 = (x: number) => Math.max(-32767, Math.min(32767, roundEven(x)));

/** Which of POSITION_SCALES a star's position is stored with: the finest it fits in. */
function scaleOf(position: readonly number[]): number {
  const far = Math.max(...position.map(Math.abs));
  const k = POSITION_SCALES.findIndex((scale) => Math.round(far * scale) <= 32767);
  if (k < 0) throw new Error(`A position ${far} parsecs out does not fit in int16.`);
  return k;
}

export interface IauName {
  name: string;
  designation: string;
  short: string;
  hip: number | null;
}

/** The IAU Catalog of Star Names. The first two columns are fixed width (names can hold a
    space: Barnard's Star); the rest is read from the end, since a designation can hold one too. */
export function iauNames(text: string): IauName[] {
  const rows: IauName[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line[0] === "#" || line[0] === "$") continue;
    let tokens = line.trim().split(/\s+/);
    if (tokens.at(-1) === "*") tokens = tokens.slice(0, -1);
    const from = (k: number) => tokens[tokens.length - k];
    const [hip, component, idg, con, ident] = [from(5), from(9), from(11), from(10), from(12)];
    const start = line.slice(0, 36).trim().split(/\s+/).filter(Boolean).length;
    const designation = tokens.slice(start, -12).join(" ");
    const name = line.slice(18, 36).trim() || line.slice(0, 18).trim();
    let short = idg !== "_" ? `${idg} ${con}` : ident !== "_" ? `${ident} ${con}` : designation;
    // Proxima Centauri is alpha Cen C, Toliman alpha Cen B.
    if (!["_", "A", "Aa"].includes(component) && short !== designation) short += ` ${component}`;
    rows.push({ name, designation, short, hip: /^\d+$/.test(hip) ? Number(hip) : null });
  }
  return rows;
}

const gaiaId = (s: string | undefined) => {
  const t = (s ?? "").trim();
  return t.startsWith("Gaia DR3") ? BigInt(t.split(" ").at(-1) ?? "").toString() : null;
};
const hipId = (s: string | undefined) => {
  const t = (s ?? "").trim().split(/\s+/);
  return t[0] === "HIP" && /^\d+$/.test(t[1] ?? "") ? Number(t[1]) : null;
};

export interface Star {
  /** The Gaia source id, or minus the Hipparcos number. */
  id: bigint;
  hip: number | null;
  position: Vector;
  velocity: Vector;
  magnitude: number;
  colour: number;
  flags: number;
  distance: number;
}

/** The Gaia set, the Hipparcos stars Gaia lacks, and named and visible stars farther out;
    nearest first. */
export function readStars(raw = RAW): Star[] {
  const out: Star[] = [];
  const inGaia = new Set<bigint>();
  for (const row of csvRows(readFileSync(`${raw}gaia.csv`, "utf8"))) {
    const ra = Number(row.ra);
    const dec = Number(row.dec);
    const parallax = Number(row.parallax);
    const radial = num(row.radial_velocity);
    const id = BigInt(row.source_id);
    inGaia.add(id);
    out.push({
      id,
      hip: row.hip ? Number(row.hip) : null,
      position: galactic(ra, dec, 1000 / parallax),
      velocity: velocity(ra, dec, parallax, Number(row.pmra), Number(row.pmdec), radial),
      magnitude: Number(row.phot_g_mean_mag) + 5 * Math.log10(parallax / 100),
      colour: Number(row.bp_rp),
      flags: radial === null ? 0 : FLAGS.radialVelocity,
      distance: 0,
    });
  }
  const seenHip = new Set(out.flatMap((s) => (s.hip ? [s.hip] : [])));
  const files: [string, number][] = [
    ["hipparcos.csv", 0],
    ["named-far.csv", FLAGS.outside],
    ["visible-far.csv", FLAGS.outside],
  ];
  for (const [name, extra] of files) {
    let rows: CsvRow[];
    try {
      rows = csvRows(readFileSync(`${raw}${name}`, "utf8"));
    } catch {
      continue;
    }
    for (const row of rows) {
      const hip = Number(row.hip);
      if (seenHip.has(hip) || (row.source_id && inGaia.has(BigInt(row.source_id)))) continue;
      seenHip.add(hip);
      const parallax = Number(row.plx);
      const ra = Number(row.ra);
      const dec = Number(row.dec);
      const v = velocity(ra, dec, parallax, Number(row.pm_ra), Number(row.pm_de), null);
      const p0 = galactic(ra, dec, 1000 / parallax);
      // Hipparcos positions are for 1991.25; move them to Gaia's epoch.
      const position = p0.map(
        (x, k) => x + v[k] * KMS_PC_YR * (GAIA_EPOCH - HIPPARCOS_EPOCH),
      ) as Vector;
      // Colour and brightness in Gaia's bands are approximated by V-I and Hp.
      const colour = num(row.v_i) ?? (num(row.b_v) || 0.6) * 1.1;
      out.push({
        id: BigInt(-hip),
        hip,
        position,
        velocity: v,
        magnitude: Number(row.hp_mag) + 5 * Math.log10(parallax / 100),
        colour,
        flags: FLAGS.hipparcos | extra,
        distance: 0,
      });
    }
  }
  for (const s of out) {
    s.flags |= typeOf(s.magnitude, s.colour);
    s.distance = Math.hypot(...s.position);
  }
  return out.sort((a, b) => a.distance - b.distance);
}

export interface Planet {
  row: CsvRow;
  name: string;
  host: string;
  year: number;
  method: number;
  number: Record<string, number | null>;
}
const PLANET_NUMBERS = [
  "pl_orbper",
  "pl_orbsmax",
  "pl_orbeccen",
  "pl_rade",
  "pl_bmasse",
  "pl_eqt",
  "st_teff",
  "st_rad",
  "st_mass",
  "st_lum",
  "sy_dist",
  "ra",
  "dec",
  "sy_vmag",
];

export function readPlanets(raw = RAW): Planet[] {
  return csvRows(readFileSync(`${raw}exoplanets.csv`, "utf8")).map((row) => {
    const method = (METHODS as readonly string[]).indexOf(row.discoverymethod);
    return {
      row,
      name: row.pl_name,
      host: row.hostname,
      year: Number.parseInt(row.disc_year, 10),
      method: method < 0 ? METHODS.length : method,
      number: Object.fromEntries(PLANET_NUMBERS.map((key) => [key, num(row[key])])),
    };
  });
}

/** The conservative habitable zone in AU (Kopparapu et al. 2013, with the Sun's limits):
    from the runaway greenhouse (1.0146 × the Sun's flux at Earth) out to the maximum
    greenhouse (0.3438 ×). The luminosity comes from the catalogue, or from radius and
    temperature. Approximate: the limits also shift a little with the star's temperature. */
export function habitableZone(
  logLuminosity: number | null,
  radius: number | null,
  temperature: number | null,
): [number, number] | null {
  let luminosity: number;
  if (logLuminosity !== null) luminosity = 10 ** logLuminosity;
  else if (radius && temperature) luminosity = radius ** 2 * (temperature / 5772) ** 4;
  else return null;
  return [round(Math.sqrt(luminosity / 1.0146), 4), round(Math.sqrt(luminosity / 0.3438), 4)];
}

/** Python's string order (by code point), for sorting the same way as before. */
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** The exoplanet file, and the stars (indices) that have planets. A system is linked to its
    star by the Gaia DR3 id, or else by the Hipparcos number. Used both by the full build and by
    the daily refresh, which has only the published star files and the Hipparcos map. */
export function planetSystems(
  planets: Planet[],
  names: IauName[],
  ids: readonly string[],
  byHip: Map<number, number>,
): { exoplanets: Exoplanets; hosts: Set<number> } {
  const byGaia = new Map<string, number>();
  ids.forEach((id, k) => {
    if (!id.startsWith("-") && id !== "0") byGaia.set(id, k);
  });
  const byDesignation = new Map(names.map((n) => [n.designation, n]));
  const nameOfHip = new Map(names.flatMap((n) => (n.hip ? [[n.hip, n] as const] : [])));
  const systems = new Map<string, SystemRow>();
  const sorted = [...planets].sort((a, b) => a.year - b.year || byCodePoint(a.name, b.name));
  for (const p of sorted) {
    if (systems.has(p.host)) continue;
    const gaia = gaiaId(p.row.gaia_dr3_id);
    const hip = hipId(p.row.hip_name);
    const star =
      (gaia === null ? undefined : byGaia.get(gaia)) ??
      (hip === null ? undefined : byHip.get(hip)) ??
      -1;
    const iau = byDesignation.get(p.host) ?? (hip === null ? undefined : nameOfHip.get(hip));
    const n = p.number;
    const distance = n.sy_dist;
    systems.set(p.host, {
      name: p.host,
      iau: iau?.name ?? null,
      position: distance ? galactic(n.ra ?? 0, n.dec ?? 0, distance) : null,
      distance,
      temperature: n.st_teff,
      radius: n.st_rad,
      mass: n.st_mass,
      spectrum: p.row.st_spectype || null,
      magnitudeV: n.sy_vmag,
      gaia,
      star,
      habitableZone: habitableZone(n.st_lum, n.st_rad, n.st_teff),
      method: p.method,
      year: p.year,
      stars: Number.parseInt(p.row.sy_snum || "1", 10) || 1,
    });
  }
  const systemIndex = new Map([...systems.keys()].map((host, k) => [host, k]));
  const list = [...systems.values()];
  const column = <K extends keyof SystemRow>(key: K) => list.map((s) => s[key]);
  const rounded = (key: "distance" | "temperature" | "radius" | "mass" | "magnitudeV", d: number) =>
    list.map((s) => roundOrNull(s[key], d));
  const coordinate = (k: number) => list.map((s) => (s.position ? round(s.position[k], 3) : null));
  const planetColumn = (key: string, d: number) =>
    planets.map((p) => roundOrNull(p.number[key], d));
  const exoplanets: Exoplanets = {
    systems: {
      name: column("name"),
      iau: column("iau"),
      x: coordinate(0),
      y: coordinate(1),
      z: coordinate(2),
      distance: rounded("distance", 2),
      temperature: rounded("temperature", 0),
      radius: rounded("radius", 3),
      mass: rounded("mass", 3),
      spectrum: column("spectrum"),
      magnitudeV: rounded("magnitudeV", 2),
      gaia: column("gaia"),
      star: column("star"),
      habitableZone: column("habitableZone"),
      method: column("method"),
      year: column("year"),
      stars: column("stars"),
    },
    planets: {
      name: planets.map((p) => p.name),
      system: planets.map((p) => systemIndex.get(p.host) ?? -1),
      method: planets.map((p) => p.method),
      year: planets.map((p) => p.year),
      period: planetColumn("pl_orbper", 4),
      a: planetColumn("pl_orbsmax", 5),
      e: planetColumn("pl_orbeccen", 3),
      // Radius only where it is measured (the planet passes in front of its star), mass only
      // where it is measured: the archive fills the gaps from a mass-radius relation.
      radius: planets.map((p) =>
        p.row.tran_flag === "1" ? roundOrNull(p.number.pl_rade, 3) : null,
      ),
      mass: planets.map((p) =>
        p.row.pl_bmassprov === "M-R relationship" ? null : roundOrNull(p.number.pl_bmasse, 3),
      ),
      minimumMass: planets.map((p) =>
        p.row.pl_bmassprov.startsWith("Msin") && p.row.pl_bmassprov !== "Msin(i)/sin(i)" ? 1 : 0,
      ),
      temperature: planetColumn("pl_eqt", 0),
      facility: planets.map((p) => p.row.disc_facility),
    },
  };
  return { exoplanets, hosts: new Set(list.flatMap((s) => (s.star >= 0 ? [s.star] : []))) };
}
interface SystemRow {
  name: string;
  iau: string | null;
  position: Vector | null;
  distance: number | null;
  temperature: number | null;
  radius: number | null;
  mass: number | null;
  spectrum: string | null;
  magnitudeV: number | null;
  gaia: string | null;
  star: number;
  habitableZone: [number, number] | null;
  method: number;
  year: number;
  stars: number;
}

const count = (list: Star[], test: (s: Star) => boolean) => list.filter(test).length;
const isoMinute = (file: string) => `${statSync(file).mtime.toISOString().slice(0, 16)}+00:00`;

export function build(raw = RAW, out = OUT): StarMeta {
  ensureDir(out);
  const stars = readStars(raw);
  const names = iauNames(readFileSync(`${raw}iau-csn.txt`, "utf8"));
  const planets = readPlanets(raw);
  const ids = stars.map((s) => s.id.toString());
  const byHip = new Map<number, number>();
  stars.forEach((s, k) => {
    if (s.hip) byHip.set(s.hip, k);
  });
  writeFileSync(HIP_MAP, JSON.stringify(Object.fromEntries(byHip)));
  const { exoplanets, hosts } = planetSystems(planets, names, ids, byHip);
  for (const k of hosts) stars[k].flags |= FLAGS.host;

  // Proper names on the stars (by Hipparcos number, or for a planet host by its designation).
  const systemStar = new Map(
    exoplanets.systems.name.map((name, k) => [name, exoplanets.systems.star[k]]),
  );
  const named: StarName[] = [];
  for (const n of names) {
    let k = n.hip ? (byHip.get(n.hip) ?? -1) : -1;
    if (k < 0) k = systemStar.get(n.designation) ?? -1;
    if (k >= 0 && !(stars[k].flags & FLAGS.named)) {
      stars[k].flags |= FLAGS.named;
      named.push([k, n.name, n.short]);
    }
  }
  named.sort((a, b) => a[0] - b[0]);

  // Stars: one binary file of columns, all packed as integers.
  const n = stars.length;
  const columns: [keyof StarMeta["layout"], Block["type"], number[]][] = [
    [
      "position",
      "h",
      stars.flatMap((s) =>
        s.position.map((c) => Math.round(c * POSITION_SCALES[scaleOf(s.position)])),
      ),
    ],
    ["scale", "B", stars.map((s) => scaleOf(s.position))],
    ["velocity", "h", stars.flatMap((s) => s.velocity.map((c) => clamp16(c * 50)))],
    ["magnitude", "h", stars.map((s) => roundEven(s.magnitude * 1000))],
    ["colour", "h", stars.map((s) => clamp16(s.colour * 1000))],
    ["flags", "B", stars.map((s) => s.flags)],
  ];
  const size = { f: 4, h: 2, B: 1 };
  const layout = {} as StarMeta["layout"];
  let length = 0;
  for (const [key, type, values] of columns) {
    length = Math.ceil(length / 4) * 4;
    layout[key] = { offset: length, type };
    length += values.length * size[type];
  }
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);
  for (const [key, type, values] of columns) {
    const at = layout[key].offset;
    values.forEach((v, i) => {
      if (type === "f") view.setFloat32(at + i * 4, v, true);
      else if (type === "h") view.setInt16(at + i * 2, v, true);
      else view.setUint8(at + i, v);
    });
  }
  writeFileSync(`${out}stars.bin`, new Uint8Array(buffer));
  writeFileSync(`${out}ids.bin`, new Uint8Array(BigInt64Array.from(stars, (s) => s.id).buffer));

  const sample = stars.filter((s) => !(s.flags & FLAGS.outside));
  const meta: StarMeta = {
    fetched: isoMinute(`${raw}exoplanets.csv`),
    starsFetched: statSync(`${raw}gaia.csv`).mtime.toISOString().slice(0, 10),
    n,
    layout,
    epoch: GAIA_EPOCH,
    inSample: sample.length,
    fromHipparcos: count(sample, (s) => Boolean(s.flags & FLAGS.hipparcos)),
    namedFar: count(stars, (s) => Boolean(s.flags & FLAGS.outside && s.flags & FLAGS.named)),
    visibleFar: count(stars, (s) => Boolean(s.flags & FLAGS.outside && !(s.flags & FLAGS.named))),
    withRadialVelocity: count(sample, (s) => Boolean(s.flags & FLAGS.radialVelocity)),
    perType: STAR_TYPES.map((_, k) => count(sample, (s) => (s.flags & 7) === k)),
    named: named.length,
    planets: planets.length,
    systems: exoplanets.systems.name.length,
    flags: { ...FLAGS },
  };
  writeJson(`${out}meta.json`, meta);
  writeJson(`${out}names.json`, named);
  writeJson(`${out}exoplanets.json`, exoplanets);
  console.log(
    `  ${n} stars (${sample.length} in the sample, ${meta.fromHipparcos} from Hipparcos, ` +
      `${meta.namedFar} named and ${meta.visibleFar} visible farther out), ${named.length} named, ` +
      `${planets.length} planets in ${meta.systems} systems`,
  );
  console.log(`  ${sizesIn(out)}`);
  return meta;
}

/** Rebuild only the exoplanets, from a fresh download and the published star files (the daily
    job has no Gaia download). Refuses an answer with far fewer planets than before. */
export function refreshPlanets(raw = RAW, out = OUT): StarMeta {
  const meta = JSON.parse(readFileSync(`${out}meta.json`, "utf8")) as StarMeta;
  const idBytes = readFileSync(`${out}ids.bin`);
  const ids = [...new BigInt64Array(idBytes.buffer, idBytes.byteOffset, meta.n)].map((id) =>
    id.toString(),
  );
  const planets = readPlanets(raw);
  if (planets.length < 0.9 * meta.planets) {
    throw new Error(
      `Only ${planets.length} planets, against ${meta.planets} last time. Keeping the old.`,
    );
  }
  const hipMap = JSON.parse(readFileSync(HIP_MAP, "utf8")) as Record<string, number>;
  const byHip = new Map(Object.entries(hipMap).map(([h, k]) => [Number(h), k]));
  const names = iauNames(readFileSync(`${raw}iau-csn.txt`, "utf8"));
  const { exoplanets, hosts } = planetSystems(planets, names, ids, byHip);
  // The host flag on the stars, in place in the binary file.
  const data = readFileSync(`${out}stars.bin`);
  const at = meta.layout.flags.offset;
  for (let k = 0; k < meta.n; k++) {
    data[at + k] = (data[at + k] & ~FLAGS.host & 0xff) | (hosts.has(k) ? FLAGS.host : 0);
  }
  writeFileSync(`${out}stars.bin`, data);
  meta.fetched = isoMinute(`${raw}exoplanets.csv`);
  meta.planets = planets.length;
  meta.systems = exoplanets.systems.name.length;
  writeJson(`${out}meta.json`, meta);
  writeJson(`${out}exoplanets.json`, exoplanets);
  console.log(`  ${planets.length} planets in ${meta.systems} systems`);
  return meta;
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") build();
  else if (command === "planets") refreshPlanets();
  else {
    console.error(
      "Usage: node pipeline/stars.ts fetch [gaia hipparcos names far visible exoplanets] | build | planets",
    );
    process.exitCode = 1;
  }
}

/* The black holes: download the sources and build the files the page reads.

    node pipeline/black-holes.ts fetch [s-stars smbh smbh3 blackcat gaia mergers]
    node pipeline/black-holes.ts build     # to public/data/black-holes/
    node pipeline/black-holes.ts mergers   # only the mergers, fresh (the daily job)

Sources, all open:
- The S stars round Sagittarius A*, the black hole at the centre of the Milky Way: orbits of 40
  stars from 25 years of measurements (Gillessen et al. 2017, VizieR J/ApJ/837/30). The orbits
  were fitted with a black hole of 4.28 million solar masses at 8.32 kpc, so those two numbers
  are used here as well.
- Black holes in X-ray binaries in the Milky Way (BlackCAT, Corral-Santana et al. 2016, VizieR
  J/A+A/587/A61), those with a measured distance.
- Gaia BH1, BH2 and BH3, the dormant black holes Gaia found from the wobble of their companion
  star: positions from Gaia DR3, distances and masses from the discovery papers.
- Black hole masses in other galaxies (van den Bosch 2016, VizieR J/ApJ/831/134).
- Black holes that merged, measured by their gravitational waves (LIGO, Virgo and KAGRA: the
  cumulative GWTC catalogue from the Gravitational Wave Open Science Center).

Coordinates are galactic, like levels 3 and 4: x towards the centre of the Milky Way, z towards
the north galactic pole, the Sun at the origin; parsecs for the Milky Way, Mpc for galaxies.
These catalogues change rarely, so this is built by hand, except the mergers, which grow with
every observing run. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";

import type {
  CentreFile,
  GalaxyHole,
  HoleMeta,
  MergerColumns,
  NearbyHole,
  SStar,
} from "../src/scripts/black-holes/data.ts";
import { orbitSpeed } from "../src/scripts/black-holes/physics.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";
import { DATA_DIR, RAW_DIR } from "./shared/paths.ts";
import { type Vector, equatorialUnit, galacticOfEquatorial, toGalactic } from "./shared/sky.ts";
import { numberOf, vizier, vizierRows } from "./shared/vizier.ts";

export const RAW = `${RAW_DIR}black-holes/`;
export const OUT = `${DATA_DIR}black-holes/`;

const SMBH = {
  "-source": "J/ApJ/831/134/table2",
  "-out": "Name,Dist,logBHMass,E_logBHMass,e_logBHMass,logsigma,Meth",
  "-out.add": "_RA,_DE",
};
const QUERIES: Record<string, Record<string, string>> = {
  "s-stars.tsv": {
    "-source": "J/ApJ/837/30/table3",
    "-out": "Star,f_Star,a,e,i,Omega,w,Tp,Per,SpT,Kmag",
  },
  "smbh.tsv": SMBH,
  // Table 3: masses whose galaxy photometry is incomplete; it has Andromeda.
  "smbh3.tsv": { ...SMBH, "-source": "J/ApJ/831/134/table3" },
  "blackcat.tsv": {
    "-source": "J/A+A/587/A61/tablea1",
    "-out": "Name,l_Dist,Dist,e_Dist,GLON,GLAT",
  },
};
const GWTC = "https://gwosc.org/eventapi/json/GWTC/";
const GAIA_TAP = "https://gea.esac.esa.int/tap-server/tap/sync";

/** Sagittarius A*: position (ICRS, degrees) and the mass and distance (pc) the S-star orbits
    were fitted with (Gillessen et al. 2017). */
export const SAGITTARIUS = { ra: 266.416837, dec: -29.007811, mass: 4.28e6, distance: 8320 };
/** Gaia's dormant black holes: Gaia DR3 source id, distance (pc) and mass (solar masses) from the
    discovery papers (El-Badry et al. 2023a, 2023b; Gaia Collaboration, Panuzzo et al. 2024). */
const GAIA_HOLES: Record<string, { id: string; distance: number; mass: number; source: string }> = {
  "Gaia BH1": {
    id: "4373465352415301632",
    distance: 480,
    mass: 9.62,
    source: "El-Badry mfl. 2023",
  },
  "Gaia BH2": {
    id: "5870569352746779008",
    distance: 1160,
    mass: 8.94,
    source: "El-Badry mfl. 2023",
  },
  "Gaia BH3": {
    id: "4318465066420528000",
    distance: 590,
    mass: 32.7,
    source: "Gaia-samarbeidet 2024",
  },
};
/** Cygnus X-1 is not a transient, so it is not in BlackCAT: position from SIMBAD (HD 226868),
    distance and mass from Miller-Jones et al. 2021. */
const CYGNUS_X1 = {
  ra: 299.590316,
  dec: 35.201604,
  distance: 2220,
  mass: 21.2,
  source: "Miller-Jones mfl. 2021",
};
/** Familiar names for some of the X-ray binaries in BlackCAT. */
const XRB_NAMES: Record<string, string> = {
  "GS 2023+338": "V404 Cygni",
  "3A 0620-003": "A0620-00",
  "GRS 1915+105": "GRS 1915+105",
  "XTE J1118+480": "XTE J1118+480",
  "GRO J0422+32": "GRO J0422+32",
  "XTE J1550-564": "XTE J1550-564",
};
/** Galaxies by their catalogue name: Norwegian name, English Wikipedia title. */
const GALAXY_NAMES: Record<string, [string, string]> = {
  NGC4486: ["M87", "Messier 87"],
  NGC0224: ["Andromedagalaksen", "Andromeda Galaxy"],
  NGC0221: ["M32", "Messier 32"],
  NGC3031: ["Bodes galakse", "Bode's Galaxy"],
  NGC5128: ["Centaurus A", "Centaurus A"],
  NGC4594: ["Sombrerogalaksen", "Sombrero Galaxy"],
  NGC4258: ["M106", "Messier 106"],
  NGC5194: ["Malstrømgalaksen", "Whirlpool Galaxy"],
  NGC0598: ["Triangelgalaksen", "Triangulum Galaxy"],
  NGC4649: ["M60", "Messier 60"],
  NGC4374: ["M84", "Messier 84"],
  NGC4889: ["NGC 4889, i Comahopen", "NGC 4889"],
  NGC1277: ["NGC 1277", "NGC 1277"],
  NGC3115: ["Spindelgalaksen", "NGC 3115"],
  NGC4736: ["M94", "Messier 94"],
  NGC5055: ["Solsikkegalaksen", "Sunflower Galaxy"],
  NGC4826: ["Svart øye-galaksen", "Black Eye Galaxy"],
  NGC1068: ["M77", "Messier 77"],
  NGC4472: ["M49", "Messier 49"],
  NGC4552: ["M89", "Messier 89"],
  NGC3379: ["M105", "Messier 105"],
};

const G_MSUN_C2_KM = 1.476625; // G M_sun / c^2 in km
const KM_PER_AU = 149597870.7;
const RADIANS = Math.PI / 180;

const roundAll = (v: readonly number[], decimals: number) =>
  v.map((x) => round(x, decimals)) as Vector;

/** Unit vectors (galactic) towards north and east on the sky at (ra, dec), and away from us. */
export function skyBasis(raDeg: number, decDeg: number): [Vector, Vector, Vector] {
  const a = raDeg * RADIANS;
  const d = decDeg * RADIANS;
  const east = [-Math.sin(a), Math.cos(a), 0];
  const north = [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)];
  return [toGalactic(north), toGalactic(east), toGalactic(equatorialUnit(raDeg, decDeg))];
}

/** The orbit's P (towards pericentre) and Q (90 degrees on, in the direction of motion), in
    galactic coordinates. The angles are the usual ones for orbits seen on the sky: the node
    counted from north through east, z away from us (Thiele-Innes). */
export function orbitVectors(
  inclination: number,
  node: number,
  periapsis: number,
  [north, east, away]: readonly [Vector, Vector, Vector],
): [Vector, Vector] {
  const i = inclination * RADIANS;
  const om = node * RADIANS;
  const w = periapsis * RADIANS;
  const p = [
    Math.cos(w) * Math.cos(om) - Math.sin(w) * Math.sin(om) * Math.cos(i),
    Math.cos(w) * Math.sin(om) + Math.sin(w) * Math.cos(om) * Math.cos(i),
    Math.sin(w) * Math.sin(i),
  ];
  const q = [
    -Math.sin(w) * Math.cos(om) - Math.cos(w) * Math.sin(om) * Math.cos(i),
    -Math.sin(w) * Math.sin(om) + Math.cos(w) * Math.cos(om) * Math.cos(i),
    Math.cos(w) * Math.sin(i),
  ];
  const toSky = (v: number[]): Vector => {
    const [x, y, z] = [0, 1, 2].map((k) => v[0] * north[k] + v[1] * east[k] + v[2] * away[k]);
    return [x, y, z];
  };
  return [toSky(p), toSky(q)];
}

export function sStars(text: string): SStar[] {
  const basis = skyBasis(SAGITTARIUS.ra, SAGITTARIUS.dec);
  const out: SStar[] = [];
  for (const row of vizierRows(text)) {
    const [a, e, period, pericentreYear] = ["a", "e", "Per", "Tp"].map((k) => numberOf(row[k]));
    if (a === null || e === null || period === null || pericentreYear === null) continue;
    if (!(e >= 0 && e < 1)) continue;
    const inclination = Number(row.i);
    const [p, q] = orbitVectors(inclination, Number(row.Omega), Number(row.w), basis);
    const au = a * SAGITTARIUS.distance; // an angle of 1 arcsec at 1 pc is 1 AU
    const pericentre = au * (1 - e);
    const type = (row.SpT ?? "").trim();
    out.push({
      name: row.Star.trim(),
      a: round(au, 2),
      e,
      period,
      pericentreYear,
      inclination,
      axisP: roundAll(p, 6),
      axisQ: roundAll(q, 6),
      pericentre: round(pericentre, 2),
      topSpeed: round(orbitSpeed(SAGITTARIUS.mass, au, pericentre), 1),
      magnitudeK: numberOf(row.Kmag),
      kind: type === "e" ? "early" : type === "l" ? "late" : "",
    });
  }
  return out.sort((x, y) => x.period - y.period);
}

/** Gaia's answer to the query for the dormant black holes: rows of [source_id, ra, dec]. */
interface GaiaAnswer {
  data: [string, number, number][];
}

/** Gaia's answer, with the source ids kept as text: they are too big for a JavaScript number. */
export const parseGaia = (text: string): GaiaAnswer =>
  JSON.parse(text.replace(/\[\s*(\d{16,})\s*,/g, '["$1",')) as GaiaAnswer;

export function nearbyHoles(blackcat: string, gaia: GaiaAnswer): NearbyHole[] {
  const out: NearbyHole[] = [];
  const byId = new Map(gaia.data.map((r) => [String(r[0]), r]));
  for (const [name, { id, distance, mass, source }] of Object.entries(GAIA_HOLES)) {
    const row = byId.get(id);
    if (!row) throw new Error(`Gaia has no ${name}`);
    out.push({
      name,
      catalogue: null,
      wiki: name,
      distance,
      approximate: false,
      mass,
      position: roundAll(galacticOfEquatorial(row[1], row[2], distance), 2),
      source: `Gaia DR3 (posisjon), ${source}`,
      kind: "dormant",
    });
  }
  out.push({
    name: "Cygnus X-1",
    catalogue: null,
    wiki: "Cygnus X-1",
    distance: CYGNUS_X1.distance,
    approximate: false,
    mass: CYGNUS_X1.mass,
    position: roundAll(galacticOfEquatorial(CYGNUS_X1.ra, CYGNUS_X1.dec, CYGNUS_X1.distance), 2),
    source: CYGNUS_X1.source,
    kind: "x-ray",
  });
  for (const row of vizierRows(blackcat)) {
    const kpc = numberOf(row.Dist);
    const limit = (row.l_Dist ?? "").trim();
    if (kpc === null || limit === "<" || limit === ">") continue;
    const lon = Number(row.GLON) * RADIANS;
    const lat = Number(row.GLAT) * RADIANS;
    const pc = kpc * 1000;
    const raw = row.Name.trim();
    const name = XRB_NAMES[raw] ?? raw;
    out.push({
      name,
      catalogue: name === raw ? null : raw,
      wiki: XRB_NAMES[raw] ? name : null,
      distance: pc,
      approximate: limit === "~",
      mass: null,
      position: roundAll(
        [
          pc * Math.cos(lat) * Math.cos(lon),
          pc * Math.cos(lat) * Math.sin(lon),
          pc * Math.sin(lat),
        ],
        1,
      ),
      source: "BlackCAT (Corral-Santana mfl. 2016)",
      kind: "x-ray",
    });
  }
  return out.sort((a, b) => a.distance - b.distance);
}

/** Display name and English Wikipedia title (null when unsure there is one). */
export function galaxyName(raw: string): [string, string | null] {
  if (GALAXY_NAMES[raw]) return GALAXY_NAMES[raw];
  const m = /^(NGC|IC|UGC|Mrk|PGC)0*(\d+[A-Z]?)$/.exec(raw);
  return m ? [`${m[1]} ${m[2]}`, `${m[1]} ${m[2]}`] : [raw, null];
}

/** Black holes in other galaxies. A measurement whose lower error equals the value is an upper
    limit (the catalogue gives 0 with the limit as the upper error); those are kept, marked,
    with the limit as the mass. */
export function galaxyHoles(...texts: string[]): GalaxyHole[] {
  const out: GalaxyHole[] = [];
  const seen = new Set<string>();
  for (const text of texts) {
    for (const row of vizierRows(text)) {
      const raw = row.Name.trim();
      const distance = numberOf(row.Dist);
      const logMass = numberOf(row.logBHMass);
      const upper = numberOf(row.E_logBHMass);
      const lower = numberOf(row.e_logBHMass);
      // The Milky Way itself is Sagittarius A*.
      if (distance === null || logMass === null || distance < 0.1 || seen.has(raw)) continue;
      seen.add(raw);
      const limit = lower !== null && Math.abs(lower - logMass) < 1e-6;
      const [name, wiki] = galaxyName(raw);
      // The speed of the stars round the middle (σ), where the catalogue has it.
      const logSigma = row.logsigma === undefined ? null : numberOf(row.logsigma);
      out.push({
        name,
        wiki,
        distance,
        logMass: round(limit ? logMass + (upper ?? 0) : logMass, 2),
        upperLimit: limit,
        method: row.Meth.trim(),
        ...(logSigma === null ? {} : { logSigma: round(logSigma, 2) }),
        position: roundAll(galacticOfEquatorial(Number(row._RA), Number(row._DE), distance), 4),
      });
    }
  }
  return out.sort((a, b) => a.distance - b.distance);
}

/** Two black holes, a black hole and a neutron star, or two neutron stars: anything below three
    solar masses is taken to be a neutron star. */
export const kindOf = (m1: number, m2: number): "BBH" | "NSBH" | "BNS" =>
  m1 < 3 ? "BNS" : m2 < 3 ? "NSBH" : "BBH";

interface GwtcEvent {
  commonName: string;
  mass_1_source?: number | null;
  mass_2_source?: number | null;
  final_mass_source?: number | null;
  luminosity_distance?: number | null;
  redshift?: number | null;
  chirp_mass_source?: number | null;
  network_matched_filter_snr?: number | null;
  "catalog.shortName"?: string;
}

export function mergers(data: { events: Record<string, GwtcEvent> }): MergerColumns {
  const rows = Object.values(data.events)
    .filter((ev) => ev.mass_1_source && ev.mass_2_source && ev.luminosity_distance)
    .map((ev) => {
      const name = ev.commonName;
      const m1 = ev.mass_1_source as number;
      const m2 = ev.mass_2_source as number;
      return {
        name,
        date: `20${name.slice(2, 4)}-${name.slice(4, 6)}-${name.slice(6, 8)}`,
        mass1: m1,
        mass2: m2,
        finalMass: ev.final_mass_source ?? null,
        distance: ev.luminosity_distance as number,
        redshift: ev.redshift ?? null,
        chirpMass: ev.chirp_mass_source ?? null,
        snr: ev.network_matched_filter_snr ?? null,
        kind: kindOf(m1, m2),
        catalogue: ev["catalog.shortName"] ?? "",
      };
    })
    .sort((a, b) =>
      a.date + a.name < b.date + b.name ? -1 : a.date + a.name > b.date + b.name ? 1 : 0,
    );
  const column = <K extends keyof (typeof rows)[number]>(k: K) => rows.map((r) => r[k]);
  return {
    name: column("name"),
    date: column("date"),
    mass1: column("mass1"),
    mass2: column("mass2"),
    finalMass: column("finalMass"),
    distance: column("distance"),
    redshift: column("redshift"),
    chirpMass: column("chirpMass"),
    snr: column("snr"),
    kind: column("kind"),
    catalogue: column("catalogue"),
  };
}

const perKind = (gw: MergerColumns) => ({
  BBH: gw.kind.filter((k) => k === "BBH").length,
  NSBH: gw.kind.filter((k) => k === "NSBH").length,
  BNS: gw.kind.filter((k) => k === "BNS").length,
});
const today = () => new Date().toISOString().slice(0, 10);
const readRaw = (name: string) => readFileSync(`${RAW}${name}`, "utf8");

export function build(): void {
  ensureDir(OUT);
  const stars = sStars(readRaw("s-stars.tsv"));
  const centre: CentreFile = {
    sagittarius: {
      ...SAGITTARIUS,
      schwarzschildAu: (2 * G_MSUN_C2_KM * SAGITTARIUS.mass) / KM_PER_AU,
      position: roundAll(
        galacticOfEquatorial(SAGITTARIUS.ra, SAGITTARIUS.dec, SAGITTARIUS.distance),
        2,
      ),
    },
    stars,
  };
  const nearby = nearbyHoles(readRaw("blackcat.tsv"), parseGaia(readRaw("gaia-bh.json")));
  const galaxies = galaxyHoles(readRaw("smbh.tsv"), readRaw("smbh3.tsv"));
  const gw = mergers(JSON.parse(readRaw("gwtc.json")));
  const meta: HoleMeta = {
    fetched: today(),
    sStars: stars.length,
    nearby: nearby.length,
    galaxies: galaxies.filter((b) => !b.upperLimit).length,
    galaxyLimits: galaxies.filter((b) => b.upperLimit).length,
    mergers: gw.name.length,
    perKind: perKind(gw),
  };
  writeJson(`${OUT}centre.json`, centre);
  writeJson(`${OUT}nearby.json`, nearby);
  writeJson(`${OUT}galaxies.json`, galaxies);
  writeJson(`${OUT}mergers.json`, gw);
  writeJson(`${OUT}meta.json`, meta);
  console.log(`  ${JSON.stringify(meta)}`);
  console.log(`  ${sizesIn(OUT)}`);
}

async function fetchMergers(): Promise<void> {
  console.log("Fetching gwtc.json ...");
  const data = JSON.parse(await getText(GWTC, { timeoutSeconds: 300 }));
  if (Object.keys(data.events ?? {}).length < 100) throw new Error("GWOSC gave too few events");
  writeFileSync(`${RAW}gwtc.json`, JSON.stringify(data));
}

export async function fetchRaw(only: string[] = []): Promise<void> {
  ensureDir(RAW);
  const wanted = (step: string) => !only.length || only.includes(step);
  for (const [name, params] of Object.entries(QUERIES)) {
    if (!wanted(name.split(".")[0])) continue;
    console.log(`Fetching ${name} ...`);
    writeFileSync(`${RAW}${name}`, await vizier(params));
  }
  if (wanted("gaia")) {
    console.log("Fetching gaia-bh.json ...");
    const ids = Object.values(GAIA_HOLES)
      .map((h) => h.id)
      .join(", ");
    const text = await getText(GAIA_TAP, {
      timeoutSeconds: 300,
      form: {
        REQUEST: "doQuery",
        LANG: "ADQL",
        FORMAT: "json",
        QUERY: `SELECT source_id, ra, dec FROM gaiadr3.gaia_source WHERE source_id IN (${ids})`,
      },
    });
    const data = parseGaia(text);
    const n = Object.keys(GAIA_HOLES).length;
    if (data.data.length !== n)
      throw new Error(`Gaia gave ${data.data.length} of ${n} black holes`);
    writeFileSync(`${RAW}gaia-bh.json`, text);
  }
  if (wanted("mergers")) await fetchMergers();
}

/** Only the mergers, from a fresh download (the other catalogues are built by hand). Used by
    the scheduled job, which has the published files but not the raw downloads. */
export async function refreshMergers(): Promise<void> {
  ensureDir(RAW);
  await fetchMergers();
  const gw = mergers(JSON.parse(readRaw("gwtc.json")));
  writeJson(`${OUT}mergers.json`, gw);
  const metaFile = `${OUT}meta.json`;
  const meta = (existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, "utf8")) : {}) as HoleMeta;
  writeJson(metaFile, {
    ...meta,
    mergers: gw.name.length,
    perKind: perKind(gw),
    mergersFetched: today(),
  });
  console.log(`${gw.name.length} mergers`);
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") build();
  else if (command === "mergers") await refreshMergers();
  else {
    console.error(
      "Usage: node pipeline/black-holes.ts fetch [s-stars smbh smbh3 blackcat gaia mergers] | build | mergers",
    );
    process.exitCode = 1;
  }
}

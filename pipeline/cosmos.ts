/* Level 5, the clusters, and level 6, the observable universe: download the sources and build
   the files the pages read.

       node pipeline/cosmos.ts fetch [mcxc psz2 abell mscc dr16q erass1 pantheon]   # to data/raw/cosmos/
       node pipeline/cosmos.ts build                                # to public/data/cosmos/

   Sources, all open (VizieR, CDS):
   - MCXC (Piffaretti et al. 2011, J/A+A/534/A109): 1 743 galaxy clusters found by their X-rays,
     with redshift and mass (M500, the mass inside the radius where the cluster is 500 times
     denser than the universe on average).
   - PSZ2 (Planck Collaboration 2016, J/A+A/594/A27): clusters found by Planck through the shadow
     they cast in the cosmic microwave background, with mass where the redshift is known.
   - MSCC (Chow-Martínez et al. 2014, J/MNRAS/445/4073): 601 superclusters of Abell clusters out
     to redshift 0.15, with their members, and the Abell clusters with redshift it was built from.
   - SDSS DR16Q (Lyke et al. 2020, VII/289): 750 000 quasars, the brightest objects in the
     universe, out to redshift 7. A sample of them is kept, and every one beyond redshift 5.
   - eRASS1 (Bulbul et al. 2024, J/A+A/685/A106): 12 247 galaxy clusters and groups that
     eROSITA found in the first half-year of its X-ray survey, over the western half of the
     galactic sky. Only where they are on the sky and their redshift are kept, for a map.
   - Pantheon+ (Scolnic et al. 2022, Brout et al. 2022; the data release on GitHub,
     PantheonPlusSH0ES/DataRelease): the distances to 1 550 type Ia supernovae, the Hubble
     diagram that shows the expansion speeding up. Only redshift, distance and its error are kept.

   Distances are comoving, with the Planck 2018 values (src/scripts/cosmos/cosmology.ts).
   Coordinates are galactic in megaparsecs, like level 4: x towards the centre of the Milky Way,
   z towards the north galactic pole, the Sun at the origin.

   The catalogues change only with a new release, so this is run by hand. */

import { readFileSync, statSync, writeFileSync } from "node:fs";
import {
  AGE,
  CMB_DISTANCE,
  CMB_REDSHIFT,
  DARK_ENERGY,
  HORIZON,
  HUBBLE,
  MATTER,
  MLY_PER_MPC,
  RADIATION,
  comoving,
  lookback,
} from "../src/scripts/cosmos/cosmology.ts";
import { DATA_DIR, RAW_DIR } from "./shared/paths.ts";
import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { seededRandom, shuffle } from "./shared/random.ts";
import { equatorialToGalactic, galacticXyz } from "./shared/sky.ts";
import { numberOf, vizier, vizierRows, type VizierRow } from "./shared/vizier.ts";
import { getBytes } from "./shared/http.ts";

const RAW = `${RAW_DIR}cosmos/`;
export const OUT = `${DATA_DIR}cosmos/`;

const QUERIES: Record<string, Record<string, string>> = {
  "mcxc.tsv": {
    "-source": "J/A+A/534/A109/mcxc",
    "-out": "MCXC,OName,AName,z,M500,L500,R500",
    "-out.add": "_Glon,_Glat",
  },
  "psz2.tsv": { "-source": "J/A+A/594/A27/psz2", "-out": "Name,GLON,GLAT,z,MSZ,MCXC,SNR" },
  "abell.tsv": {
    "-source": "J/MNRAS/445/4073/cat",
    "-out": "ACO,m_ACO,z,MSCC",
    "-out.add": "_Glon,_Glat",
  },
  "mscc.tsv": {
    "-source": "J/MNRAS/445/4073/mscc",
    "-out": "Seq,Nm,z,dmax,memCl",
    "-out.add": "_Glon,_Glat",
  },
  "dr16q.tsv": { "-source": "VII/289/dr16q", "-out": "SDSS,z", "-out.add": "_Glon,_Glat" },
  "erass1.tsv": {
    "-source": "J/A+A/685/A106/emain",
    "-out": "zBest,M500",
    "-out.add": "_Glon,_Glat",
  },
};

/** Pantheon+ (Scolnic mfl. 2022, Brout mfl. 2022): distances to 1 550 type Ia supernovae. */
const PANTHEON =
  "https://raw.githubusercontent.com/PantheonPlusSH0ES/DataRelease/main/Pantheon%2B_Data/4_DISTANCES_AND_COVAR/Pantheon%2BSH0ES.dat";

// ---------- helpers ----------

const numberOrNull = (s: string | undefined): number | null => {
  if (s === undefined || s.trim() === "") return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
};

const position = (lon: number, lat: number, z: number) =>
  galacticXyz(lon, lat, comoving(z)).map((v) => round(v, 2)) as [number, number, number];

type Names = readonly [no: string, en: string];

/** Clusters everybody has heard of, by their Abell number: Norwegian name, English Wikipedia
    title. Abell 3627 is the Norma cluster in the Great Attractor. */
const FAMOUS: Record<string, Names> = {
  A1656: ["Comahopen", "Coma Cluster"],
  A0426: ["Perseushopen", "Perseus Cluster"],
  A1060: ["Hydrahopen", "Hydra Cluster"],
  A3526: ["Kentaurhopen", "Centaurus Cluster"],
  A3627: ["Normahopen", "Norma Cluster"],
  A2151: ["Herkuleshopen", "Hercules Cluster"],
  A2199: ["Abell 2199", "Abell 2199"],
  A1689: ["Abell 1689", "Abell 1689"],
  A2218: ["Abell 2218", "Abell 2218"],
  A3558: ["Shapley 8", "Abell 3558"],
  A2029: ["Abell 2029", "Abell 2029"],
  A0262: ["Abell 262", "Abell 262"],
  A0754: ["Abell 754", "Abell 754"],
  A1367: ["Løvehopen", "Leo Cluster"],
  A0085: ["Abell 85", "Abell 85"],
  A2142: ["Abell 2142", "Abell 2142"],
};
/** Clusters named in the X-ray catalogue by something other than an Abell number. */
const FAMOUS_X: Record<string, Names> = {
  Virgo: ["Virgohopen", "Virgo Cluster"],
  Coma: ["Comahopen", "Coma Cluster"],
  "1ES0657": ["Kulehopen", "Bullet Cluster"],
  "El Gordo": ["El Gordo", "El Gordo (galaxy cluster)"],
  Fornax: ["Fornaxhopen", "Fornax Cluster"],
  Ophiuchus: ["Slangebærerhopen", "Ophiuchus Cluster"],
};
/** Superclusters with a name, by one cluster known to belong to them. */
const SUPER: Record<string, Names> = {
  A3558: ["Shapley-superhopen", "Shapley Supercluster"],
  A2065: ["Corona Borealis-superhopen", "Corona Borealis Supercluster"],
  A2151: ["Herkules-superhopen", "Hercules Supercluster"],
  A0426: ["Perseus–Fiskene-superhopen", "Perseus–Pisces Supercluster"],
  A1656: ["Coma-superhopen", "Coma Supercluster"],
  A3266: ["Horologium–Reticulum-superhopen", "Horologium-Reticulum Supercluster"],
  A1367: ["Coma-superhopen", "Coma Supercluster"],
  A1185: ["Leo-superhopen", "Leo Supercluster"],
  A2734: ["Sculptor-superhopen", "Sculptor Supercluster"],
  A1795: ["Bootes-superhopen", "Boötes Supercluster"],
};

/** A0426, A426, ABELL 426 and A0426B all become A0426. */
export function abellId(s: string): string {
  const m = /\bA(?:BELL)?\s*0*(\d{1,4})/.exec(s.toUpperCase());
  return m ? `A${m[1].padStart(4, "0")}` : "";
}

/** The component letter when the catalogue splits an Abell cluster in parts: "A3558 (B)" gives
    B; the main part, with no letter or A, gives "". */
export function abellPart(s: string): string {
  const m = /\bA(?:BELL)?\s*0*\d{1,4}\s*\(?([A-Z])\)?\b/.exec(s.toUpperCase());
  return m && m[1] !== "A" ? m[1] : "";
}

export function famousX(names: string): Names | null {
  const lower = names.toLowerCase();
  for (const [key, value] of Object.entries(FAMOUS_X))
    if (lower.includes(key.toLowerCase())) return value;
  return null;
}

// ---------- clusters ----------

/** Which catalogue a cluster comes from. */
const Catalogue = { XRay: 0, Planck: 1, Abell: 2 } as const;
type Catalogue = (typeof Catalogue)[keyof typeof Catalogue];

/** The clusters as columns, one entry per cluster. */
interface ClusterColumns {
  x: number[];
  y: number[];
  z: number[];
  redshift: number[];
  /** M500 in 10^14 solar masses, or null when not measured. */
  mass: (number | null)[];
  catalogue: Catalogue[];
  name: string[];
  /** The English Wikipedia title, for the famous ones. */
  nameEn: string[];
  id: string[];
  /** The Abell number (A0426), or "". */
  abell: string[];
}

interface Supercluster {
  number: number;
  name: string;
  nameEn: string;
  centre: [number, number, number];
  redshift: number;
  /** Member clusters, as the catalogue counts them. */
  count: number;
  /** The distance between the two members furthest apart, in Mpc. */
  length: number | null;
  memberPositions: [number, number, number][];
  members: string[];
}

interface Catalogues {
  mcxc: VizierRow[];
  psz2: VizierRow[];
  abell: VizierRow[];
  mscc: VizierRow[];
}

/** The clusters from the three catalogues, without doubles, and the superclusters. */
function buildClusters({ mcxc, psz2, abell, mscc }: Catalogues) {
  const cols: ClusterColumns = {
    x: [],
    y: [],
    z: [],
    redshift: [],
    mass: [],
    catalogue: [],
    name: [],
    nameEn: [],
    id: [],
    abell: [],
  };
  const add = (
    xyz: number[],
    z: number,
    mass: number | null,
    catalogue: Catalogue,
    names: Names | null,
    plain: string,
    id: string,
    abellNumber = "",
  ) => {
    cols.x.push(xyz[0]);
    cols.y.push(xyz[1]);
    cols.z.push(xyz[2]);
    cols.redshift.push(round(z, 4));
    cols.mass.push(mass === null ? null : round(mass, 3));
    cols.catalogue.push(catalogue);
    cols.name.push(names ? names[0] : plain);
    cols.nameEn.push(names ? names[1] : "");
    cols.id.push(id);
    cols.abell.push(abellNumber);
  };

  // X-ray clusters first: they have the best masses.
  for (const r of mcxc) {
    const z = numberOrNull(r.z);
    if (!z || z <= 0) continue;
    const a = abellId(r.AName);
    const part = abellPart(r.AName);
    const names = (part ? null : FAMOUS[a]) ?? famousX(`${r.OName} ${r.AName}`);
    const plain = a ? `Abell ${Number(a.slice(1))}${part ? ` ${part}` : ""}` : "";
    add(
      position(Number(r._Glon), Number(r._Glat), z),
      z,
      numberOrNull(r.M500),
      Catalogue.XRay,
      names,
      plain,
      `MCXC ${r.MCXC}`,
      a,
    );
  }
  const inMcxc = new Set(mcxc.map((r) => r.MCXC.trim()));
  // Planck clusters not already in MCXC, with a redshift.
  for (const r of psz2) {
    const z = numberOrNull(r.z);
    if (!z || z <= 0 || (r.MCXC.trim() && inMcxc.has(r.MCXC.trim()))) continue;
    add(
      position(Number(r.GLON), Number(r.GLAT), z),
      z,
      numberOrNull(r.MSZ),
      Catalogue.Planck,
      famousX(r.Name),
      "",
      r.Name.trim(),
    );
  }

  // Abell clusters not already there (within 2 Mpc of one): optical, so no mass.
  const CELL = 4;
  const cellOf = (p: number[]) => p.map((v) => Math.floor(v / CELL));
  const grid = new Map<string, number[][]>();
  cols.x.forEach((_, i) => {
    const p = [cols.x[i], cols.y[i], cols.z[i]];
    const key = cellOf(p).join(",");
    grid.set(key, [...(grid.get(key) ?? []), p]);
  });
  const near = (p: number[], r = 2) => {
    const [cx, cy, cz] = cellOf(p);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++)
          for (const q of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? [])
            if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < r) return true;
    return false;
  };

  const abellPositions = new Map<string, [number, number, number]>();
  const bySupercluster = new Map<number, [string, [number, number, number]][]>();
  for (const r of abell) {
    const z = numberOrNull(r.z);
    if (!z || z <= 0) continue;
    const id = `A${String(Number(r.ACO.slice(1))).padStart(4, "0")}`;
    const component = r.m_ACO.trim();
    const p = position(Number(r._Glon), Number(r._Glat), z);
    abellPositions.set(id + component, p);
    if (!abellPositions.has(id)) abellPositions.set(id, p);
    // The supercluster it belongs to (0 or blank: none). The member lists in the supercluster
    // table are cut short with "..." when they are long, so this is the list.
    const sc = /^\d+$/.test(r.MSCC.trim()) ? Number(r.MSCC) : 0;
    if (sc) bySupercluster.set(sc, [...(bySupercluster.get(sc) ?? []), [id + component, p]]);
    if (near(p)) continue;
    const part = component.replace("A", "");
    const names = part ? null : (FAMOUS[id] ?? null);
    add(
      p,
      z,
      null,
      Catalogue.Abell,
      names,
      `Abell ${Number(id.slice(1))}${part ? ` ${part}` : ""}`,
      `ACO ${Number(id.slice(1))}${part}`,
      id,
    );
  }

  // A name is given once: to the first that got it (the X-ray clusters come first).
  const used = new Set<string>();
  cols.name.forEach((name, i) => {
    if (name && used.has(name)) cols.name[i] = cols.nameEn[i] = "";
    used.add(name);
  });

  // Superclusters: centre, size and the positions of their member clusters.
  const superclusters: Supercluster[] = [];
  for (const r of mscc) {
    const own = bySupercluster.get(Number(r.Seq)) ?? [];
    const z = numberOrNull(r.z);
    if (!own.length || !z) continue;
    const members = own.map(([m]) => m);
    const names = members.map((m) => SUPER[abellId(m)]).find(Boolean);
    superclusters.push({
      number: Number(r.Seq),
      name: names?.[0] ?? "",
      nameEn: names?.[1] ?? "",
      centre: position(Number(r._Glon), Number(r._Glat), z),
      redshift: z,
      count: Number(r.Nm),
      length: numberOrNull(r.dmax),
      memberPositions: own.map(([, p]) => p),
      members,
    });
  }
  // A name belongs to the richest supercluster that claims it.
  const seen = new Set<string>();
  for (const s of [...superclusters].sort((a, b) => b.count - a.count)) {
    if (seen.has(s.name)) s.name = s.nameEn = "";
    else if (s.name) seen.add(s.name);
  }
  return { clusters: cols, superclusters, abellInSuperclusters: abellPositions.size };
}

// ---------- quasars ----------

interface QuasarSummary {
  total: number;
  sample: number;
  beyond5: number;
  /** How many in each quarter of redshift, from 0 to 7.5. */
  perQuarterRedshift: number[];
  furthest: number;
}

/** The quasars as 8 bytes each: x, y, z as int16 in units of 0.5 Mpc, and the redshift times
    2000 as uint16. A random sample of keep, plus every one beyond redshift 5, nearest first. */
export function buildQuasars(
  rows: VizierRow[],
  keep = 150000,
  seed = 1957,
): { data: Uint8Array; summary: QuasarSummary } {
  const good: [lon: number, lat: number, z: number][] = [];
  for (const r of rows) {
    const z = numberOrNull(r.z);
    if (z === null || z <= 0.05 || z > 7.6) continue;
    good.push([Number(r._Glon), Number(r._Glat), z]);
  }
  const far = good.filter((g) => g[2] >= 5);
  const rest = shuffle(
    good.filter((g) => g[2] < 5),
    seededRandom(seed),
  );
  const sample = [...rest.slice(0, Math.max(0, keep - far.length)), ...far].sort(
    (a, b) => a[2] - b[2],
  );
  const data = new Uint8Array(sample.length * 8);
  const view = new DataView(data.buffer);
  sample.forEach(([lon, lat, z], i) => {
    const [x, y, zz] = galacticXyz(lon, lat, comoving(z));
    view.setInt16(i * 8, Math.round(x * 2), true);
    view.setInt16(i * 8 + 2, Math.round(y * 2), true);
    view.setInt16(i * 8 + 4, Math.round(zz * 2), true);
    view.setUint16(i * 8 + 6, Math.round(z * 2000), true);
  });
  const perQuarterRedshift = Array.from({ length: 30 }, () => 0);
  for (const [, , z] of good) perQuarterRedshift[Math.min(29, Math.floor(z * 4))]++;
  return {
    data,
    summary: {
      total: good.length,
      sample: sample.length,
      beyond5: far.length,
      perQuarterRedshift,
      furthest: round(
        good.reduce((m, g) => Math.max(m, g[2]), 0),
        3,
      ),
    },
  };
}

// ---------- landmarks ----------

/** Record holders and landmarks, by position and redshift from the discovery papers. */
const LANDMARKS: readonly {
  name: string;
  ra: number;
  dec: number;
  z: number;
  what: Names;
  source: string;
}[] = [
  {
    name: "JADES-GS-z14-0",
    ra: 53.08294,
    dec: -27.85563,
    z: 14.32,
    source: "Carniani mfl. 2024",
    what: [
      "En av de fjerneste galaksene som er målt, sett med James Webb-teleskopet.",
      "One of the most distant galaxies ever measured, seen with the James Webb telescope.",
    ],
  },
  {
    name: "GN-z11",
    ra: 189.10604,
    dec: 62.24204,
    z: 10.6,
    source: "Bunker mfl. 2023",
    what: [
      "Galaksen Hubble fant i 2016, målt nøyaktig med James Webb i 2023.",
      "The galaxy Hubble found in 2016, measured precisely with James Webb in 2023.",
    ],
  },
  {
    name: "J0313−1806",
    ra: 48.43267,
    dec: -18.11011,
    z: 7.642,
    source: "Wang mfl. 2021",
    what: [
      "En av de fjerneste kjente kvasarene, drevet av et svart hull på 1,6 milliarder solmasser.",
      "One of the most distant known quasars, powered by a black hole of 1.6 billion solar masses.",
    ],
  },
  {
    name: "ULAS J1342+0928",
    ra: 205.53375,
    dec: 9.47739,
    z: 7.541,
    source: "Bañados mfl. 2018",
    what: [
      "Kvasar med et svart hull på 800 millioner solmasser, bare 690 millioner år etter Big Bang. Da den ble funnet i 2017, var den den fjerneste kjente kvasaren.",
      "A quasar with a black hole of 800 million solar masses, only 690 million years after the Big Bang. When it was found in 2017, it was the most distant known quasar.",
    ],
  },
  {
    name: "Hubble Ultra Deep Field",
    ra: 53.1625,
    dec: -27.7914,
    z: 0,
    source: "Beckwith mfl. 2006",
    what: [
      "Retningen Hubble stirret mot i fire måneder og fant omtrent 10 000 galakser i en flekk på himmelen en tidel så stor som fullmånen.",
      "The direction Hubble stared at for four months, finding about 10,000 galaxies in a patch of sky a tenth the size of the full Moon.",
    ],
  },
];

interface Landmark {
  name: string;
  /** 0 for a direction rather than a thing (drawn out to the edge). */
  redshift: number;
  position: [number, number, number];
  lon: number;
  lat: number;
  /** Mpc, now. */
  distance: number;
  /** Gyr, or null for a direction. */
  lookback: number | null;
  what: string;
  whatEn: string;
  source: string;
}

function landmarks(): Landmark[] {
  return LANDMARKS.map(({ name, ra, dec, z, what, source }) => {
    const [lon, lat] = equatorialToGalactic(ra, dec);
    const distance = z ? comoving(z) : HORIZON;
    return {
      name,
      redshift: z,
      position: galacticXyz(lon, lat, distance).map((v) => round(v, 1)) as [number, number, number],
      lon: round(lon, 3),
      lat: round(lat, 3),
      distance: round(distance, 1),
      lookback: z ? round(lookback(z), 3) : null,
      what: what[0],
      whatEn: what[1],
      source,
    };
  });
}

// ---------- eRASS1 ----------

/** The eRASS1 clusters as galactic longitude and latitude (0.1°) and redshift (0.001). */
export function buildErass(rows: VizierRow[]): { l: number[]; b: number[]; z: number[] } {
  const out = { l: [] as number[], b: [] as number[], z: [] as number[] };
  for (const r of rows) {
    const l = numberOf(r._Glon);
    const b = numberOf(r._Glat);
    const z = numberOf(r.zBest);
    if (l === null || b === null || z === null || z <= 0) continue;
    out.l.push(round(l, 1));
    out.b.push(round(b, 1));
    out.z.push(round(z, 3));
  }
  return out;
}

// ---------- supernovae ----------

/** The Hubble diagram from Pantheon+: redshift (zHD, corrected for our own motion and the
    galaxies' own), distance modulus with the Cepheid zero point, and its error without the
    shared systematics. Only the cosmology sample (z > 0.01, no calibrators), and each supernova
    once, even when several surveys saw it. Sorted by redshift. */
export function buildSupernovae(text: string): { z: number[]; mu: number[]; err: number[] } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const head = lines[0].trim().split(/\s+/);
  const col = (name: string) => head.indexOf(name);
  const [cid, z, mu, err, calibrator] = [
    "CID",
    "zHD",
    "MU_SH0ES",
    "MU_SH0ES_ERR_DIAG",
    "IS_CALIBRATOR",
  ].map(col);
  const seen = new Set<string>();
  const rows: [number, number, number][] = [];
  for (const line of lines.slice(1)) {
    const v = line.trim().split(/\s+/);
    const zz = Number(v[z]);
    if (seen.has(v[cid]) || v[calibrator] === "1" || !(zz > 0.01)) continue;
    seen.add(v[cid]);
    rows.push([zz, Number(v[mu]), Number(v[err])]);
  }
  rows.sort((a, b) => a[0] - b[0]);
  return {
    z: rows.map((r) => round(r[0], 5)),
    mu: rows.map((r) => round(r[1], 3)),
    err: rows.map((r) => round(r[2], 3)),
  };
}

// ---------- build and fetch ----------

const gly = (mpc: number) => ((mpc * MLY_PER_MPC) / 1000).toFixed(2);
const readRows = (name: string) => vizierRows(readFileSync(`${RAW}${name}`, "utf8"));
const today = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function build(): void {
  ensureDir(OUT);
  const { clusters, superclusters, abellInSuperclusters } = buildClusters({
    mcxc: readRows("mcxc.tsv"),
    psz2: readRows("psz2.tsv"),
    abell: readRows("abell.tsv"),
    mscc: readRows("mscc.tsv"),
  });
  const quasars = buildQuasars(readRows("dr16q.tsv"));
  const n = clusters.x.length;
  const meta = {
    fetched: today(statSync(`${RAW}mcxc.tsv`).mtimeMs),
    cosmology: {
      hubble: HUBBLE,
      matter: MATTER,
      radiation: round(RADIATION, 7),
      darkEnergy: round(DARK_ENERGY, 7),
    },
    age: round(AGE, 4),
    horizon: round(HORIZON, 1),
    cmbRedshift: CMB_REDSHIFT,
    cmbDistance: round(CMB_DISTANCE, 1),
    cmbTime: round(AGE - lookback(CMB_REDSHIFT), 7),
    clusters: n,
    perCatalogue: [0, 1, 2].map((c) => clusters.catalogue.filter((k) => k === c).length),
    withMass: clusters.mass.filter((m) => m !== null).length,
    superclusters: superclusters.length,
    abellInSuperclusters,
    quasars: quasars.summary,
  };
  writeJson(`${OUT}meta.json`, meta);
  writeJson(`${OUT}clusters.json`, clusters);
  writeJson(`${OUT}superclusters.json`, superclusters);
  writeJson(`${OUT}landmarks.json`, landmarks());
  writeFileSync(`${OUT}quasars.bin`, quasars.data);
  const erass = buildErass(readRows("erass1.tsv"));
  writeJson(`${OUT}erass1.json`, erass);
  console.log(`  ${erass.l.length} eRASS1 clusters`);
  const supernovae = buildSupernovae(readFileSync(`${RAW}pantheon.dat`, "utf8"));
  writeJson(`${OUT}supernovae.json`, supernovae);
  console.log(`  ${supernovae.z.length} Pantheon+ supernovae`);

  const named = [...new Set(superclusters.map((s) => s.name).filter(Boolean))].sort();
  const q = quasars.summary;
  console.log(
    `  ${n} clusters [${meta.perCatalogue}], ${meta.withMass} with mass; ${superclusters.length} superclusters, named: ${named.join(", ")}`,
  );
  console.log(
    `  ${q.sample} of ${q.total} quasars, ${q.beyond5} beyond z = 5, furthest z = ${q.furthest}`,
  );
  console.log(
    `  Age ${AGE.toFixed(3)} Gyr, horizon ${gly(HORIZON)} Gly, background radiation ${gly(CMB_DISTANCE)} Gly`,
  );
  console.log(`  ${sizesIn(OUT)}`);
}

async function fetchRaw(only: string[] = []): Promise<void> {
  ensureDir(RAW);
  for (const [name, params] of Object.entries(QUERIES)) {
    if (only.length && !only.includes(name.split(".")[0])) continue;
    console.log(`Fetching ${name} ...`);
    const data = await vizier(params);
    writeFileSync(`${RAW}${name}`, data);
    console.log(`  ${name}: ${vizierRows(new TextDecoder().decode(data)).length} rows`);
  }
  if (!only.length || only.includes("pantheon")) {
    console.log("Fetching pantheon.dat ...");
    writeFileSync(`${RAW}pantheon.dat`, await getBytes(PANTHEON));
  }
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") build();
  else {
    console.error(
      "Usage: node pipeline/cosmos.ts fetch [mcxc psz2 abell mscc dr16q erass1 pantheon] | build",
    );
    process.exitCode = 1;
  }
}

/* Level 4, the galaxies: download the sources and build the files the page reads.

    node pipeline/galaxies.ts fetch     # to data/raw/galaxies/
    node pipeline/galaxies.ts build     # to public/data/galaxies/

Sources, both open (VizieR, CDS):
- Updated Nearby Galaxy Catalog (Karachentsev, Makarov & Kaisina 2013, J/AJ/145/101): every
  known galaxy within about 11 Mpc, each with its own distance measurement.
- 2MASS Redshift Survey (Huchra et al. 2012, J/ApJS/199/26): the 44 599 brightest galaxies in
  the near infrared over the whole sky, with redshifts. Their distance is the redshift divided
  by the Hubble constant, so it is approximate (see `redshiftDistance`).

Coordinates are galactic, like level 3, in megaparsecs: x towards the centre of the Milky Way,
z towards the north galactic pole, the Sun at the origin.

The galaxies change only with a new catalogue, so this is built by hand. */

import { readFileSync, statSync, writeFileSync } from "node:fs";

import { ensureDir, round, sizesIn, writeJson } from "./shared/files.ts";
import { DATA_DIR, RAW_DIR } from "./shared/paths.ts";
import { galacticXyz } from "./shared/sky.ts";
import { vizier, vizierRows } from "./shared/vizier.ts";
import type {
  ClusterLabel,
  GalaxyMeta,
  NearbyGalaxy,
  SurveyColumns,
} from "../src/scripts/galaxies/data.ts";

export const RAW = `${RAW_DIR}galaxies/`;
export const OUT = `${DATA_DIR}galaxies/`;

const QUERIES: Record<string, Record<string, string>> = {
  "ungc.tsv": {
    "-source": "J/AJ/145/101/catalog",
    "-out": "Name,a26,Kmag,TT,HRV,Dist,A26,i,MHI,Vlg,Ti1,SimbadName",
    "-out.add": "_Glon,_Glat",
  },
  "2mrs.tsv": {
    "-source": "J/ApJS/199/26/table3",
    "-out": "ID,GLON,GLAT,Kcmag,b/a,type,cz,e_cz,CAT",
  },
};

export const HUBBLE = 70; // km/s per Mpc
export const LIGHT_SPEED_KMS = 299792.458;
const MATTER = 0.3; // flat universe with dark energy (the usual round values)
const SECONDS_PER_MYR = 3.15576e13;
const KM_PER_MPC = 3.085677581491367e19;

/** Galaxy clusters to label, by the 2MASS id of their central galaxy in 2MRS (position and
    redshift then come from the catalogue). `wiki` is the English Wikipedia title. */
const CLUSTERS: Record<string, { name: string; nameEn: string; galaxy: string; wiki: string }> = {
  "12304942+1223279": {
    name: "Virgohopen",
    nameEn: "Virgo Cluster",
    galaxy: "M87",
    wiki: "Virgo Cluster",
  },
  "12593570+2757338": {
    name: "Comahopen",
    nameEn: "Coma Cluster",
    galaxy: "NGC 4874",
    wiki: "Coma Cluster",
  },
  "03194823+4130420": {
    name: "Perseushopen",
    nameEn: "Perseus Cluster",
    galaxy: "NGC 1275",
    wiki: "Perseus Cluster",
  },
  "10364282-2731420": {
    name: "Hydrahopen",
    nameEn: "Hydra Cluster",
    galaxy: "NGC 3311",
    wiki: "Hydra Cluster",
  },
  "12484927-4118399": {
    name: "Kentaurhopen",
    nameEn: "Centaurus Cluster",
    galaxy: "NGC 4696",
    wiki: "Centaurus Cluster",
  },
  "16150386-6054261": {
    name: "Normahopen, i Den store attraktoren",
    nameEn: "Norma Cluster, in the Great Attractor",
    galaxy: "ESO 137-6",
    wiki: "Norma Cluster",
  },
  "01072493+3224452": {
    name: "Perseus–Fiskene-kjeden",
    nameEn: "Perseus–Pisces chain",
    galaxy: "NGC 383",
    wiki: "Perseus–Pisces Supercluster",
  },
  "16283827+3933049": {
    name: "Herkuleshopen",
    nameEn: "Hercules Cluster",
    galaxy: "NGC 6166",
    wiki: "Hercules Cluster",
  },
};

/** Galaxy types from the morphological T-type (de Vaucouleurs): spirals, ellipticals,
    lenticulars and dwarf spheroidals (which the nearby catalogue gives as -3), irregulars, and
    unknown (2MRS codes an unclassified galaxy as 98). */
export const GROUPS = [
  "Spiraler",
  "Elliptiske",
  "Linseformede og sfæroidale",
  "Irregulære",
  "Ukjent type",
];
export const GROUPS_EN = [
  "Spirals",
  "Ellipticals",
  "Lenticulars and spheroidals",
  "Irregulars",
  "Unknown type",
];

/** Familiar galaxies in the nearby catalogue: Norwegian name, English Wikipedia title. */
const KNOWN: Record<string, [string, string]> = {
  "Milky Way": ["Melkeveien", "Milky Way"],
  LMC: ["Den store magellanske sky", "Large Magellanic Cloud"],
  SMC: ["Den lille magellanske sky", "Small Magellanic Cloud"],
  "Sag dSph": ["Skytten-dvergen", "Sagittarius Dwarf Spheroidal Galaxy"],
  MESSIER031: ["Andromedagalaksen", "Andromeda Galaxy"],
  MESSIER033: ["Triangelgalaksen", "Triangulum Galaxy"],
  MESSIER081: ["Bodes galakse", "Bode's Galaxy"],
  MESSIER082: ["Cigargalaksen", "Cigar Galaxy"],
  NGC5128: ["Centaurus A", "Centaurus A"],
  NGC0253: ["Sculptorgalaksen", "Sculptor Galaxy"],
  MESSIER101: ["Pinnehjulsgalaksen", "Pinwheel Galaxy"],
  NGC5194: ["Malstrømgalaksen", "Whirlpool Galaxy"],
  NGC4594: ["Sombrerogalaksen", "Sombrero Galaxy"],
  NGC5236: ["Sørlige pinnehjul", "Southern Pinwheel Galaxy"],
  NGC4826: ["Svart øye-galaksen", "Black Eye Galaxy"],
  MESSIER032: ["M32", "Messier 32"],
};

export function groupOf(tType: number | null): number {
  if (tType === null || tType > 11) return 4;
  if (tType <= -4) return 1;
  if (tType <= 0) return 2;
  return tType <= 8 ? 0 : 3;
}

/** Display name and English Wikipedia title for a galaxy in the nearby catalogue. */
export function nearbyName(name: string): [string, string] {
  if (KNOWN[name]) return KNOWN[name];
  const m = /^(MESSIER|NGC|IC|UGC|PGC)0*(\d+)([A-Za-z]?)$/.exec(name);
  if (m) {
    const short = m[1] === "MESSIER" ? `M${m[2]}${m[3]}` : `${m[1]} ${m[2]}${m[3]}`;
    return [short, m[1] === "MESSIER" ? `Messier ${m[2]}` : short];
  }
  return [name, name];
}

/** The name in 2MRS made readable: MESSIER_031 -> M31, NGC_0253 -> NGC 253,
    NGC_6166_NED01 -> NGC 6166, ESO_137-_G_006 -> ESO 137-G006. Galaxies known only by their
    2MASS number (digits and a sign) or a g-number get no name. */
export function surveyName(catalogue: string): string {
  const s = catalogue.trim().replace(/_NED\d+$/, "");
  if (!s || /^\d{8}[+-]\d{7}$/.test(s) || /^g\d{7}[+-]\d{6}$/.test(s)) return "";
  const m = /^(MESSIER|NGC|IC|UGC|PGC)_0*(\d+)([A-Za-z]?)$/.exec(s);
  if (m) return `${m[1] === "MESSIER" ? "M" : `${m[1]} `}${m[2]}${m[3]}`;
  return s
    .replace(/_+/g, " ")
    .replaceAll("- ", "-")
    .replace(/-G (\d)/g, "-G$1")
    .trim();
}

/** Simpson's rule from 0 to z. */
function integrate(f: (z: number) => number, z: number, n = 200): number {
  if (z <= 0) return 0;
  const h = z / n;
  let total = f(0) + f(z);
  for (let k = 1; k < n; k++) total += (k % 2 ? 4 : 2) * f(k * h);
  return (total * h) / 3;
}

const expansion = (z: number) => Math.sqrt(MATTER * (1 + z) ** 3 + 1 - MATTER);

/** Distance in Mpc from the redshift (the comoving distance, in a flat universe with H0 = 70
    and 30 % matter). The expansion is right to a few per cent, but each galaxy's own motion (up
    to a thousand km/s in a cluster) moves it by up to some 15 Mpc along the line of sight:
    clusters look stretched towards us. */
export function redshiftDistance(cz: number): number {
  return (LIGHT_SPEED_KMS / HUBBLE) * integrate((x) => 1 / expansion(x), cz / LIGHT_SPEED_KMS);
}

/** How long the light has travelled, in millions of years. */
export function lookbackMyr(cz: number): number {
  return (
    (KM_PER_MPC / HUBBLE / SECONDS_PER_MYR) *
    integrate((x) => 1 / ((1 + x) * expansion(x)), cz / LIGHT_SPEED_KMS)
  );
}

/** A number from the catalogue, or null when it is blank. */
function numberOf(text: string | undefined): number | null {
  if (text === undefined || text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function buildNearby(rows: Record<string, string>[]): NearbyGalaxy[] {
  const out: NearbyGalaxy[] = [];
  for (const r of rows) {
    const distance = numberOf(r.Dist);
    if (distance === null) continue;
    const [x, y, z] = galacticXyz(Number(r._Glon), Number(r._Glat), distance);
    const [name, wiki] = nearbyName(r.Name);
    const typeT = numberOf(r.TT);
    out.push({
      name,
      catalogue: r.Name,
      wiki,
      group: groupOf(typeT),
      x: round(x, 5),
      y: round(y, 5),
      z: round(z, 5),
      distance,
      diameter: numberOf(r.A26),
      magnitudeK: numberOf(r.Kmag),
      typeT,
      velocity: numberOf(r.Vlg),
      velocityHelio: numberOf(r.HRV),
      inclination: numberOf(r.i),
      logHydrogen: numberOf(r.MHI),
      tidalIndex: numberOf(r.Ti1),
    });
  }
  return out.sort((a, b) => a.distance - b.distance);
}

export function buildSurvey(rows: Record<string, string>[]): {
  survey: SurveyColumns;
  clusters: ClusterLabel[];
} {
  const survey: SurveyColumns = {
    x: [],
    y: [],
    z: [],
    cz: [],
    lookback: [],
    magnitudeK: [],
    group: [],
    name: [],
  };
  const clusters: ClusterLabel[] = [];
  for (const r of rows) {
    const cz = numberOf(r.cz);
    if (cz === null || cz <= 0) continue;
    const distance = redshiftDistance(cz);
    const [x, y, z] = galacticXyz(Number(r.GLON), Number(r.GLAT), distance).map((v) => round(v, 3));
    const type = /^\s*(-?\d+)/.exec(r.type ?? "");
    survey.x.push(x);
    survey.y.push(y);
    survey.z.push(z);
    survey.cz.push(Math.round(cz));
    survey.lookback.push(round(lookbackMyr(cz), 1));
    survey.magnitudeK.push(numberOf(r.Kcmag));
    survey.group.push(groupOf(type ? Number(type[1]) : null));
    survey.name.push(surveyName(r.CAT ?? ""));
    const cluster = CLUSTERS[r.ID];
    if (cluster) {
      clusters.push({ ...cluster, x, y, z, distance: round(distance, 2), cz: Math.round(cz) });
    }
  }
  return { survey, clusters };
}

const countGroups = (groups: number[]) =>
  GROUPS.map((_, k) => groups.filter((g) => g === k).length);

export function build(raw = RAW, out = OUT): void {
  ensureDir(out);
  const nearby = buildNearby(vizierRows(readFileSync(`${raw}ungc.tsv`, "utf8")));
  const { survey, clusters } = buildSurvey(vizierRows(readFileSync(`${raw}2mrs.tsv`, "utf8")));
  let furthest = 0;
  for (let i = 0; i < survey.x.length; i++) {
    furthest = Math.max(furthest, Math.hypot(survey.x[i], survey.y[i], survey.z[i]));
  }
  const meta: GalaxyMeta = {
    fetched: new Date(statSync(`${raw}2mrs.tsv`).mtimeMs).toISOString().slice(0, 10),
    nearby: nearby.length,
    survey: survey.x.length,
    hubble: HUBBLE,
    clusters: clusters.length,
    groups: GROUPS,
    groupsEn: GROUPS_EN,
    perGroupNearby: countGroups(nearby.map((g) => g.group)),
    perGroupSurvey: countGroups(survey.group),
    furthest: round(furthest, 1),
  };
  writeJson(`${out}meta.json`, meta);
  writeJson(`${out}nearby.json`, nearby);
  writeJson(`${out}survey.json`, survey);
  writeJson(`${out}clusters.json`, clusters);
  console.log(
    `  ${nearby.length} nearby galaxies, ${survey.x.length} in 2MRS, ${clusters.length} clusters: ${clusters.map((c) => c.nameEn).join(", ")}`,
  );
  console.log(`  ${sizesIn(out)}`);
}

export async function fetchRaw(only: string[] = []): Promise<void> {
  ensureDir(RAW);
  for (const [name, params] of Object.entries(QUERIES)) {
    if (only.length && !only.includes(name.split(".")[0])) continue;
    console.log(`Fetching ${name} ...`);
    const data = await vizier(params);
    writeFileSync(`${RAW}${name}`, data);
    console.log(`  ${name}: ${vizierRows(new TextDecoder().decode(data)).length} rows`);
  }
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "fetch") await fetchRaw(rest);
  else if (command === "build") build();
  else {
    console.error("Usage: node pipeline/galaxies.ts fetch [ungc 2mrs] | build");
    process.exitCode = 1;
  }
}

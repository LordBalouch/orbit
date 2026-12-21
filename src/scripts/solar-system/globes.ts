/* ORBIT, level 2: how the globes look and turn. The pictures of the surfaces, where they come
   from, which parts no spacecraft has seen, and the planets' poles and spin. */

import { tr } from "../shared/language.ts";
import { DEG, J2000, type Vector } from "./kepler.ts";

/** A globe for the scene; see SolScene.setBodies. */
export interface BodySpec {
  /** Radius, AU. */
  r: number;
  color?: string;
  sun?: boolean;
  /** North pole, an ecliptic unit vector. */
  pole?: Vector;
  /** Faint bands (the gas giants). */
  bands?: number;
  /** Rings in the equator: inner and outer radius, AU. */
  ring?: [number, number];
  map?: string;
  mapHi?: string;
  night?: string;
  /** The longitude in the middle of the picture (0 or 180). */
  mapLon0?: number;
  /** Colour for a grey picture, and its brightness. */
  tint?: string;
  exposure?: number;
  /** Black in the picture means never photographed. */
  gaps?: boolean;
  /** How much of the surface shows through a thick haze (Titan). */
  haze?: number;
  /** A glow at the edge: colour, strength, and how far out a thick atmosphere reaches. */
  atmo?: readonly [string, number, number?];
  ringMap?: string;
}

interface Picture {
  f: string;
  hi?: string;
  night?: string;
  lon0?: number;
  tint?: string;
  exp?: number;
  gaps?: boolean;
  haze?: number;
  atmo?: readonly [string, number, number?];
  ring?: string;
}

/* Pictures of the surfaces (public/img/globes, see the README for sources): file, longitude in
   the middle of the picture, colour for a grey picture, brightness, and whether black means
   never photographed. The planets are coloured maps; most moons are grey mosaics from the
   spacecraft, given their own faint colour. */
export const MAPS: Readonly<Record<string, Picture>> = {
  Mercury: { f: "mercury", hi: "mercury-4k" },
  Venus: { f: "venus", hi: "venus-4k", atmo: ["#f3d9a4", 0.5, 0.03] },
  Earth: { f: "../earth/day", night: "../earth/night", atmo: ["#7cb8ff", 0.9, 0.025] },
  Mars: { f: "mars", hi: "mars-4k", atmo: ["#f0b48a", 0.35] },
  Jupiter: { f: "jupiter", hi: "jupiter-4k", atmo: ["#e8d9c0", 0.3] },
  Saturn: { f: "saturn", hi: "saturn-4k", ring: "saturn-ring.png", atmo: ["#efe0bc", 0.3] },
  Uranus: { f: "uranus", atmo: ["#bdf1f6", 0.45] },
  Neptune: { f: "neptune", atmo: ["#8fb5ff", 0.45] },
  Moon: { f: "moon", hi: "moon-4k" },
  Phobos: { f: "phobos", tint: "#c9b8a6", exp: 0.8 },
  Deimos: { f: "deimos", tint: "#d0c2b0", exp: 0.8 },
  Io: { f: "io", exp: 1.1 },
  Europa: { f: "europa", lon0: 180, tint: "#f2e6d2", exp: 1.15 },
  Ganymede: { f: "ganymede", lon0: 180, exp: 1.2 },
  Callisto: { f: "callisto", lon0: 180, tint: "#d8cbb8", exp: 2.4, gaps: true },
  Mimas: { f: "mimas", exp: 1.25 },
  Enceladus: { f: "enceladus", exp: 1.75 },
  Tethys: { f: "tethys", exp: 1.5 },
  Dione: { f: "dione", exp: 1.3 },
  Rhea: { f: "rhea", exp: 1.3 },
  Iapetus: { f: "iapetus", tint: "#e8dccb", exp: 1.2 },
  // Titan in visible light is an orange haze: the surface (seen by Cassini in near infrared)
  // only shows through faintly.
  Titan: { f: "titan", lon0: 180, tint: "#e0a450", haze: 0.14, atmo: ["#d99a3c", 0.9, 0.08] },
  Miranda: { f: "miranda", gaps: true },
  Ariel: { f: "ariel", gaps: true },
  Umbriel: { f: "umbriel", gaps: true, exp: 0.8 },
  Titania: { f: "titania", gaps: true },
  Oberon: { f: "oberon", gaps: true },
  Triton: { f: "triton", gaps: true, exp: 1.2 },
  Charon: { f: "charon", exp: 1.1 },
  Pluto: { f: "pluto", lon0: 180, gaps: true, tint: "#e6c9a8" },
};
const MAP_DIR = "img/globes/";

/** The picture's part of a globe's spec. */
export function pictureOf(name: string): Partial<BodySpec> {
  const m = MAPS[name];
  if (!m) return {};
  return {
    map: `${MAP_DIR}${m.f}.jpg`,
    mapHi: m.hi && `${MAP_DIR}${m.hi}.jpg`,
    night: m.night && `${MAP_DIR}${m.night}.jpg`,
    mapLon0: m.lon0 ?? 0,
    tint: m.tint,
    exposure: m.exp,
    gaps: m.gaps,
    haze: m.haze,
    atmo: m.atmo,
    ringMap: m.ring && `${MAP_DIR}${m.ring}`,
  };
}

/** Which parts were never photographed, for the panel. */
export function unseen(moon: string, parent: string): string {
  if (parent === "Uranus")
    return tr(
      "Voyager 2 fløy forbi i 1986, da sørpolene til Uranus-månene vendte mot sola. Nordhalvkulene lå i mørke og er aldri fotografert; de er grå på kloden.",
      "Voyager 2 flew past in 1986, when the south poles of Uranus's moons faced the Sun. The northern hemispheres lay in darkness and have never been photographed; they are grey on the globe.",
    );
  if (moon === "Triton")
    return tr(
      "Voyager 2 så bare den sørlige halvkula i 1989. Resten er grå på kloden.",
      "Voyager 2 only saw the southern hemisphere in 1989. The rest is grey on the globe.",
    );
  if (moon === "Pluto")
    return tr(
      "New Horizons fløy forbi i 2015, mens sørpolen lå i vintermørke. Den er grå på kloden.",
      "New Horizons flew past in 2015, while the south pole lay in winter darkness. It is grey on the globe.",
    );
  return "";
}

/** Where each picture comes from. */
export function mapSource(name: string): string {
  const and = tr("og", "and");
  const galileo = `USGS (Galileo ${and} Voyager)`;
  const cassini = `USGS (Cassini ${and} Voyager)`;
  const voyager2 = "NASA/USGS (Voyager 2)";
  const sources: Record<string, string> = {
    Mercury: "Solar System Scope (MESSENGER), CC BY 4.0",
    Venus: `${tr("Solar System Scope, skyene", "Solar System Scope, the clouds")}, CC BY 4.0`,
    Earth: "NASA Blue Marble / Black Marble",
    Mars: "Solar System Scope (Viking/MGS), CC BY 4.0",
    Jupiter: "Solar System Scope (Cassini), CC BY 4.0",
    Saturn: "Solar System Scope (Cassini), CC BY 4.0",
    Uranus: "Solar System Scope, CC BY 4.0",
    Neptune: "Solar System Scope (Voyager 2), CC BY 4.0",
    Moon: "Solar System Scope (LRO), CC BY 4.0",
    Phobos: "NASA/USGS (Viking)",
    Deimos: "NASA/USGS (Viking)",
    Io: galileo,
    Europa: galileo,
    Ganymede: galileo,
    Callisto: galileo,
    Mimas: "DLR / NASA (Cassini)",
    Enceladus: "USGS (Cassini)",
    Tethys: "USGS (Cassini)",
    Dione: cassini,
    Rhea: cassini,
    Iapetus: cassini,
    Titan: tr("USGS (Cassini, nær infrarødt)", "USGS (Cassini, near infrared)"),
    Miranda: voyager2,
    Ariel: voyager2,
    Umbriel: voyager2,
    Titania: voyager2,
    Oberon: voyager2,
    Triton: "USGS (Voyager 2)",
    Charon: "NASA/USGS (New Horizons)",
    Pluto: "USGS (New Horizons)",
  };
  return sources[name] ?? "";
}

/** North poles (RA, Dec, J2000) from the IAU WGCCRE report 2015. */
export const POLES: Readonly<Record<string, readonly [number, number]>> = {
  Mercury: [281.01, 61.45],
  Venus: [272.76, 67.16],
  Earth: [0, 90],
  Mars: [317.681, 52.887],
  Jupiter: [268.057, 64.495],
  Saturn: [40.589, 83.537],
  Uranus: [257.311, -15.175],
  Neptune: [299.36, 43.46],
};
/** The gas giants get faint bands. */
export const BANDS: Readonly<Record<string, number>> = { Jupiter: 0.35, Saturn: 0.18 };
/** The IAU rotation models (WGCCRE 2015): W, the angle of longitude 0 from the node of the
    equator, is w0 + w1 d degrees at d days from J2000. Venus is shown with its clouds, which go
    round in about four days. */
const SPIN: Readonly<Record<string, readonly [number, number]>> = {
  Mercury: [329.5988, 6.1385108],
  Venus: [160.2, -90],
  Earth: [190.147, 360.9856235],
  Mars: [176.049863, 350.891982443],
  Jupiter: [284.95, 870.536],
  Saturn: [38.9, 810.7939024],
  Uranus: [203.81, -501.1600928],
  Neptune: [249.978, 541.1397757],
};

const OBLIQUITY = 23.4392911 * DEG;
/** An equatorial vector in ecliptic coordinates. */
const eclipticOf = (v: readonly number[]): Vector => [
  v[0],
  v[1] * Math.cos(OBLIQUITY) + v[2] * Math.sin(OBLIQUITY),
  -v[1] * Math.sin(OBLIQUITY) + v[2] * Math.cos(OBLIQUITY),
];
/** A direction from RA and Dec (degrees), in ecliptic coordinates. */
export const eclipticDirection = (ra: number, dec: number): Vector =>
  eclipticOf([
    Math.cos(dec * DEG) * Math.cos(ra * DEG),
    Math.cos(dec * DEG) * Math.sin(ra * DEG),
    Math.sin(dec * DEG),
  ]);

/** A planet's axes at Julian day jd: x (longitude 0) and the north pole, ecliptic unit vectors. */
export function planetAxes(name: string, jd: number): [Vector, Vector] {
  const [ra, dec] = POLES[name];
  const [w0, w1] = SPIN[name];
  const a = ra * DEG;
  const d = dec * DEG;
  const W = (w0 + w1 * (jd - J2000)) * DEG;
  const P = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const Q = [-Math.sin(a), Math.cos(a), 0];
  const PQ = [P[1] * Q[2] - P[2] * Q[1], P[2] * Q[0] - P[0] * Q[2], P[0] * Q[1] - P[1] * Q[0]];
  const X = [0, 1, 2].map((c) => Math.cos(W) * Q[c] + Math.sin(W) * PQ[c]);
  return [eclipticOf(X), eclipticOf(P)];
}

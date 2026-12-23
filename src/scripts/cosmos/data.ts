/* ORBIT levels 5 and 6: the data files the two pages read (built by pipeline/cosmos.ts), and the
   galaxies of level 4 moved to this universe's distances. */

import { LIGHT_SPEED_KMS, comoving, lookback } from "./cosmology.ts";

export type Vector = [number, number, number];

/** The clusters, as columns. */
export interface ClusterFile {
  x: number[];
  y: number[];
  z: number[];
  redshift: number[];
  /** M500 in 10^14 solar masses, or null when not measured. */
  mass: (number | null)[];
  /** 0 X-ray (MCXC), 1 Planck (PSZ2), 2 Abell (optical). */
  catalogue: number[];
  /** The Norwegian name, or a catalogue name such as "Abell 2199", or "". */
  name: string[];
  /** The English Wikipedia title, for the famous ones, or "". */
  nameEn: string[];
  id: string[];
  /** The Abell number (A0426), or "". */
  abell: string[];
}

export interface SuperclusterFile {
  number: number;
  name: string;
  nameEn: string;
  centre: Vector;
  redshift: number;
  count: number;
  /** Mpc between the two members furthest apart, or null. */
  length: number | null;
  memberPositions: Vector[];
  members: string[];
}

export interface LandmarkFile {
  name: string;
  /** 0 for a direction (drawn out to the edge). */
  redshift: number;
  position: Vector;
  lon: number;
  lat: number;
  distance: number;
  lookback: number | null;
  what: string;
  whatEn: string;
  source: string;
}

export interface MetaFile {
  clusters: number;
  perCatalogue: number[];
  withMass: number;
  superclusters: number;
}

/** The galaxies of level 4 (galaxies/survey.json): galactic Mpc for H0 = 70, and cz (km/s). */
export interface GalaxyFile {
  x: number[];
  y: number[];
  z: number[];
  cz: number[];
  /** apparent K magnitude */
  magnitudeK: (number | null)[];
}

/** The galaxies of level 4, moved to the distances of this universe: positions (3n, Mpc) and
    how long their light has travelled (Gyr). */
export function galaxiesNow(galaxies: GalaxyFile): {
  n: number;
  positions: Float32Array;
  lookbacks: Float32Array;
} {
  const n = galaxies.x.length;
  const positions = new Float32Array(n * 3);
  const lookbacks = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = Math.hypot(galaxies.x[i], galaxies.y[i], galaxies.z[i]) || 1;
    const z = galaxies.cz[i] / LIGHT_SPEED_KMS;
    const d = comoving(z);
    positions[i * 3] = (galaxies.x[i] / r) * d;
    positions[i * 3 + 1] = (galaxies.y[i] / r) * d;
    positions[i * 3 + 2] = (galaxies.z[i] / r) * d;
    lookbacks[i] = lookback(z);
  }
  return { n, positions, lookbacks };
}

/** Read a selection from the hash: the English key, or the old Norwegian one. */
export function hashSelection(hash: URLSearchParams): string | null {
  return hash.get("select") ?? hash.get("velg");
}

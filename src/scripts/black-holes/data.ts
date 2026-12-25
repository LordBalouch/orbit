/* ORBIT, black holes: the files the page reads, as pipeline/black-holes.ts writes them to
   data/black-holes/. Positions are galactic (x towards the centre of the Milky Way, z towards
   the north galactic pole, the Sun at the origin): parsecs in the Milky Way, Mpc for galaxies. */

type Vector = [number, number, number];

/** An S star on its orbit round Sagittarius A*. */
export interface SStar {
  name: string;
  /** Semi-major axis, AU. */
  a: number;
  e: number;
  /** Years. */
  period: number;
  /** The year of a pericentre. */
  pericentreYear: number;
  /** Degrees. */
  inclination: number;
  /** Unit vectors, galactic: towards the pericentre, and 90 degrees on along the orbit. */
  axisP: Vector;
  axisQ: Vector;
  /** Closest approach, AU, and the speed there, km/s. */
  pericentre: number;
  topSpeed: number;
  magnitudeK: number | null;
  /** Early (young, hot) or late (old, cool) type star, or not known. */
  kind: "early" | "late" | "";
}

/** centre.json */
export interface CentreFile {
  sagittarius: {
    ra: number;
    dec: number;
    /** Solar masses. */
    mass: number;
    /** pc */
    distance: number;
    schwarzschildAu: number;
    /** Galactic pc. */
    position: Vector;
  };
  stars: SStar[];
}

/** nearby.json: black holes in the Milky Way, nearest first. */
export interface NearbyHole {
  name: string;
  /** The catalogue name, when the name shown is another. */
  catalogue: string | null;
  wiki: string | null;
  /** pc */
  distance: number;
  approximate: boolean;
  /** Solar masses, when measured. */
  mass: number | null;
  position: Vector;
  /** In Norwegian ("mfl."). */
  source: string;
  kind: "dormant" | "x-ray";
}

/** galaxies.json: supermassive black holes in other galaxies, nearest first. */
export interface GalaxyHole {
  /** The galaxy, in Norwegian where it has a name of its own. */
  name: string;
  wiki: string | null;
  /** Mpc */
  distance: number;
  /** log10 of the mass in solar masses (the limit, for an upper limit). */
  logMass: number;
  upperLimit: boolean;
  /** How it was measured: star, stars, gas, maser, reverb, CO. */
  method: string;
  /** log10 of the speed of the stars round the middle (σ), km/s, where known. */
  logSigma?: number;
  /** Galactic Mpc. */
  position: Vector;
}

/** mergers.json: the mergers measured by their gravitational waves, as columns, oldest first. */
export interface MergerColumns {
  name: string[];
  date: string[];
  /** Solar masses, in the source's frame. */
  mass1: number[];
  mass2: number[];
  finalMass: (number | null)[];
  /** Luminosity distance, Mpc. */
  distance: number[];
  redshift: (number | null)[];
  chirpMass: (number | null)[];
  snr: (number | null)[];
  kind: ("BBH" | "NSBH" | "BNS")[];
  catalogue: string[];
}

/** meta.json */
export interface HoleMeta {
  fetched: string;
  sStars: number;
  nearby: number;
  galaxies: number;
  galaxyLimits: number;
  mergers: number;
  perKind: { BBH: number; NSBH: number; BNS: number };
  /** When the daily job last fetched the mergers. */
  mergersFetched?: string;
}

/* ORBIT level 4: the files the page reads, as pipeline/galaxies.ts writes them to
   data/galaxies/. Positions are galactic Mpc (x towards the centre of the Milky Way, z towards
   the north galactic pole, the Sun at the origin). */

/** nearby.json: the Updated Nearby Galaxy Catalog, nearest first. */
export interface NearbyGalaxy {
  name: string;
  catalogue: string;
  wiki: string;
  group: number;
  x: number;
  y: number;
  z: number;
  /** Mpc */
  distance: number;
  /** kpc */
  diameter: number | null;
  magnitudeK: number | null;
  typeT: number | null;
  /** km/s, relative to the Local Group */
  velocity: number | null;
  /** km/s, relative to the Sun */
  velocityHelio: number | null;
  inclination: number | null;
  /** log10 of the hydrogen mass in solar masses */
  logHydrogen: number | null;
  tidalIndex: number | null;
}

/** survey.json: the 2MASS Redshift Survey as columns, one array per field. */
export interface SurveyColumns {
  x: number[];
  y: number[];
  z: number[];
  cz: number[];
  /** Myr */
  lookback: number[];
  magnitudeK: (number | null)[];
  group: number[];
  name: string[];
}

/** clusters.json: galaxy clusters to label, at their central galaxy. */
export interface ClusterLabel {
  name: string;
  nameEn: string;
  galaxy: string;
  wiki: string;
  x: number;
  y: number;
  z: number;
  /** Mpc */
  distance: number;
  cz: number;
}

/** meta.json */
export interface GalaxyMeta {
  fetched: string;
  nearby: number;
  survey: number;
  hubble: number;
  clusters: number;
  /** The galaxy types, in Norwegian and English. */
  groups: string[];
  groupsEn: string[];
  perGroupNearby: number[];
  perGroupSurvey: number[];
  /** Mpc */
  furthest: number;
}

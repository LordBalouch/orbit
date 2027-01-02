/* ORBIT, the stars: the files the page reads, as pipeline/stars.ts writes them to
   public/data/stars/. Coordinates are galactic (x towards the centre of the Milky Way, y in the
   direction the Sun moves round it, z towards the north galactic pole), in parsecs; velocities
   in km/s. */

/** Where a column starts in stars.bin, and its type: f float32, h int16, B uint8. */
export interface Block {
  offset: number;
  type: "f" | "h" | "B";
}

/** Bits in the flags column; bits 0–2 hold the type (an index in STAR_TYPES). */
interface StarFlags {
  /** From Hipparcos, not Gaia (the brightest stars). */
  hipparcos: number;
  /** The radial velocity is measured, so the speed is known in full. */
  radialVelocity: number;
  /** Has known planets. */
  host: number;
  /** Has an official IAU name. */
  named: number;
  /** Farther out than 100 parsecs: there only because it is named or the eye can see it. */
  outside: number;
}

/** meta.json */
export interface StarMeta {
  /** When the exoplanets were fetched (ISO time), and the stars (date). */
  fetched: string;
  starsFetched: string;
  /** Stars in stars.bin. */
  n: number;
  /** Columns in stars.bin: positions (3 per star, parsecs × a scale in POSITION_SCALES), which
      scale, velocities (3 per star, km/s × 50),
      absolute G magnitude (× 1000), BP-RP colour (× 1000) and flags. */
  layout: {
    position: Block;
    scale: Block;
    velocity: Block;
    magnitude: Block;
    colour: Block;
    flags: Block;
  };
  /** The year the positions are for. */
  epoch: number;
  /** Stars within 100 parsecs (the sample), and how many of them come from Hipparcos. */
  inSample: number;
  fromHipparcos: number;
  /** Named stars farther out, and other stars farther out that the eye can see. */
  namedFar: number;
  visibleFar: number;
  withRadialVelocity: number;
  /** Stars in the sample per type. */
  perType: number[];
  named: number;
  planets: number;
  systems: number;
  flags: StarFlags;
}

/** names.json: [star index, proper name, short designation], by index. */
export type StarName = [index: number, name: string, short: string];

/** exoplanets.json: one column per key, one row per system or planet. */
export interface Exoplanets {
  systems: {
    /** The host star's name in the archive, and its IAU proper name. */
    name: string[];
    iau: (string | null)[];
    x: (number | null)[];
    y: (number | null)[];
    z: (number | null)[];
    /** Parsecs. */
    distance: (number | null)[];
    /** The star: temperature (K), radius and mass (the Sun's), spectral type, V magnitude. */
    temperature: (number | null)[];
    radius: (number | null)[];
    mass: (number | null)[];
    spectrum: (string | null)[];
    magnitudeV: (number | null)[];
    gaia: (string | null)[];
    /** Index in stars.bin, or -1. */
    star: number[];
    /** The conservative habitable zone, AU. */
    habitableZone: ([number, number] | null)[];
    /** How the first planet was found (an index in METHODS), and when. */
    method: number[];
    year: number[];
    /** Stars in the system. */
    stars: number[];
  };
  planets: {
    name: string[];
    system: number[];
    method: number[];
    year: number[];
    /** Days and AU. */
    period: (number | null)[];
    a: (number | null)[];
    e: (number | null)[];
    /** Earth radii and masses, only where measured. */
    radius: (number | null)[];
    mass: (number | null)[];
    /** 1 when the mass is a minimum mass (M sin i). */
    minimumMass: number[];
    /** Equilibrium temperature, K. */
    temperature: (number | null)[];
    facility: string[];
  };
}

/** constellations.json, from d3-celestial (Olaf Frohn). */
interface Constellation {
  /** The IAU abbreviation, and the Latin and English names. */
  id: string;
  latin: string;
  en: string;
  rank: number;
  /** The stick figure: lines of [ra, dec] degrees, ra from -180 to 180. */
  lines: [number, number][][];
  /** The IAU boundary, [ra, dec] degrees. */
  boundary: [number, number][];
}
export interface ConstellationFile {
  source: string;
  constellations: Constellation[];
}

/** messages.json: the radio messages sent to the stars. */
interface Message {
  name: string;
  nameEn?: string;
  wiki: string;
  /** Date sent, YYYY-MM-DD. */
  sent: string;
  target: string;
  targetEn?: string;
  ra: number;
  dec: number;
  lightYears: number;
}
export interface MessageFile {
  source: string;
  messages: Message[];
}

/** Positions are stored as int16, in parsecs times one of these scales: the finest the star's
    coordinates fit in (the scale column says which). Steps of 0.0003 parsecs within 10 parsecs,
    0.003 within 100 and 0.1 out to 3 276: finer than the error the stored velocities already
    give a star's path over a million years, and half the size of float32. */
export const POSITION_SCALES = [3000, 300, 10] as const;

/** The positions in stars.bin as parsecs, 3 per star. */
export function unpackPositions(meta: StarMeta, buffer: ArrayBuffer, byteOffset = 0): Float32Array {
  const { n, layout } = meta;
  const stored = new Int16Array(buffer, byteOffset + layout.position.offset, n * 3);
  const scale = new Uint8Array(buffer, byteOffset + layout.scale.offset, n);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) out[i] = stored[i] / POSITION_SCALES[scale[(i / 3) | 0]];
  return out;
}

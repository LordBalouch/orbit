/* ORBIT, the solar system: the files the page reads, as pipeline/solar-system.ts writes them to
   public/data/solar-system/. Positions are heliocentric ecliptic J2000, in AU; times are days
   from J2000 (JD 2451545.0) unless they say otherwise. */

/** The Sun, a planet or Pluto, from Wikidata. */
export interface BodyFacts {
  wikidata?: string;
  /** kg */
  mass?: number;
  /** Equatorial radius, m. */
  radius?: number;
  /** Wikipedia titles. */
  wikiNo?: string;
  wikiEn?: string;
}

/** planets.json, one per planet, Mercury to Neptune. */
export interface Planet extends BodyFacts {
  /** English name: Mercury, Venus, Earth (the Earth-Moon barycentre), Mars … */
  name: string;
  /** JPL's Keplerian elements a (AU), e, I, L, long. peri., long. node (degrees) at J2000,
      then their rates per century: 12 numbers. */
  elements: number[];
}

/** small-bodies.json: one column per field, one row per body. */
export interface SmallBodies {
  name: string[];
  spk: number[];
  /** Primary designation: '1', '1P', '2021 AN28'. */
  designation: string[];
  /** JPL's orbit class: MBA, APO, TNO, JFc … */
  class: string[];
  /** Index in GROUPS. */
  group: number[];
  /** Semi-major axis (AU), eccentricity, inclination, longitude of the ascending node,
      argument of perihelion, mean anomaly (degrees), and the epoch of the elements. */
  a: number[];
  e: number[];
  i: number[];
  om: number[];
  w: number[];
  ma: number[];
  epoch: number[];
  /** Absolute magnitude, diameter (km) and albedo, where known. */
  H: (number | null)[];
  diameter: (number | null)[];
  albedo: (number | null)[];
  /** 1 or 0: near-Earth object, potentially hazardous, dwarf planet. */
  neo: number[];
  pha: number[];
  dwarf: number[];
  /** English Wikipedia title, or "". */
  wiki: string[];
}

/** meta.json */
export interface SolarMeta {
  /** When the small bodies were fetched (ISO time). */
  fetched: string;
  /** Small bodies on the page, per group, and known to JPL in all. */
  count: number;
  perGroup: number[];
  known: number;
  sun: BodyFacts;
  pluto: BodyFacts;
  /** SPK-ID to name, for the five dwarf planets. */
  dwarfs: Record<string, string>;
}

/** spacecraft.json, one per spacecraft. */
export interface Spacecraft {
  name: string;
  /** Horizons id and COSPAR designation. */
  id: number;
  cospar: string;
  /** From Wikidata: item, operators, launch date and Norwegian name. */
  wikidata?: string;
  operator?: string;
  launch?: string;
  nameNo?: string;
  wikiNo?: string;
  wikiEn?: string | null;
  /** The day JPL's trajectory starts (ISO date). */
  jplStart: string;
  /** First and last day of the trajectory. */
  t0: number;
  t1: number;
  /** Kept samples: days after t0, and x, y, z for each (AU). */
  t: number[];
  p: number[];
  /** Samples before simplifying. */
  samples: number;
}

/** moons.json, one per large moon: its osculating elements round the planet, sampled every dt
    days from t0, with the angles made continuous so they can be interpolated. */
export interface Moon {
  name: string;
  /** JPL code (301 is the Moon), and the planet it orbits (as in planets.json, or Pluto). */
  code: number;
  parent: string;
  /** Mean radius, km. */
  radius: number | null;
  wikiNo: string;
  wikiEn: string;
  t0: number;
  dt: number;
  /** km */
  a: number[];
  e: number[];
  /** Degrees: inclination, node, argument of periapsis, mean longitude. */
  i: number[];
  om: number[];
  w: number[];
  l: number[];
}

/** A close approach to the Earth. */
export interface Approach {
  jd: number;
  /** As JPL writes it: '2029-Apr-13 21:46' (TDB). */
  date: string;
  /** Nominal, smallest and largest distance (AU), and the speed relative to the Earth (km/s). */
  distance: number;
  distanceMin: number;
  distanceMax: number;
  speed: number;
}

/** An entry on NASA's Sentry risk list. */
interface Risk {
  /** Cumulative impact probability, Palermo scale (cumulative), Torino scale (maximum). */
  probability: number;
  palermo: number;
  torino: number;
  /** The years of the possible impacts: '2178-2290'. */
  years: string;
  impacts: number;
  /** Speed at infinity, km/s. */
  speed: number | null;
  lastSeen: string;
}

export interface NearObject {
  designation: string;
  name: string;
  pha: boolean;
  /** a, e, i, om, w, ma, epoch (days from J2000). */
  elements: number[];
  H: number | null;
  /** Diameter (km), or without one the range for a bright to a dark surface. */
  diameter: number | null;
  diameterRange: [number, number] | null;
  risk: Risk | null;
  approaches: Approach[];
}

/** An object on a list, and for the approach lists the approach that put it there. */
export interface ListItem {
  index: number;
  approach?: number;
}

/** near-earth.json */
export interface NearEarth {
  fetched: string;
  objects: NearObject[];
  lists: { risk: ListItem[]; closest: ListItem[]; next: ListItem[] };
  /** Objects on the Sentry list in all. */
  sentryCount: number;
}

/** A visit in the James Webb telescope's schedule (jwst.json). */
export interface JwstVisit {
  /** Start, ISO time in UTC; duration in seconds. */
  start: string;
  duration: number;
  instrument: string;
  target: string;
  category: string;
  keywords: string;
}

export interface JwstFile {
  source: string;
  fetched: string;
  visits: JwstVisit[];
}

/** The weather in Gale crater, from Curiosity's REMS station (public/data/mars.json). */
export interface MarsWeather {
  station: string;
  latest: {
    date: string;
    sol: number;
    /** The season: the Sun's longitude seen from Mars, 0 = northern spring. */
    ls: number | null;
    min: number | null;
    max: number | null;
    /** Pascal. */
    pressure: number | null;
    groundMin: number | null;
    groundMax: number | null;
    sky: string | null;
    uv: string | null;
    sunrise: string | null;
    sunset: string | null;
  };
  /** [sol, Ls, min °C, max °C, pressure Pa], in time order. */
  sols: [number, number | null, number | null, number | null, number | null][];
}

/** A rover's route: [east longitude, latitude, height in m], a point every 80 m. */
export interface MarsRoute {
  km: number;
  sol: number | null;
  points: [number, number, number][];
}

export interface MarsFile {
  fetched: string;
  weather: MarsWeather;
  routes: Partial<Record<"curiosity" | "perseverance", MarsRoute>>;
}

/** A coronal mass ejection from DONKI (public/data/space-weather.json). */
export interface Cme {
  /** When it left the Sun, UTC. */
  start: string;
  /** km/s. */
  speed: number;
  /** Half its width, degrees. */
  half: number;
  /** Direction: Stonyhurst latitude and longitude (from the Sun–Earth line, positive west). */
  lat: number;
  lon: number;
  /** Where on the Sun it came from, like N25W45. */
  source: string | null;
  /** When the WSA-ENLIL model says it reaches Earth, if it does. */
  earth: string | null;
  glancing: boolean;
  /** [place, arrival] for the planets and spacecraft it reaches, in order. */
  impacts: [string, string][];
}

export interface SpaceWeatherFile {
  fetched: string;
  /** When the picture public/img/sun/hmi.jpg was fetched. */
  hmi: string | null;
  cmes: Cme[];
}

/** comets.json: the comets passing the Sun within a year back and two ahead. Elements for the
    Sun-centred ecliptic J2000; tp is a Julian day. */
export interface CometsFile {
  fetched: string;
  comets: {
    name: string;
    pdes: string;
    q: number;
    e: number;
    i: number;
    node: number;
    peri: number;
    tp: number;
    M1: number;
    K1: number;
  }[];
}

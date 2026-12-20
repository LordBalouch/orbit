/* ORBIT: what you can see in the sky tonight, from where you are. The planets and the Moon come
   from the same Keplerian elements as level 2 (JPL), turned into height and direction on your
   sky. The satellites come from the worker (visible passes: lit by the Sun while your sky is
   dark). The night is from when the Sun is 6 degrees below the horizon (civil dusk) until it is
   6 degrees below again in the morning. */

import * as K from "../solar-system/kepler.ts";
import { tr } from "../shared/language.ts";
import type { Objects } from "./data.ts";

const DEG = Math.PI / 180,
  EPS = 23.4392911 * DEG,
  STEP = 10 * 60e3;
const SEEN = new Set(["Mercury", "Venus", "Mars", "Jupiter", "Saturn"]);
const NAMES_NO: Record<string, string> = { Mercury: "Merkur" };
export const planetName = (n: string) => tr(NAMES_NO[n] ?? n, n);

// Greenwich mean sidereal time (radians).
const gmst = (jd: number) =>
  ((((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) + 360) % 360) * DEG;

// Height and direction (degrees; azimuth from north through east) of a geocentric ecliptic
// J2000 vector, seen from latitude and longitude at Julian day jd.
function altAz([x, y, z]: K.Vector, jd: number, lat: number, lon: number): [number, number] {
  const ye = y * Math.cos(EPS) - z * Math.sin(EPS),
    ze = y * Math.sin(EPS) + z * Math.cos(EPS);
  const ra = Math.atan2(ye, x),
    dec = Math.atan2(ze, Math.hypot(x, ye));
  const H = gmst(jd) + lon * DEG - ra,
    la = lat * DEG;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(
    -Math.cos(dec) * Math.sin(H),
    Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(H) * Math.sin(la),
  );
  return [alt / DEG, (az / DEG + 360) % 360];
}

export function compass(az: number) {
  const names = tr("N NØ Ø SØ S SV V NV", "N NE E SE S SW W NW").split(" ");
  return names[Math.round(az / 45) % 8];
}

/** A planet as planets.json has it: the name and the Keplerian elements. */
export interface Planet {
  name: string;
  elements: number[];
}

/** When a body is more than 10 degrees up in the night, and where it is highest. */
export interface Seen {
  from: number;
  to: number;
  alt: number;
  az: number;
  t: number;
}

export interface Sky {
  night: [number, number] | null;
  planets: (Seen & { name: string })[];
  moon: (Seen & { lit?: number }) | null;
}

export class Tonight {
  planets: Planet[];
  earth: Planet;

  constructor(planets: Planet[]) {
    this.planets = planets;
    const earth = planets.find((p) => p.name === "Earth");
    if (!earth) throw new Error("planets.json has no Earth");
    this.earth = earth;
  }

  sun(jd: number, lat: number, lon: number) {
    const e = K.planetPosition(this.earth.elements, jd);
    return altAz([-e[0], -e[1], -e[2]], jd, lat, lon);
  }

  // The next dark period from t (or the one we are in): [start, end] in ms, or null (midnight sun
  // or polar day: no darkness within 36 hours).
  night(t: number, lat: number, lon: number): [number, number] | null {
    let start: number | null = null;
    for (let s = t; s < t + 36 * 3600e3; s += STEP) {
      const dark = this.sun(K.jdOf(s), lat, lon)[0] < -6;
      if (dark && start == null) start = s;
      if (!dark && start != null) return [start, s];
    }
    return start != null ? [start, start + 12 * 3600e3] : null;
  }

  /* For the night: each naked-eye planet that is more than 10 degrees up while it is dark, with
     the first and last time, and the highest point; and the Moon, with how much of it is lit. */
  sky(t: number, lat: number, lon: number): Sky {
    const night = this.night(t, lat, lon);
    if (!night) return { night: null, planets: [], moon: null };
    const out: Sky["planets"] = [],
      e: K.Vector = [0, 0, 0],
      p: K.Vector = [0, 0, 0];
    const track = (pos: (jd: number) => K.Vector): Seen | null => {
      let first: number | null = null,
        last = 0,
        best: { alt: number; az: number; t: number } | null = null;
      for (let s = night[0]; s <= night[1]; s += STEP) {
        const jd = K.jdOf(s),
          [alt, az] = altAz(pos(jd), jd, lat, lon);
        if (alt > 10) {
          if (first == null) first = s;
          last = s;
          if (!best || alt > best.alt) best = { alt, az, t: s };
        }
      }
      return first == null || !best ? null : { from: first, to: last, ...best };
    };
    for (const pl of this.planets.filter((x) => SEEN.has(x.name))) {
      const seen = track((jd) => {
        K.planetPosition(this.earth.elements, jd, e);
        K.planetPosition(pl.elements, jd, p);
        return [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
      });
      if (seen) out.push({ name: pl.name, ...seen });
    }
    const moon: Sky["moon"] = track((jd) => K.lunarPosition(jd));
    if (moon) {
      // How much is lit, from the angle between the Sun and the Moon seen from the Earth.
      const jd = K.jdOf(moon.t),
        m = K.lunarPosition(jd),
        ea = K.planetPosition(this.earth.elements, jd);
      const s: K.Vector = [-ea[0], -ea[1], -ea[2]];
      const cos = (m[0] * s[0] + m[1] * s[1] + m[2] * s[2]) / (Math.hypot(...m) * Math.hypot(...s));
      moon.lit = (1 - cos) / 2;
    }
    return { night, planets: out.sort((a, b) => a.from - b.from), moon };
  }
}

/* The satellites worth looking for: the space stations and Hubble, the largest objects low
   enough to be bright (by radar cross-section), and one of each fresh batch of Starlink
   satellites (launched in the last two weeks, still flying in a line: a "Starlink train"). */
export interface Train {
  i: number;
  n: number;
  start: string;
}

export function candidates(D: Objects, active: number[]) {
  const named = [25544, 48274, 20580].map((x) => D.norad.indexOf(x)).filter((i) => i >= 0);
  const big = active
    .filter((i) => D.rcs[i] != null && D.apogee[i] < 2000 && !named.includes(i))
    .sort((a, b) => (D.rcs[b] ?? 0) - (D.rcs[a] ?? 0))
    .slice(0, 25);
  const trains = new Map<string, Train>(),
    now = Date.now();
  for (const i of active) {
    if (!D.name[i].startsWith("STARLINK") || !D.launch[i] || !D.cospar[i]) continue;
    if (now - Date.parse(D.launch[i]) > 14 * 864e5) continue;
    const key = D.cospar[i].slice(0, 8);
    const g = trains.get(key) ?? { i, n: 0, start: D.launch[i] };
    g.n++;
    trains.set(key, g);
  }
  return {
    ids: [...named, ...big, ...[...trains.values()].map((g) => g.i)],
    trains: new Map([...trains.values()].map((g) => [g.i, g])),
  };
}

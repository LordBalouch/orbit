/* ORBIT: positions of every object, computed off the main thread with SGP4 (satellite.js).

   The scene is drawn in the inertial frame (TEME, Earth's centre, axes fixed to the stars), with
   three.js axes: x = X, y = Z (north), z = -Y, and one unit = Earth's equatorial radius. The Earth
   itself is turned by the sidereal angle on the main thread. Positions come with velocities, so
   the main thread can move each point smoothly between two answers from here. */

import * as satellite from "satellite.js";
import type { EciVec3, Kilometer, LookAngles, SatRec } from "satellite.js";

/** A pass over the observer: when it rises over 10°, is highest, and sets (ms; degrees). */
export interface Pass {
  rise: number;
  max: number;
  maxTime: number;
  set?: number;
}
/** The part of a pass the observer can see: lit by the Sun in a dark sky. */
export interface VisiblePass {
  i: number;
  from: number;
  fromAz: number;
  max: number;
  maxAz: number;
  maxTime: number;
  to: number;
  toAz: number;
}
/** Where an object is now: km over the ground, km/s, and the point under it. */
export interface NowInfo {
  height: number;
  speed: number;
  lat: number;
  lon: number;
}
type Observer = { latitude: number; longitude: number; height: number };
type Message =
  | { type: "init"; l1: string[]; l2: string[] }
  | { type: "tick"; t: number }
  | { type: "orbit" | "ground" | "now"; i: number; t: number }
  | { type: "overhead"; t: number; lat: number; lon: number; only: number[] }
  | { type: "passes"; i: number; t: number; lat: number; lon: number }
  | { type: "visible"; ids: number[]; t: number; lat: number; lon: number; hours: number };

const R = 6378.137;
const DEG = Math.PI / 180;
let recs: (SatRec | null)[] = [];

function jdOf(ms: number) {
  return ms / 86400000 + 2440587.5;
}

// Position and velocity of object i at Julian date jd, in km and km/s (TEME), or null.
function pv(
  i: number,
  jd: number,
): { position: EciVec3<Kilometer>; velocity: EciVec3<number> } | null {
  const rec = recs[i];
  if (!rec) return null;
  const r = satellite.sgp4(rec, (jd - rec.jdsatepoch) * 1440);
  if (!r || typeof r.position !== "object" || !Number.isFinite(r.position.x)) return null;
  return r as { position: EciVec3<Kilometer>; velocity: EciVec3<number> };
}

function tick(t: number) {
  const n = recs.length;
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3);
  const jd = jdOf(t);
  for (let i = 0; i < n; i++) {
    const r = pv(i, jd);
    if (!r) {
      pos[i * 3] = Number.NaN;
      continue;
    }
    const p = r.position,
      v = r.velocity;
    pos[i * 3] = p.x / R;
    pos[i * 3 + 1] = p.z / R;
    pos[i * 3 + 2] = -p.y / R;
    vel[i * 3] = v.x / R;
    vel[i * 3 + 1] = v.z / R;
    vel[i * 3 + 2] = -v.y / R;
  }
  return { pos, vel, gmst: satellite.gstime(jd) };
}

// One full revolution of object i from time t, for the orbit line.
function orbit(i: number, t: number, steps = 240) {
  const rec = recs[i];
  if (!rec) return null;
  const period = (2 * Math.PI) / rec.no; // minutes
  const pts = new Float32Array((steps + 1) * 3);
  for (let k = 0; k <= steps; k++) {
    const r = pv(i, jdOf(t + (k / steps) * period * 60000));
    if (!r) return null;
    const p = r.position;
    pts[k * 3] = p.x / R;
    pts[k * 3 + 1] = p.z / R;
    pts[k * 3 + 2] = -p.y / R;
  }
  return pts;
}

/* The ground track: the point under object i from a quarter of a revolution back to `revs`
   revolutions ahead, as [lon, lat, ...] in degrees (the Earth turning under it). */
function ground(i: number, t: number, revs = 3, steps = 720) {
  const rec = recs[i];
  if (!rec) return null;
  const period = ((2 * Math.PI) / rec.no) * 60000,
    t0 = t - period / 4,
    span = period * (revs + 0.25);
  const out = new Float32Array((steps + 1) * 2);
  for (let k = 0; k <= steps; k++) {
    const jd = jdOf(t0 + (k / steps) * span);
    const r = pv(i, jd);
    if (!r) return null;
    const g = satellite.eciToGeodetic(r.position, satellite.gstime(jd));
    out[k * 2] = satellite.degreesLong(g.longitude);
    out[k * 2 + 1] = satellite.degreesLat(g.latitude);
  }
  return { pts: out, now: Math.round((steps * (period / 4)) / span) };
}

function observer(lat: number, lon: number): Observer {
  return { latitude: lat * DEG, longitude: lon * DEG, height: 0.05 };
}

function look(i: number, t: number, obs: Observer): LookAngles | null {
  const jd = jdOf(t);
  const r = pv(i, jd);
  if (!r) return null;
  return satellite.ecfToLookAngles(obs, satellite.eciToEcf(r.position, satellite.gstime(jd)));
}

// Objects more than 10 degrees over the horizon at the observer, highest first.
function overhead(t: number, lat: number, lon: number, only: number[]) {
  const obs = observer(lat, lon);
  const out: [number, number][] = [];
  for (const i of only) {
    const a = look(i, t, obs);
    if (a && a.elevation > 10 * DEG) out.push([i, Math.round(a.elevation / DEG)]);
  }
  out.sort((a, b) => b[1] - a[1]);
  return out;
}

// The next passes of object i over the observer within two days: rise, highest point, set.
function passes(i: number, t: number, lat: number, lon: number) {
  const obs = observer(lat, lon);
  const step = 20000;
  const out: Pass[] = [];
  let cur: Pass | null = null;
  for (let s = t; s < t + 2 * 86400000 && out.length < 3; s += step) {
    const a = look(i, s, obs);
    if (!a) return out;
    const up = a.elevation > 10 * DEG;
    if (up && !cur) cur = { rise: s, max: 0, maxTime: s };
    if (up && cur && a.elevation / DEG > cur.max) {
      cur.max = a.elevation / DEG;
      cur.maxTime = s;
    }
    if (!up && cur) {
      cur.set = s;
      out.push(cur);
      cur = null;
    }
  }
  return out;
}

// The Sun's direction in the equatorial frame (low precision, a fraction of a degree), unit vector.
function sunEci(ms: number) {
  const n = ms / 86400000 + 2440587.5 - 2451545;
  const L = (280.46 + 0.9856474 * n) * DEG,
    g = (357.528 + 0.9856003 * n) * DEG;
  const lam = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG,
    eps = (23.439 - 0.0000004 * n) * DEG;
  return { x: Math.cos(lam), y: Math.cos(eps) * Math.sin(lam), z: Math.sin(eps) * Math.sin(lam) };
}

/* Passes the observer can see in the next `hours`: the object more than 10 degrees up, lit by
   the Sun (outside the Earth's shadow, taken as a cylinder), and the observer's sky dark (the
   Sun more than 6 degrees below the horizon). For each pass, the visible part: when it starts
   and ends, the highest point, and the directions it comes from and goes to. */
function visible(ids: number[], t: number, lat: number, lon: number, hours: number) {
  const obs = observer(lat, lon),
    out: VisiblePass[] = [],
    step = 20000,
    RE = 6371;
  const obsEcf = satellite.geodeticToEcf(obs);
  for (const i of ids) {
    if (!recs[i]) continue;
    let cur: VisiblePass | null = null;
    for (let s = t; s < t + hours * 3600e3; s += step) {
      const jd = jdOf(s);
      const r = pv(i, jd);
      if (!r) break;
      const gmst = satellite.gstime(jd);
      const a = satellite.ecfToLookAngles(obs, satellite.eciToEcf(r.position, gmst));
      let ok = a.elevation > 10 * DEG;
      if (ok) {
        const S = sunEci(s),
          p = r.position;
        const d = p.x * S.x + p.y * S.y + p.z * S.z;
        const lit = d > 0 || Math.hypot(p.x - d * S.x, p.y - d * S.y, p.z - d * S.z) > RE;
        const o = satellite.ecfToEci(obsEcf, gmst),
          on = Math.hypot(o.x, o.y, o.z);
        const sunEl = Math.asin((o.x * S.x + o.y * S.y + o.z * S.z) / on) / DEG;
        ok = lit && sunEl < -6;
      }
      if (ok) {
        const el = a.elevation / DEG,
          az = a.azimuth / DEG;
        cur ??= { i, from: s, fromAz: az, max: el, maxAz: az, maxTime: s, to: s, toAz: az };
        if (el > cur.max) Object.assign(cur, { max: el, maxAz: az, maxTime: s });
        cur.to = s;
        cur.toAz = az;
      } else if (cur) {
        out.push(cur);
        cur = null;
      }
    }
    if (cur) out.push(cur);
  }
  return out.filter((p) => p.to - p.from >= 40000).sort((a, b) => a.from - b.from);
}

// Where object i is now: height over the ground, speed, and the point under it.
function now(i: number, t: number): NowInfo | null {
  const jd = jdOf(t);
  const r = pv(i, jd);
  if (!r) return null;
  const g = satellite.eciToGeodetic(r.position, satellite.gstime(jd));
  const v = r.velocity;
  return {
    height: g.height,
    speed: Math.hypot(v.x, v.y, v.z),
    lat: g.latitude / DEG,
    lon: g.longitude / DEG,
  };
}

// The worker's own postMessage (the page's types know only the window's).
const post = (message: unknown, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer);

self.addEventListener("message", (e: MessageEvent<Message>) => {
  const m = e.data;
  if (m.type === "init") {
    recs = m.l1.map((l1, i) => {
      try {
        const rec = satellite.twoline2satrec(l1, m.l2[i]);
        return rec.error ? null : rec;
      } catch {
        return null;
      }
    });
    post({ type: "ready", bad: recs.reduce((n, r) => n + (r ? 0 : 1), 0) });
  } else if (m.type === "tick") {
    const r = tick(m.t);
    post({ type: "tick", t: m.t, ...r }, [r.pos.buffer, r.vel.buffer]);
  } else if (m.type === "orbit") {
    const pts = orbit(m.i, m.t);
    post({ type: "orbit", i: m.i, pts }, pts ? [pts.buffer] : []);
  } else if (m.type === "ground") {
    const g = ground(m.i, m.t);
    post(
      { type: "ground", i: m.i, pts: g?.pts || null, now: g?.now || 0 },
      g ? [g.pts.buffer] : [],
    );
  } else if (m.type === "overhead") {
    post({ type: "overhead", t: m.t, list: overhead(m.t, m.lat, m.lon, m.only) });
  } else if (m.type === "passes") {
    post({ type: "passes", i: m.i, list: passes(m.i, m.t, m.lat, m.lon) });
  } else if (m.type === "visible") {
    post({ type: "visible", list: visible(m.ids, m.t, m.lat, m.lon, m.hours) });
  } else if (m.type === "now") {
    post({ type: "now", i: m.i, info: now(m.i, m.t) });
  }
});

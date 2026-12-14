/* ORBIT: positions of every object, computed off the main thread with SGP4 (satellite.js).

   The scene is drawn in the inertial frame (TEME, Earth's centre, axes fixed to the stars), with
   three.js axes: x = X, y = Z (north), z = -Y, and one unit = Earth's equatorial radius. The Earth
   itself is turned by the sidereal angle on the main thread. Positions come with velocities, so
   the main thread can move each point smoothly between two answers from here. */

importScripts("../vendor/satellite.min.js");

const R = 6378.137;
const DEG = Math.PI / 180;
let recs = [];

function jdOf(ms) {
  return ms / 86400000 + 2440587.5;
}

// Position and velocity of object i at Julian date jd, in km and km/s (TEME), or null.
function pv(i, jd) {
  const rec = recs[i];
  if (!rec) return null;
  const r = satellite.sgp4(rec, (jd - rec.jdsatepoch) * 1440);
  if (!r || !r.position || !isFinite(r.position.x)) return null;
  return r;
}

function tick(t) {
  const n = recs.length;
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3);
  const jd = jdOf(t);
  for (let i = 0; i < n; i++) {
    const r = pv(i, jd);
    if (!r) {
      pos[i * 3] = NaN;
      continue;
    }
    const p = r.position, v = r.velocity;
    pos[i * 3] = p.x / R; pos[i * 3 + 1] = p.z / R; pos[i * 3 + 2] = -p.y / R;
    vel[i * 3] = v.x / R; vel[i * 3 + 1] = v.z / R; vel[i * 3 + 2] = -v.y / R;
  }
  return { pos, vel, gmst: satellite.gstime(jd) };
}

// One full revolution of object i from time t, for the orbit line.
function orbit(i, t, steps = 240) {
  const rec = recs[i];
  if (!rec) return null;
  const period = (2 * Math.PI) / rec.no; // minutes
  const pts = new Float32Array((steps + 1) * 3);
  for (let k = 0; k <= steps; k++) {
    const r = pv(i, jdOf(t + (k / steps) * period * 60000));
    if (!r) return null;
    const p = r.position;
    pts[k * 3] = p.x / R; pts[k * 3 + 1] = p.z / R; pts[k * 3 + 2] = -p.y / R;
  }
  return pts;
}

function observer(lat, lon) {
  return { latitude: lat * DEG, longitude: lon * DEG, height: 0.05 };
}

function look(i, t, obs) {
  const jd = jdOf(t);
  const r = pv(i, jd);
  if (!r) return null;
  return satellite.ecfToLookAngles(obs, satellite.eciToEcf(r.position, satellite.gstime(jd)));
}

// Objects more than 10 degrees over the horizon at the observer, highest first.
function overhead(t, lat, lon, only) {
  const obs = observer(lat, lon);
  const out = [];
  for (const i of only) {
    const a = look(i, t, obs);
    if (a && a.elevation > 10 * DEG) out.push([i, Math.round(a.elevation / DEG)]);
  }
  out.sort((a, b) => b[1] - a[1]);
  return out;
}

// The next passes of object i over the observer within two days: rise, highest point, set.
function passes(i, t, lat, lon) {
  const obs = observer(lat, lon);
  const step = 20000;
  const out = [];
  let cur = null;
  for (let s = t; s < t + 2 * 86400000 && out.length < 3; s += step) {
    const a = look(i, s, obs);
    if (!a) return out;
    const up = a.elevation > 10 * DEG;
    if (up && !cur) cur = { opp: s, maks: 0, maksTid: s };
    if (up && a.elevation / DEG > cur.maks) { cur.maks = a.elevation / DEG; cur.maksTid = s; }
    if (!up && cur) { cur.ned = s; out.push(cur); cur = null; }
  }
  return out;
}

// Where object i is now: height over the ground, speed, and the point under it.
function now(i, t) {
  const jd = jdOf(t);
  const r = pv(i, jd);
  if (!r) return null;
  const g = satellite.eciToGeodetic(r.position, satellite.gstime(jd));
  const v = r.velocity;
  return { hoyde: g.height, fart: Math.hypot(v.x, v.y, v.z), lat: g.latitude / DEG, lon: g.longitude / DEG };
}

onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    recs = m.l1.map((l1, i) => {
      try {
        const rec = satellite.twoline2satrec(l1, m.l2[i]);
        return rec.error ? null : rec;
      } catch (err) {
        return null;
      }
    });
    postMessage({ type: "ready", bad: recs.reduce((n, r) => n + (r ? 0 : 1), 0) });
  } else if (m.type === "tick") {
    const r = tick(m.t);
    postMessage({ type: "tick", t: m.t, ...r }, [r.pos.buffer, r.vel.buffer]);
  } else if (m.type === "orbit") {
    const pts = orbit(m.i, m.t);
    postMessage({ type: "orbit", i: m.i, pts }, pts ? [pts.buffer] : []);
  } else if (m.type === "overhead") {
    postMessage({ type: "overhead", t: m.t, list: overhead(m.t, m.lat, m.lon, m.only) });
  } else if (m.type === "passes") {
    postMessage({ type: "passes", i: m.i, list: passes(m.i, m.t, m.lat, m.lon) });
  } else if (m.type === "now") {
    postMessage({ type: "now", i: m.i, info: now(m.i, m.t) });
  }
};

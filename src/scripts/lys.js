/* ORBIT, level 1: light and seasons. Where it is day, night and twilight right now (the
   rings round the point the Sun is straight above), the points under the Sun and the Moon,
   and where the Sun does not set or does not rise today (midnight sun and polar night).
   Everything is worked out here from the time; nothing is fetched. */
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { sunDirection, moonDirection } from "./earth/scene.ts";
import { gmstOf } from "./earth/eclipses.ts";
import { tr } from "./shared/language.ts";

const DEG = Math.PI / 180;
// The rings, as the angle from the point under the Sun: the Sun on the horizon (with the bend of
// the air and the Sun's own size, −0.833°), then 6, 12 and 18 degrees below it.
export const RINGS = [
  [90.833, "#fbbf24", ["Sola på horisonten", "The Sun on the horizon"], ["soloppgang og solnedgang", "sunrise and sunset"]],
  [96, "#fb923c", ["Borgerlig skumring", "Civil twilight"], ["sola 6° under: lyst nok til å være ute uten lys", "Sun 6° below: light enough to be out without lights"]],
  [102, "#c084fc", ["Nautisk skumring", "Nautical twilight"], ["sola 12° under: horisonten over havet forsvinner", "Sun 12° below: the horizon at sea fades out"]],
  [108, "#6366f1", ["Astronomisk skumring", "Astronomical twilight"], ["sola 18° under: helt mørk himmel etter dette", "Sun 18° below: a fully dark sky after this"]],
];

// The point on the ground straight under a direction in the scene's frame, as [lon, lat].
export function under(v, ms) {
  const x = v.x, y = -v.z, z = v.y;
  const ra = Math.atan2(y, x), dec = Math.asin(Math.max(-1, Math.min(1, z)));
  return [((((ra - gmstOf(ms)) / DEG + 540) % 360) - 180), dec / DEG];
}

// How much of the Moon is lit (0 to 1), and whether it is growing.
export function moonPhase(ms) {
  const s = sunDirection(ms), m = moonDirection(ms);
  const e = Math.acos(Math.max(-1, Math.min(1, s.dot(m))));
  const ra = (v) => Math.atan2(-v.z, v.x);
  const waxing = (((ra(m) - ra(s)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) < Math.PI;
  return { lit: (1 - Math.cos(e)) / 2, waxing };
}
export function phaseName({ lit, waxing }) {
  if (lit < 0.03) return tr("nymåne", "new moon");
  if (lit > 0.97) return tr("fullmåne", "full moon");
  if (Math.abs(lit - 0.5) < 0.08) return waxing ? tr("voksende halvmåne", "first quarter") : tr("minkende halvmåne", "last quarter");
  return waxing ? tr("voksende måne", "waxing moon") : tr("minkende måne", "waning moon");
}

// The Sun's ecliptic longitude in degrees (the same formula as sunDirection).
function sunLon(ms) {
  const n = ms / 86400000 + 2440587.5 - 2451545;
  const L = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * DEG;
  return (((L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360;
}
// The next equinox or solstice: { t, k } where k is 0 (March), 1 (June), 2 (September), 3 (December).
export function nextSeason(ms) {
  const k = (Math.floor(sunLon(ms) / 90) + 1) % 4, target = k * 90;
  const past = (t) => ((sunLon(t) - target + 540) % 360) - 180 >= 0;
  let a = ms, b = ms;
  while (!past(b)) b += 864e5;
  a = b - 864e5;
  while (b - a > 60e3) {
    const m = (a + b) / 2;
    past(m) ? (b = m) : (a = m);
  }
  return { t: b, k };
}
export const SEASON_NAMES = [["Vårjevndøgn", "March equinox"], ["Sommersolverv", "June solstice"], ["Høstjevndøgn", "September equinox"], ["Vintersolverv", "December solstice"]];

// Hours of daylight at latitude `lat` when the Sun's declination is `dec` (0 to 24).
export function dayLength(lat, dec) {
  const c = (Math.sin(-0.833 * DEG) - Math.sin(lat * DEG) * Math.sin(dec * DEG)) / (Math.cos(lat * DEG) * Math.cos(dec * DEG));
  if (c <= -1) return 24;
  if (c >= 1) return 0;
  return (2 * Math.acos(c)) / DEG / 15;
}

function circle(angle, n = 180) {
  const a = angle * DEG, out = [];
  let prev = null;
  for (let k = 0; k <= n; k++) {
    const f = (k / n) * 2 * Math.PI;
    const p = [Math.sin(a) * Math.cos(f) * 1.004, Math.cos(a) * 1.004, Math.sin(a) * Math.sin(f) * 1.004];
    if (prev) out.push(...prev, ...p);
    prev = p;
  }
  return out;
}

export class Twilight {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.scene.add(this.group);
    this.mats = [];
    const line = (segs, color, width, opacity, parent) => {
      const m = new LineMaterial({ color, linewidth: width, transparent: true, depthWrite: false, opacity });
      this.mats.push(m);
      const l = new LineSegments2(new LineSegmentsGeometry().setPositions(segs), m);
      l.renderOrder = 12;
      parent.add(l);
      return l;
    };
    // The rings turn with the Sun; the Earth turns under them.
    this.rings = new THREE.Group();
    this.group.add(this.rings);
    RINGS.forEach(([a, color], k) => line(circle(a), color, k ? 1.6 : 2.4, k ? 0.8 : 0.95, this.rings));
    // The latitudes where the midnight sun and the polar night begin today, redrawn as the Sun moves.
    this.polar = [line([], "#fde68a", 1.4, 0.9, this.group), line([], "#60a5fa", 1.4, 0.9, this.group)];
    this.dec = null;
    this.marks = ["sun", "moon"].map((kind) => {
      const el = document.createElement("div");
      el.className = `subpt ${kind}`;
      el.hidden = true;
      el.innerHTML = `<i></i><span>${kind === "sun" ? tr("Sola rett over", "Sun overhead") : tr("Månen rett over", "Moon overhead")}</span>`;
      document.body.appendChild(el);
      return el;
    });
    this.v = new THREE.Vector3();
  }
  setVisible(on) {
    this.group.visible = on;
    if (!on) this.marks.forEach((m) => (m.hidden = true));
  }
  _lat(lat) {
    const r = Math.cos(lat * DEG) * 1.004, y = Math.sin(lat * DEG) * 1.004, out = [];
    let prev = null;
    for (let k = 0; k <= 180; k++) {
      const f = (k / 180) * 2 * Math.PI, p = [r * Math.cos(f), y, r * Math.sin(f)];
      if (prev) out.push(...prev, ...p);
      prev = p;
    }
    return out;
  }
  frame(ms) {
    if (!this.group.visible) return;
    const s = this.scene, sun = sunDirection(ms);
    this.rings.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sun);
    for (const m of this.mats) m.resolution.set(s.width || 1, s.height || 1);
    const dec = Math.asin(sun.y) / DEG;
    if (this.dec == null || Math.abs(dec - this.dec) > 0.02) {
      this.dec = dec;
      const ok = Math.abs(dec) > 0.9, sign = Math.sign(dec);
      const sunLat = sign * (90 - Math.abs(dec) - 0.833), nightLat = -sign * (90 - Math.abs(dec) + 0.833);
      [[this.polar[0], sunLat], [this.polar[1], nightLat]].forEach(([l, lat]) => {
        l.geometry.dispose();
        l.geometry = new LineSegmentsGeometry().setPositions(ok ? this._lat(lat) : []);
        l.visible = ok;
      });
    }
    // The two points, as markers on the screen when they face the camera.
    const cam = s.camera.position;
    [sun, moonDirection(ms)].forEach((d, k) => {
      const el = this.marks[k], v = this.v.copy(d);
      const facing = cam.clone().sub(v).normalize().dot(v);
      if (facing < 0.1) return (el.hidden = true);
      v.project(s.camera);
      el.hidden = false;
      el.style.transform = `translate(${((v.x * 0.5 + 0.5) * s.width).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * s.height).toFixed(1)}px)`;
    });
  }
}

/* ORBIT, level 1: eclipses and meteor showers.

   Solar eclipses: the path of the Moon's shadow from NASA's tables (data/earth/eclipses.json,
   made by pipeline/eclipses.ts), drawn on the globe as a band with the central line. While an
   eclipse is shown, the globe runs on the eclipse's own clock, so the Earth turns and the day
   side is lit as it will be, and the shadow sweeps along the path. The faint disc round it is
   where the eclipse is partial, roughly (the real outline is not round).

   Lunar eclipses: the half of the Earth where the Moon is up when the eclipse is greatest. The
   point in its middle is straight under the Moon, opposite the Sun.

   Meteor showers: the main ones in the International Meteor Organization's calendar. The peak is
   at a fixed place on the Earth's orbit (solar longitude), so its date is found from the Earth's
   orbit for each year; with it, how much of the Moon is lit, which matters more than anything
   for how many you see. */

import * as THREE from "three";
import { lonLat, sunDirection } from "./earth/scene.ts";
import * as K from "./solar-system/kepler.ts";
import { tr, EN, LOCALE } from "./shared/language.ts";

const DEG = Math.PI / 180, RE = 6378.137;
export const gmstOf = (ms) => ((((280.46061837 + 360.98564736629 * (K.jdOf(ms) - 2451545)) % 360) + 360) % 360) * DEG;

/* The main showers (IMO Meteor Shower Calendar): key, name NO, name EN, solar longitude of the
   peak (J2000), zenithal hourly rate, radiant right ascension and declination (degrees), speed
   (km/s), the parent body. */
export const SHOWERS = [
  ["QUA", "Kvadrantidene", "Quadrantids", 283.15, 80, 230, 49, 41, "2003 EH1"],
  ["LYR", "Lyridene", "Lyrids", 32.32, 18, 271, 34, 49, "C/1861 G1 (Thatcher)"],
  ["ETA", "Eta-akvaridene", "Eta Aquariids", 45.5, 50, 338, -1, 66, "1P/Halley"],
  ["SDA", "Sørlige delta-akvaridene", "Southern Delta Aquariids", 127, 25, 340, -16, 41, "96P/Machholz"],
  ["PER", "Perseidene", "Perseids", 140.0, 100, 48, 58, 59, "109P/Swift–Tuttle"],
  ["DRA", "Drakonidene", "Draconids", 195.4, 10, 262, 54, 20, "21P/Giacobini–Zinner"],
  ["ORI", "Orionidene", "Orionids", 208, 20, 95, 16, 66, "1P/Halley"],
  ["LEO", "Leonidene", "Leonids", 235.27, 10, 152, 22, 71, "55P/Tempel–Tuttle"],
  ["GEM", "Geminidene", "Geminids", 262.2, 150, 112, 33, 35, "3200 Phaethon"],
  ["URS", "Ursidene", "Ursids", 270.7, 10, 217, 76, 33, "8P/Tuttle"],
].map(([key, no, en, lambda, zhr, ra, dec, v, parent]) => ({ key, name: EN ? en : no, lambda, zhr, ra, dec, v, parent }));

// The Sun's longitude (degrees, J2000) seen from the Earth at Julian day jd.
function solarLongitude(earth, jd) {
  const e = K.planetPosition(earth.elements, jd);
  return (((Math.atan2(-e[1], -e[0]) / DEG) % 360) + 360) % 360;
}
// The time (ms) after `from` when the Sun reaches longitude `lambda`.
export function whenLongitude(earth, lambda, from) {
  let jd = K.jdOf(from);
  const ahead = (l) => (((lambda - l) % 360) + 360) % 360;
  jd += ahead(solarLongitude(earth, jd)) / 0.9856;
  for (let k = 0; k < 4; k++) {
    let d = lambda - solarLongitude(earth, jd);
    d = ((d + 540) % 360) - 180;
    jd += d / 0.9856;
  }
  return (jd - 2440587.5) * 86400000;
}
// How much of the Moon is lit (0 to 1) at ms.
export function moonLit(earth, ms) {
  const jd = K.jdOf(ms), m = K.lunarPosition(jd), e = K.planetPosition(earth.elements, jd);
  const cos = -(m[0] * e[0] + m[1] * e[1] + m[2] * e[2]) / (Math.hypot(...m) * Math.hypot(...e));
  return (1 - cos) / 2;
}
// The next peaks of the showers from `from`, in order.
export function nextShowers(earth, from, count = 10) {
  return SHOWERS.map((s) => ({ ...s, peak: whenLongitude(earth, s.lambda, from - 86400e3) }))
    .map((s) => ({ ...s, lit: moonLit(earth, s.peak) })).sort((a, b) => a.peak - b.peak).slice(0, count);
}

// The rows of a path table, with times in ms (the table gives only the time of day).
export function pathOf(e) {
  const t = Date.parse(e.time), day = Date.parse(e.time.slice(0, 10) + "T00:00:00Z");
  return e.path.map(([hm, nla, nlo, sla, slo, cla, clo, width, dur]) => {
    let ms = day + (Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3))) * 60e3;
    while (ms - t > 12 * 3600e3) ms -= 86400e3;
    while (t - ms > 12 * 3600e3) ms += 86400e3;
    return { ms, n: nla == null ? null : [nlo, nla], s: sla == null ? null : [slo, sla], c: [clo, cla], width, dur };
  });
}

// The great-circle distance (km) between two [lon, lat] points.
export function distanceKm(a, b) {
  const [l1, p1] = a.map((x) => x * DEG), [l2, p2] = b.map((x) => x * DEG);
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2;
  return 2 * RE * Math.asin(Math.min(1, Math.sqrt(h)));
}
// Whether a place ([lon, lat]) is inside the path, and the closest point of the central line.
export function inPath(path, where) {
  let best = null;
  for (const r of path) {
    const d = distanceKm(r.c, where);
    if (!best || d < best.d) best = { d, r };
  }
  return best && { inside: best.d <= (best.r.width || 0) / 2, d: best.d, row: best.r };
}
// The point under the Moon at a lunar eclipse ([lon, lat]): opposite the Sun.
export function underMoon(ms) {
  const s = sunDirection(ms).negate(), g = gmstOf(ms);
  // three.js axes to the inertial frame (x, y, z) = (X, -Z, Y), then turn by the sidereal angle.
  const x = s.x, y = -s.z, z = s.y;
  const ra = Math.atan2(y, x), dec = Math.asin(z);
  return [((((ra - g) / DEG + 540) % 360) - 180), dec / DEG];
}

// A cap on the globe round the point `at` ([lon, lat]), `angle` radians wide.
function cap(angle, color, opacity, additive = false) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.0035, 64, 12, 0, Math.PI * 2, 0, angle),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.renderOrder = 3;
  return m;
}
function place(mesh, at) {
  const p = lonLat(at[0], at[1]);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.normalize());
}

export class Eclipses {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.earth.add(this.group);
    this.band = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    this.line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 }));
    this.penumbra = cap(0.5, 0x000000, 0.35);
    this.umbra = cap(0.02, 0x000000, 0.9);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 64), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    this.moonUp = cap(Math.PI / 2, 0x93c5fd, 0.1, true);
    this.moonDot = new THREE.Mesh(new THREE.CircleGeometry(0.02, 32), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide }));
    for (const o of [this.band, this.line, this.penumbra, this.umbra, this.ring, this.moonUp, this.moonDot]) this.group.add(o);
    this.e = null;
    this.t0 = performance.now();
  }

  setVisible(on) {
    this.group.visible = on;
    this.scene.points.visible = !on;
  }

  // Show a solar eclipse (kind "solar") or a lunar one ("lunar").
  show(e, kind) {
    this.e = e;
    this.kind = kind;
    this.t0 = performance.now();
    const solar = kind === "solar";
    this.path = solar ? pathOf(e) : [];
    const has = this.path.length > 1;
    for (const o of [this.band, this.line, this.umbra, this.ring]) o.visible = solar && has;
    this.penumbra.visible = solar && has;
    this.moonUp.visible = this.moonDot.visible = !solar;
    if (solar && has) {
      // The band between the limits (the central line where the shadow only grazes one side).
      const pos = [], line = [];
      for (const r of this.path) {
        const a = lonLat(...(r.n || r.c), 1.002), b = lonLat(...(r.s || r.c), 1.002);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        const c = lonLat(...r.c, 1.003);
        line.push(c.x, c.y, c.z);
      }
      const idx = [];
      for (let k = 0; k < this.path.length - 1; k++) idx.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2);
      this.band.geometry.dispose();
      this.band.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      this.band.geometry.setIndex(idx);
      this.line.geometry.dispose();
      this.line.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
    }
  }

  // The span of the eclipse's own clock: along the path, or two hours either side.
  span() {
    if (this.path?.length > 1) return [this.path[0].ms, this.path[this.path.length - 1].ms];
    const t = Date.parse(this.e.time);
    return [t - 2 * 3600e3, t + 2 * 3600e3];
  }
  // The time on the eclipse's clock now: the span plays in 14 seconds, over and over.
  now(perf = performance.now()) {
    const [a, b] = this.span();
    return a + (b - a) * ((((perf - this.t0) / 14000) % 1 + 1) % 1);
  }
  // Where the middle of the shadow is at ms (solar), [lon, lat] and the path width there.
  shadowAt(ms) {
    const p = this.path;
    let k = 0;
    while (k < p.length - 2 && p[k + 1].ms < ms) k++;
    const u = Math.max(0, Math.min(1, (ms - p[k].ms) / (p[k + 1].ms - p[k].ms)));
    const a = lonLat(...p[k].c), b = lonLat(...p[k + 1].c), v = a.lerp(b, u).normalize();
    const lat = Math.asin(v.y) / DEG, lon = Math.atan2(-v.z, v.x) / DEG;
    return { at: [lon, lat], width: p[k].width + (p[k + 1].width - p[k].width) * u };
  }

  // Each frame: the globe on the eclipse's clock, and the shadow or the Moon where they are.
  frame(perf) {
    if (!this.e) return null;
    const ms = this.now(perf);
    this.scene.setTime(ms, gmstOf(ms));
    if (this.kind === "solar" && this.path.length > 1) {
      const { at, width } = this.shadowAt(ms), r = Math.max(width, 60) / 2 / RE;
      this.umbra.geometry.dispose();
      this.umbra.geometry = new THREE.SphereGeometry(1.004, 48, 4, 0, Math.PI * 2, 0, r);
      for (const o of [this.penumbra, this.umbra]) place(o, at);
      const p = lonLat(at[0], at[1], 1.005);
      this.ring.position.copy(p);
      this.ring.lookAt(p.clone().multiplyScalar(2));
      this.ring.scale.setScalar(Math.max(r, 0.012));
    } else if (this.kind === "lunar") {
      const at = underMoon(ms);
      place(this.moonUp, at);
      const p = lonLat(at[0], at[1], 1.004);
      this.moonDot.position.copy(p);
      this.moonDot.lookAt(p.clone().multiplyScalar(2));
    }
    return ms;
  }
}

/* NASA's region names, in Norwegian (the rest are kept as they are). */
const PLACES = {
  Europe: "Europa", Africa: "Afrika", Asia: "Asia", Americas: "Amerika", "N. America": "Nord-Amerika", "S. America": "Sør-Amerika",
  "C. America": "Mellom-Amerika", "North America": "Nord-Amerika", "South America": "Sør-Amerika", Australia: "Australia", Pacific: "Stillehavet",
  Atlantic: "Atlanterhavet", "Indian Oc.": "Indiahavet", Antarctica: "Antarktis", Antarctic: "Antarktis", Arctic: "Arktis", "Mid East": "Midtøsten",
  "East Indies": "Indonesia", "E. Indies": "Indonesia", Scandanavia: "Skandinavia", Greenland: "Grønland", Iceland: "Island", Spain: "Spania",
  Morocco: "Marokko", Algeria: "Algerie", Egypt: "Egypt", "Saudi Arabia": "Saudi-Arabia", Yemen: "Jemen", Somalia: "Somalia", Libya: "Libya",
  Chile: "Chile", Argentina: "Argentina", Brazil: "Brasil", Portugal: "Portugal", Greece: "Hellas", Turkey: "Tyrkia", Russia: "Russland",
  "e Russia": "øst-Russland", China: "Kina", "n. China": "nord-Kina", Japan: "Japan", Korea: "Korea", India: "India", "s. India": "sør-India",
  "N. Z.": "New Zealand", "N.Z.": "New Zealand", "S. Africa": "Sør-Afrika", "s Indian Oc.": "sørlige Indiahavet", Tunisia: "Tunisia",
  Alaska: "Alaska", Cameroon: "Kamerun", Chad: "Tsjad", Sudan: "Sudan", Iran: "Iran", Afghanistan: "Afghanistan", Pakistan: "Pakistan",
  Ecuador: "Ecuador", Peru: "Peru", Suriname: "Surinam", Bolivia: "Bolivia", Paraguay: "Paraguay", Panama: "Panama", Botswana: "Botswana",
  Angola: "Angola", Congo: "Kongo", Zambia: "Zambia", Tanzania: "Tanzania", Malaysia: "Malaysia", Indonesia: "Indonesia", Nigeria: "Nigeria",
  "New Zealand": "New Zealand", Mexico: "Mexico", "s US": "sørlige USA", "s Pacific": "sørlige Stillehavet", "s Atlantic": "sørlige Atlanterhavet",
};
const SIDE = { e: "øst-", w: "vest-", n: "nord-", s: "sør-", c: "sentrale ", ne: "nordøst-", nw: "nordvest-", se: "sørøst-", sw: "sørvest-" };
export function places(text) {
  if (!text || EN) return text || "";
  return text.split(/,\s*/).map((p) => {
    p = p.trim().replace(/^(&|and)\s+/, "");
    if (PLACES[p]) return PLACES[p];
    // "w & s Africa": vest- og sør-Afrika.
    const m = /^(e|w|n|s|c|ne|nw|se|sw)\.?(?:\s*&\s*(e|w|n|s|c|ne|nw|se|sw)\.?)?\s+(.+)$/.exec(p);
    if (m) {
      const rest = PLACES[m[3]] || m[3];
      return m[2] ? `${SIDE[m[1]]} og ${SIDE[m[2]]}${rest}` : `${SIDE[m[1]]}${rest}`;
    }
    return p.replace(/ & /g, " og ");
  }).join(", ");
}

const fmtDate = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const dateText = (ms) => fmtDate.format(new Date(ms));
export const SOLAR_TYPE = { T: tr("Total", "Total"), A: tr("Ringformet", "Annular"), H: tr("Hybrid", "Hybrid"), P: tr("Delvis", "Partial") };
export const LUNAR_TYPE = { T: tr("Total", "Total"), P: tr("Delvis", "Partial"), N: tr("Halvskygge", "Penumbral") };

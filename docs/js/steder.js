/* ORBIT, level 1: what is where on the globe. The country under the pointer lights up with its
   name, and a click anywhere on the Earth gives a place card: the country, the nearest city,
   the time there, when the Sun rises and sets, and the weather. The countries and cities are
   Natural Earth's (docs/data/steder.json, built by orbit/steder.py), fetched the first time
   they are needed. */
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { lonLat } from "./scene.js";
import { EN } from "./sprak.js";

const DEG = Math.PI / 180;
let data = null, loading = null;
export function loadPlaces() {
  loading ??= fetch("data/steder.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("steder.json")))).then((d) => (data = d));
  return loading;
}
export const placesReady = () => !!data;

// The country at (lon, lat): the bounding boxes first, then the rings (crossings, even-odd).
export function countryAt(lon, lat) {
  if (!data) return null;
  for (const c of data.land) {
    const [w, s, e, n] = c.b;
    if (lat < s || lat > n || lon < w || lon > e) continue;
    let inside = false;
    for (const r of c.p) {
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
        if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    if (inside) return c;
  }
  return null;
}

const regionNames = (() => {
  try {
    return new Intl.DisplayNames([EN ? "en" : "nb"], { type: "region" });
  } catch {
    return null;
  }
})();
// The country's name in the page's language (the browser knows them by code), else Natural Earth's.
export function countryName(c) {
  if (!c) return "";
  try {
    if (c.iso && regionNames) return regionNames.of(c.iso) || c.en;
  } catch {
    /* an unknown code */
  }
  return c.en;
}
export const flag = (iso) => (iso && iso.length === 2 ? String.fromCodePoint(...[...iso.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0))) : "");

// Great-circle distance in km.
export function km(lon1, lat1, lon2, lat2) {
  const a = Math.sin(((lat2 - lat1) * DEG) / 2) ** 2 + Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin(((lon2 - lon1) * DEG) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}
// The nearest city, and the nearest big one (over a million) if that is a different one.
export function nearestCity(lon, lat) {
  if (!data) return null;
  let best = null, bestD = Infinity, big = null, bigD = Infinity;
  for (const c of data.byer) {
    const d = km(lon, lat, c[1], c[2]);
    if (d < bestD) [best, bestD] = [c, d];
    if (c[3] >= 1e6 && d < bigD) [big, bigD] = [c, d];
  }
  return best && { name: best[0], lon: best[1], lat: best[2], pop: best[3], tz: best[4], iso: best[5], capital: !!best[6], km: bestD,
    big: big && big !== best ? { name: big[0], km: bigD } : null };
}
// A time zone for the place: the nearest city's if it is in the same country or close by.
export function zoneFor(city, country) {
  if (city?.tz && (city.km < 400 || (country && city.iso === country.iso))) return city.tz;
  return null;
}

// The Sun's height above the horizon (degrees) at (lon, lat) at time ms (good to a few
// hundredths of a degree, enough for rising and setting).
export function sunAlt(lon, lat, ms) {
  const d = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * DEG, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG, e = (23.439 - 3.6e-7 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24;
  const H = gmst * 15 * DEG + lon * DEG - ra;
  return Math.asin(Math.sin(lat * DEG) * Math.sin(dec) + Math.cos(lat * DEG) * Math.cos(dec) * Math.cos(H)) / DEG;
}
// The next sunrise and sunset within two days (ms), found in 2-minute steps; null if none.
export function sunTimes(lon, lat, ms) {
  const H = -0.833, step = 120e3;
  let rise = null, set = null, prev = sunAlt(lon, lat, ms);
  for (let t = ms + step; t < ms + 2 * 864e5 && (rise == null || set == null); t += step) {
    const a = sunAlt(lon, lat, t);
    if (prev < H && a >= H && rise == null) rise = t - step * ((a - H) / (a - prev));
    if (prev >= H && a < H && set == null) set = t - step * ((H - a) / (prev - a));
    prev = a;
  }
  return { now: sunAlt(lon, lat, ms), rise, set };
}

// The lit outline of one country on the globe, thick and bright, above the other lines.
export class CountryOutline {
  constructor(scene, color = 0xfde047) {
    this.scene = scene;
    this.mat = new LineMaterial({ color, linewidth: 2.6, transparent: true, depthWrite: false, opacity: 0.95 });
    this.mat.resolution.set(scene.width || 1, scene.height || 1);
    this.line = new LineSegments2(new LineSegmentsGeometry(), this.mat);
    this.line.renderOrder = 16;
    this.line.visible = false;
    scene.earth.add(this.line);
    this.c = null;
  }
  show(c) {
    if (c === this.c) return;
    this.c = c;
    this.line.visible = !!c;
    if (!c) return;
    const pos = [];
    for (const r of c.p) {
      for (let i = 0; i + 3 < r.length; i += 2) {
        const a = lonLat(r[i], r[i + 1], 1.006), b = lonLat(r[i + 2], r[i + 3], 1.006);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    this.line.geometry.dispose();
    this.line.geometry = new LineSegmentsGeometry().setPositions(pos);
    this.mat.resolution.set(this.scene.width || 1, this.scene.height || 1);
  }
}

// The point on the Earth under the screen point (x, y), as [lon, lat], or null.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), sphere = new THREE.Sphere(new THREE.Vector3(), 1);
export function lonLatAt(scene, x, y) {
  ndc.set((x / scene.width) * 2 - 1, -(y / scene.height) * 2 + 1);
  ray.setFromCamera(ndc, scene.camera);
  scene.earth.getWorldPosition(sphere.center);
  if (!ray.ray.intersectSphere(sphere, hit)) return null;
  const v = scene.earth.worldToLocal(hit.clone()).normalize();
  return [Math.atan2(-v.z, v.x) / DEG, Math.asin(Math.max(-1, Math.min(1, v.y))) / DEG];
}

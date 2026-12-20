/* ORBIT, level 1: what is where on the globe. The country under the pointer lights up with its
   name, and a click anywhere on the Earth gives a place card: the country, the nearest city,
   the time there, when the Sun rises and sets, and the weather. The countries and cities are
   Natural Earth's (data/earth/places.json, built by pipeline/places.ts), fetched the first time
   they are needed. */
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { lonLat, type OrbitScene } from "./scene.ts";
import { EN } from "../shared/language.ts";
import type { City, Country } from "../../../pipeline/places.ts";
import type { LonLat } from "./eclipses.ts";

export type { City, Country };
interface Places {
  countries: Country[];
  cities: City[];
}
/** The nearest city, as the place card shows it. */
export interface NearCity {
  name: string;
  lon: number;
  lat: number;
  pop: number;
  tz: string;
  iso: string;
  capital: boolean;
  km: number;
  big: { name: string; km: number } | null;
}

const DEG = Math.PI / 180;
let data: Places | null = null,
  loading: Promise<Places> | null = null;
export function loadPlaces() {
  loading ??= fetch("data/earth/places.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("places.json"))))
    .then((d: Places) => (data = d));
  return loading;
}
export const placesReady = () => !!data;

// The country at (lon, lat): the bounding boxes first, then the rings (crossings, even-odd).
export function countryAt(lon: number, lat: number): Country | null {
  if (!data) return null;
  for (const c of data.countries) {
    const [w, s, e, n] = c.box;
    if (lat < s || lat > n || lon < w || lon > e) continue;
    let inside = false;
    for (const r of c.rings) {
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const xi = r[i],
          yi = r[i + 1],
          xj = r[j],
          yj = r[j + 1];
        if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
          inside = !inside;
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
export function countryName(c: Country | null) {
  if (!c) return "";
  try {
    if (c.iso && regionNames) return regionNames.of(c.iso) || c.name;
  } catch {
    /* an unknown code */
  }
  return c.name;
}
export const flag = (iso: string | null | undefined) =>
  iso && iso.length === 2
    ? String.fromCodePoint(...[...iso.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0)))
    : "";

// Great-circle distance in km.
export function km(lon1: number, lat1: number, lon2: number, lat2: number) {
  const a =
    Math.sin(((lat2 - lat1) * DEG) / 2) ** 2 +
    Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin(((lon2 - lon1) * DEG) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}
// Norwegian names for the cities that have their own in Norwegian; the rest keep Natural Earth's.
const NB_CITY: Record<string, string> = {
  Moscow: "Moskva",
  Vienna: "Wien",
  Rome: "Roma",
  Athens: "Athen",
  Cairo: "Kairo",
  Lisbon: "Lisboa",
  Prague: "Praha",
  Warsaw: "Warszawa",
  Brussels: "Brussel",
  Milan: "Milano",
  Naples: "Napoli",
  Turin: "Torino",
  Munich: "München",
  "Mexico City": "Mexico by",
  Algiers: "Alger",
  Baghdad: "Bagdad",
  Tehran: "Teheran",
  Bucharest: "Bucuresti",
  Belgrade: "Beograd",
  Damascus: "Damaskus",
  Havana: "Havanna",
  Bogota: "Bogotá",
  Geneva: "Genève",
  Florence: "Firenze",
  Venice: "Venezia",
  Seville: "Sevilla",
  Nicosia: "Nikosia",
  "The Hague": "Haag",
  "Hong Kong": "Hongkong",
  "Ho Chi Minh City": "Ho Chi Minh-byen",
  "Panama City": "Panama by",
  Yerevan: "Jerevan",
  "Vatican City": "Vatikanstaten",
};
export const cityName = (n: string) => (EN ? n : NB_CITY[n] || n);
// The nearest city, and the nearest big one (over a million) if that is a different one.
export function nearestCity(lon: number, lat: number): NearCity | null {
  if (!data) return null;
  let best: City | null = null,
    bestD = Infinity,
    big: City | null = null,
    bigD = Infinity;
  for (const c of data.cities) {
    const d = km(lon, lat, c[1], c[2]);
    if (d < bestD) [best, bestD] = [c, d];
    if (c[3] >= 1e6 && d < bigD) [big, bigD] = [c, d];
  }
  return (
    best && {
      name: cityName(best[0]),
      lon: best[1],
      lat: best[2],
      pop: best[3],
      tz: best[4],
      iso: best[5],
      capital: !!best[6],
      km: bestD,
      big: big && big !== best ? { name: cityName(big[0]), km: bigD } : null,
    }
  );
}
// A time zone for the place: the nearest city's if it is in the same country or close by.
export function zoneFor(city: NearCity | null, country: Country | null) {
  if (city?.tz && (city.km < 400 || (country && city.iso === country.iso))) return city.tz;
  return null;
}

// The Sun's height above the horizon (degrees) at (lon, lat) at time ms (good to a few
// hundredths of a degree, enough for rising and setting).
export function sunAlt(lon: number, lat: number, ms: number) {
  const d = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * DEG,
    q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG,
    e = (23.439 - 3.6e-7 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)),
    dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24;
  const H = gmst * 15 * DEG + lon * DEG - ra;
  return (
    Math.asin(
      Math.sin(lat * DEG) * Math.sin(dec) + Math.cos(lat * DEG) * Math.cos(dec) * Math.cos(H),
    ) / DEG
  );
}
// The next sunrise and sunset within two days (ms), found in 2-minute steps; null if none.
export function sunTimes(lon: number, lat: number, ms: number) {
  const H = -0.833,
    step = 120e3;
  let rise: number | null = null,
    set: number | null = null,
    prev = sunAlt(lon, lat, ms);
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
  scene: OrbitScene;
  mat: LineMaterial;
  line: LineSegments2;
  c: Country | null = null;

  constructor(scene: OrbitScene, color = 0xfde047) {
    this.scene = scene;
    this.mat = new LineMaterial({
      color,
      linewidth: 2.6,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    });
    this.mat.resolution.set(scene.width || 1, scene.height || 1);
    this.line = new LineSegments2(new LineSegmentsGeometry(), this.mat);
    this.line.renderOrder = 16;
    this.line.visible = false;
    scene.earth.add(this.line);
  }
  show(c: Country | null) {
    if (c === this.c) return;
    this.c = c;
    this.line.visible = !!c;
    if (!c) return;
    const pos: number[] = [];
    for (const r of c.rings) {
      for (let i = 0; i + 3 < r.length; i += 2) {
        const a = lonLat(r[i], r[i + 1], 1.006),
          b = lonLat(r[i + 2], r[i + 3], 1.006);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    this.line.geometry.dispose();
    this.line.geometry = new LineSegmentsGeometry().setPositions(pos);
    this.mat.resolution.set(this.scene.width || 1, this.scene.height || 1);
  }
}

// The point on the Earth under the screen point (x, y), as [lon, lat], or null.
const ray = new THREE.Raycaster(),
  ndc = new THREE.Vector2(),
  hit = new THREE.Vector3(),
  sphere = new THREE.Sphere(new THREE.Vector3(), 1);
export function lonLatAt(scene: OrbitScene, x: number, y: number): LonLat | null {
  ndc.set((x / scene.width) * 2 - 1, -(y / scene.height) * 2 + 1);
  ray.setFromCamera(ndc, scene.camera);
  scene.earth.getWorldPosition(sphere.center);
  if (!ray.ray.intersectSphere(sphere, hit)) return null;
  const v = scene.earth.worldToLocal(hit.clone()).normalize();
  return [Math.atan2(-v.z, v.x) / DEG, Math.asin(Math.max(-1, Math.min(1, v.y))) / DEG];
}

/* The ground track of the locked satellite (where it passes over the next revolutions, dimmer
   behind it) and the circle of ground it can see (to its horizon), drawn on the Earth. */
export class GroundTrack {
  scene: OrbitScene;
  past: LineSegments2;
  ahead: LineSegments2;
  seen: LineSegments2;

  constructor(scene: OrbitScene) {
    this.scene = scene;
    const mk = (color: number, width: number, opacity: number, order: number) => {
      const m = new LineMaterial({
        color,
        linewidth: width,
        transparent: true,
        depthWrite: false,
        opacity,
      });
      m.resolution.set(scene.width || 1, scene.height || 1);
      const l = new LineSegments2(new LineSegmentsGeometry(), m);
      l.renderOrder = order;
      l.visible = false;
      scene.earth.add(l);
      return l;
    };
    this.past = mk(0xfde68a, 1.4, 0.35, 13);
    this.ahead = mk(0xfde68a, 2, 0.85, 13);
    this.seen = mk(0x67e8f9, 1.6, 0.8, 13);
  }
  private set(l: LineSegments2, segs: number[]) {
    l.geometry.dispose();
    l.geometry = new LineSegmentsGeometry().setPositions(segs);
    l.material.resolution.set(this.scene.width || 1, this.scene.height || 1);
    l.visible = segs.length > 0;
  }
  setTrack(pts: ArrayLike<number> | null, now: number) {
    if (!pts) {
      this.hide();
      return;
    }
    const past: number[] = [],
      ahead: number[] = [];
    for (let k = 0; k + 3 < pts.length; k += 2) {
      // Across the date line the two points are on either side of the globe: no segment there.
      if (Math.abs(pts[k] - pts[k + 2]) > 180) continue;
      const a = lonLat(pts[k], pts[k + 1], 1.0035),
        b = lonLat(pts[k + 2], pts[k + 3], 1.0035);
      (k / 2 < now ? past : ahead).push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    this.set(this.past, past);
    this.set(this.ahead, ahead);
  }
  // The circle `angle` degrees (seen from the Earth's centre) round the point under it.
  setSeen(lon: number, lat: number, angle: number) {
    const c = lonLat(lon, lat, 1),
      u = new THREE.Vector3(0, 1, 0).cross(c);
    if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
    u.normalize();
    const w = c.clone().cross(u).normalize(),
      a = angle * DEG,
      segs: number[] = [];
    let prev: THREE.Vector3 | null = null;
    for (let k = 0; k <= 96; k++) {
      const f = (k / 96) * 2 * Math.PI;
      const p = c
        .clone()
        .multiplyScalar(Math.cos(a))
        .addScaledVector(u, Math.sin(a) * Math.cos(f))
        .addScaledVector(w, Math.sin(a) * Math.sin(f))
        .multiplyScalar(1.004);
      if (prev) segs.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
      prev = p;
    }
    this.set(this.seen, segs);
  }
  hide() {
    this.past.visible = this.ahead.visible = this.seen.visible = false;
  }
}

/* City names that come up as you zoom in: the biggest first, then smaller ones as there is
   room. A name is only placed where it does not run into one already placed, so the closer you
   are, the more cities you see. Names are Natural Earth's (local spelling in Latin letters);
   capitals are a little brighter. */
interface Label {
  el: HTMLElement;
  name: Element;
  key: number;
}

export class CityLabels {
  scene: OrbitScene;
  root: HTMLElement;
  pool: Label[] = [];
  max: number;
  local: THREE.Vector3[] | null = null;
  on = true;
  tick = 0;
  v = new THREE.Vector3();
  n = new THREE.Vector3();

  constructor(scene: OrbitScene, root: HTMLElement, max = 48) {
    this.scene = scene;
    this.root = root;
    this.max = max;
  }
  private label(k: number) {
    while (this.pool.length <= k) {
      const d = document.createElement("div");
      d.className = "city";
      d.innerHTML = "<i></i><span></span>";
      this.root.appendChild(d);
      this.pool.push({ el: d, name: d.lastElementChild ?? d, key: -1 });
    }
    return this.pool[k];
  }
  hide(from = 0) {
    for (let k = from; k < this.pool.length; k++) this.pool[k].el.style.display = "none";
  }
  frame() {
    if (++this.tick % 2) return;
    const s = this.scene,
      cam = s.camera.position;
    const h = cam.length() - 1;
    // Far out the globe is too small for names; they also give way while flying or riding fast.
    if (!this.on || !data || h > 2.2) {
      this.hide();
      return;
    }
    this.local ??= data.cities.map((c) => lonLat(c[1], c[2], 1.0));
    const local = this.local;
    // The smallest city worth a name at this height; close in (under 0.4 Earth radii) all of them.
    const minPop = h > 1.4 ? 2e6 : h > 0.8 ? 5e5 : h > 0.4 ? 1.5e5 : 0;
    const m = s.earth.matrixWorld,
      W = s.width,
      H = s.height;
    const cand: { i: number; x: number; y: number; facing: number; score: number }[] = [];
    for (let i = 0; i < data.cities.length; i++) {
      const c = data.cities[i];
      // Capitals come along a little earlier than other cities of their size.
      if (c[3] < minPop / 4) break;
      if (c[3] < minPop && !c[6]) continue;
      const v = this.v.copy(local[i]).applyMatrix4(m);
      // Facing the camera: the ground normal (here v itself) against the line of sight.
      const facing = this.n.copy(cam).sub(v).normalize().dot(v);
      if (facing < 0.15) continue;
      v.project(s.camera);
      if (v.z > 1) continue;
      const x = (v.x * 0.5 + 0.5) * W,
        y = (-v.y * 0.5 + 0.5) * H;
      if (x < 0 || y < 0 || x > W || y > H) continue;
      // Big cities first, but the ones facing you before the ones out at the edge of the globe.
      cand.push({ i, x, y, facing, score: c[3] * (c[6] ? 4 : 1) * facing * facing });
    }
    cand.sort((a, b) => b.score - a.score);
    const boxes: number[][] = [];
    let k = 0;
    for (const { i, x, y, facing } of cand) {
      if (k >= this.max) break;
      const c = data.cities[i],
        name = cityName(c[0]);
      const box = [x - 5, y - 9, x + name.length * 7 + 14, y + 9];
      if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]))
        continue;
      boxes.push(box);
      const p = this.label(k++);
      if (p.key !== i) {
        p.key = i;
        p.name.textContent = name;
        p.el.classList.toggle("cap", !!c[6]);
      }
      p.el.style.display = "";
      p.el.style.opacity = Math.min(1, (facing - 0.15) * 5).toFixed(2);
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    this.hide(k);
  }
}

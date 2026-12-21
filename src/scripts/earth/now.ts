/* ORBIT, level 1: «Jorda nå», the Earth moving right now. The earthquakes of the last week from
   the USGS (magnitude 2.5 and up, the whole world, open to the browser and updated every minute):
   a dot for each, as big as its magnitude and coloured by its depth, with rings spreading from
   the ones of the last day and the big ones. */
import * as THREE from "three";
import { lonLat, type OrbitScene } from "./scene.ts";
import { dailyFile } from "./daily-file.ts";
import type { EonetEvent, EventsFile } from "../../../pipeline/earth-now.ts";

const EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30";

/** An earthquake from the USGS feed. */
interface Quake {
  id: string;
  m: number;
  place: string;
  t: number;
  url: string;
  tsunami: boolean;
  alert: string | null;
  felt: number | null;
  lon: number;
  lat: number;
  depth: number;
}
interface QuakeFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number;
    url: string;
    tsunami: number;
    alert: string | null;
    felt: number | null;
  };
  geometry: { coordinates: [number, number, number] };
}
/** A kind of event in EONET, as the page shows it. */
export interface EventKind {
  k: number;
  color: string;
  no: string;
  en: string;
  tab: [string, string];
}
/** An open event from EONET, where it was last seen. */
export interface EarthEvent {
  id: string;
  title: string;
  cat: string;
  kind: EventKind;
  lon: number;
  lat: number;
  t: number;
  mag: number | null;
  unit: string | null;
  track: number[][];
  src: string | undefined;
  start: number;
}

const QUAKE_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson";
// Depth bands: the shallow quakes shake the ground most.
export const DEPTHS = [
  { max: 70, color: "#fb7185", no: "grunne, 0–70 km", en: "shallow, 0–70 km" },
  { max: 300, color: "#f59e0b", no: "mellomdype, 70–300 km", en: "intermediate, 70–300 km" },
  { max: Infinity, color: "#38bdf8", no: "dype, over 300 km", en: "deep, over 300 km" },
];
export const depthColor = (d: number) => (DEPTHS.find((b) => d < b.max) ?? DEPTHS[2]).color;
// Dot size in CSS pixels: from 3 at M 2.5 to about 17 at M 8.
const sizeOf = (m: number) => 3 + Math.max(0, m - 2.5) * 2.5;

const VERT = `
attribute float size; attribute vec3 color; attribute float pulse; attribute float idx;
uniform float uScale; uniform float uSel;
varying vec3 vColor; varying float vPulse; varying float vFade; varying float vSeed; varying float vSel;
void main() {
  vColor = color; vPulse = pulse; vSeed = fract(idx * 0.618); vSel = abs(idx - uSel) < 0.5 ? 1.0 : 0.0;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * position);
  vFade = smoothstep(-0.02, 0.12, dot(n, normalize(-mv.xyz)));
  gl_PointSize = size * uScale * (pulse > 0.5 || vSel > 0.5 ? 3.0 : 1.0);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform float uTime;
varying vec3 vColor; varying float vPulse; varying float vFade; varying float vSeed; varying float vSel;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float big = vPulse > 0.5 || vSel > 0.5 ? 3.0 : 1.0;
  float core = d * big;
  float disc = smoothstep(1.0, 0.7, core);
  float ring = 0.0;
  if (vPulse > 0.5) { float p = fract(uTime * 0.45 + vSeed); ring = smoothstep(0.07, 0.0, abs(d - p)) * (1.0 - p) * 0.9; }
  if (vSel > 0.5) ring = max(ring, smoothstep(0.08, 0.0, abs(d - 0.62)));
  float a = max(disc * 0.95, ring) * vFade;
  if (a < 0.02) discard;
  vec3 c = mix(vColor, vec3(1.0), disc * smoothstep(0.55, 0.0, core) * 0.45 + (vSel > 0.5 ? ring * 0.6 : 0.0));
  gl_FragColor = vec4(c, a);
}`;

/* Dots on the globe, each with its colour and size, some with rings spreading from them, one
   that can be picked out. The earthquakes and the fireballs are drawn this way. */
class Dots {
  scene: OrbitScene;
  mat: THREE.ShaderMaterial;
  points: THREE.Points;
  private sizes: number[] = [];

  constructor(scene: OrbitScene) {
    this.scene = scene;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: Math.min(2, window.devicePixelRatio || 1) },
        uSel: { value: -1 },
      },
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), this.mat);
    this.points.renderOrder = 14;
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.earth.add(this.points);
  }

  protected draw<T extends { lon: number; lat: number }>(
    list: readonly T[],
    color: (d: T) => string,
    size: (d: T) => number,
    pulse: (d: T) => boolean,
  ) {
    const pos: number[] = [],
      col: number[] = [],
      sz: number[] = [],
      pl: number[] = [],
      idx: number[] = [];
    const c = new THREE.Color();
    list.forEach((d, k) => {
      const v = lonLat(d.lon, d.lat, 1.004);
      pos.push(v.x, v.y, v.z);
      c.set(color(d));
      col.push(c.r, c.g, c.b);
      sz.push(size(d));
      pl.push(pulse(d) ? 1 : 0);
      idx.push(k);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("size", new THREE.Float32BufferAttribute(sz, 1));
    g.setAttribute("pulse", new THREE.Float32BufferAttribute(pl, 1));
    g.setAttribute("idx", new THREE.Float32BufferAttribute(idx, 1));
    this.points.geometry.dispose();
    this.points.geometry = g;
    this.sizes = sz;
    this.select(-1);
  }

  setVisible(on: boolean) {
    this.points.visible = on;
  }
  select(k: number) {
    this.mat.uniforms.uSel.value = k;
  }
  frame(now: number) {
    if (this.points.visible) this.mat.uniforms.uTime.value = now / 1000;
  }

  // The dot under the pointer (screen px), on the side of the Earth that faces us.
  pick(x: number, y: number, radius = 10) {
    if (!this.points.visible || !this.sizes.length) return -1;
    return nearestOnEarth(
      this.scene,
      this.points.geometry.attributes.position.array as Float32Array,
      this.sizes.length,
      x,
      y,
      (k) => radius + this.sizes[k] / 2,
    );
  }
}

export class Quakes extends Dots {
  list: Quake[] = [];
  when = 0;
  private readonly url: string;

  /** The quakes of a USGS feed: by default the last week from magnitude 2.5. */
  constructor(scene: OrbitScene, url = QUAKE_URL) {
    super(scene);
    this.url = url;
  }

  async load() {
    const r = await fetch(this.url);
    if (!r.ok) throw new Error(`USGS ${r.status}`);
    const j = (await r.json()) as { features: QuakeFeature[] };
    const now = Date.now();
    this.list = j.features
      .filter((f) => f.properties.mag != null)
      .map((f) => {
        const p = f.properties,
          [lon, lat, depth] = f.geometry.coordinates;
        return {
          id: f.id,
          m: p.mag ?? 0,
          place: p.place || "",
          t: p.time,
          url: p.url,
          tsunami: p.tsunami === 1,
          alert: p.alert,
          felt: p.felt,
          lon,
          lat,
          depth: Math.max(0, depth || 0),
        };
      });
    // Recent (the last day) or big (M 6 and up): rings spread from them.
    this.draw(
      this.list,
      (q) => depthColor(q.depth),
      (q) => sizeOf(q.m),
      (q) => now - q.t < 864e5 || q.m >= 6,
    );
    this.when = now;
    return this.list;
  }
}

/* Fireballs: small rocks from space that burst in the air, as US government sensors saw them
   since 1988 (NASA/JPL CNEOS, kept by pipeline/earth-now.ts). A bigger dot is more energy; the
   last year is bright, older ones dimmer; rings spread from those of a kiloton or more. */
interface Fireball {
  t: number;
  lat: number;
  lon: number;
  /** The energy of the impact, in kilotons of TNT. */
  kt: number;
  /** Height of the brightest flash, km. */
  alt: number | null;
  /** Speed, km/s. */
  vel: number | null;
}
export const FIREBALL_NEW = "#fbbf24";
export const FIREBALL_OLD = "#c2410c";

export class Fireballs extends Dots {
  list: Fireball[] = [];
  fetched = 0;

  async load() {
    const r = await fetch("data/earth/fireballs.json");
    if (!r.ok) throw new Error(`fireballs.json ${r.status}`);
    const j = (await r.json()) as {
      fetched: string;
      list: [number, number, number, number, number | null, number | null][];
    };
    this.fetched = Date.parse(j.fetched);
    this.list = j.list.map(([t, lat, lon, kt, alt, vel]) => ({ t, lat, lon, kt, alt, vel }));
    const now = Date.now();
    this.draw(
      this.list,
      (f) => (now - f.t < 365 * 864e5 ? FIREBALL_NEW : FIREBALL_OLD),
      (f) => 3 + Math.max(0, Math.log10(f.kt) + 1.5) * 5,
      (f) => f.kt >= 1,
    );
    return this.list;
  }
}

/* The other things happening on the Earth: NASA's EONET (Earth Observatory Natural Event
   Tracker), the events still open from the last 30 days, open to the browser. Each kind has its
   own mark: wildfires orange diamonds, volcanoes red triangles, storms white rings with the track
   behind them, icebergs pale blue squares. */
export const EVENT_KINDS: Record<string, EventKind> = {
  wildfires: {
    k: 0,
    color: "#fb923c",
    no: "Skogbrann",
    en: "Wildfire",
    tab: ["Branner", "Wildfires"],
  },
  volcanoes: {
    k: 1,
    color: "#ef4444",
    no: "Vulkan",
    en: "Volcano",
    tab: ["Vulkaner", "Volcanoes"],
  },
  severeStorms: { k: 2, color: "#f8fafc", no: "Storm", en: "Storm", tab: ["Stormer", "Storms"] },
  seaLakeIce: {
    k: 3,
    color: "#a5f3fc",
    no: "Isfjell",
    en: "Iceberg",
    tab: ["Isfjell", "Icebergs"],
  },
};
const EV_VERT = `
attribute float kind; attribute float idx; uniform float uScale; uniform float uSel; uniform float uOnly;
varying float vKind; varying float vFade; varying float vSel; varying vec3 vColor; attribute vec3 color;
void main() {
  vKind = kind; vColor = color; vSel = abs(idx - uSel) < 0.5 ? 1.0 : 0.0;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vFade = smoothstep(-0.02, 0.12, dot(normalize(normalMatrix * position), normalize(-mv.xyz)));
  gl_PointSize = uOnly >= 0.0 && abs(kind - uOnly) > 0.5 ? 0.0 : (vSel > 0.5 ? 26.0 : 14.0) * uScale;
  gl_Position = projectionMatrix * mv;
}`;
const EV_FRAG = `
uniform float uTime; varying float vKind; varying float vFade; varying float vSel; varying vec3 vColor;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  if (vSel > 0.5) p *= 26.0 / 14.0;
  float a = 0.0;
  if (vKind < 0.5) a = 1.0 - smoothstep(0.62, 0.72, abs(p.x) + abs(p.y));                       // diamond
  else if (vKind < 1.5) { vec2 q = vec2(abs(p.x), -p.y); a = step(-0.6, -q.y) * (1.0 - smoothstep(0.0, 0.1, q.x * 1.7 + q.y - 0.55)); } // triangle
  else if (vKind < 2.5) { float r = length(p); a = smoothstep(0.16, 0.06, abs(r - 0.55)) + smoothstep(0.24, 0.12, r); } // ring and eye
  else a = 1.0 - smoothstep(0.42, 0.52, max(abs(p.x), abs(p.y)));                                // square
  if (vSel > 0.5) { float r = length((gl_PointCoord - 0.5) * 2.0); a = max(a, smoothstep(0.08, 0.0, abs(r - 0.9)) * (0.6 + 0.4 * sin(uTime * 4.0))); }
  a *= vFade;
  if (a < 0.03) discard;
  gl_FragColor = vec4(vColor, min(1.0, a));
}`;

export class Events {
  scene: OrbitScene;
  list: EarthEvent[] = [];
  when = 0;
  group = new THREE.Group();
  mat: THREE.ShaderMaterial;
  only: EventKind | null = null;
  points: THREE.Points;
  tracks = new THREE.Group();

  constructor(scene: OrbitScene) {
    this.scene = scene;
    this.group.visible = false;
    scene.earth.add(this.group);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: EV_VERT,
      fragmentShader: EV_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: Math.min(2, window.devicePixelRatio || 1) },
        uSel: { value: -1 },
        uOnly: { value: -1 },
      },
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), this.mat);
    this.points.renderOrder = 15;
    this.points.frustumCulled = false;
    this.group.add(this.points);
    this.group.add(this.tracks);
  }

  async load() {
    // The daily job's copy, or EONET itself when that is missing or old.
    let j: { events: EonetEvent[] } | null = await dailyFile<EventsFile>("events.json");
    if (!j) {
      const r = await fetch(EONET_URL);
      if (!r.ok) throw new Error(`EONET ${r.status}`);
      j = (await r.json()) as { events: EonetEvent[] };
    }
    this.list = j.events.flatMap((e): EarthEvent[] => {
      const kind = EVENT_KINDS[e.categories[0]?.id];
      const pts = e.geometry.filter((g) => g.type === "Point");
      const g = pts[pts.length - 1];
      return kind && g
        ? [
            {
              id: e.id,
              title: e.title,
              cat: e.categories[0].id,
              kind,
              lon: g.coordinates[0],
              lat: g.coordinates[1],
              t: Date.parse(g.date),
              mag: g.magnitudeValue,
              unit: g.magnitudeUnit,
              track: pts.map((p) => p.coordinates),
              src: e.sources?.[0]?.url,
              start: Date.parse(pts[0].date),
            },
          ]
        : [];
    });
    const pos: number[] = [],
      col: number[] = [],
      kind: number[] = [],
      idx: number[] = [];
    const c = new THREE.Color();
    for (const l of this.tracks.children) (l as THREE.Line).geometry.dispose();
    this.tracks.clear();
    this.list.forEach((e, n) => {
      const v = lonLat(e.lon, e.lat, 1.0045);
      pos.push(v.x, v.y, v.z);
      c.set(e.kind.color);
      col.push(c.r, c.g, c.b);
      kind.push(e.kind.k);
      idx.push(n);
      if (e.cat === "severeStorms" && e.track.length > 1) {
        const lp: number[] = [];
        for (const [lon, lat] of e.track) lp.push(...lonLat(lon, lat, 1.0042).toArray());
        const line = new THREE.Line(
          new THREE.BufferGeometry().setAttribute(
            "position",
            new THREE.Float32BufferAttribute(lp, 3),
          ),
          new THREE.LineBasicMaterial({
            color: 0xf8fafc,
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
          }),
        );
        line.renderOrder = 14;
        this.tracks.add(line);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("kind", new THREE.Float32BufferAttribute(kind, 1));
    g.setAttribute("idx", new THREE.Float32BufferAttribute(idx, 1));
    this.points.geometry.dispose();
    this.points.geometry = g;
    this.when = Date.now();
    this.select(-1);
    return this.list;
  }

  setVisible(on: boolean) {
    this.group.visible = on;
  }
  // Only one kind (an entry of EVENT_KINDS), or all of them (null). The storm tracks go with the storms.
  setKinds(K: EventKind | null) {
    this.only = K;
    this.mat.uniforms.uOnly.value = K ? K.k : -1;
    this.tracks.visible = !K || K.k === 2;
  }
  select(k: number) {
    this.mat.uniforms.uSel.value = k;
  }
  frame(now: number) {
    if (this.group.visible) this.mat.uniforms.uTime.value = now / 1000;
  }
  pick(x: number, y: number, radius = 11) {
    if (!this.group.visible || !this.list.length) return -1;
    return nearestOnEarth(
      this.scene,
      this.points.geometry.attributes.position.array as Float32Array,
      this.list.length,
      x,
      y,
      (k) => (!this.only || this.list[k].kind === this.only ? radius : 0),
    );
  }
}

// The nearest of n points on the Earth (local positions) to the screen point (x, y), within
// radius(k) px, on the side that faces the camera; -1 if none.
function nearestOnEarth(
  scene: OrbitScene,
  pos: Float32Array,
  n: number,
  x: number,
  y: number,
  radius: (k: number) => number,
) {
  const cam = scene.camera,
    w = scene.width,
    h = scene.height,
    v = new THREE.Vector3(),
    toCam = new THREE.Vector3();
  let best = -1,
    bestD = Infinity;
  for (let k = 0; k < n; k++) {
    const r = radius(k);
    if (!r) continue;
    v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    scene.earth.localToWorld(v);
    toCam.copy(cam.position).sub(v);
    if (toCam.dot(v) <= 0) continue;
    v.project(cam);
    const d = ((((v.x + 1) / 2) * w - x) ** 2 + (((1 - v.y) / 2) * h - y) ** 2) / (r * r);
    if (d < 1 && d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}

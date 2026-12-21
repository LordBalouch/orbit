/* ORBIT, level 1: the sea in motion. The surface currents as streams, like the wind, and the
   height of the waves as a colour on the sea (data/earth/currents.* and waves.*, made by
   pipeline/currents.ts every day). */
import * as THREE from "three";
import { gridSphere, ramp, type GridPlace } from "./sea.ts";

const DEG = Math.PI / 180;
/** How many times faster than the water the streams move, so the pattern shows. */
export const CURRENT_SPEEDUP = 3_000_000;
const TRAIL = 14;
type Stops = readonly (readonly [number, string])[];
export const WAVE_STOPS: Stops = [
  [0, "#0c4a6e"],
  [1.5, "#0891b2"],
  [3, "#2dd4bf"],
  [5, "#facc15"],
  [7, "#f97316"],
  [10, "#dc2626"],
  [14, "#c026d3"],
];

interface CurrentsMeta extends GridPlace {
  day: string;
  meanMs: number;
  source: string;
  fetched: string;
}
interface WavesMeta extends GridPlace {
  time: string;
  highest: { m: number; lat: number; lon: number };
  meanM: number;
  over4: number;
  source: string;
  fetched: string;
}

const getOk = (url: string) => fetch(url).then((r) => (r.ok ? r : Promise.reject(new Error(url))));
const loadPair = <M>(name: string) =>
  Promise.all([
    getOk(`data/earth/${name}.json`).then((r) => r.json() as Promise<M>),
    getOk(`data/earth/${name}.bin`).then((r) => r.arrayBuffer()),
  ]);
const signed = (byte: number) => (byte << 24) >> 24;
/** The grid point nearest a place, or -1 outside the grid's rows. */
function cell(g: GridPlace, lon: number, lat: number): number {
  const r = Math.round(g.lat0 - lat);
  if (r < 0 || r >= g.rows) return -1;
  const c = (((Math.round(lon - g.lon0) % g.columns) + g.columns) % g.columns) | 0;
  return r * g.columns + c;
}

interface CurrentsScene {
  earth: THREE.Object3D;
}

/* The currents: streams that drift with the water and leave a short trail. */
export class Currents {
  meta: CurrentsMeta | null = null;
  show = false;
  private readonly scene: CurrentsScene;
  private loading: Promise<void> | null = null;
  private u = new Float32Array(0);
  private v = new Float32Array(0);
  private sea: number[] = [];
  private lines: THREE.LineSegments | null = null;
  private posAttr: THREE.BufferAttribute | null = null;
  private p = new Float32Array(0);
  private pos = new Float32Array(0);
  private on = false;

  constructor(scene: CurrentsScene) {
    this.scene = scene;
  }

  load(): Promise<void> {
    this.loading ??= loadPair<CurrentsMeta>("currents").then(([meta, buffer]) => {
      const n = meta.rows * meta.columns,
        b = new Uint8Array(buffer);
      if (b.length !== 2 * n) throw new Error("currents.bin har feil lengde");
      this.meta = meta;
      this.u = new Float32Array(n);
      this.v = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        if (b[i] === 0x80) {
          this.u[i] = this.v[i] = NaN;
          continue;
        }
        this.u[i] = signed(b[i]) * 0.02;
        this.v[i] = signed(b[n + i]) * 0.02;
        this.sea.push(i);
      }
      this.streams();
    });
    this.loading.catch(() => {
      this.loading = null;
    });
    return this.loading;
  }

  /** The current at a place (east, north, m/s), or null on land and near the equator. */
  at(lon: number, lat: number): [number, number] | null {
    if (!this.meta) return null;
    const i = cell(this.meta, lon, lat);
    return i < 0 || Number.isNaN(this.u[i]) ? null : [this.u[i], this.v[i]];
  }

  private streams() {
    const N = 9000;
    this.p = new Float32Array(N * 3);
    this.pos = new Float32Array(N * TRAIL * 3);
    const alpha = new Float32Array(N * TRAIL);
    const index: number[] = [];
    for (let i = 0; i < N; i++) {
      this.spawn(i, Math.random() * 6);
      for (let j = 0; j < TRAIL; j++) alpha[i * TRAIL + j] = 1 - j / (TRAIL - 1);
      for (let j = 0; j < TRAIL - 1; j++) index.push(i * TRAIL + j, i * TRAIL + j + 1);
    }
    const g = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.posAttr);
    g.setAttribute("aA", new THREE.BufferAttribute(alpha, 1));
    g.setIndex(index);
    this.lines = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.7, 1., .95) * vA * 1.6, vA); }`,
      }),
    );
    this.lines.renderOrder = 3;
    this.lines.frustumCulled = false;
    this.lines.visible = this.on && this.show;
    this.scene.earth.add(this.lines);
  }

  // A new stream at a random point of the sea, weighted by area (fewer near the poles).
  private spawn(i: number, age = 3 + Math.random() * 4) {
    const g = this.meta!;
    let k = 0,
      lat = 0;
    for (let tries = 0; tries < 8; tries++) {
      k = this.sea[(Math.random() * this.sea.length) | 0];
      lat = g.lat0 - Math.floor(k / g.columns);
      if (Math.random() < Math.cos(lat * DEG)) break;
    }
    const lon = g.lon0 + (k % g.columns) + Math.random() - 0.5;
    lat += Math.random() - 0.5;
    this.p[i * 3] = lon;
    this.p[i * 3 + 1] = lat;
    this.p[i * 3 + 2] = age;
    const q = point(lon, lat);
    for (let j = 0; j < TRAIL; j++) this.pos.set(q, (i * TRAIL + j) * 3);
  }

  setVisible(on: boolean): void {
    this.on = on;
    if (this.lines) this.lines.visible = on && this.show;
  }

  setShow(show: boolean): void {
    this.show = show;
    if (show)
      this.load().then(
        () => this.setVisible(this.on),
        () => {},
      );
    this.setVisible(this.on);
  }

  /** Every frame: moves the streams (not when the clock is paused). */
  frame(dt: number, running: boolean): void {
    if (!this.lines?.visible || !this.posAttr || !running) return;
    dt = Math.min(dt, 0.1);
    const scale = (CURRENT_SPEEDUP * dt) / 6371000 / DEG;
    const p = this.p,
      pos = this.pos;
    for (let i = 0; i < p.length / 3; i++) {
      const o = i * 3;
      p[o + 2] -= dt;
      const uv = p[o + 2] > 0 ? this.at(p[o], p[o + 1]) : null;
      if (!uv) {
        this.spawn(i);
        continue;
      }
      const cl = Math.max(0.05, Math.cos(p[o + 1] * DEG));
      let lon = p[o] + (uv[0] * scale) / cl;
      const lat = p[o + 1] + uv[1] * scale;
      if (lon >= 180) lon -= 360;
      else if (lon < -180) lon += 360;
      p[o] = lon;
      p[o + 1] = lat;
      const first = i * TRAIL * 3;
      pos.copyWithin(first + 3, first, first + (TRAIL - 1) * 3);
      pos.set(point(lon, lat), first);
    }
    this.posAttr.needsUpdate = true;
  }
}

function point(lon: number, lat: number): number[] {
  const la = lat * DEG,
    lo = lon * DEG,
    r = 1.0045;
  return [Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r];
}

/* The waves: the sea coloured by the height of the waves. */
export class Waves {
  meta: WavesMeta | null = null;
  show = false;
  private readonly scene: CurrentsScene;
  private loading: Promise<void> | null = null;
  private data: Uint8Array | null = null;
  private sphere: THREE.Mesh | null = null;
  private on = false;

  constructor(scene: CurrentsScene) {
    this.scene = scene;
  }

  load(): Promise<void> {
    this.loading ??= loadPair<WavesMeta>("waves").then(([meta, buffer]) => {
      const n = meta.rows * meta.columns;
      const d = new Uint8Array(buffer);
      if (d.length !== 3 * n) throw new Error("waves.bin har feil lengde");
      this.meta = meta;
      this.data = d;
      const [tex, sphere] = gridSphere(this.scene, meta, 1.0026);
      const out = tex.image.data as Uint8Array;
      for (let i = 0; i < n; i++)
        out.set(d[i] === 255 ? [0, 0, 0, 0] : [...ramp(WAVE_STOPS, d[i] / 10), 215], i * 4);
      tex.needsUpdate = true;
      this.sphere = sphere;
      this.setVisible(this.on);
    });
    this.loading.catch(() => {
      this.loading = null;
    });
    return this.loading;
  }

  /** The waves at a place: height (m), where they come from (degrees) and period (s). */
  at(lon: number, lat: number): { m: number; from: number; s: number } | null {
    const { data: d, meta } = this;
    if (!d || !meta) return null;
    const i = cell(meta, lon, lat),
      n = meta.rows * meta.columns;
    if (i < 0 || d[i] === 255) return null;
    return { m: d[i] / 10, from: (d[n + i] / 256) * 360, s: d[2 * n + i] / 4 };
  }

  setVisible(on: boolean): void {
    this.on = on;
    if (this.sphere) this.sphere.visible = on && this.show;
  }

  setShow(show: boolean): void {
    this.show = show;
    if (show) this.load().catch(() => {});
    this.setVisible(this.on);
  }
}

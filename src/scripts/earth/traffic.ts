/* ORBIT: trains and ferries in Norway right now, on level 1. The positions come from Entur's open
   vehicle positions (NLOD), straight from the browser every POLL_MS. Between two answers each dot
   glides from where it was to where it was last seen, so it is about half a minute behind. Only
   vehicles heard from in the last FRESH_MS are shown. */

import * as THREE from "three";
import { tr } from "../shared/language.ts";

const ENTUR = "https://api.entur.io/realtime/v2/vehicles/graphql";
const POLL_MS = 20000;
const FRESH_MS = 15 * 60e3;
const MAX = 3000;
const DEG = Math.PI / 180;
export type Kind = "rail" | "ferry";
export const KINDS: Record<Kind, { color: string; mode: string }> = {
  rail: { color: "#4ade80", mode: "RAIL" },
  ferry: { color: "#60a5fa", mode: "FERRY" },
};
const FIELDS =
  "vehicleId lastUpdated location { latitude longitude } bearing line { publicCode lineName } destinationName delay codespace { codespaceId }";
const QUERY = `{ ${Object.entries(KINDS)
  .map(([k, v]) => `${k}: vehicles(mode: ${v.mode}) { ${FIELDS} }`)
  .join(" ")} }`;
export const OPERATORS: Record<string, string> = {
  VYG: "Vy",
  GOA: "Go-Ahead Nordic",
  SJN: "SJ Norge",
  FLT: "Flytoget",
  NSB: "Vy",
  CDG: "CargoNet",
};

type LonLat = [lon: number, lat: number];

export interface Vehicle {
  id: string;
  kind: Kind;
  line: string;
  name: string;
  to: string;
  delay: number | null;
  op: string;
  seen: number;
  from: LonLat;
  at: LonLat;
  t0: number;
  c?: number[];
}

interface EnturVehicle {
  vehicleId: string;
  lastUpdated: string;
  location?: { latitude?: number; longitude?: number };
  line?: { publicCode?: string; lineName?: string };
  destinationName?: string;
  delay?: number | null;
  codespace?: { codespaceId?: string };
}

/** What the traffic needs of the globe. */
export interface TrafficScene {
  renderer: THREE.WebGLRenderer;
  camera: THREE.Camera;
  earth: THREE.Object3D;
  width: number;
  height: number;
}

export class Traffic {
  readonly scene: TrafficScene;
  on = false;
  show: Record<Kind, boolean> = { rail: true, ferry: true };
  list: Vehicle[] = [];
  byId = new Map<string, Vehicle>();
  error: unknown = null;
  when = 0;
  private listeners: ((t: Traffic) => void)[] = [];
  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private points: THREE.Points;
  private timer = 0;
  private drawn: Vehicle[] | null = null;

  constructor(scene: TrafficScene) {
    this.scene = scene;
    const pos = new Float32Array(MAX * 3),
      col = new Float32Array(MAX * 3);
    const g = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.posAttr);
    g.setAttribute("color", this.colAttr);
    g.setDrawRange(0, 0);
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        uniforms: { uScale: { value: scene.renderer.getPixelRatio() } },
        vertexShader: `uniform float uScale; varying vec3 vC;
        void main(){ vC = color; gl_PointSize = 6. * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        float core = smoothstep(.5, .15, d); gl_FragColor = vec4(vC * (.6 + .9 * core), core); }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.points.visible = false;
    scene.earth.add(this.points);
  }

  onUpdate(f: (t: Traffic) => void): void {
    this.listeners.push(f);
  }

  setVisible(on: boolean): void {
    this.on = on;
    this.points.visible = on;
    clearTimeout(this.timer);
    if (on) this.poll();
  }

  toggle(kind: Kind): void {
    this.show[kind] = !this.show[kind];
  }

  async poll(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.on) return;
    if (document.hidden) {
      this.timer = window.setTimeout(() => this.poll(), 2000);
      return;
    }
    try {
      const r = await fetch(ENTUR, {
        method: "POST",
        headers: { "Content-Type": "application/json", "ET-Client-Name": "orbit-web" },
        body: JSON.stringify({ query: QUERY }),
      });
      if (!r.ok) throw new Error(`Entur ${r.status}`);
      const j = (await r.json()) as { data?: Record<Kind, EnturVehicle[] | undefined> };
      if (!j.data) throw new Error("Entur: ingen data");
      this.take(j.data);
      this.error = null;
    } catch (err) {
      this.error = err;
    }
    for (const f of this.listeners) f(this);
    if (this.on) this.timer = window.setTimeout(() => this.poll(), POLL_MS);
  }

  private take(data: Record<Kind, EnturVehicle[] | undefined>) {
    const now = Date.now();
    const seen = new Set<string>();
    const next: Vehicle[] = [];
    for (const kind of Object.keys(KINDS) as Kind[]) {
      for (const v of data[kind] ?? []) {
        const t = Date.parse(v.lastUpdated);
        const lat = v.location?.latitude;
        const lon = v.location?.longitude;
        if (!(now - t < FRESH_MS) || lat === undefined || lon === undefined) continue;
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const id = `${kind}:${v.vehicleId}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const old = this.byId.get(id);
        const here: LonLat = old ? this.whereAt(old, now) : [lon, lat];
        const code = v.codespace?.codespaceId ?? "";
        const facts = {
          line: v.line?.publicCode ?? "",
          name: v.line?.lineName ?? "",
          to: v.destinationName ?? "",
          delay: v.delay ?? null,
          op: OPERATORS[code] ?? code,
          seen: t,
          from: here,
          at: [lon, lat] as LonLat,
          t0: now,
        };
        next.push(old ? Object.assign(old, facts) : { id, kind, ...facts });
      }
    }
    this.list = next;
    this.byId = new Map(next.map((x) => [x.id, x]));
    this.when = now;
  }

  // Where a vehicle is drawn now: gliding from the last spot to the new one over one poll.
  private whereAt(x: Vehicle, now: number): LonLat {
    const k = Math.min(1, Math.max(0, (now - x.t0) / POLL_MS));
    let dl = x.at[0] - x.from[0];
    if (dl > 180) dl -= 360;
    if (dl < -180) dl += 360;
    return [x.from[0] + dl * k, x.from[1] + (x.at[1] - x.from[1]) * k];
  }

  // Every frame. live: the page shows the present (trains are only drawn then).
  frame(live: boolean): void {
    if (!this.on) return;
    this.points.visible = live;
    if (!live) return;
    const now = Date.now();
    const pos = this.posAttr.array as Float32Array;
    const col = this.colAttr.array as Float32Array;
    let n = 0;
    this.drawn = [];
    for (const x of this.list) {
      if (!this.show[x.kind] || n >= MAX) continue;
      const [lon, lat] = this.whereAt(x, now);
      const la = lat * DEG,
        lo = lon * DEG,
        r = 1.0015;
      pos[n * 3] = Math.cos(la) * Math.cos(lo) * r;
      pos[n * 3 + 1] = Math.sin(la) * r;
      pos[n * 3 + 2] = -Math.cos(la) * Math.sin(lo) * r;
      const c = (x.c ??= linear(KINDS[x.kind].color));
      col.set(c, n * 3);
      this.drawn.push(x);
      n++;
    }
    this.points.geometry.setDrawRange(0, n);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  // The vehicle under the pointer (x, y in canvas pixels), or null.
  pick(x: number, y: number, radius = 9): Vehicle | null {
    if (!this.on || !this.points.visible || !this.drawn) return null;
    const cam = this.scene.camera,
      w = this.scene.width,
      h = this.scene.height,
      earth = this.scene.earth;
    const v = new THREE.Vector3(),
      toCam = new THREE.Vector3();
    let best: Vehicle | null = null;
    let bestD = radius * radius;
    const pos = this.posAttr.array as Float32Array;
    for (let k = 0; k < this.drawn.length; k++) {
      v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
      earth.localToWorld(v);
      toCam.copy(cam.position).sub(v);
      if (toCam.dot(v) <= 0) continue; // behind the Earth
      v.project(cam);
      const sx = ((v.x + 1) / 2) * w,
        sy = ((1 - v.y) / 2) * h;
      const d = (sx - x) ** 2 + (sy - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = this.drawn[k];
      }
    }
    return best;
  }

  where(x: Vehicle): LonLat {
    return this.whereAt(x, Date.now());
  }

  count(kind: Kind): number {
    return this.list.filter((x) => x.kind === kind).length;
  }
}

// "F4 Oslo S-Bergen", or just "FLY1" when the line's name is its code.
export const vehicleName = (x: Vehicle): string =>
  x.name && x.name !== x.line ? `${x.line} ${x.name}` : x.line || x.name;

export function delayText(s: number | null): string {
  if (s == null) return "";
  const m = Math.round(s / 60);
  if (Math.abs(m) < 1) return tr("i rute", "on time");
  return m > 0
    ? tr(`${m} min forsinket`, `${m} min late`)
    : tr(`${-m} min før tiden`, `${-m} min early`);
}

const linear = (h: string) => [1, 3, 5].map((k) => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2);

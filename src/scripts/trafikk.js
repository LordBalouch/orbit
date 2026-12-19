/* ORBIT: trains and ferries in Norway right now, on level 1. The positions come from Entur's open
   vehicle positions (NLOD), straight from the browser every POLL_MS. Between two answers each dot
   glides from where it was to where it was last seen, so it is about half a minute behind. Only
   vehicles heard from in the last FRESH_MS are shown. */

import * as THREE from "three";
import { tr } from "./shared/language.ts";

const URL = "https://api.entur.io/realtime/v2/vehicles/graphql";
const POLL_MS = 20000, FRESH_MS = 15 * 60e3, MAX = 3000, DEG = Math.PI / 180;
export const KINDS = { rail: { color: "#4ade80", mode: "RAIL" }, ferry: { color: "#60a5fa", mode: "FERRY" } };
const FIELDS = "vehicleId lastUpdated location { latitude longitude } bearing line { publicCode lineName } destinationName delay codespace { codespaceId }";
const QUERY = `{ ${Object.entries(KINDS).map(([k, v]) => `${k}: vehicles(mode: ${v.mode}) { ${FIELDS} }`).join(" ")} }`;
export const OPERATORS = { VYG: "Vy", GOA: "Go-Ahead Nordic", SJN: "SJ Norge", FLT: "Flytoget", NSB: "Vy", CDG: "CargoNet" };

export class Traffic {
  constructor(scene) {
    this.scene = scene;
    this.on = false;
    this.show = { rail: true, ferry: true };
    this.list = []; // { id, kind, line, name, to, delay, op, seen, from: [lon, lat], at: [lon, lat], t0 }
    this.byId = new Map();
    this.error = null;
    this.when = 0;
    this.listeners = [];
    const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3);
    const g = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.posAttr);
    g.setAttribute("color", this.colAttr);
    g.setDrawRange(0, 0);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexColors: true,
      uniforms: { uScale: { value: scene.renderer.getPixelRatio() } },
      vertexShader: `uniform float uScale; varying vec3 vC;
        void main(){ vC = color; gl_PointSize = 6. * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        float core = smoothstep(.5, .15, d); gl_FragColor = vec4(vC * (.6 + .9 * core), core); }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.points.visible = false;
    scene.earth.add(this.points);
  }

  onUpdate(f) {
    this.listeners.push(f);
  }

  setVisible(on) {
    this.on = on;
    this.points.visible = on;
    clearTimeout(this.timer);
    if (on) this.poll();
  }

  toggle(kind) {
    this.show[kind] = !this.show[kind];
  }

  async poll() {
    clearTimeout(this.timer);
    if (!this.on) return;
    if (document.hidden) {
      this.timer = setTimeout(() => this.poll(), 2000);
      return;
    }
    try {
      const r = await fetch(URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "ET-Client-Name": "orbit-web" },
        body: JSON.stringify({ query: QUERY }),
      });
      if (!r.ok) throw new Error(`Entur ${r.status}`);
      const j = await r.json();
      if (!j.data) throw new Error("Entur: ingen data");
      this._take(j.data);
      this.error = null;
    } catch (err) {
      this.error = err;
    }
    for (const f of this.listeners) f(this);
    if (this.on) this.timer = setTimeout(() => this.poll(), POLL_MS);
  }

  _take(data) {
    const now = Date.now(), seen = new Set(), next = [];
    for (const kind of Object.keys(KINDS)) {
      for (const v of data[kind] || []) {
        const t = Date.parse(v.lastUpdated), lat = v.location?.latitude, lon = v.location?.longitude;
        if (!(now - t < FRESH_MS) || !isFinite(lat) || !isFinite(lon)) continue;
        const id = `${kind}:${v.vehicleId}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const old = this.byId.get(id);
        const here = old ? this._where(old, now) : [lon, lat];
        const x = old || { id, kind };
        Object.assign(x, {
          line: v.line?.publicCode || "", name: v.line?.lineName || "", to: v.destinationName || "", delay: v.delay ?? null,
          op: OPERATORS[v.codespace?.codespaceId] || v.codespace?.codespaceId || "", seen: t, from: here, at: [lon, lat], t0: now,
        });
        next.push(x);
      }
    }
    this.list = next;
    this.byId = new Map(next.map((x) => [x.id, x]));
    this.when = now;
  }

  // Where a vehicle is drawn now: gliding from the last spot to the new one over one poll.
  _where(x, now) {
    const k = Math.min(1, Math.max(0, (now - x.t0) / POLL_MS));
    let dl = x.at[0] - x.from[0];
    if (dl > 180) dl -= 360;
    if (dl < -180) dl += 360;
    return [x.from[0] + dl * k, x.from[1] + (x.at[1] - x.from[1]) * k];
  }

  // Every frame. live: the page shows the present (trains are only drawn then).
  frame(live) {
    if (!this.on) return;
    this.points.visible = live;
    if (!live) return;
    const now = Date.now(), pos = this.posAttr.array, col = this.colAttr.array;
    let n = 0;
    this.drawn = [];
    for (const x of this.list) {
      if (!this.show[x.kind] || n >= MAX) continue;
      const [lon, lat] = this._where(x, now);
      const la = lat * DEG, lo = lon * DEG, r = 1.0015;
      pos[n * 3] = Math.cos(la) * Math.cos(lo) * r;
      pos[n * 3 + 1] = Math.sin(la) * r;
      pos[n * 3 + 2] = -Math.cos(la) * Math.sin(lo) * r;
      const c = (x.c ||= hex(KINDS[x.kind].color));
      col.set(c, n * 3);
      this.drawn.push(x);
      n++;
    }
    this.points.geometry.setDrawRange(0, n);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  // The vehicle under the pointer (x, y in canvas pixels), or null.
  pick(x, y, radius = 9) {
    if (!this.on || !this.points.visible || !this.drawn) return null;
    const cam = this.scene.camera, w = this.scene.width, h = this.scene.height, earth = this.scene.earth;
    const v = new THREE.Vector3(), toCam = new THREE.Vector3();
    let best = null, bestD = radius * radius;
    const pos = this.posAttr.array;
    for (let k = 0; k < this.drawn.length; k++) {
      v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
      earth.localToWorld(v);
      toCam.copy(cam.position).sub(v);
      if (toCam.dot(v) <= 0) continue; // behind the Earth
      v.project(cam);
      const sx = ((v.x + 1) / 2) * w, sy = ((1 - v.y) / 2) * h;
      const d = (sx - x) ** 2 + (sy - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = this.drawn[k];
      }
    }
    return best;
  }

  where(x) {
    return this._where(x, Date.now());
  }

  count(kind) {
    return this.list.filter((x) => x.kind === kind).length;
  }
}

// "F4 Oslo S-Bergen", or just "FLY1" when the line's name is its code.
export const vehName = (x) => (x.name && x.name !== x.line ? `${x.line} ${x.name}` : x.line || x.name);

export function delayText(s) {
  if (s == null) return "";
  const m = Math.round(s / 60);
  if (Math.abs(m) < 1) return tr("i rute", "on time");
  return m > 0 ? tr(`${m} min forsinket`, `${m} min late`) : tr(`${-m} min før tiden`, `${-m} min early`);
}

const hex = (h) => [1, 3, 5].map((k) => Math.pow(parseInt(h.slice(k, k + 2), 16) / 255, 2.2));

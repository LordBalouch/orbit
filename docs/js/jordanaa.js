/* ORBIT, level 1: «Jorda nå», the Earth moving right now. The earthquakes of the last week from
   the USGS (magnitude 2.5 and up, the whole world, open to the browser and updated every minute):
   a dot for each, as big as its magnitude and coloured by its depth, with rings spreading from
   the ones of the last day and the big ones. */
import * as THREE from "three";
import { lonLat } from "./scene.js";

export const QUAKE_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson";
// Depth bands: the shallow quakes shake the ground most.
export const DEPTHS = [
  { max: 70, color: "#fb7185", no: "grunne, 0–70 km", en: "shallow, 0–70 km" },
  { max: 300, color: "#f59e0b", no: "mellomdype, 70–300 km", en: "intermediate, 70–300 km" },
  { max: Infinity, color: "#38bdf8", no: "dype, over 300 km", en: "deep, over 300 km" },
];
export const depthColor = (d) => DEPTHS.find((b) => d < b.max).color;
// Dot size in CSS pixels: from 3 at M 2.5 to about 17 at M 8.
const sizeOf = (m) => 3 + Math.max(0, m - 2.5) * 2.5;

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

export class Quakes {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.when = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uScale: { value: Math.min(2, window.devicePixelRatio || 1) }, uSel: { value: -1 } },
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), this.mat);
    this.points.renderOrder = 14;
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.earth.add(this.points);
  }

  async load() {
    const r = await fetch(QUAKE_URL);
    if (!r.ok) throw new Error(`USGS ${r.status}`);
    const j = await r.json();
    const now = Date.now();
    this.list = j.features.filter((f) => f.properties.mag != null).map((f) => {
      const p = f.properties, [lon, lat, depth] = f.geometry.coordinates;
      return { id: f.id, m: p.mag, place: p.place || "", t: p.time, url: p.url, tsunami: p.tsunami === 1, alert: p.alert, felt: p.felt, lon, lat, depth: Math.max(0, depth || 0) };
    });
    // Recent (the last day) or big (M 6 and up): rings spread from them.
    const pos = [], col = [], size = [], pulse = [], idx = [], c = new THREE.Color();
    this.list.forEach((q, k) => {
      const v = lonLat(q.lon, q.lat, 1.004);
      pos.push(v.x, v.y, v.z);
      c.set(depthColor(q.depth));
      col.push(c.r, c.g, c.b);
      size.push(sizeOf(q.m));
      pulse.push(now - q.t < 864e5 || q.m >= 6 ? 1 : 0);
      idx.push(k);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("size", new THREE.Float32BufferAttribute(size, 1));
    g.setAttribute("pulse", new THREE.Float32BufferAttribute(pulse, 1));
    g.setAttribute("idx", new THREE.Float32BufferAttribute(idx, 1));
    this.points.geometry.dispose();
    this.points.geometry = g;
    this.when = now;
    this.select(-1);
    return this.list;
  }

  setVisible(on) {
    this.points.visible = on;
  }
  select(k) {
    this.mat.uniforms.uSel.value = k;
  }
  frame(now) {
    if (this.points.visible) this.mat.uniforms.uTime.value = now / 1000;
  }

  // The quake under the pointer (screen px), on the side of the Earth that faces us.
  pick(x, y, radius = 10) {
    if (!this.points.visible || !this.list.length) return -1;
    const cam = this.scene.camera, w = this.scene.width, h = this.scene.height, earth = this.scene.earth;
    const pos = this.points.geometry.attributes.position.array, v = new THREE.Vector3(), toCam = new THREE.Vector3();
    let best = -1, bestD = Infinity;
    for (let k = 0; k < this.list.length; k++) {
      v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
      earth.localToWorld(v);
      toCam.copy(cam.position).sub(v);
      if (toCam.dot(v) <= 0) continue;
      v.project(cam);
      const sx = ((v.x + 1) / 2) * w, sy = ((1 - v.y) / 2) * h;
      const r = radius + sizeOf(this.list[k].m) / 2, d = ((sx - x) ** 2 + (sy - y) ** 2) / (r * r);
      if (d < 1 && d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  }
}

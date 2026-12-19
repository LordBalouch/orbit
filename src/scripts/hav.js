/* ORBIT, level 1: the sea, from NOAA Coral Reef Watch (docs/data/hav.bin, made by orbit/hav.py
   every day). One of three layers colours the sea: its temperature, how far that is from normal
   for the time of year, or the sea ice. Land is left clear, so the Earth shows through. */
import * as THREE from "three";

export const SEA_STOPS = [[-2, "#1e1b4b"], [5, "#1d4ed8"], [12, "#06b6d4"], [18, "#34d399"], [24, "#facc15"], [28, "#f97316"], [32, "#dc2626"]];
export const ANOM_STOPS = [[-4, "#1d4ed8"], [-2, "#60a5fa"], [0, "#f1f5f9"], [2, "#fb923c"], [4, "#dc2626"]];
export const ICE_STOPS = [[15, "#38bdf8"], [60, "#bae6fd"], [100, "#e2e8f0"]];

const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
function ramp(stops, v) {
  if (v <= stops[0][0]) return hex(stops[0][1]);
  for (let k = 1; k < stops.length; k++) {
    if (v <= stops[k][0]) {
      const [a, ca] = stops[k - 1], [b, cb] = stops[k], f = (v - a) / (b - a);
      const A = hex(ca), B = hex(cb);
      return A.map((x, j) => Math.round(x + (B[j] - x) * f));
    }
  }
  return hex(stops[stops.length - 1][1]);
}

export class Ocean {
  constructor(scene) {
    this.scene = scene;
    this.meta = null;
    this.data = null;
    this.layer = "none";
    this.on = false;
    this.loading = null;
  }
  load() {
    this.loading ??= Promise.all([
      fetch("data/hav.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("hav.json")))),
      fetch("data/hav.bin").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("hav.bin")))),
    ]).then(([meta, buf]) => {
      this.meta = meta;
      this.data = new Uint8Array(buf);
      this._build();
      this._paint();
    });
    this.loading.catch(() => (this.loading = null));
    return this.loading;
  }
  _build() {
    const { rader: R, kolonner: C, lat0, lon0 } = this.meta;
    this.tex = new THREE.DataTexture(new Uint8Array(R * C * 4), C, R, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = THREE.RepeatWrapping;
    // Each point is a texel centre: from the angles on the sphere to the grid's rows and columns.
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: this.tex }, uLat0: { value: lat0 }, uLon0: { value: lon0 }, uR: { value: R }, uC: { value: C } },
      transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uTex; uniform float uLat0; uniform float uLon0; uniform float uR; uniform float uC; varying vec3 vP;
        void main() {
          vec3 p = normalize(vP);
          float lat = degrees(asin(p.y)), lon = degrees(atan(-p.z, p.x));
          vec2 uv = vec2((lon - uLon0) / (uC) + 0.5 / uC, (uLat0 - lat) / uR + 0.5 / uR);
          vec4 c = texture2D(uTex, uv);
          if (c.a < 0.02) discard;
          gl_FragColor = c;
        }`,
    });
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(1.0025, 160, 80), this.mat);
    this.sphere.renderOrder = 2;
    this.sphere.visible = false;
    this.scene.earth.add(this.sphere);
  }
  _paint() {
    if (!this.data || !this.tex) return;
    const n = this.meta.rader * this.meta.kolonner, out = this.tex.image.data, d = this.data;
    for (let i = 0; i < n; i++) {
      let c = null, a = 0;
      if (this.layer === "temp" && d[i] !== 255) [c, a] = [ramp(SEA_STOPS, d[i] / 7 - 2), 215];
      else if (this.layer === "avvik" && d[n + i] !== 0x80) [c, a] = [ramp(ANOM_STOPS, ((d[n + i] << 24) >> 24) / 10), 215];
      else if (this.layer === "is" && d[2 * n + i] !== 255 && d[2 * n + i] >= 15) [c, a] = [ramp(ICE_STOPS, d[2 * n + i]), 190];
      out.set(c ? [...c, a] : [0, 0, 0, 0], i * 4);
    }
    this.tex.needsUpdate = true;
  }
  setLayer(layer) {
    this.layer = layer;
    if (layer !== "none" && !this.data) this.load().then(() => this.setVisible(this.on), () => {});
    this._paint();
    this.setVisible(this.on);
  }
  setVisible(on) {
    this.on = on;
    if (this.sphere) this.sphere.visible = on && this.layer !== "none";
  }
  // The values at a point: { c, anom, ice } (null where there is no sea).
  at(lon, lat) {
    if (!this.data) return null;
    const { rader: R, kolonner: C, lat0, lon0 } = this.meta, n = R * C;
    const r = Math.max(0, Math.min(R - 1, Math.round(lat0 - lat))), c = ((Math.round(lon - lon0) % C) + C) % C, i = r * C + c;
    if (this.data[i] === 255) return null;
    return { c: this.data[i] / 7 - 2, anom: this.data[n + i] === 0x80 ? null : ((this.data[n + i] << 24) >> 24) / 10, ice: this.data[2 * n + i] === 255 ? 0 : this.data[2 * n + i] };
  }
}

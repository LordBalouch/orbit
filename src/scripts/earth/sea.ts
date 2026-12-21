/* ORBIT, level 1: the sea, from NOAA Coral Reef Watch (data/earth/sea.bin, made by
   pipeline/sea.ts every day). One of three layers colours the sea: its temperature, how far
   that is from normal for the time of year, or the sea ice. Land is left clear, so the Earth
   shows through. */
import * as THREE from "three";

type Stops = readonly (readonly [number, string])[];
export const SEA_STOPS: Stops = [
  [-2, "#1e1b4b"],
  [5, "#1d4ed8"],
  [12, "#06b6d4"],
  [18, "#34d399"],
  [24, "#facc15"],
  [28, "#f97316"],
  [32, "#dc2626"],
];
export const ANOMALY_STOPS: Stops = [
  [-4, "#1d4ed8"],
  [-2, "#60a5fa"],
  [0, "#f1f5f9"],
  [2, "#fb923c"],
  [4, "#dc2626"],
];
export const ICE_STOPS: Stops = [
  [15, "#38bdf8"],
  [60, "#bae6fd"],
  [100, "#e2e8f0"],
];

export type SeaLayer = "none" | "temperature" | "anomaly" | "ice";

interface SeaMeta {
  day: string;
  iceNorthMkm2: number;
  iceSouthMkm2: number;
  meanC: number;
  anomalyC: number;
  warmest: { c: number; lat: number; lon: number };
  rows: number;
  columns: number;
  degrees: number;
  lat0: number;
  lon0: number;
  source: string;
  server: string;
  fetched: string;
}

interface SeaPoint {
  c: number;
  anomaly: number | null;
  ice: number;
}

const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
export function ramp(stops: Stops, v: number): number[] {
  if (v <= stops[0][0]) return rgb(stops[0][1]);
  for (let k = 1; k < stops.length; k++)
    if (v <= stops[k][0]) {
      const [a, ca] = stops[k - 1];
      const [b, cb] = stops[k];
      const f = (v - a) / (b - a);
      const B = rgb(cb);
      return rgb(ca).map((x, j) => Math.round(x + (B[j] - x) * f));
    }
  return rgb(stops[stops.length - 1][1]);
}
const signed = (byte: number) => (byte << 24) >> 24;

/** Where a grid of points lies: the first row (from the north) and column, one degree apart. */
export interface GridPlace {
  rows: number;
  columns: number;
  lat0: number;
  lon0: number;
  /** Degrees between grid points (1 if left out). */
  step?: number;
}

/** A sphere just above the ground, coloured from a texture with one texel per grid point;
    clear (alpha 0) where there is nothing to show, and outside the rows of the grid. */
export function gridSphere(
  scene: { earth: THREE.Object3D },
  { rows: R, columns: C, lat0, lon0, step = 1 }: GridPlace,
  radius: number,
): [THREE.DataTexture, THREE.Mesh] {
  const tex = new THREE.DataTexture(
    new Uint8Array(R * C * 4),
    C,
    R,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  // Each point is a texel centre: from the angles on the sphere to the grid's rows and columns.
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: tex },
      uLat0: { value: lat0 },
      uLon0: { value: lon0 },
      uR: { value: R },
      uC: { value: C },
      uStep: { value: step },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uLat0; uniform float uLon0; uniform float uR; uniform float uC; uniform float uStep; varying vec3 vP;
      void main() {
        vec3 p = normalize(vP);
        float lat = degrees(asin(p.y)), lon = degrees(atan(-p.z, p.x));
        vec2 uv = vec2((lon - uLon0) / uStep / uC + 0.5 / uC, (uLat0 - lat) / uStep / uR + 0.5 / uR);
        if (uv.y < 0.0 || uv.y > 1.0) discard;
        vec4 c = texture2D(uTex, uv);
        if (c.a < 0.02) discard;
        gl_FragColor = c;
      }`,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 80), material);
  sphere.renderOrder = 2;
  sphere.visible = false;
  scene.earth.add(sphere);
  return [tex, sphere];
}

const getOk = (url: string) => fetch(url).then((r) => (r.ok ? r : Promise.reject(new Error(url))));

export class Ocean {
  meta: SeaMeta | null = null;
  layer: SeaLayer = "none";
  private data: Uint8Array | null = null;
  private on = false;
  private loading: Promise<void> | null = null;
  private tex: THREE.DataTexture | null = null;
  private sphere: THREE.Mesh | null = null;

  private readonly scene: { earth: THREE.Object3D };

  constructor(scene: { earth: THREE.Object3D }) {
    this.scene = scene;
  }

  load(): Promise<void> {
    this.loading ??= Promise.all([
      getOk("data/earth/sea.json").then((r) => r.json() as Promise<SeaMeta>),
      getOk("data/earth/sea.bin").then((r) => r.arrayBuffer()),
    ]).then(([meta, buffer]) => {
      this.meta = meta;
      this.data = new Uint8Array(buffer);
      this.build(meta);
      this.paint();
    });
    this.loading.catch(() => {
      this.loading = null;
    });
    return this.loading;
  }

  private build(meta: SeaMeta) {
    [this.tex, this.sphere] = gridSphere(this.scene, meta, 1.0025);
  }

  private paint() {
    const { data: d, tex, meta } = this;
    if (!d || !tex || !meta) return;
    const n = meta.rows * meta.columns;
    const out = tex.image.data as Uint8Array;
    for (let i = 0; i < n; i++) {
      let c: number[] | null = null;
      let a = 0;
      if (this.layer === "temperature" && d[i] !== 255)
        [c, a] = [ramp(SEA_STOPS, d[i] / 7 - 2), 215];
      else if (this.layer === "anomaly" && d[n + i] !== 0x80)
        [c, a] = [ramp(ANOMALY_STOPS, signed(d[n + i]) / 10), 215];
      else if (this.layer === "ice" && d[2 * n + i] !== 255 && d[2 * n + i] >= 15)
        [c, a] = [ramp(ICE_STOPS, d[2 * n + i]), 190];
      out.set(c ? [...c, a] : [0, 0, 0, 0], i * 4);
    }
    tex.needsUpdate = true;
  }

  setLayer(layer: SeaLayer): void {
    this.layer = layer;
    if (layer !== "none" && !this.data)
      this.load().then(
        () => this.setVisible(this.on),
        () => {},
      );
    this.paint();
    this.setVisible(this.on);
  }

  setVisible(on: boolean): void {
    this.on = on;
    if (this.sphere) this.sphere.visible = on && this.layer !== "none";
  }

  /** The values at a point, or null where there is no sea. */
  at(lon: number, lat: number): SeaPoint | null {
    const { data, meta } = this;
    if (!data || !meta) return null;
    const { rows: R, columns: C, lat0, lon0 } = meta;
    const n = R * C;
    const r = Math.max(0, Math.min(R - 1, Math.round(lat0 - lat)));
    const c = ((Math.round(lon - lon0) % C) + C) % C;
    const i = r * C + c;
    if (data[i] === 255) return null;
    return {
      c: data[i] / 7 - 2,
      anomaly: data[n + i] === 0x80 ? null : signed(data[n + i]) / 10,
      ice: data[2 * n + i] === 255 ? 0 : data[2 * n + i],
    };
  }
}

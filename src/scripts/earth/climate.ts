/* ORBIT, level 1: the climate. How much warmer or colder each year since 1880 was than
   1951–1980 over the whole Earth (NASA GISTEMP v4, every 4°), the global mean of each year, the
   carbon dioxide at Mauna Loa and the Arctic sea ice in September. Made by pipeline/climate.ts
   (data/earth/climate.json and climate.bin). */

import type * as THREE from "three";
import { gridSphere, ramp } from "./sea.ts";
import type { OrbitScene } from "./scene.ts";

export interface ClimateFile {
  first: number;
  last: number;
  rows: number;
  columns: number;
  lat0: number;
  lon0: number;
  step: number;
  unit: number;
  base: string;
  global: number[];
  co2: { first: number; ppm: number[] };
  ice: { first: number; extent: number[] };
  source: string;
}

/** The colours of the anomaly in °C: blue colder, red warmer, a quiet grey near zero. */
export const CLIMATE_STOPS = [
  [-3, "#1e3a8a"],
  [-1.5, "#2563eb"],
  [-0.5, "#7dd3fc"],
  [0, "#94a3b8"],
  [0.5, "#fca5a5"],
  [1.5, "#ef4444"],
  [3, "#991b1b"],
] as const;
/** The globe is drawn a little darker than the colours, so the bloom does not wash it out. */
const DIM = 0.8;
const MISSING = -128;

/** The grid cell of a place: its index in one year's grid (the grid covers the whole globe). */
export function climateCell(c: ClimateFile, lon: number, lat: number): number {
  const r = Math.max(0, Math.min(c.rows - 1, Math.round((c.lat0 - lat) / c.step)));
  const col = (((Math.round((lon - c.lon0) / c.step) % c.columns) + c.columns) % c.columns) | 0;
  return r * c.columns + col;
}

export class ClimateLayer {
  private scene: OrbitScene;
  file: ClimateFile | null = null;
  private data: Int8Array | null = null;
  private tex: THREE.DataTexture | null = null;
  private sphere: THREE.Mesh | null = null;
  private on = false;

  constructor(scene: OrbitScene) {
    this.scene = scene;
  }

  setData(file: ClimateFile, data: Int8Array) {
    this.file = file;
    this.data = data;
    const [tex, sphere] = gridSphere(this.scene, file, 1.0026);
    this.tex = tex;
    this.sphere = sphere;
    this.setVisible(this.on);
  }

  /** The anomaly in °C at a cell in a year, or null. */
  value(year: number, cell: number): number | null {
    const { file: f, data: d } = this;
    if (!f || !d || cell < 0 || year < f.first || year > f.last) return null;
    const v = d[(year - f.first) * f.rows * f.columns + cell];
    return v === MISSING ? null : v * f.unit;
  }

  at(year: number, lon: number, lat: number): number | null {
    return this.file ? this.value(year, climateCell(this.file, lon, lat)) : null;
  }

  /** Colour the globe for a year. */
  paint(year: number) {
    const { file: f, tex } = this;
    if (!f || !tex) return;
    const n = f.rows * f.columns,
      out = tex.image.data as Uint8Array;
    for (let i = 0; i < n; i++) {
      const v = this.value(year, i);
      out.set(
        v == null ? [0, 0, 0, 0] : [...ramp(CLIMATE_STOPS, v).map((c) => c * DIM), 215],
        i * 4,
      );
    }
    tex.needsUpdate = true;
  }

  setVisible(on: boolean) {
    this.on = on;
    if (this.sphere) this.sphere.visible = on;
  }
}

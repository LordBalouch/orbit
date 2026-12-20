/* ORBIT: the weather on level 1. Wind, temperature and rain over the whole Earth from the weather
   model GFS (NOAA), every three hours for the next day, on a 1.5 degree grid (see
   pipeline/weather.ts).

   The wind is drawn as streams: particles that drift with the wind at 10 m above the ground and
   leave a short trail. They move about SPEEDUP times faster than the air, so the pattern can be
   seen; the direction and the differences in speed are the model's. Temperature and rain colour
   the globe. Everything follows the clock on the page, so the time buttons run the weather
   forward too, between the model's three-hour steps. */

import * as echarts from "echarts";
import * as THREE from "three";
import { tr, LOCALE } from "../shared/language.ts";
import { base, axis, nf, MONO } from "../shared/chart-style.ts";

const DEG = Math.PI / 180;
export const SPEEDUP = 60000;
const TRAIL = 8; // points per stream
type Stops = readonly (readonly [number, string])[];
export const TEMP_STOPS: Stops = [
  [-40, "#7c3aed"],
  [-25, "#2563eb"],
  [-10, "#22d3ee"],
  [0, "#e2f3ff"],
  [10, "#4ade80"],
  [20, "#facc15"],
  [30, "#f97316"],
  [40, "#dc2626"],
];
export const RAIN_STOPS: Stops = [
  [0.2, "#38bdf8"],
  [2, "#2563eb"],
  [8, "#a855f7"],
  [25, "#f472b6"],
];

const s8 = (x: number) => (x > 127 ? x - 256 : x);

export type WeatherLayer = "temperature" | "rain" | "none";

export interface WeatherMeta {
  from: string;
  stepHours: number;
  steps: number;
  rows: number;
  columns: number;
  degrees: number;
  model: string;
  source: string;
  fetched: string;
}

interface Step {
  u: Float32Array;
  v: Float32Array;
  T: Float32Array;
  rain: Float32Array;
  tex: THREE.DataTexture;
}

/** What the weather needs of the globe. */
export interface WeatherScene {
  earth: THREE.Object3D;
  sun: THREE.Vector3;
}

export interface Sample {
  u: number;
  v: number;
  T: number;
  rain: number;
}

export interface Observer {
  name: string;
  lat: number;
  lon: number;
}

type Extreme = { value: number; lat: number; lon: number };

const getOk = (url: string) => fetch(url).then((r) => (r.ok ? r : Promise.reject(new Error(url))));

export class Weather {
  readonly scene: WeatherScene;
  readonly still: boolean;
  on = false;
  layer: WeatherLayer = "temperature";
  wind = true;
  meta: WeatherMeta | null = null;
  t = 0;
  stepMs = 0;
  private loading: Promise<Weather> | null = null;
  private R = 0;
  private C = 0;
  private t0 = 0;
  private steps: Step[] = [];
  private material: THREE.ShaderMaterial | null = null;
  private sphere: THREE.Mesh | null = null;
  private lines: THREE.LineSegments | null = null;
  private posAttr: THREE.BufferAttribute | null = null;
  private N = 0;
  private p = new Float32Array(0);
  private pos = new Float32Array(0);

  constructor(scene: WeatherScene, { still = false } = {}) {
    this.scene = scene;
    this.still = still;
  }

  load(): Promise<Weather> {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const [meta, buffer] = await Promise.all([
        getOk("data/earth/weather.json").then((r) => r.json() as Promise<WeatherMeta>),
        getOk("data/earth/weather.bin").then((r) => r.arrayBuffer()),
      ]);
      const R = meta.rows;
      const C = meta.columns;
      const n = R * C;
      const bytes = new Uint8Array(buffer);
      if (bytes.length !== meta.steps * 4 * n) throw new Error("weather.bin har feil lengde");
      this.meta = meta;
      this.R = R;
      this.C = C;
      this.t0 = Date.parse(meta.from);
      this.stepMs = meta.stepHours * 3600e3;
      this.steps = [];
      for (let k = 0; k < meta.steps; k++) {
        const o = k * 4 * n,
          u = new Float32Array(n),
          v = new Float32Array(n),
          T = new Float32Array(n),
          rain = new Float32Array(n);
        const tex = new Uint8Array(n * 4);
        for (let i = 0; i < n; i++) {
          u[i] = s8(bytes[o + i]) / 2;
          v[i] = s8(bytes[o + n + i]) / 2;
          T[i] = s8(bytes[o + 2 * n + i]);
          rain[i] = (bytes[o + 3 * n + i] / 40) ** 2;
          tex[i * 4] = Math.max(0, Math.min(255, Math.round(T[i] + 128)));
          tex[i * 4 + 1] = bytes[o + 3 * n + i];
          tex[i * 4 + 2] = Math.min(255, Math.round(Math.hypot(u[i], v[i]) * 4));
          tex[i * 4 + 3] = 255;
        }
        const t = new THREE.DataTexture(tex, C, R, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.magFilter = THREE.LinearFilter;
        t.minFilter = THREE.LinearFilter;
        t.wrapS = THREE.RepeatWrapping;
        t.needsUpdate = true;
        this.steps.push({ u, v, T, rain, tex: t });
      }
      this.overlay();
      this.streams();
      this.setVisible(this.on);
      return this;
    })();
    return this.loading;
  }

  // The first and last moment the forecast covers, in ms.
  get range(): [number, number] {
    return this.meta ? [this.t0, this.t0 + this.stepMs * (this.steps.length - 1)] : [0, 0];
  }

  // Which two steps, and how far between them, for the time t (clamped to the forecast).
  private stepAt(t: number): [number, number] {
    const x = Math.max(0, Math.min(this.steps.length - 1 - 1e-6, (t - this.t0) / this.stepMs));
    const k = Math.floor(x);
    return [k, x - k];
  }

  // The weather at a place and time: wind east and north (m/s), temperature (°C), rain (mm/h).
  sample(lon: number, lat: number, t = this.t): Sample {
    const [k, w] = this.stepAt(t);
    const a = this.steps[k],
      b = this.steps[Math.min(k + 1, this.steps.length - 1)];
    const f = (arr0: Float32Array, arr1: Float32Array) =>
      (1 - w) * this.bilinear(arr0, lon, lat) + w * this.bilinear(arr1, lon, lat);
    return { u: f(a.u, b.u), v: f(a.v, b.v), T: f(a.T, b.T), rain: Math.max(0, f(a.rain, b.rain)) };
  }

  private bilinear(arr: Float32Array, lon: number, lat: number): number {
    const g = this.meta!.degrees;
    const C = this.C;
    const y = Math.max(0, Math.min(this.R - 1.0001, (90 - lat) / g));
    const x = (((lon % 360) + 360) % 360) / g;
    const r = Math.floor(y),
      c = Math.floor(x) % C,
      c1 = (c + 1) % C,
      fy = y - r,
      fx = x - Math.floor(x);
    const i0 = r * C,
      i1 = (r + 1) * C;
    return (
      (arr[i0 + c] * (1 - fx) + arr[i0 + c1] * fx) * (1 - fy) +
      (arr[i1 + c] * (1 - fx) + arr[i1 + c1] * fx) * fy
    );
  }

  // The colour layer: a sphere just above the ground, coloured from the two steps around now.
  private overlay() {
    const glsl = (stops: Stops, name: string) => {
      let s = `vec3 ${name}(float x){ vec3 c = ${vec(stops[0][1])};`;
      for (let k = 1; k < stops.length; k++)
        s += ` c = mix(c, ${vec(stops[k][1])}, smoothstep(${f1(stops[k - 1][0])}, ${f1(stops[k][0])}, x));`;
      return s + " return c; }";
    };
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uA: { value: this.steps[0].tex },
        uB: { value: this.steps[0].tex },
        uW: { value: 0 },
        uLayer: { value: 1 },
        uSun: { value: this.scene.sun },
      },
      vertexShader: `varying vec3 vO; varying vec3 vN;
        void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D uA; uniform sampler2D uB; uniform float uW; uniform float uLayer; uniform vec3 uSun;
        varying vec3 vO; varying vec3 vN;
        ${glsl(TEMP_STOPS, "tempColor")}
        ${glsl(RAIN_STOPS, "rainColor")}
        void main(){
          vec3 o = normalize(vO);
          float lon = atan(-o.z, o.x) / 6.2831853;
          float lat = asin(clamp(o.y, -1., 1.)) / 3.1415927 * 180.;
          vec2 uv = vec2(lon + ${f1(0.5 / 240)}, ((90. - lat) / ${f1(1.5)} + .5) / ${f1(121)});
          vec4 d = mix(texture2D(uA, uv), texture2D(uB, uv), uW);
          float light = (.6 + .4 * smoothstep(-.2, .3, dot(normalize(vN), uSun))) * .3;
          if (uLayer < 1.5) {
            float T = d.r * 255. - 128.;
            gl_FragColor = vec4(pow(tempColor(T), vec3(2.2)) * light, .72);
          } else {
            float mm = pow(d.g * 255. / 40., 2.);
            float a = smoothstep(.1, .6, mm);
            gl_FragColor = vec4(pow(rainColor(mm), vec3(2.2)) * light * 1.6, a * .85);
          }
        }`,
    });
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(1.003, 128, 96), this.material);
    this.sphere.renderOrder = 1;
    this.scene.earth.add(this.sphere);
  }

  // The wind: N streams, each a short line of TRAIL points that follows the wind.
  private streams() {
    const N = this.still ? 3000 : 6000;
    this.N = N;
    this.p = new Float32Array(N * 3); // lon, lat, age left (s)
    this.pos = new Float32Array(N * TRAIL * 3);
    const alpha = new Float32Array(N * TRAIL);
    const index: number[] = [];
    for (let i = 0; i < N; i++) {
      this.spawn(i, Math.random() * 4);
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
        fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.8, .95, 1.) * vA * .7, vA); }`,
      }),
    );
    this.lines.renderOrder = 2;
    this.lines.frustumCulled = false;
    this.scene.earth.add(this.lines);
  }

  private spawn(i: number, age = 2 + Math.random() * 3) {
    const lon = Math.random() * 360 - 180,
      lat = Math.asin(Math.random() * 2 - 1) / DEG;
    this.p[i * 3] = lon;
    this.p[i * 3 + 1] = lat;
    this.p[i * 3 + 2] = age;
    const q = point(lon, lat);
    for (let j = 0; j < TRAIL; j++) this.pos.set(q, (i * TRAIL + j) * 3);
  }

  setVisible(on: boolean): void {
    this.on = on;
    if (!this.sphere || !this.lines) return;
    this.sphere.visible = on && this.layer !== "none";
    this.lines.visible = on && this.wind;
  }

  setLayer(layer: WeatherLayer): void {
    this.layer = layer;
    if (this.material) this.material.uniforms.uLayer.value = layer === "rain" ? 2 : 1;
    this.setVisible(this.on);
  }

  setWind(on: boolean): void {
    this.wind = on;
    this.setVisible(this.on);
  }

  // Every frame: the time on the page (ms), the seconds since the last frame, and whether the
  // clock runs (a paused clock stops the streams).
  frame(t: number, dt: number, running: boolean): void {
    this.t = t;
    if (!this.on || !this.meta || !this.material || !this.posAttr) return;
    const [k, w] = this.stepAt(t);
    const u = this.material.uniforms;
    u.uA.value = this.steps[k].tex;
    u.uB.value = this.steps[Math.min(k + 1, this.steps.length - 1)].tex;
    u.uW.value = w;
    if (!this.wind || !running) return;
    dt = Math.min(dt, 0.1);
    const a = this.steps[k],
      b = this.steps[Math.min(k + 1, this.steps.length - 1)];
    const au = a.u,
      av = a.v,
      bu = b.u,
      bv = b.v,
      C = this.C,
      R1 = this.R - 1.0001,
      g = this.meta.degrees,
      w0 = 1 - w;
    const scale = (SPEEDUP * dt) / 6371000 / DEG; // degrees per (m/s) this frame
    const p = this.p,
      pos = this.pos,
      r = 1.006;
    for (let i = 0; i < this.N; i++) {
      const o = i * 3;
      let lon = p[o],
        lat = p[o + 1];
      p[o + 2] -= dt;
      if (p[o + 2] <= 0 || lat > 88 || lat < -88) {
        this.spawn(i);
        continue;
      }
      // Bilinear in space and linear in time, for both wind components at once.
      const y = Math.min(R1, (90 - lat) / g),
        x = (lon < 0 ? lon + 360 : lon) / g;
      const r0 = Math.floor(y),
        c0 = Math.floor(x),
        fy = y - r0,
        fx = x - c0;
      const c = c0 % C,
        c1 = (c + 1) % C,
        i00 = r0 * C + c,
        i01 = r0 * C + c1,
        i10 = i00 + C,
        i11 = i01 + C;
      const k00 = (1 - fx) * (1 - fy),
        k01 = fx * (1 - fy),
        k10 = (1 - fx) * fy,
        k11 = fx * fy;
      const ue =
        w0 * (au[i00] * k00 + au[i01] * k01 + au[i10] * k10 + au[i11] * k11) +
        w * (bu[i00] * k00 + bu[i01] * k01 + bu[i10] * k10 + bu[i11] * k11);
      const vn =
        w0 * (av[i00] * k00 + av[i01] * k01 + av[i10] * k10 + av[i11] * k11) +
        w * (bv[i00] * k00 + bv[i01] * k01 + bv[i10] * k10 + bv[i11] * k11);
      const cl = Math.cos(lat * DEG);
      lon += (ue * scale) / (cl > 0.05 ? cl : 0.05);
      lat += vn * scale;
      if (lon >= 180) lon -= 360;
      else if (lon < -180) lon += 360;
      p[o] = lon;
      p[o + 1] = lat;
      const first = i * TRAIL * 3;
      pos.copyWithin(first + 3, first, first + (TRAIL - 1) * 3);
      const la = lat * DEG,
        lo = lon * DEG,
        cla = Math.cos(la) * r;
      pos[first] = cla * Math.cos(lo);
      pos[first + 1] = Math.sin(la) * r;
      pos[first + 2] = -cla * Math.sin(lo);
    }
    this.posAttr.needsUpdate = true;
  }

  // The warmest, coldest, windiest and wettest place now.
  extremes(t = this.t): Record<"hot" | "cold" | "wind" | "rain", Extreme> {
    const [k, w] = this.stepAt(t);
    const g = this.meta!.degrees;
    const a = this.steps[k],
      b = this.steps[Math.min(k + 1, this.steps.length - 1)];
    const best: Record<"hot" | "cold" | "wind" | "rain", [number, number]> = {
      hot: [-1e9, 0],
      cold: [1e9, 0],
      wind: [-1, 0],
      rain: [-1, 0],
    };
    for (let i = 0; i < a.T.length; i++) {
      const T = (1 - w) * a.T[i] + w * b.T[i];
      const s = Math.hypot((1 - w) * a.u[i] + w * b.u[i], (1 - w) * a.v[i] + w * b.v[i]);
      const r = (1 - w) * a.rain[i] + w * b.rain[i];
      if (T > best.hot[0]) best.hot = [T, i];
      if (T < best.cold[0]) best.cold = [T, i];
      if (s > best.wind[0]) best.wind = [s, i];
      if (r > best.rain[0]) best.rain = [r, i];
    }
    const at = ([value, i]: [number, number]) => ({
      value,
      lat: 90 - Math.floor(i / this.C) * g,
      lon: lonOf((i % this.C) * g),
    });
    return { hot: at(best.hot), cold: at(best.cold), wind: at(best.wind), rain: at(best.rain) };
  }

  // Temperature by latitude now: the lowest, average and highest round each circle of latitude.
  byLatitude(t = this.t): [lat: number, low: number, mean: number, high: number][] {
    const [k, w] = this.stepAt(t);
    const a = this.steps[k].T,
      b = this.steps[Math.min(k + 1, this.steps.length - 1)].T;
    const out: [number, number, number, number][] = [];
    for (let r = 0; r < this.R; r++) {
      let lo = 1e9,
        hi = -1e9,
        sum = 0;
      for (let c = 0; c < this.C; c++) {
        const T = (1 - w) * a[r * this.C + c] + w * b[r * this.C + c];
        lo = Math.min(lo, T);
        hi = Math.max(hi, T);
        sum += T;
      }
      out.push([90 - r * this.meta!.degrees, lo, sum / this.C, hi]);
    }
    return out;
  }
}

const vec = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${f1(c.r)}, ${f1(c.g)}, ${f1(c.b)})`;
};
const f1 = (x: number) => (Number.isInteger(x) ? `${x}.` : String(x));
const lonOf = (x: number) => (x > 180 ? x - 360 : x);
function point(lon: number, lat: number): number[] {
  const la = lat * DEG,
    lo = lon * DEG,
    r = 1.006;
  return [Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r];
}

// Compass direction the wind comes from (meteorologists name the wind by where it blows from).
export function fromDir(u: number, v: number): string {
  const deg = (Math.atan2(-u, -v) / DEG + 360) % 360;
  const names = tr("N NØ Ø SØ S SV V NV", "N NE E SE S SW W NW").split(" ");
  return names[Math.round(deg / 45) % 8];
}

export const fmtT = (x: number): string => `${x > -0.5 && x < 0 ? 0 : Math.round(x)} °C`;
export const fmtWind = (s: number): string => `${nf.format(Math.round(s * 10) / 10)} m/s`;
export const fmtRain = (r: number): string =>
  r < 0.1 ? tr("opphold", "dry") : `${nf.format(Math.round(r * 10) / 10)} mm/${tr("t", "h")}`;

/* The two weather charts in the analysis panel: temperature by latitude now, and the next day
   where you are. */
type Point = { value: [number, number]; marker: string; seriesName: string; seriesIndex: number };

export class WeatherCharts {
  private lat: echarts.ECharts;
  private here: echarts.ECharts;

  constructor(el: HTMLElement) {
    this.lat = echarts.init(el.querySelector<HTMLElement>("#c-wlat"), null, { renderer: "canvas" });
    this.here = echarts.init(el.querySelector<HTMLElement>("#c-where"), null, {
      renderer: "canvas",
    });
    window.addEventListener("resize", () => this.resize());
  }

  resize(): void {
    this.lat.resize();
    this.here.resize();
  }

  draw(wx: Weather, observer: Observer, t: number): void {
    const rows = wx.byLatitude(t);
    this.lat.setOption(
      {
        ...base(),
        grid: { left: 40, right: 26, top: 16, bottom: 26 },
        tooltip: {
          ...base().tooltip,
          trigger: "axis",
          formatter: (p: Point[]) =>
            `${fmtLat(p[0].value[0])}<br>${p.map((s) => `${s.marker}${s.seriesName}: ${fmtT(s.value[1])}`).join("<br>")}`,
        },
        xAxis: {
          type: "value",
          min: -90,
          max: 90,
          interval: 30,
          ...axis({
            axisLabel: {
              color: "#9fb3c8",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (v: number) => fmtLat(v),
            },
          }),
        },
        yAxis: {
          type: "value",
          ...axis({
            axisLabel: { color: "#9fb3c8", fontSize: 10, fontFamily: MONO, formatter: "{value}°" },
          }),
        },
        series: [
          {
            name: tr("Kaldest", "Coldest"),
            type: "line",
            showSymbol: false,
            data: rows.map((r) => [r[0], r[1]]),
            lineStyle: { color: "#38bdf8", width: 1.2 },
            itemStyle: { color: "#38bdf8" },
          },
          {
            name: tr("Snitt", "Average"),
            type: "line",
            showSymbol: false,
            data: rows.map((r) => [r[0], r[2]]),
            lineStyle: { color: "#e2ecf7", width: 1.6 },
            itemStyle: { color: "#e2ecf7" },
            markLine: {
              silent: true,
              symbol: "none",
              label: { color: "#fbbf24", fontSize: 10, formatter: observer.name },
              lineStyle: { color: "#fbbf24", type: "dashed" },
              data: [{ xAxis: observer.lat }],
            },
          },
          {
            name: tr("Varmest", "Warmest"),
            type: "line",
            showSymbol: false,
            data: rows.map((r) => [r[0], r[3]]),
            lineStyle: { color: "#f97316", width: 1.2 },
            itemStyle: { color: "#f97316" },
          },
        ],
      },
      true,
    );

    const [t0, t1] = wx.range,
      step = wx.stepMs / 3;
    const pts: number[][] = [];
    for (let s = t0; s <= t1 + 1; s += step) {
      const x = wx.sample(observer.lon, observer.lat, s);
      pts.push([s, x.T, Math.hypot(x.u, x.v), x.rain]);
    }
    this.here.setOption(
      {
        ...base(),
        grid: { left: 40, right: 40, top: 22, bottom: 26 },
        legend: {
          top: 0,
          right: 0,
          itemWidth: 12,
          itemHeight: 6,
          textStyle: { color: "#9fb3c8", fontSize: 10 },
        },
        tooltip: {
          ...base().tooltip,
          trigger: "axis",
          formatter: (p: Point[]) =>
            `${hour(p[0].value[0])}<br>${p.map((s) => `${s.marker}${s.seriesName}: ${s.seriesIndex === 0 ? fmtT(s.value[1]) : s.seriesIndex === 1 ? fmtWind(s.value[1]) : fmtRain(s.value[1])}`).join("<br>")}`,
        },
        xAxis: {
          type: "time",
          min: t0,
          max: t1,
          ...axis({
            axisLabel: {
              color: "#9fb3c8",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (v: number) => hour(v),
            },
            splitLine: { show: false },
          }),
        },
        yAxis: [
          {
            type: "value",
            scale: true,
            ...axis({
              axisLabel: {
                color: "#9fb3c8",
                fontSize: 10,
                fontFamily: MONO,
                formatter: "{value}°",
              },
            }),
          },
          {
            type: "value",
            min: 0,
            ...axis({
              splitLine: { show: false },
              axisLabel: { color: "#9fb3c8", fontSize: 10, fontFamily: MONO },
            }),
          },
        ],
        series: [
          {
            name: tr("Temperatur", "Temperature"),
            type: "line",
            smooth: true,
            showSymbol: false,
            data: pts.map((p) => [p[0], p[1]]),
            lineStyle: { color: "#f97316", width: 1.8 },
            itemStyle: { color: "#f97316" },
            markLine: {
              silent: true,
              symbol: "none",
              label: { show: false },
              lineStyle: { color: "#22d3ee", type: "dashed" },
              data: [{ xAxis: Math.max(t0, Math.min(t1, t)) }],
            },
          },
          {
            name: tr("Vind, m/s", "Wind, m/s"),
            type: "line",
            smooth: true,
            showSymbol: false,
            yAxisIndex: 1,
            data: pts.map((p) => [p[0], p[2]]),
            lineStyle: { color: "#a5f3fc", width: 1.2 },
            itemStyle: { color: "#a5f3fc" },
          },
          {
            name: tr("Regn, mm/t", "Rain, mm/h"),
            type: "bar",
            yAxisIndex: 1,
            barWidth: 4,
            data: pts.map((p) => [p[0], Math.round(p[3] * 10) / 10]),
            itemStyle: { color: "#3b82f6" },
          },
        ],
      },
      true,
    );
  }
}

const hour = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });

export const fmtLat = (v: number): string =>
  v === 0 ? "0°" : `${Math.abs(v)}° ${v > 0 ? "N" : "S"}`;

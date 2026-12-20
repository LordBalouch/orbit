/* ORBIT: space weather on level 1. The aurora as NOAA's OVATION model sees it for the next half
   hour to hour and a half, the Kp index (how unsettled the Earth's magnetic field is) for the last
   days and the forecast, the solar wind at the L1 point, and NOAA's storm scales. All fetched by
   the browser from NOAA SWPC (public domain) when the weather view opens, and again every
   REFRESH_MS. The aurora is drawn as a green glow 110 km up, only for the present: it is a
   nowcast, not a forecast for the days the clock can run to. */

import * as THREE from "three";
import { tr, LOCALE } from "../shared/language.ts";
import { base, axis, MONO } from "../shared/chart-style.ts";
import type { EChartsType } from "echarts";

const SWPC = "https://services.swpc.noaa.gov";
const REFRESH_MS = 10 * 60e3;
const DEG = Math.PI / 180;

// NOAA's geomagnetic storm scale from Kp: 5 is G1 ... 9 is G5.
export const gScale = (kp: number): string | null =>
  kp >= 5 ? `G${Math.min(5, Math.floor(kp) - 4)}` : null;
export function kpText(kp: number | null | undefined): string {
  if (kp == null) return "";
  if (kp >= 5) return tr(`geomagnetisk storm (${gScale(kp)})`, `geomagnetic storm (${gScale(kp)})`);
  if (kp >= 4) return tr("aktivt", "active");
  if (kp >= 3) return tr("urolig", "unsettled");
  return tr("rolig", "quiet");
}
interface OvationFile {
  coordinates?: [number, number, number][];
  "Observation Time": string;
  "Forecast Time": string;
}

interface KpFileRow {
  time_tag?: string;
  kp?: number | string | null;
  observed?: string;
}

export const kpColor = (kp: number): string =>
  kp >= 7 ? "#ef4444" : kp >= 5 ? "#f97316" : kp >= 4 ? "#facc15" : "#4ade80";

/** What the aurora needs of the globe. */
export interface SpaceScene {
  earth: THREE.Object3D;
  sun: THREE.Vector3;
}

export interface KpRow {
  t: number;
  kp: number;
  observed: boolean;
}

interface Ovation {
  obs: number;
  fc: number;
  /** 360 × 181, row = lat + 90. */
  grid: Uint8Array;
}

/** NOAA's summaries: the fields the page reads. */
export type Summary = Record<string, string | number | null>;
export type Scales = Record<string, { Scale?: string | null; Text?: string | null } | string>;

export class SpaceWeather {
  readonly scene: SpaceScene;
  on = false;
  show = true;
  ovation: Ovation | null = null;
  kp: KpRow[] = [];
  wind: Summary | null = null;
  mag: Summary | null = null;
  scales: Scales | null = null;
  error: unknown = null;
  when = 0;
  private listeners: ((s: SpaceWeather) => void)[] = [];
  private tex: THREE.DataTexture;
  private sphere: THREE.Mesh;
  private timer = 0;

  constructor(scene: SpaceScene) {
    this.scene = scene;
    this.tex = new THREE.DataTexture(
      new Uint8Array(360 * 181 * 4),
      360,
      181,
      THREE.RGBAFormat,
      THREE.UnsignedByteType,
    );
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = THREE.RepeatWrapping;
    this.sphere = this.makeSphere();
  }

  onUpdate(f: (s: SpaceWeather) => void): void {
    this.listeners.push(f);
  }

  private makeSphere(): THREE.Mesh {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTex: { value: this.tex }, uSun: { value: this.scene.sun } },
      vertexShader: `varying vec3 vO; varying vec3 vN;
        void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun; varying vec3 vO; varying vec3 vN;
        void main(){
          vec3 o = normalize(vO);
          float lon = atan(-o.z, o.x) / 6.2831853;
          float lat = asin(clamp(o.y, -1., 1.)) / 3.1415927 * 180.;
          vec2 uv = vec2(lon + ${(0.5 / 360).toFixed(6)}, (lat + 90.5) / 181.);
          float p = texture2D(uTex, uv).r * 255. / 100.;
          float a = smoothstep(.02, .35, p);
          // Seen on the night side; on the day side only a faint trace.
          float night = 1. - smoothstep(-.15, .15, dot(normalize(vN), uSun));
          vec3 c = mix(vec3(.12, 1., .45), vec3(1., .25, .5), smoothstep(.55, .95, p));
          gl_FragColor = vec4(c * a * (.15 + .85 * night) * 1.5, 1.);
        }`,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.017, 128, 96), material);
    sphere.renderOrder = 2;
    sphere.visible = false;
    this.scene.earth.add(sphere);
    return sphere;
  }

  setVisible(on: boolean): void {
    this.on = on;
    clearTimeout(this.timer);
    this.sphere.visible = on && this.show && !!this.ovation;
    if (on) this.refresh();
  }

  toggle(): void {
    this.show = !this.show;
    this.sphere.visible = this.on && this.show && !!this.ovation;
  }

  async refresh(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.on) return;
    if (!this.when || Date.now() - this.when > REFRESH_MS - 1000) {
      const get = <T>(p: string) =>
        fetch(`${SWPC}/${p}`).then((r) =>
          r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(`SWPC ${r.status}`)),
        );
      const [ov, kp, wind, mag, scales] = await Promise.allSettled([
        get<OvationFile>("json/ovation_aurora_latest.json"),
        get<KpFileRow[]>("products/noaa-planetary-k-index-forecast.json"),
        get<Summary[]>("products/summary/solar-wind-speed.json"),
        get<Summary[]>("products/summary/solar-wind-mag-field.json"),
        get<Record<string, Scales>>("products/noaa-scales.json"),
      ]);
      if (ov.status === "fulfilled") this.takeOvation(ov.value);
      if (kp.status === "fulfilled") {
        this.kp = kp.value
          .filter((r) => r && r.time_tag && r.kp != null)
          .map((r) => ({
            t: Date.parse(`${r.time_tag}Z`),
            kp: Number(r.kp),
            observed: r.observed !== "predicted",
          }));
      }
      if (wind.status === "fulfilled") this.wind = wind.value[0] ?? null;
      if (mag.status === "fulfilled") this.mag = mag.value[0] ?? null;
      if (scales.status === "fulfilled") this.scales = scales.value["0"] ?? null;
      this.error = ov.status === "rejected" && kp.status === "rejected" ? ov.reason : null;
      this.when = Date.now();
      for (const f of this.listeners) f(this);
    }
    if (this.on) this.timer = window.setTimeout(() => this.refresh(), REFRESH_MS);
  }

  private takeOvation(j: OvationFile) {
    const grid = new Uint8Array(360 * 181);
    const tex = this.tex.image.data as Uint8Array;
    for (const [lon, lat, p] of j.coordinates ?? []) {
      const i = (Math.round(lat) + 90) * 360 + (Math.round(lon) % 360);
      grid[i] = Math.max(0, Math.min(100, p));
      tex[i * 4] = grid[i];
    }
    this.tex.needsUpdate = true;
    this.ovation = {
      obs: Date.parse(j["Observation Time"]),
      fc: Date.parse(j["Forecast Time"]),
      grid,
    };
    this.sphere.visible = this.on && this.show;
  }

  // The OVATION chance (percent) of aurora straight overhead at a place.
  at(lon: number, lat: number): number | null {
    if (!this.ovation) return null;
    const g = this.ovation.grid;
    const la = Math.max(-90, Math.min(90, Math.round(lat))),
      lo = ((Math.round(lon) % 360) + 360) % 360;
    return g[(la + 90) * 360 + lo];
  }

  // The highest chance within about 1000 km towards the pole: aurora that high can be seen low
  // on the sky from there.
  nearPole(lon: number, lat: number): number | null {
    if (!this.ovation) return null;
    const dir = lat >= 0 ? 1 : -1;
    let best = 0;
    for (let d = 0; d <= 9; d++) best = Math.max(best, this.at(lon, lat + dir * d) ?? 0);
    return best;
  }

  // The latest measured Kp, and the highest forecast for the next 24 hours.
  kpNow(): { last: KpRow | null; max: number | null } {
    const obs = this.kp.filter((r) => r.observed);
    const last = obs[obs.length - 1] ?? null;
    const ahead = this.kp.filter(
      (r) => !r.observed && r.t > Date.now() - 3 * 3600e3 && r.t < Date.now() + 24 * 3600e3,
    );
    const max = ahead.length ? Math.max(...ahead.map((r) => r.kp)) : null;
    return { last, max };
  }

  frame(live: boolean): void {
    this.sphere.visible = this.on && this.show && !!this.ovation && live;
  }

  drawKp(chart: EChartsType): void {
    const now = Date.now(),
      rows = this.kp.filter((r) => r.t > now - 3 * 864e5);
    chart.setOption(
      {
        ...base(),
        grid: { left: 30, right: 12, top: 14, bottom: 26 },
        tooltip: {
          ...base().tooltip,
          trigger: "item",
          formatter: (p: { value: [number, number]; data: { observed: boolean } }) =>
            `${new Date(p.value[0]).toLocaleString(LOCALE, { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}<br>Kp ${p.value[1].toFixed(2)} · ${kpText(p.value[1])}<br><span style="color:#9fb3c8">${p.data.observed ? tr("målt", "measured") : tr("varsel", "forecast")}</span>`,
        },
        xAxis: {
          type: "time",
          ...axis({
            splitLine: { show: false },
            axisLabel: {
              color: "#9fb3c8",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (v: number) =>
                new Date(v).toLocaleDateString(LOCALE, { weekday: "short" }),
            },
          }),
        },
        yAxis: { type: "value", min: 0, max: 9, interval: 3, ...axis() },
        series: [
          {
            type: "bar",
            barWidth: "70%",
            data: rows.map((r) => ({
              value: [r.t + 1.5 * 3600e3, r.kp],
              observed: r.observed,
              itemStyle: { color: kpColor(r.kp), opacity: r.observed ? 0.95 : 0.4 },
            })),
            markLine: {
              silent: true,
              symbol: "none",
              label: {
                color: "#9fb3c8",
                fontSize: 10,
                position: "insideEndTop",
                formatter: tr("storm", "storm"),
              },
              lineStyle: { color: "rgba(249,115,22,.6)", type: "dashed" },
              data: [{ yAxis: 5 }],
            },
          },
          {
            type: "line",
            data: [],
            markLine: {
              silent: true,
              symbol: "none",
              label: { show: false },
              lineStyle: { color: "#22d3ee", type: "dashed" },
              data: [{ xAxis: now }],
            },
          },
        ],
      },
      true,
    );
  }
}

// The Sun's height above the horizon at a place (degrees), from the Sun's direction in the scene
// and the Earth's turn.
export function sunHeight(scene: SpaceScene, lon: number, lat: number): number {
  const la = lat * DEG,
    lo = lon * DEG;
  const up = new THREE.Vector3(
    Math.cos(la) * Math.cos(lo),
    Math.sin(la),
    -Math.cos(la) * Math.sin(lo),
  );
  up.applyQuaternion(scene.earth.quaternion);
  return Math.asin(Math.max(-1, Math.min(1, up.dot(scene.sun)))) / DEG;
}

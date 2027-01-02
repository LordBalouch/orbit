/* ORBIT, «Hva om?» on level 1: a collision in orbit, drawn. The physics is in kessler.ts.

   The pieces are points in the inertial frame, like the satellites, worked out on the CPU each
   time the clock of the collision moves (a few thousand pieces take a couple of milliseconds).
   The two orbits the objects were on are drawn as thin rings that turn the way J2 turns them. */

import * as THREE from "three";
import type * as echarts from "../shared/echarts";
import { tr, LOCALE } from "../shared/language.ts";
import { base, axis, MONO } from "../shared/chart-style.ts";
import { collide, positions, remaining, spread, rates, RE, type Fragments } from "./kessler.ts";

const DEG = Math.PI / 180;
const YEAR = 365.25 * 86400;
export const HEIGHTS = [550, 840, 1200];
// A spent rocket stage of the kind that circles at 840 km (about 9 tonnes), and a weather
// satellite in a sun-synchronous orbit (about a tonne).
export const PARENTS = [
  { mass: 8900, inc: 71, color: "#fb7185" },
  { mass: 1000, inc: 98.7, color: "#fbbf24" },
];
const LAT = 63,
  LON = 10; // over Trøndelag when it happens
// The clock of the collision runs from ten seconds to two hundred years, on a log scale.
const LOG_MIN = 1,
  LOG_MAX = Math.log10(200 * YEAR);
export const tOf = (x: number) => 10 ** (LOG_MIN + (LOG_MAX - LOG_MIN) * x);
export const xOf = (t: number) => (Math.log10(Math.max(t, 10)) - LOG_MIN) / (LOG_MAX - LOG_MIN);

const nf = new Intl.NumberFormat(LOCALE);
/** A number with one decimal under ten. */
const rounded = (v: number) => nf.format(v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
/** A time span in words: seconds to years. */
export function duration(s: number) {
  if (s < 90) return tr(`${Math.round(s)} sekunder`, `${Math.round(s)} seconds`);
  if (s < 5400) return tr(`${Math.round(s / 60)} minutter`, `${Math.round(s / 60)} minutes`);
  if (s < 2 * 86400) return tr(`${rounded(s / 3600)} timer`, `${rounded(s / 3600)} hours`);
  if (s < 60 * 86400) return tr(`${rounded(s / 86400)} døgn`, `${rounded(s / 86400)} days`);
  if (s < 2 * YEAR)
    return tr(`${rounded(s / (YEAR / 12))} måneder`, `${rounded(s / (YEAR / 12))} months`);
  return tr(`${rounded(s / YEAR)} år`, `${rounded(s / YEAR)} years`);
}

/** What the collision needs from the scene on level 1. */
interface Host {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
}

interface Ring {
  node: number;
  inc: number;
  rate: number;
}

type Curve = { n: number; rows: [number, number][] };
type RingLine = THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;

const AXIS_TEXT = { color: "#9fb3c8", fontSize: 10, fontFamily: MONO };

/** The time axis: hours, days, months or years. */
const tick = (v: number) =>
  v >= 1
    ? tr(`${nf.format(v)} år`, `${nf.format(v)} yr`)
    : v >= 1 / 12
      ? tr(`${Math.round(v * 12)} mnd`, `${Math.round(v * 12)} mo`)
      : v >= 1 / 365
        ? `${Math.round(v * 365)} d`
        : `${Math.round(v * 8766)} ${tr("t", "h")}`;

export class Collision {
  scene: Host;
  group = new THREE.Group();
  h = 840;
  t = 600;
  ra = 0;
  up = 0;
  f: Fragments | null = null;
  cache: Record<number, Curve> = {};
  raw = new Float32Array(0);
  pos = new Float32Array(0);
  posAttr: THREE.BufferAttribute | null = null;
  points: THREE.Points | null = null;
  mat: THREE.ShaderMaterial | null = null;
  rings: RingLine[] = [];

  constructor(scene: Host) {
    this.scene = scene;
    this.group.visible = false;
    scene.scene.add(this.group);
  }

  // A new collision at height h, over Norway at time ms (the Earth turned by gmst).
  setup(h: number, gmst: number) {
    this.h = h;
    this.ra = gmst / DEG + LON;
    const f = collide({ h, lat: LAT, ra: this.ra, parents: PARENTS });
    this.f = f;
    this.raw = new Float32Array(f.n * 3);
    this.makePoints(f);
    this.makeRings();
    this.setTime(this.t);
  }

  private makePoints(f: Fragments) {
    if (this.points) {
      this.group.remove(this.points);
      this.points.geometry.dispose();
    }
    const n = f.n,
      g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const cols = PARENTS.map((p) => new THREE.Color(p.color));
    for (let k = 0; k < n; k++) cols[f.parent[k]].toArray(col, k * 3);
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.posAttr);
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: this.scene.renderer.getPixelRatio() }, uSize: { value: 2.4 } },
      vertexShader: `attribute vec3 aColor; uniform float uScale; uniform float uSize; varying vec3 vC;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          float near = clamp(3.2 / -mv.z, 0.6, 1.5);
          gl_PointSize = uSize * near * uScale;
          gl_Position = projectionMatrix * mv;
          vC = aColor;
          if (position.x != position.x) { gl_Position = vec4(2., 2., 2., 1.); }
        }`,
      fragmentShader: `varying vec3 vC;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          float core = smoothstep(.5, .0, d);
          gl_FragColor = vec4(vC * (0.35 + core * 0.45), core * 0.85); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.group.add(this.points);
  }

  // The two orbits, as they were at the moment of the collision.
  private makeRings() {
    for (const old of this.rings) {
      this.group.remove(old);
      old.geometry.dispose();
    }
    const r = (RE + this.h) / RE;
    this.rings = PARENTS.map((p) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 180; k++) {
        const u = (k / 180) * 2 * Math.PI;
        pts.push(new THREE.Vector3(r * Math.cos(u), 0, -r * Math.sin(u)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: p.color,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      line.frustumCulled = false;
      line.rotation.order = "YXZ";
      this.group.add(line);
      // Node of the orbit through the collision point (see crossing() in kessler.ts).
      const i = p.inc * DEG,
        u = Math.asin(Math.sin(LAT * DEG) / Math.sin(i));
      const ring: Ring = {
        node: this.ra * DEG - Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)),
        inc: i,
        rate: rates(RE + this.h, 0, i).node,
      };
      line.userData = ring;
      return line;
    });
  }

  // t: seconds since the collision.
  setTime(t: number) {
    this.t = t;
    if (!this.f || !this.posAttr) return;
    this.up = positions(this.f, t, this.raw);
    const a = this.raw,
      p = this.pos;
    for (let k = 0; k < this.f.n; k++) {
      p[k * 3] = a[k * 3];
      p[k * 3 + 1] = a[k * 3 + 2];
      p[k * 3 + 2] = -a[k * 3 + 1];
    }
    this.posAttr.needsUpdate = true;
    // In the scene the inertial z axis is y: the plane is turned about y by the node, then
    // tilted about its line of nodes by the inclination.
    for (const line of this.rings) {
      const { node, inc, rate } = line.userData as Ring;
      line.rotation.set(0, 0, 0);
      line.quaternion
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), node + rate * t)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), inc));
      // The rings fade as the cloud leaves them.
      line.material.opacity = 0.32 * Math.max(0.15, 1 - xOf(t) * 1.1);
    }
  }

  // Where it happened, in the scene, for the camera.
  where() {
    const r = (RE + this.h) / RE,
      c = Math.cos(LAT * DEG);
    return new THREE.Vector3(
      r * c * Math.cos(this.ra * DEG),
      r * Math.sin(LAT * DEG),
      -r * c * Math.sin(this.ra * DEG),
    );
  }

  spread(parent: number) {
    return this.f ? spread(this.f, this.t, parent) : 0;
  }

  setVisible(on: boolean) {
    this.group.visible = on;
  }

  // How many are left over time, for each height (worked out once).
  curves() {
    const times: number[] = [];
    for (let x = 0; x <= 1.0001; x += 0.01) times.push(tOf(x));
    return HEIGHTS.map((h) => {
      if (!this.cache[h]) {
        const f =
          h === this.h && this.f ? this.f : collide({ h, lat: LAT, ra: 0, parents: PARENTS });
        this.cache[h] = {
          n: f.n,
          rows: remaining(f, times).map((v, k): [number, number] => [times[k] / YEAR, v]),
        };
      }
      return { h, n: this.cache[h].n, rows: this.cache[h].rows };
    });
  }

  draw(chart: echarts.ECharts) {
    const c = this.curves(),
      t = this.t / YEAR;
    chart.setOption(
      {
        ...base(),
        grid: { left: 46, right: 16, top: 26, bottom: 26 },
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
          formatter: (p: { value: [number, number]; marker: string; seriesName: string }[]) =>
            `${duration(p[0].value[0] * YEAR)}<br>${p.map((q) => `${q.marker}${q.seriesName}: ${nf.format(q.value[1])}`).join("<br>")}`,
        },
        xAxis: {
          type: "log",
          min: 1 / 365,
          max: 200,
          ...axis({ axisLabel: { ...AXIS_TEXT, formatter: tick } }),
        },
        yAxis: {
          type: "value",
          min: 0,
          ...axis({ axisLabel: { ...AXIS_TEXT, formatter: (v: number) => nf.format(v) } }),
        },
        series: c.map(({ h, rows }) => ({
          name: `${nf.format(h)} km`,
          type: "line",
          showSymbol: false,
          data: rows.filter((row) => row[0] >= 1 / 365),
          lineStyle: {
            color: h === this.h ? "#22d3ee" : "#64748b",
            width: h === this.h ? 2 : 1,
            type: h === this.h ? "solid" : "dashed",
          },
          itemStyle: { color: h === this.h ? "#22d3ee" : "#64748b" },
          markLine:
            h === this.h
              ? {
                  silent: true,
                  symbol: "none",
                  label: { show: false },
                  lineStyle: { color: "#fbbf24", type: "dashed" },
                  data: [{ xAxis: Math.max(1 / 365, t) }],
                }
              : undefined,
        })),
      },
      true,
    );
  }
}

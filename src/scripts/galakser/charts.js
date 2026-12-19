/* ORBIT level 4: the linked charts, four for the nearby galaxies and four for the large-scale
   map. Same rules as the other levels: each chart counts what passes every filter except its
   own, and selecting in a chart filters the scene and the other charts. */

import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { binIn } from "../stjerner/charts.js";
import { tr, LOCALE } from "../shared/language.ts";

import * as echarts from "echarts";
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const MLY = 3.261563777; // million light years per Mpc
const HUBBLE = 70; // km/s per Mpc

const logBins = (lo, hi, n) => Array.from({ length: n + 1 }, (_, k) => Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n));
// Nearby: distance in million light years, diameter in thousand light years.
export const NEAR_EDGES = Array.from({ length: 44 }, (_, k) => k * 2);
export const SIZE_EDGES = logBins(0.1, 400, 40);
// Far: distance in million light years, absolute brightness (K band).
export const FAR_EDGES = Array.from({ length: 49 }, (_, k) => k * 50);
export const LUM_EDGES = Array.from({ length: 41 }, (_, k) => -27 + k * 0.25);

const brushOpt = (type) => ({
  toolbox: { show: false },
  brush: { brushType: type, xAxisIndex: 0, yAxisIndex: type === "rect" ? 0 : undefined, throttleType: "debounce", throttleDelay: 120,
    brushStyle: { color: "rgba(34,211,238,0.10)", borderColor: "rgba(34,211,238,0.7)", borderWidth: 1 }, outOfBrush: { colorAlpha: 0.35 } },
});
const yCount = () => axis({ type: "value", minInterval: 1, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } });
const tipAxis = (fmt) => ({ trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } }, formatter: fmt });
const range = (edges, r) => (r ? [edges[Math.max(0, r[0])], edges[Math.min(edges.length - 1, r[1] + 1)]] : null);

export class GalaxyCharts {
  constructor(el, onFilter) {
    this.onFilter = onFilter;
    const make = (id) => echarts.init(el.querySelector(id), null, { renderer: "canvas" });
    this.c = Object.fromEntries(["hubble", "ndist", "ntypes", "size", "sky", "fdist", "ftypes", "lum"].map((k) => [k, make(`#c-${k}`)]));
    for (const k of ["ndist", "size", "fdist", "lum"]) {
      this.c[k].setOption({ ...base(), ...brushOpt("lineX") });
      this.c[k].dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "lineX", brushMode: "single" } });
    }
    for (const k of ["hubble", "sky"]) {
      this.c[k].setOption({ ...base(), ...brushOpt("rect") });
      this.c[k].dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "rect", brushMode: "single" } });
    }
    for (const k of ["ntypes", "ftypes"]) this.c[k].setOption(base());
    this.c.ndist.on("brushEnd", (e) => this.onFilter("ndist", range(NEAR_EDGES, e.areas[0]?.coordRange)));
    this.c.size.on("brushEnd", (e) => this.onFilter("size", range(SIZE_EDGES, e.areas[0]?.coordRange)));
    this.c.fdist.on("brushEnd", (e) => this.onFilter("fdist", range(FAR_EDGES, e.areas[0]?.coordRange)));
    this.c.lum.on("brushEnd", (e) => this.onFilter("lum", range(LUM_EDGES, e.areas[0]?.coordRange)));
    this.c.hubble.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("hubble", r ? { d: r[0], v: r[1] } : null);
    });
    this.c.sky.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("sky", r ? { l: r[0], b: r[1] } : null);
    });
    this.c.ntypes.on("click", (e) => this.onFilter("ntype", e.data?.k ?? null));
    this.c.ftypes.on("click", (e) => this.onFilter("ftype", e.data?.k ?? null));
    window.addEventListener("resize", () => this.resize());
  }
  resize() {
    for (const c of Object.values(this.c)) c.resize();
  }
  clearBrush(which) {
    ({ ndist: this.c.ndist, size: this.c.size, fdist: this.c.fdist, lum: this.c.lum, hubble: this.c.hubble, sky: this.c.sky })[which]
      ?.dispatchAction({ type: "brush", areas: [] });
  }

  _bars(chart, groups, count, chosen, left) {
    const order = groups.map((g, k) => k).filter((k) => count[k] > 0).reverse();
    chart.setOption({
      grid: { left, right: 56, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.02 },
      yAxis: { type: "category", data: order.map((k) => groups[k].name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11 } },
      tooltip: { trigger: "item", formatter: (p) => `${groups[p.data.k].name}: ${nf.format(p.value)}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 16, cursor: "pointer",
        data: order.map((k) => ({ value: count[k], k, itemStyle: { color: groups[k].color, opacity: chosen == null || chosen === k ? 1 : 0.3, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (p) => nf.format(p.value) } }],
    }, { replaceMerge: ["series"] });
  }
  _hist(chart, edges, counts, unit, tick, color = "#22d3ee") {
    chart.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: edges.slice(0, -1).map((e, k) => `${nf1.format(e)}–${nf1.format(edges[k + 1])} ${unit}`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => tick.has(k), formatter: (v, k) => tick.get(k) ?? "" } }),
      yAxis: yCount(),
      tooltip: tipAxis((ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} ${tr("galakser", "galaxies")}`),
      series: [{ type: "bar", data: counts, barCategoryGap: "8%", itemStyle: { color, borderRadius: [2, 2, 0, 0] } }],
    }, { replaceMerge: ["series"] });
  }

  /* Nearby galaxies. N: list with d (Mpc), v (km/s, relative to the Local Group), D (kpc),
     gruppe; pass(i, except); groups: [{name, color}]; type: chosen group or null. */
  updateNear({ N, pass, groups, type }) {
    // Hubble diagram: velocity against the measured distance.
    const pts = groups.map(() => []), out = [];
    for (let i = 0; i < N.length; i++) {
      const g = N[i];
      if (g.v == null) continue;
      const p = [g.d * MLY, g.v];
      if (pass(i, "hubble")) pts[g.gruppe].push(p);
      else out.push(p);
    }
    this.c.hubble.setOption({
      grid: { left: 46, right: 10, top: 10, bottom: 26 },
      xAxis: axis({ type: "value", min: 0, max: 90, name: tr("avstand, millioner lysår", "distance, million light years"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "value", min: -400, max: 2000, interval: 400 }),
      tooltip: { trigger: "item", formatter: (p) => (p.seriesName === "Hubble" ? tr("Hubbles lov: 70 km/s per megaparsec", "Hubble&#39;s law: 70 km/s per megaparsec") : `${nf1.format(p.value[0])} ${tr("mill. lysår", "million light years")}, ${nf.format(p.value[1])} km/s`) },
      series: [
        { name: "utenfor", type: "scatter", data: out, symbolSize: 3.5, itemStyle: { color: "rgba(120,140,170,0.25)" }, silent: true },
        ...groups.map((g, k) => ({ name: g.name, type: "scatter", data: pts[k], symbolSize: 4, itemStyle: { color: g.color, opacity: 0.85 } })),
        { name: "Hubble", type: "line", data: [[0, 0], [90, (90 / MLY) * HUBBLE]], symbol: "none", lineStyle: { color: "rgba(226,236,247,0.55)", type: "dashed", width: 1 } },
      ],
    }, { replaceMerge: ["series"] });

    const hd = new Array(NEAR_EDGES.length - 1).fill(0);
    for (let i = 0; i < N.length; i++) if (pass(i, "ndist")) hd[binIn(NEAR_EDGES, N[i].d * MLY)]++;
    this._hist(this.c.ndist, NEAR_EDGES, hd, tr("mill. lysår", "million light years"), new Map([0, 10, 20, 30, 40, 50, 60, 70, 80].map((v) => [v / 2, String(v)])));

    const count = groups.map(() => 0);
    for (let i = 0; i < N.length; i++) if (pass(i, "ntype")) count[N[i].gruppe]++;
    this._bars(this.c.ntypes, groups, count, type, 150);

    const hs = new Array(SIZE_EDGES.length - 1).fill(0);
    let known = 0;
    for (let i = 0; i < N.length; i++) {
      if (N[i].D == null || !pass(i, "size")) continue;
      hs[binIn(SIZE_EDGES, N[i].D * MLY)]++;
      known++;
    }
    this._hist(this.c.size, SIZE_EDGES, hs, tr("tusen lysår", "thousand light years"), new Map([0.1, 1, 10, 100].map((v) => [binIn(SIZE_EDGES, v * 1.0001), nf1.format(v)])));
    return { known };
  }

  /* The large-scale map. F: columns l, b (deg), t (Myr), M (absolute K magnitude), gruppe. */
  updateFar({ F, pass, groups, type }) {
    const n = F.n;
    const pts = groups.map(() => []), out = [];
    for (let i = 0; i < n; i++) {
      const p = [F.l[i], F.b[i]];
      if (pass(i, "sky")) pts[F.gruppe[i]].push(p);
      else out.push(p);
    }
    this.c.sky.setOption({
      grid: { left: 34, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "value", min: -180, max: 180, interval: 90, inverse: true, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" } }),
      yAxis: axis({ type: "value", min: -90, max: 90, interval: 45, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" } }),
      tooltip: { show: false },
      series: [
        { name: "utenfor", type: "scatter", data: out, symbolSize: 1.6, large: true, largeThreshold: 500, itemStyle: { color: "rgba(120,140,170,0.22)" }, silent: true },
        ...groups.map((g, k) => ({ name: g.name, type: "scatter", data: pts[k], symbolSize: 1.6, large: true, largeThreshold: 500, itemStyle: { color: g.color, opacity: 0.75 } })),
      ],
    }, { replaceMerge: ["series"] });

    const hd = new Array(FAR_EDGES.length - 1).fill(0);
    for (let i = 0; i < n; i++) if (pass(i, "fdist")) hd[binIn(FAR_EDGES, F.t[i])]++;
    this._hist(this.c.fdist, FAR_EDGES, hd, tr("mill. år", "million years"), new Map([0, 500, 1000, 1500, 2000].map((v) => [v / 50, nf.format(v)])));

    const count = groups.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "ftype")) count[F.gruppe[i]]++;
    this._bars(this.c.ftypes, groups, count, type, 150);

    const hl = new Array(LUM_EDGES.length - 1).fill(0);
    for (let i = 0; i < n; i++) if (F.M[i] != null && pass(i, "lum")) hl[binIn(LUM_EDGES, F.M[i])]++;
    this._hist(this.c.lum, LUM_EDGES, hl, "", new Map([-27, -25, -23, -21, -19, -17].map((v) => [(v + 27) * 4, String(v)])), "#f59e0b");
  }
}

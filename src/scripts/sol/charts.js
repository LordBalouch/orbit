/* ORBIT level 2: the four linked charts. Same rules as level 1: each chart counts the bodies that
   pass every filter except its own, and selecting in a chart filters the scene and the others. */

import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { tr, LOCALE } from "../shared/language.ts";

import * as echarts from "echarts";
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

// Log-spaced bins: distance from the Sun 0.4 to 20 000 AU, the whole range of the data, fine
// enough to show the gaps in the asteroid belt; and diameter 0.1 to 3000 km.
const logBins = (lo, hi, n) => Array.from({ length: n + 1 }, (_, k) => Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n));
export const A_EDGES = logBins(0.4, 20000, 560);
export const D_EDGES = logBins(0.1, 3000, 45);
export function binIn(edges, x) {
  if (!(x > edges[0])) return 0;
  let lo = 0, hi = edges.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (edges[mid] <= x) lo = mid;
    else hi = mid;
  }
  return Math.min(lo, edges.length - 2);
}
const mid = (edges) => edges.slice(0, -1).map((e, k) => Math.sqrt(e * edges[k + 1]));
const au = (x) => `${nf2.format(x)} AU`;
// Category axis labels only at round values: index of the bin holding each value -> its text.
const ticksAt = (edges, values) => new Map(values.map((v) => [binIn(edges, v * 1.0001), nf.format(v)]));
const A_TICKS = ticksAt(A_EDGES, [0.5, 1, 2, 3, 5, 10, 30, 100, 1000, 10000]);
const D_TICKS = ticksAt(D_EDGES, [0.1, 1, 10, 100, 1000]);
const km = (x) => (x >= 10 ? `${nf.format(Math.round(x))} km` : `${nf2.format(x)} km`);

export class SolCharts {
  constructor(el, data, onFilter) {
    this.d = data;
    this.onFilter = onFilter;
    const make = (id) => echarts.init(el.querySelector(id), null, { renderer: "canvas" });
    this.dist = make("#c-dist");
    this.scatter = make("#c-scatter");
    this.groups = make("#c-groups");
    this.size = make("#c-size");
    this._wire();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    for (const c of [this.dist, this.scatter, this.groups, this.size]) c.resize();
  }

  _wire() {
    const brush = (type) => ({
      toolbox: { show: false },
      brush: { brushType: type, xAxisIndex: 0, yAxisIndex: type === "rect" ? 0 : undefined, throttleType: "debounce", throttleDelay: 120,
        brushStyle: { color: "rgba(34,211,238,0.10)", borderColor: "rgba(34,211,238,0.7)", borderWidth: 1 }, outOfBrush: { colorAlpha: 0.35 } },
    });
    this.dist.setOption({ ...base(), ...brush("lineX") });
    this.scatter.setOption({ ...base(), ...brush("rect") });
    this.size.setOption({ ...base(), ...brush("lineX") });
    for (const c of [this.dist, this.size]) c.dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "lineX", brushMode: "single" } });
    this.scatter.dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "rect", brushMode: "single" } });
    this.dist.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("a", r ? [A_EDGES[Math.max(0, r[0])], A_EDGES[Math.min(A_EDGES.length - 1, r[1] + 1)]] : null);
    });
    this.size.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("d", r ? [D_EDGES[Math.max(0, r[0])], D_EDGES[Math.min(D_EDGES.length - 1, r[1] + 1)]] : null);
    });
    this.scatter.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("box", r ? { a: r[0], i: r[1] } : null);
    });
    this.groups.on("click", (e) => this.onFilter("group", e.data?.k ?? null));
  }

  clearBrush(which) {
    ({ a: this.dist, d: this.size, box: this.scatter })[which]?.dispatchAction({ type: "brush", areas: [] });
  }

  // series: [{name, color}] per group; pass(i, except) as in level 1; gaps: Kirkwood a values.
  update({ series, pass, group, gaps }) {
    const d = this.d, n = d.n;
    // Distance from the Sun
    const hb = series.map(() => new Array(A_EDGES.length - 1).fill(0));
    for (let i = 0; i < n; i++) if (pass(i, "a")) hb[d.gruppe[i]][binIn(A_EDGES, d.a[i])]++;
    const labels = mid(A_EDGES).map(au);
    this.dist.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: labels, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => A_TICKS.has(k), formatter: (v, k) => A_TICKS.get(k) ?? "" } }),
      yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } }),
      tooltip: { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } },
        formatter: (ps) => `<b>${ps[0].axisValue}</b><br>` + ps.filter((p) => p.value).map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`).join("<br>") },
      series: series.map((s, k) => ({ name: s.name, type: "bar", stack: "a", data: hb[k], barCategoryGap: "0%",
        itemStyle: { color: s.color },
        markLine: k === 0 ? { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "rgba(253,164,175,0.55)", type: "dashed" },
          data: gaps.map((g) => ({ xAxis: binIn(A_EDGES, g) })) } : undefined })),
    }, { replaceMerge: ["series"] });

    // Inclination against distance
    const pts = series.map(() => []), out = [];
    for (let i = 0; i < n; i++) {
      const p = [d.a[i], d.i[i]];
      if (pass(i, "box")) pts[d.gruppe[i]].push(p);
      else out.push(p);
    }
    this.scatter.setOption({
      grid: { left: 40, right: 10, top: 8, bottom: 26 },
      xAxis: axis({ type: "log", logBase: 10, min: 0.4, max: 20000,
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => nf.format(v) }, splitLine: { show: false } }),
      yAxis: axis({ type: "value", min: 0, max: 180, interval: 30, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" } }),
      tooltip: { show: false },
      series: [
        { name: "utenfor", type: "scatter", data: out, symbolSize: 2.4, large: true, largeThreshold: 500, itemStyle: { color: "rgba(120,140,170,0.25)" }, silent: true },
        ...series.map((s, k) => ({ name: s.name, type: "scatter", data: pts[k], symbolSize: 2.4, large: true, largeThreshold: 500, itemStyle: { color: s.color, opacity: 0.8 } })),
      ],
    }, { replaceMerge: ["series"] });

    // Groups
    const count = series.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "group")) count[d.gruppe[i]]++;
    const order = series.map((s, k) => k).filter((k) => count[k] > 0).reverse();
    this.groups.setOption({
      grid: { left: 118, right: 52, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.02 },
      yAxis: { type: "category", data: order.map((k) => series[k].name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11 } },
      tooltip: { trigger: "item", formatter: (p) => `${series[p.data.k].name}: ${nf.format(p.value)}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 16, cursor: "pointer",
        data: order.map((k) => ({ value: count[k], k, itemStyle: { color: series[k].color, opacity: group == null || group === k ? 1 : 0.3, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (p) => nf.format(p.value) } }],
    }, { replaceMerge: ["series"] });

    // Size (only bodies with a measured diameter)
    const sb = series.map(() => new Array(D_EDGES.length - 1).fill(0));
    let measured = 0;
    for (let i = 0; i < n; i++) {
      if (d.d[i] == null || !pass(i, "d")) continue;
      sb[d.gruppe[i]][binIn(D_EDGES, d.d[i])]++;
      measured++;
    }
    const sl = mid(D_EDGES).map(km);
    this.size.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: sl, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => D_TICKS.has(k), formatter: (v, k) => D_TICKS.get(k) ?? "" } }),
      yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } }),
      tooltip: { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } },
        formatter: (ps) => `<b>${tr("omkring", "around")} ${ps[0].axisValue}</b><br>` + ps.filter((p) => p.value).map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`).join("<br>") },
      series: series.map((s, k) => ({ name: s.name, type: "bar", stack: "d", data: sb[k], barCategoryGap: "10%", itemStyle: { color: s.color } })),
    }, { replaceMerge: ["series"] });
    return { measured };
  }
}

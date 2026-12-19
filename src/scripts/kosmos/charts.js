/* ORBIT levels 5 and 6: the linked charts. Same rules as the other levels: each chart counts
   what passes every filter except its own, and selecting in a chart filters the scene and the
   other charts. */

import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { binIn } from "../stjerner/charts.js";
import { tr, LOCALE } from "../shared/language.ts";

import * as echarts from "echarts";
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const GYR = tr("mrd. år", "billion years"), GLY = tr("mrd. lysår", "billion light years"), CL = tr("hoper", "clusters");
const NOW_D = tr("Avstand nå", "Distance now"), TRAVEL = tr("Lyset har reist", "Light has travelled"), MARKS = tr("Landemerker", "Landmarks");
const brushOpt = (type) => ({
  toolbox: { show: false },
  brush: { brushType: type, xAxisIndex: 0, yAxisIndex: type === "rect" ? 0 : undefined, throttleType: "debounce", throttleDelay: 120,
    brushStyle: { color: "rgba(34,211,238,0.10)", borderColor: "rgba(34,211,238,0.7)", borderWidth: 1 }, outOfBrush: { colorAlpha: 0.35 } },
});
const yCount = () => axis({ type: "value", minInterval: 1, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } });
const tipAxis = (fmt) => ({ trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } }, formatter: fmt });
const range = (edges, r) => (r ? [edges[Math.max(0, r[0])], edges[Math.min(edges.length - 1, r[1] + 1)]] : null);
const logBins = (lo, hi, n) => Array.from({ length: n + 1 }, (_, k) => Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n));

class Base {
  constructor(el, ids, onFilter) {
    this.onFilter = onFilter;
    this.c = Object.fromEntries(ids.map((k) => [k, echarts.init(el.querySelector(`#c-${k}`), null, { renderer: "canvas" })]));
    window.addEventListener("resize", () => this.resize());
  }
  resize() {
    for (const c of Object.values(this.c)) c.resize();
  }
  brush(k, type, on) {
    this.c[k].setOption({ ...base(), ...brushOpt(type) });
    this.c[k].dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: type, brushMode: "single" } });
    this.c[k].on("brushEnd", (e) => on(e.areas[0]?.coordRange ?? null));
  }
  clearBrush(k) {
    this.c[k]?.dispatchAction({ type: "brush", areas: [] });
  }
  hist(chart, edges, counts, unit, tick, what, color = "#22d3ee") {
    chart.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: edges.slice(0, -1).map((e, k) => `${nf2.format(e)}–${nf2.format(edges[k + 1])} ${unit}`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => tick.has(k), formatter: (v, k) => tick.get(k) ?? "" } }),
      yAxis: yCount(),
      tooltip: tipAxis((ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} ${what}`),
      series: [{ type: "bar", data: counts, barCategoryGap: "8%", itemStyle: { color, borderRadius: [2, 2, 0, 0] } }],
    }, { replaceMerge: ["series"] });
  }
  bars(chart, groups, count, chosen, left, what) {
    const order = groups.map((g, k) => k).filter((k) => count[k] > 0).reverse();
    chart.setOption({
      ...base(),
      grid: { left, right: 56, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.02 },
      yAxis: { type: "category", data: order.map((k) => groups[k].name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11 } },
      tooltip: { trigger: "item", formatter: (p) => `${groups[p.data.k].name}: ${nf.format(p.value)} ${what}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 16, cursor: "pointer",
        data: order.map((k) => ({ value: count[k], k, itemStyle: { color: groups[k].color, opacity: chosen == null || chosen === k ? 1 : 0.3, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (p) => nf.format(p.value) } }],
    }, { replaceMerge: ["series"] });
  }
}

// ---------- level 5 ----------
export const MASS_EDGES = logBins(0.05, 30, 36); // 10^14 solar masses
export const TIME5_EDGES = Array.from({ length: 37 }, (_, k) => k * 0.25); // Gyr
export const RICH_EDGES = Array.from({ length: 22 }, (_, k) => 2 + k * 2); // member clusters

export class HoperCharts extends Base {
  constructor(el, onFilter) {
    super(el, ["mz", "mass", "time", "kat", "srich", "ssize"], onFilter);
    this.brush("mz", "rect", (r) => onFilter("mz", r ? { t: r[0], m: r[1] } : null));
    this.brush("mass", "lineX", (r) => onFilter("mass", range(MASS_EDGES, r)));
    this.brush("time", "lineX", (r) => onFilter("time", range(TIME5_EDGES, r)));
    this.brush("srich", "lineX", (r) => onFilter("srich", range(RICH_EDGES, r)));
    this.brush("ssize", "rect", (r) => onFilter("ssize", r ? { t: r[0], d: r[1] } : null));
    this.c.kat.setOption(base());
    this.c.kat.on("click", (e) => onFilter("kat", e.data?.k ?? null));
  }
  /* C: columns t (Gyr), M (10^14 Msun or null), kat; n; pass(i, except); groups; kat chosen. */
  updateClusters({ C, n, pass, groups, kat }) {
    const pts = groups.map(() => []), out = [];
    for (let i = 0; i < n; i++) {
      if (C.M[i] == null) continue;
      const p = [C.t[i], C.M[i]];
      if (pass(i, "mz")) pts[C.kat[i]].push(p);
      else out.push(p);
    }
    this.c.mz.setOption({
      grid: { left: 46, right: 10, top: 10, bottom: 26 },
      xAxis: axis({ type: "value", min: 0, max: 9, name: tr("lyset har reist, milliarder år", "light has travelled, billion years"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "log", min: 0.05, max: 30, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => nf2.format(v) } }),
      tooltip: { trigger: "item", formatter: (p) => `${nf2.format(p.value[0])} ${GYR}, ${nf2.format(p.value[1] * 100)} ${tr("billioner solmasser", "trillion solar masses")}` },
      series: [
        { name: "utenfor", type: "scatter", data: out, symbolSize: 3, itemStyle: { color: "rgba(120,140,170,0.25)" }, silent: true },
        ...groups.map((g, k) => ({ name: g.name, type: "scatter", data: pts[k], symbolSize: 3.5, itemStyle: { color: g.color, opacity: 0.8 } })),
      ],
    }, { replaceMerge: ["series"] });
    const hm = new Array(MASS_EDGES.length - 1).fill(0);
    for (let i = 0; i < n; i++) if (C.M[i] != null && pass(i, "mass")) hm[binIn(MASS_EDGES, C.M[i])]++;
    this.hist(this.c.mass, MASS_EDGES, hm, tr("× 10¹⁴ solmasser", "× 10¹⁴ solar masses"), new Map([0.1, 1, 10].map((v) => [binIn(MASS_EDGES, v * 1.0001), v === 0.1 ? "10¹³" : v === 1 ? "10¹⁴" : "10¹⁵"])), CL, "#a78bfa");
    const ht = new Array(TIME5_EDGES.length - 1).fill(0);
    for (let i = 0; i < n; i++) if (pass(i, "time")) ht[binIn(TIME5_EDGES, C.t[i])]++;
    this.hist(this.c.time, TIME5_EDGES, ht, GYR, new Map([0, 2, 4, 6, 8].map((v) => [v * 4, String(v)])), CL);
    const count = groups.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "kat")) count[C.kat[i]]++;
    this.bars(this.c.kat, groups, count, kat, 128, CL);
  }
  /* S: superclusters with n (members), t (Gyr), size (Mly). */
  updateSuper({ S, pass }) {
    const hr = new Array(RICH_EDGES.length - 1).fill(0);
    S.forEach((s, i) => pass(i, "srich") && hr[binIn(RICH_EDGES, s.n)]++);
    this.hist(this.c.srich, RICH_EDGES, hr, CL, new Map([2, 10, 20, 30, 40].map((v) => [(v - 2) / 2, String(v)])), tr("superhoper", "superclusters"), "#fde68a");
    const inn = [], out = [];
    S.forEach((s, i) => (pass(i, "ssize") ? inn : out).push([s.t, s.size, s.navn || `MSCC ${s.nr}`]));
    this.c.ssize.setOption({
      grid: { left: 46, right: 10, top: 10, bottom: 26 },
      xAxis: axis({ type: "value", min: 0, max: 2.2, name: tr("lyset har reist, milliarder år", "light has travelled, billion years"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "value", min: 0, name: tr("mill. lysår", "million light years"), nameTextStyle: { color: TEXT, fontSize: 10 } }),
      tooltip: { trigger: "item", formatter: (p) => `<b>${p.value[2]}</b><br>${nf.format(Math.round(p.value[1]))} ${tr("millioner lysår på langs", "million light years long")}` },
      series: [
        { type: "scatter", data: out, symbolSize: 4, itemStyle: { color: "rgba(120,140,170,0.25)" }, silent: true },
        { type: "scatter", data: inn, symbolSize: 5, itemStyle: { color: "#fde68a", opacity: 0.85 } },
      ],
    }, { replaceMerge: ["series"] });
  }
}

// ---------- level 6 ----------
export const QZ_EDGES = Array.from({ length: 30 }, (_, k) => k * 0.25);
export class UniversCharts extends Base {
  constructor(el, onFilter) {
    super(el, ["cosmo", "qz", "qsky", "seen"], onFilter);
    this.brush("qz", "lineX", (r) => onFilter("qz", range(QZ_EDGES, r)));
    this.brush("qsky", "rect", (r) => onFilter("qsky", r ? { l: r[0], b: r[1] } : null));
    this.c.cosmo.setOption(base());
    this.c.seen.setOption(base());
  }
  /* The expanding universe against redshift: how far away things are now, and how long their
     light has travelled. curve: [[z, Gly, Gyr]]; marks: [{ navn, z, d (Gly), t }]. */
  cosmo(curve, marks, age, horizon) {
    this.c.cosmo.setOption({
      grid: { left: 40, right: 40, top: 34, bottom: 26 },
      legend: { top: 0, left: 0, itemWidth: 12, itemHeight: 2, data: [NOW_D, TRAVEL], textStyle: { color: TEXT, fontSize: 10 } },
      xAxis: axis({ type: "log", min: 0.01, max: 1100, name: tr("rødforskyvning z", "redshift z"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 },
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => nf2.format(v) } }),
      yAxis: [axis({ type: "value", min: 0, max: 48, interval: 12 }),
        axis({ type: "value", min: 0, max: 14, interval: 3.5, splitLine: { show: false } })],
      tooltip: { trigger: "item", formatter: (p) => (p.seriesName === MARKS ? `<b>${p.name}</b><br>z = ${nf2.format(p.value[0])}, ${tr("nå", "now")} ${nf1.format(p.value[1])} ${tr("mrd. lysår unna", "billion light years away")}`
        : `z = ${nf2.format(p.value[0])}: ${p.seriesName.toLowerCase()} ${nf1.format(p.value[1])} ${p.seriesName === NOW_D ? GLY : GYR}`) },
      series: [
        { name: NOW_D, type: "line", data: curve.map((r) => [r[0], r[1]]), symbol: "none", lineStyle: { color: "#22d3ee", width: 2 },
          markLine: { silent: true, symbol: "none", label: { color: TEXT, fontSize: 10, formatter: `${tr("kanten", "the edge")}, ${nf1.format(horizon)} ${GLY}`, position: "insideStartTop" },
            lineStyle: { color: "rgba(34,211,238,0.4)", type: "dashed" }, data: [{ yAxis: horizon }] } },
        { name: TRAVEL, type: "line", yAxisIndex: 1, data: curve.map((r) => [r[0], r[2]]), symbol: "none", lineStyle: { color: "#f59e0b", width: 2 },
          markLine: { silent: true, symbol: "none", label: { color: TEXT, fontSize: 10, formatter: `${tr("universets alder", "the age of the universe")}, ${nf1.format(age)} ${GYR}`, position: "insideEndBottom" },
            lineStyle: { color: "rgba(245,158,11,0.4)", type: "dashed" }, data: [{ yAxis: age }] } },
        { name: MARKS, type: "scatter", data: marks.map((m) => ({ value: [m.z, m.d], name: m.navn })), symbolSize: 6, itemStyle: { color: "#fde68a" }, z: 5 },
      ],
    }, { replaceMerge: ["series"] });
  }
  /* Q: quasars with l, b (deg), z; pass(i, except). sky: a sample for the sky chart. */
  updateQuasars({ Q, pass, sky }) {
    const hz = new Array(QZ_EDGES.length - 1).fill(0);
    for (let i = 0; i < Q.n; i++) if (pass(i, "qz")) hz[binIn(QZ_EDGES, Q.z[i])]++;
    this.hist(this.c.qz, QZ_EDGES, hz, "", new Map([0, 1, 2, 3, 4, 5, 6, 7].map((v) => [v * 4, String(v)])), tr("kvasarer", "quasars"), "#f472b6");
    const inn = [], out = [];
    for (const i of sky) (pass(i, "qsky") ? inn : out).push([Q.l[i], Q.b[i]]);
    this.c.qsky.setOption({
      grid: { left: 34, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "value", min: -180, max: 180, interval: 90, inverse: true, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" } }),
      yAxis: axis({ type: "value", min: -90, max: 90, interval: 45, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" } }),
      tooltip: { show: false },
      series: [
        { type: "scatter", data: out, symbolSize: 1.4, large: true, largeThreshold: 500, itemStyle: { color: "rgba(120,140,170,0.2)" }, silent: true },
        { type: "scatter", data: inn, symbolSize: 1.4, large: true, largeThreshold: 500, itemStyle: { color: "#f472b6", opacity: 0.6 } },
      ],
    }, { replaceMerge: ["series"] });
  }
  /* What we see at each distance: counts per bin of light travel time (Gyr), for each kind. */
  seen(edges, series) {
    this.c.seen.setOption({
      grid: { left: 40, right: 8, top: 22, bottom: 24 },
      legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 8, textStyle: { color: TEXT, fontSize: 10 } },
      xAxis: axis({ type: "category", data: edges.slice(0, -1).map((e, k) => `${nf1.format(e)}–${nf1.format(edges[k + 1])} ${GYR}`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => k % 4 === 0, formatter: (v, k) => String(edges[k]) } }),
      yAxis: axis({ type: "log", min: 1, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } }),
      tooltip: tipAxis((ps) => `<b>${TRAVEL} ${ps[0].axisValue}</b><br>${ps.map((p) => `${p.seriesName}: ${nf.format(p.value || 0)}`).join("<br>")}`),
      series: series.map(([name, color, data]) => ({ name, type: "bar", data: data.map((v) => v || null), itemStyle: { color }, barGap: "-100%", barCategoryGap: "10%", z: name === tr("Kvasarer", "Quasars") ? 1 : 2 })),
    }, { replaceMerge: ["series"] });
  }
}

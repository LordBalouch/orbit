/* ORBIT level 3: the linked charts, four for the stars and four for the exoplanets. Same rules as
   levels 1 and 2: each chart counts what passes every filter except its own, and selecting in a
   chart filters the scene and the other charts. */

import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { tr, EN, LOCALE } from "../shared/language.ts";

import * as echarts from "echarts";
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const LY_PER_PC = 3.261563777;

const logBins = (lo, hi, n) => Array.from({ length: n + 1 }, (_, k) => Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n));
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
// Distance in light years, 0 to 330 (the sample ends at 100 parsecs, 326 light years).
export const DIST_EDGES = Array.from({ length: 34 }, (_, k) => k * 10);
// Speed relative to the Sun, km/s.
export const SPEED_EDGES = Array.from({ length: 41 }, (_, k) => k * 10);
// Planet radius in Earth radii, logarithmic: the gap near 1.8 (the radius valley) needs fine bins.
export const R_EDGES = logBins(0.3, 30, 60);
// Colour-magnitude diagram cells.
export const HR = { c0: -0.6, c1: 4.6, nc: 104, m0: -2, m1: 20, nm: 88 };
const SUN = { c: 0.82, mg: 4.67 };
const STARS = tr("stjerner", "stars");
const sName = (s) => (EN && { Merkur: "Mercury", Jorda: "Earth", Neptun: "Neptune" }[s]) || s;
// Solar-system planets for scale in the mass-period chart (days, Earth masses).
const SOLAR = [["Merkur", 88, 0.055], ["Venus", 224.7, 0.815], ["Jorda", 365.25, 1], ["Mars", 687, 0.107],
  ["Jupiter", 4333, 317.8], ["Saturn", 10759, 95.2], ["Uranus", 30687, 14.5], ["Neptun", 60190, 17.1]];

// Labels only where they do not collide (Venus, Mars and Uranus sit next to labelled ones).
const LABELLED = new Set(["Merkur", "Jorda", "Jupiter", "Saturn", "Neptun"]);
const short = (v) => (v >= 1000 ? `${nf.format(v / 1000)}k` : nf.format(v));

const brushOpt = (type) => ({
  toolbox: { show: false },
  brush: { brushType: type, xAxisIndex: 0, yAxisIndex: type === "rect" ? 0 : undefined, throttleType: "debounce", throttleDelay: 120,
    brushStyle: { color: "rgba(34,211,238,0.10)", borderColor: "rgba(34,211,238,0.7)", borderWidth: 1 }, outOfBrush: { colorAlpha: 0.35 } },
});
const yCount = () => axis({ type: "value", minInterval: 1, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } });
const tipAxis = (fmt) => ({ trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } }, formatter: fmt });

export class StarCharts {
  constructor(el, onFilter) {
    this.onFilter = onFilter;
    const make = (id) => echarts.init(el.querySelector(id), null, { renderer: "canvas" });
    this.c = Object.fromEntries(["hr", "dist", "types", "speed", "years", "mp", "methods", "radius"].map((k) => [k, make(`#c-${k}`)]));
    const lineX = ["dist", "speed", "years", "radius"], rect = ["hr", "mp"];
    for (const k of lineX) {
      this.c[k].setOption({ ...base(), ...brushOpt("lineX") });
      this.c[k].dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "lineX", brushMode: "single" } });
    }
    for (const k of rect) {
      this.c[k].setOption({ ...base(), ...brushOpt("rect") });
      this.c[k].dispatchAction({ type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "rect", brushMode: "single" } });
    }
    for (const k of ["types", "methods"]) this.c[k].setOption(base());
    const range = (edges, r) => (r ? [edges[Math.max(0, r[0])], edges[Math.min(edges.length - 1, r[1] + 1)]] : null);
    this.c.dist.on("brushEnd", (e) => this.onFilter("dist", range(DIST_EDGES, e.areas[0]?.coordRange)));
    this.c.speed.on("brushEnd", (e) => this.onFilter("speed", range(SPEED_EDGES, e.areas[0]?.coordRange)));
    this.c.radius.on("brushEnd", (e) => this.onFilter("radius", range(R_EDGES, e.areas[0]?.coordRange)));
    this.c.years.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("years", r ? [this.y0 + r[0], this.y0 + r[1]] : null);
    });
    this.c.hr.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("hr", r ? { c: r[0], mg: r[1] } : null);
    });
    this.c.mp.on("brushEnd", (e) => {
      const r = e.areas[0]?.coordRange;
      this.onFilter("mp", r ? { p: r[0], m: r[1] } : null);
    });
    this.c.types.on("click", (e) => this.onFilter("type", e.data?.k ?? null));
    this.c.methods.on("click", (e) => this.onFilter("method", e.data?.k ?? null));
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    for (const c of Object.values(this.c)) c.resize();
  }
  clearBrush(which) {
    ({ dist: this.c.dist, speed: this.c.speed, hr: this.c.hr, years: this.c.years, mp: this.c.mp, radius: this.c.radius })[which]
      ?.dispatchAction({ type: "brush", areas: [] });
  }

  /* Stars. S: columns (n, c, mg, d (pc), speed (km/s, NaN without a radial velocity), type,
     inSample); pass(i, except); types: [{name, color}]; type: the chosen type or null. */
  updateStars({ S, pass, types, type }) {
    const n = S.n;
    // Colour-magnitude diagram, as cells: how many stars in each (sequential, one hue). The
    // stars that do not pass the other filters stay as a grey shadow underneath.
    const on = new Map(), off = new Map();
    const cw = (HR.c1 - HR.c0) / HR.nc, mh = (HR.m1 - HR.m0) / HR.nm;
    for (let i = 0; i < n; i++) {
      if (!S.inHr[i]) continue;
      const a = Math.floor((S.c[i] - HR.c0) / cw), b = Math.floor((S.mg[i] - HR.m0) / mh);
      if (a < 0 || a >= HR.nc || b < 0 || b >= HR.nm) continue;
      const key = a * 1000 + b, m = pass(i, "hr") ? on : off;
      m.set(key, (m.get(key) || 0) + 1);
    }
    const cells = (m) => [...m].map(([key, v]) => [HR.c0 + (Math.floor(key / 1000) + 0.5) * cw, HR.m0 + ((key % 1000) + 0.5) * mh, v]);
    const box = this.c.hr.getDom().getBoundingClientRect();
    const sym = [Math.max(2, ((box.width - 46) / HR.nc) * 1.02), Math.max(2, ((box.height - 34) / HR.nm) * 1.02)];
    this.c.hr.setOption({
      grid: { left: 36, right: 8, top: 8, bottom: 26 },
      xAxis: axis({ type: "value", min: HR.c0, max: HR.c1, interval: 1, name: tr("farge (BP−RP)", "colour (BP−RP)"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "value", min: HR.m0, max: HR.m1, inverse: true, interval: 4, splitLine: { show: false } }),
      visualMap: { show: false, seriesIndex: 1, type: "continuous", min: 1, max: 400, inRange: { color: ["#164e63", "#0e7490", "#22d3ee", "#a5f3fc", "#ecfeff"] } },
      tooltip: { trigger: "item", formatter: (p) => (p.seriesName === "Sola" ? tr("Sola", "The Sun") : `${nf.format(p.value[2])} ${STARS}<br><span style="opacity:.7">${tr("farge", "colour")} ${nf1.format(p.value[0])}, ${tr("lysstyrke", "magnitude")} ${nf1.format(p.value[1])}</span>`) },
      series: [
        { name: "andre", type: "scatter", data: cells(off), symbol: "rect", symbolSize: sym, itemStyle: { color: "rgba(120,140,170,0.22)" }, silent: true },
        { name: "valgt", type: "scatter", data: cells(on), symbol: "rect", symbolSize: sym },
        { name: "Sola", type: "scatter", data: [[SUN.c, SUN.mg]], symbolSize: 9, symbol: "circle", itemStyle: { color: "transparent", borderColor: "#fde68a", borderWidth: 1.5 },
          label: { show: true, formatter: tr("Sola", "Sun"), position: "right", color: "#fde68a", fontSize: 10, fontFamily: MONO } },
      ],
    }, { replaceMerge: ["series"] });

    // Distance
    const hd = new Array(DIST_EDGES.length - 1).fill(0);
    for (let i = 0; i < n; i++) if (S.inSample[i] && pass(i, "dist")) hd[binIn(DIST_EDGES, S.d[i] * LY_PER_PC)]++;
    this.c.dist.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: DIST_EDGES.slice(0, -1).map((e) => `${e}–${e + 10} ${tr("lysår", "light years")}`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: 4, formatter: (v, k) => String(DIST_EDGES[k]) } }),
      yAxis: yCount(),
      tooltip: tipAxis((ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} ${STARS}`),
      series: [{ type: "bar", data: hd, barCategoryGap: "8%", itemStyle: { color: "#22d3ee", borderRadius: [2, 2, 0, 0] } }],
    }, { replaceMerge: ["series"] });

    // Types
    const count = types.map(() => 0);
    for (let i = 0; i < n; i++) if (S.inSample[i] && pass(i, "type")) count[S.type[i]]++;
    const order = types.map((t, k) => k).reverse();
    this.c.types.setOption({
      grid: { left: 104, right: 56, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.02 },
      yAxis: { type: "category", data: order.map((k) => types[k].name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11 } },
      tooltip: { trigger: "item", formatter: (p) => `${types[p.data.k].name}: ${nf.format(p.value)}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 14, cursor: "pointer",
        data: order.map((k) => ({ value: count[k], k, itemStyle: { color: types[k].color, opacity: type == null || type === k ? 1 : 0.3, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (p) => nf.format(p.value) } }],
    }, { replaceMerge: ["series"] });

    // Speed (only the stars whose full 3D motion is known)
    const hs = new Array(SPEED_EDGES.length - 1).fill(0);
    let known = 0;
    for (let i = 0; i < n; i++) {
      if (!S.inSample[i] || !(S.speed[i] >= 0) || !pass(i, "speed")) continue;
      hs[binIn(SPEED_EDGES, S.speed[i])]++;
      known++;
    }
    this.c.speed.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: SPEED_EDGES.slice(0, -1).map((e) => `${e}–${e + 10} km/s`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: 4, formatter: (v, k) => String(SPEED_EDGES[k]) } }),
      yAxis: axis({ type: "log", min: 1, logBase: 10, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v) } }),
      tooltip: tipAxis((ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value || 0)} ${STARS}`),
      series: [{ type: "bar", data: hs.map((v) => v || null), barCategoryGap: "8%", itemStyle: { color: "#22d3ee", borderRadius: [2, 2, 0, 0] } }],
    }, { replaceMerge: ["series"] });
    return { known };
  }

  /* Exoplanets. P: planet columns (aar, metode, per, m, minst, r); pass(i, except); methods:
     [{name, color}]; method: the chosen one or null; until: the year on the timeline. */
  updatePlanets({ P, pass, methods, method, until, yearMax }) {
    const n = P.n;
    this.y0 = 1989;
    const years = Array.from({ length: yearMax - this.y0 + 1 }, (_, k) => this.y0 + k);
    const per = methods.map(() => years.map(() => 0));
    for (let i = 0; i < n; i++) if (pass(i, "years") && P.aar[i] >= this.y0) per[P.metode[i]][P.aar[i] - this.y0]++;
    this.c.years.setOption({
      grid: { left: 40, right: 8, top: 8, bottom: 24 },
      xAxis: axis({ type: "category", data: years.map(String), axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => years[k] % 5 === 0 } }),
      yAxis: yCount(),
      tooltip: tipAxis((ps) => `<b>${ps[0].axisValue}</b><br>` + ps.filter((p) => p.value).map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`).join("<br>")),
      series: methods.map((m, k) => ({ name: m.name, type: "bar", stack: "y", data: per[k], barCategoryGap: "12%", itemStyle: { color: m.color },
        markArea: k === 0 && until < yearMax ? { silent: true, itemStyle: { color: "rgba(2,4,10,0.55)" }, data: [[{ xAxis: String(Math.floor(until) + 1) }, { xAxis: String(yearMax) }]] } : undefined })),
    }, { replaceMerge: ["series"] });

    // Mass against orbital period (measured masses only)
    const pts = methods.map(() => []), out = [];
    for (let i = 0; i < n; i++) {
      if (P.m[i] == null || P.per[i] == null) continue;
      const p = [P.per[i], P.m[i]];
      if (pass(i, "mp")) pts[P.metode[i]].push(p);
      else out.push(p);
    }
    this.c.mp.setOption({
      grid: { left: 40, right: 20, top: 8, bottom: 26 },
      xAxis: axis({ type: "log", logBase: 10, min: 0.1, max: 1e6, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: short }, splitLine: { show: false },
        name: tr("omløpstid, dager", "period, days"), nameLocation: "middle", nameGap: 18, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "log", logBase: 10, min: 0.01, max: 1e5, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: short } }),
      tooltip: { trigger: "item", formatter: (p) => (p.seriesName === "Solsystemet" ? sName(p.data.name) : tr(`${nf1.format(p.value[1])} × jorda, ${nf1.format(p.value[0])} dager`, `${nf1.format(p.value[1])} × Earth, ${nf1.format(p.value[0])} days`)) },
      series: [
        { name: "utenfor", type: "scatter", data: out, symbolSize: 3, itemStyle: { color: "rgba(120,140,170,0.25)" }, silent: true },
        ...methods.map((m, k) => ({ name: m.name, type: "scatter", data: pts[k], symbolSize: 3.4, itemStyle: { color: m.color, opacity: 0.8 } })),
        { name: "Solsystemet", type: "scatter", data: SOLAR.map(([name, p, m]) => ({ name, value: [p, m], label: { show: LABELLED.has(name) } })), symbolSize: 7,
          itemStyle: { color: "transparent", borderColor: "#e2ecf7", borderWidth: 1.2 },
          label: { show: true, position: "right", formatter: (p) => sName(p.data.name), color: "#e2ecf7", fontSize: 9.5, fontFamily: MONO } },
      ],
    }, { replaceMerge: ["series"] });

    // Methods
    const count = methods.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "method")) count[P.metode[i]]++;
    const order = methods.map((m, k) => k).reverse();
    this.c.methods.setOption({
      grid: { left: 118, right: 52, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.02 },
      yAxis: { type: "category", data: order.map((k) => methods[k].name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11 } },
      tooltip: { trigger: "item", formatter: (p) => `${methods[p.data.k].name}: ${nf.format(p.value)}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 16, cursor: "pointer",
        data: order.map((k) => ({ value: count[k], k, itemStyle: { color: methods[k].color, opacity: method == null || method === k ? 1 : 0.3, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (p) => nf.format(p.value) } }],
    }, { replaceMerge: ["series"] });

    // Radius (only planets seen passing in front of their star, where the radius is measured)
    const hr = new Array(R_EDGES.length - 1).fill(0);
    let measured = 0;
    for (let i = 0; i < n; i++) {
      if (P.r[i] == null || !pass(i, "radius")) continue;
      hr[binIn(R_EDGES, P.r[i])]++;
      measured++;
    }
    const mid = R_EDGES.slice(0, -1).map((e, k) => Math.sqrt(e * R_EDGES[k + 1]));
    const ticks = new Map([0.5, 1, 2, 4, 10, 20].map((v) => [binIn(R_EDGES, v * 1.0001), nf1.format(v)]));
    const ref = [["Jorda", 1], ["Neptun", 3.88], ["Jupiter", 11.21]];
    this.c.radius.setOption({
      grid: { left: 40, right: 8, top: 14, bottom: 24 },
      xAxis: axis({ type: "category", data: mid.map((v) => `${nf1.format(v)} × jorda`), axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => ticks.has(k), formatter: (v, k) => ticks.get(k) ?? "" } }),
      yAxis: yCount(),
      tooltip: tipAxis((ps) => `<b>omkring ${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} planeter`),
      series: [{ type: "bar", data: hr, barCategoryGap: "6%", itemStyle: { color: "#22d3ee" },
        markLine: { silent: true, symbol: "none", lineStyle: { color: "rgba(226,236,247,0.45)", type: "dashed" },
          label: { show: true, position: "end", formatter: (p) => p.name, color: "#e2ecf7", fontSize: 9.5, fontFamily: MONO },
          data: ref.map(([name, v]) => ({ name, xAxis: binIn(R_EDGES, v) })) } }],
    }, { replaceMerge: ["series"] });
    return { measured };
  }
}

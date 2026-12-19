/* ORBIT levels 5 and 6: the linked charts. Same rules as the other levels: each chart counts
   what passes every filter except its own, and selecting in a chart filters the scene and the
   other charts. */

import * as echarts from "echarts";
import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { binIn } from "../stjerner/charts.js";
import { LOCALE, tr } from "../shared/language.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const GYR = tr("mrd. år", "billion years");
const GLY = tr("mrd. lysår", "billion light years");
const CLUSTERS = tr("hoper", "clusters");
const DISTANCE_NOW = tr("Avstand nå", "Distance now");
const TRAVELLED = tr("Lyset har reist", "Light has travelled");
const LANDMARKS = tr("Landemerker", "Landmarks");
const QUASARS = tr("Kvasarer", "Quasars");
const LIGHT_AXIS = tr("lyset har reist, milliarder år", "light has travelled, billion years");

type BrushType = "rect" | "lineX";
/** A brushed range: [from, to] on one axis, or a rectangle [[x0, x1], [y0, y1]]. */
type Range = [number, number];
type Brushed = Range | [Range, Range] | null;

const brushOption = (type: BrushType) => ({
  toolbox: { show: false },
  brush: {
    brushType: type,
    xAxisIndex: 0,
    yAxisIndex: type === "rect" ? 0 : undefined,
    throttleType: "debounce",
    throttleDelay: 120,
    brushStyle: {
      color: "rgba(34,211,238,0.10)",
      borderColor: "rgba(34,211,238,0.7)",
      borderWidth: 1,
    },
    outOfBrush: { colorAlpha: 0.35 },
  },
});
const countAxis = () =>
  axis({
    type: "value",
    minInterval: 1,
    splitNumber: 3,
    axisLabel: {
      color: TEXT,
      fontSize: 10,
      fontFamily: MONO,
      formatter: (v: number) => (v >= 1000 ? `${v / 1000}k` : v),
    },
  });
const axisTip = (formatter: (ps: any[]) => string) => ({
  trigger: "axis",
  axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } },
  formatter,
});
/** The values covered by a brushed range of bins. */
const binRange = (edges: readonly number[], r: Range | null): Range | null =>
  r ? [edges[Math.max(0, r[0])], edges[Math.min(edges.length - 1, r[1] + 1)]] : null;
const logBins = (lo: number, hi: number, n: number) =>
  Array.from({ length: n + 1 }, (_, k) =>
    Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n),
  );
const emptyCounts = (edges: readonly number[]) => Array.from({ length: edges.length - 1 }, () => 0);

export interface Group {
  name: string;
  color: string;
}
export type Pass = (i: number, except: string) => boolean;
export type OnFilter = (key: string, value: any) => void;

class LinkedCharts {
  protected readonly charts: Record<string, echarts.ECharts>;

  constructor(root: HTMLElement, ids: readonly string[]) {
    this.charts = Object.fromEntries(
      ids.map((id) => [
        id,
        echarts.init(root.querySelector(`#c-${id}`) as HTMLElement, null, { renderer: "canvas" }),
      ]),
    );
    window.addEventListener("resize", () => this.resize());
  }

  resize(): void {
    for (const chart of Object.values(this.charts)) chart.resize();
  }

  protected brush(id: string, type: BrushType, on: (range: Brushed) => void): void {
    const chart = this.charts[id];
    chart.setOption({ ...base(), ...brushOption(type) });
    chart.dispatchAction({
      type: "takeGlobalCursor",
      key: "brush",
      brushOption: { brushType: type, brushMode: "single" },
    });
    chart.on("brushEnd", (e: any) => on(e.areas[0]?.coordRange ?? null));
  }

  clearBrush(id: string): void {
    this.charts[id]?.dispatchAction({ type: "brush", areas: [] });
  }

  protected histogram(
    chart: echarts.ECharts,
    edges: readonly number[],
    counts: number[],
    unit: string,
    ticks: Map<number, string>,
    what: string,
    color = "#22d3ee",
  ): void {
    chart.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: axis({
          type: "category",
          data: edges
            .slice(0, -1)
            .map((e, k) => `${fmt2.format(e)}–${fmt2.format(edges[k + 1])} ${unit}`),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => ticks.has(k),
            formatter: (_: string, k: number) => ticks.get(k) ?? "",
          },
        }),
        yAxis: countAxis(),
        tooltip: axisTip((ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} ${what}`),
        series: [
          {
            type: "bar",
            data: counts,
            barCategoryGap: "8%",
            itemStyle: { color, borderRadius: [2, 2, 0, 0] },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  protected bars(
    chart: echarts.ECharts,
    groups: readonly Group[],
    count: number[],
    chosen: number | null,
    left: number,
    what: string,
  ): void {
    const order = groups
      .map((_, k) => k)
      .filter((k) => count[k] > 0)
      .reverse();
    chart.setOption(
      {
        ...base(),
        grid: { left, right: 56, top: 4, bottom: 4 },
        xAxis: { type: "value", show: false, max: (v: { max: number }) => v.max * 1.02 },
        yAxis: {
          type: "category",
          data: order.map((k) => groups[k].name),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: TEXT, fontSize: 11 },
        },
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            `${groups[p.data.k].name}: ${nf.format(p.value)} ${what}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>`,
        },
        series: [
          {
            type: "bar",
            barWidth: "62%",
            barMaxWidth: 16,
            cursor: "pointer",
            data: order.map((k) => ({
              value: count[k],
              k,
              itemStyle: {
                color: groups[k].color,
                opacity: chosen === null || chosen === k ? 1 : 0.3,
                borderRadius: [0, 3, 3, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: "#cfe3f5",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (p: any) => nf.format(p.value),
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }
}

// ---------- level 5 ----------
export const MASS_EDGES = logBins(0.05, 30, 36); // 10^14 solar masses
export const TIME_EDGES = Array.from({ length: 37 }, (_, k) => k * 0.25); // Gyr
export const RICHNESS_EDGES = Array.from({ length: 22 }, (_, k) => 2 + k * 2); // member clusters

/** What the cluster charts read: per cluster the lookback (Gyr), mass (10^14 Msun or null) and
    catalogue. */
export interface ClusterColumnsForCharts {
  lookback: Float32Array;
  mass: (number | null)[];
  catalogue: number[];
}
export interface SuperclusterForCharts {
  count: number;
  lookback: number;
  /** Mly. */
  size: number;
  label: string;
}

export class ClusterCharts extends LinkedCharts {
  constructor(root: HTMLElement, onFilter: OnFilter) {
    super(root, ["mz", "mass", "time", "kat", "srich", "ssize"]);
    this.brush("mz", "rect", (r) =>
      onFilter(
        "massTime",
        r ? { time: (r as [Range, Range])[0], mass: (r as [Range, Range])[1] } : null,
      ),
    );
    this.brush("mass", "lineX", (r) => onFilter("mass", binRange(MASS_EDGES, r as Range | null)));
    this.brush("time", "lineX", (r) => onFilter("time", binRange(TIME_EDGES, r as Range | null)));
    this.brush("srich", "lineX", (r) =>
      onFilter("richness", binRange(RICHNESS_EDGES, r as Range | null)),
    );
    this.brush("ssize", "rect", (r) =>
      onFilter(
        "sizeTime",
        r ? { time: (r as [Range, Range])[0], size: (r as [Range, Range])[1] } : null,
      ),
    );
    this.charts.kat.setOption(base());
    this.charts.kat.on("click", (e: any) => onFilter("catalogue", e.data?.k ?? null));
  }

  /** Brush ids by filter key, to clear one. */
  static readonly BRUSH: Record<string, string> = {
    massTime: "mz",
    mass: "mass",
    time: "time",
    richness: "srich",
    sizeTime: "ssize",
  };

  updateClusters(
    columns: ClusterColumnsForCharts,
    n: number,
    pass: Pass,
    groups: readonly Group[],
    chosen: number | null,
  ): void {
    const { lookback, mass, catalogue } = columns;
    const points: number[][][] = groups.map(() => []);
    const outside: number[][] = [];
    for (let i = 0; i < n; i++) {
      const m = mass[i];
      if (m === null) continue;
      (pass(i, "massTime") ? points[catalogue[i]] : outside).push([lookback[i], m]);
    }
    this.charts.mz.setOption(
      {
        grid: { left: 46, right: 10, top: 10, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: 0,
          max: 9,
          name: LIGHT_AXIS,
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis({
          type: "log",
          min: 0.05,
          max: 30,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => fmt2.format(v),
          },
        }),
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            `${fmt2.format(p.value[0])} ${GYR}, ${fmt2.format(p.value[1] * 100)} ${tr("billioner solmasser", "trillion solar masses")}`,
        },
        series: [
          {
            name: "outside",
            type: "scatter",
            data: outside,
            symbolSize: 3,
            itemStyle: { color: "rgba(120,140,170,0.25)" },
            silent: true,
          },
          ...groups.map((g, k) => ({
            name: g.name,
            type: "scatter",
            data: points[k],
            symbolSize: 3.5,
            itemStyle: { color: g.color, opacity: 0.8 },
          })),
        ],
      },
      { replaceMerge: ["series"] },
    );
    const massCounts = emptyCounts(MASS_EDGES);
    for (let i = 0; i < n; i++) {
      const m = mass[i];
      if (m !== null && pass(i, "mass")) massCounts[binIn(MASS_EDGES, m)]++;
    }
    const massTicks = new Map(
      [
        [0.1, "10¹³"],
        [1, "10¹⁴"],
        [10, "10¹⁵"],
      ].map(([v, label]) => [binIn(MASS_EDGES, (v as number) * 1.0001), label as string]),
    );
    this.histogram(
      this.charts.mass,
      MASS_EDGES,
      massCounts,
      tr("× 10¹⁴ solmasser", "× 10¹⁴ solar masses"),
      massTicks,
      CLUSTERS,
      "#a78bfa",
    );
    const timeCounts = emptyCounts(TIME_EDGES);
    for (let i = 0; i < n; i++) if (pass(i, "time")) timeCounts[binIn(TIME_EDGES, lookback[i])]++;
    this.histogram(
      this.charts.time,
      TIME_EDGES,
      timeCounts,
      GYR,
      new Map([0, 2, 4, 6, 8].map((v) => [v * 4, String(v)])),
      CLUSTERS,
    );
    const count = groups.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "catalogue")) count[catalogue[i]]++;
    this.bars(this.charts.kat, groups, count, chosen, 128, CLUSTERS);
  }

  updateSuperclusters(superclusters: readonly SuperclusterForCharts[], pass: Pass): void {
    const richness = emptyCounts(RICHNESS_EDGES);
    superclusters.forEach((s, i) => {
      if (pass(i, "richness")) richness[binIn(RICHNESS_EDGES, s.count)]++;
    });
    this.histogram(
      this.charts.srich,
      RICHNESS_EDGES,
      richness,
      CLUSTERS,
      new Map([2, 10, 20, 30, 40].map((v) => [(v - 2) / 2, String(v)])),
      tr("superhoper", "superclusters"),
      "#fde68a",
    );
    const inside: (string | number)[][] = [];
    const outside: (string | number)[][] = [];
    superclusters.forEach((s, i) =>
      (pass(i, "sizeTime") ? inside : outside).push([s.lookback, s.size, s.label]),
    );
    this.charts.ssize.setOption(
      {
        grid: { left: 46, right: 10, top: 10, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: 0,
          max: 2.2,
          name: LIGHT_AXIS,
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis({
          type: "value",
          min: 0,
          name: tr("mill. lysår", "million light years"),
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            `<b>${p.value[2]}</b><br>${nf.format(Math.round(p.value[1]))} ${tr("millioner lysår på langs", "million light years long")}`,
        },
        series: [
          {
            type: "scatter",
            data: outside,
            symbolSize: 4,
            itemStyle: { color: "rgba(120,140,170,0.25)" },
            silent: true,
          },
          {
            type: "scatter",
            data: inside,
            symbolSize: 5,
            itemStyle: { color: "#fde68a", opacity: 0.85 },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }
}

// ---------- level 6 ----------
export const QUASAR_REDSHIFT_EDGES = Array.from({ length: 30 }, (_, k) => k * 0.25);

export interface QuasarsForCharts {
  n: number;
  redshift: Float32Array;
  lon: Float32Array;
  lat: Float32Array;
}

export class UniverseCharts extends LinkedCharts {
  static readonly BRUSH: Record<string, string> = { redshift: "qz", sky: "qsky" };

  constructor(root: HTMLElement, onFilter: OnFilter) {
    super(root, ["cosmo", "qz", "qsky", "seen"]);
    this.brush("qz", "lineX", (r) =>
      onFilter("redshift", binRange(QUASAR_REDSHIFT_EDGES, r as Range | null)),
    );
    this.brush("qsky", "rect", (r) =>
      onFilter("sky", r ? { lon: (r as [Range, Range])[0], lat: (r as [Range, Range])[1] } : null),
    );
    this.charts.cosmo.setOption(base());
    this.charts.seen.setOption(base());
  }

  /** The expanding universe against redshift: how far away things are now, and how long their
      light has travelled. curve: [z, Gly, Gyr] rows. */
  cosmology(
    curve: readonly (readonly [number, number, number])[],
    marks: readonly { name: string; redshift: number; gly: number }[],
    age: number,
    horizonGly: number,
  ): void {
    this.charts.cosmo.setOption(
      {
        grid: { left: 40, right: 40, top: 34, bottom: 26 },
        legend: {
          top: 0,
          left: 0,
          itemWidth: 12,
          itemHeight: 2,
          data: [DISTANCE_NOW, TRAVELLED],
          textStyle: { color: TEXT, fontSize: 10 },
        },
        xAxis: axis({
          type: "log",
          min: 0.01,
          max: 1100,
          name: tr("rødforskyvning z", "redshift z"),
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => fmt2.format(v),
          },
        }),
        yAxis: [
          axis({ type: "value", min: 0, max: 48, interval: 12 }),
          axis({ type: "value", min: 0, max: 14, interval: 3.5, splitLine: { show: false } }),
        ],
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            p.seriesName === LANDMARKS
              ? `<b>${p.name}</b><br>z = ${fmt2.format(p.value[0])}, ${tr("nå", "now")} ${fmt1.format(p.value[1])} ${tr("mrd. lysår unna", "billion light years away")}`
              : `z = ${fmt2.format(p.value[0])}: ${p.seriesName.toLowerCase()} ${fmt1.format(p.value[1])} ${p.seriesName === DISTANCE_NOW ? GLY : GYR}`,
        },
        series: [
          {
            name: DISTANCE_NOW,
            type: "line",
            data: curve.map((r) => [r[0], r[1]]),
            symbol: "none",
            lineStyle: { color: "#22d3ee", width: 2 },
            markLine: {
              silent: true,
              symbol: "none",
              label: {
                color: TEXT,
                fontSize: 10,
                formatter: `${tr("kanten", "the edge")}, ${fmt1.format(horizonGly)} ${GLY}`,
                position: "insideStartTop",
              },
              lineStyle: { color: "rgba(34,211,238,0.4)", type: "dashed" },
              data: [{ yAxis: horizonGly }],
            },
          },
          {
            name: TRAVELLED,
            type: "line",
            yAxisIndex: 1,
            data: curve.map((r) => [r[0], r[2]]),
            symbol: "none",
            lineStyle: { color: "#f59e0b", width: 2 },
            markLine: {
              silent: true,
              symbol: "none",
              label: {
                color: TEXT,
                fontSize: 10,
                formatter: `${tr("universets alder", "the age of the universe")}, ${fmt1.format(age)} ${GYR}`,
                position: "insideEndBottom",
              },
              lineStyle: { color: "rgba(245,158,11,0.4)", type: "dashed" },
              data: [{ yAxis: age }],
            },
          },
          {
            name: LANDMARKS,
            type: "scatter",
            data: marks.map((m) => ({ value: [m.redshift, m.gly], name: m.name })),
            symbolSize: 6,
            itemStyle: { color: "#fde68a" },
            z: 5,
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  /** sky: a sample of the quasars for the sky chart. */
  updateQuasars(quasars: QuasarsForCharts, pass: Pass, sky: readonly number[]): void {
    const counts = emptyCounts(QUASAR_REDSHIFT_EDGES);
    for (let i = 0; i < quasars.n; i++)
      if (pass(i, "redshift")) counts[binIn(QUASAR_REDSHIFT_EDGES, quasars.redshift[i])]++;
    this.histogram(
      this.charts.qz,
      QUASAR_REDSHIFT_EDGES,
      counts,
      "",
      new Map([0, 1, 2, 3, 4, 5, 6, 7].map((v) => [v * 4, String(v)])),
      tr("kvasarer", "quasars"),
      "#f472b6",
    );
    const inside: number[][] = [];
    const outside: number[][] = [];
    for (const i of sky) (pass(i, "sky") ? inside : outside).push([quasars.lon[i], quasars.lat[i]]);
    const degrees = { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" };
    this.charts.qsky.setOption(
      {
        grid: { left: 34, right: 8, top: 8, bottom: 24 },
        xAxis: axis({
          type: "value",
          min: -180,
          max: 180,
          interval: 90,
          inverse: true,
          axisLabel: degrees,
        }),
        yAxis: axis({ type: "value", min: -90, max: 90, interval: 45, axisLabel: degrees }),
        tooltip: { show: false },
        series: [
          {
            type: "scatter",
            data: outside,
            symbolSize: 1.4,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: "rgba(120,140,170,0.2)" },
            silent: true,
          },
          {
            type: "scatter",
            data: inside,
            symbolSize: 1.4,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: "#f472b6", opacity: 0.6 },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  /** What we see at each distance: counts per bin of light travel time (Gyr), for each kind. */
  seen(
    edges: readonly number[],
    series: readonly { name: string; color: string; counts: number[] }[],
  ): void {
    this.charts.seen.setOption(
      {
        grid: { left: 40, right: 8, top: 22, bottom: 24 },
        legend: {
          top: 0,
          right: 0,
          itemWidth: 10,
          itemHeight: 8,
          textStyle: { color: TEXT, fontSize: 10 },
        },
        xAxis: axis({
          type: "category",
          data: edges
            .slice(0, -1)
            .map((e, k) => `${fmt1.format(e)}–${fmt1.format(edges[k + 1])} ${GYR}`),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => k % 4 === 0,
            formatter: (_: string, k: number) => String(edges[k]),
          },
        }),
        yAxis: axis({
          type: "log",
          min: 1,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => (v >= 1000 ? `${v / 1000}k` : v),
          },
        }),
        tooltip: axisTip(
          (ps) =>
            `<b>${TRAVELLED} ${ps[0].axisValue}</b><br>${ps.map((p) => `${p.seriesName}: ${nf.format(p.value || 0)}`).join("<br>")}`,
        ),
        series: series.map(({ name, color, counts }) => ({
          name,
          type: "bar",
          data: counts.map((v) => v || null),
          itemStyle: { color },
          barGap: "-100%",
          barCategoryGap: "10%",
          z: name === QUASARS ? 1 : 2,
        })),
      },
      { replaceMerge: ["series"] },
    );
  }
}

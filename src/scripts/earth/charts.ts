/* ORBIT: the four linked charts. Each chart counts the objects that pass every filter except its
   own (cross-filtering), so a chart never hides the choices you can still make in it. Selecting
   in a chart sets a filter; the globe and the other charts follow. */

import * as echarts from "echarts";
import { tr } from "../shared/language.ts";
import { EVENT_WORDS, type EventKey } from "./words.ts";
import { axis, base, MONO, nf, TEXT } from "../shared/chart-style.ts";
import type { Catalogue, EventCounts, History } from "./data.ts";

/** What a chart can filter by: heights, a box of inclination and height, years, an owner. */
export type FilterKey = "alt" | "box" | "years" | "owner";
export interface Box {
  incl: [number, number];
  alt: number[];
}
export type FilterValue = [number, number] | Box | string | null;
export interface Series {
  name: string;
  color: string;
}
export interface ChartUpdate {
  series: Series[];
  seriesOf: (i: number) => number;
  pass: (i: number, except: string) => boolean;
  owner: string | null;
  ownerNames: Record<string, string>;
}
interface Brushed {
  areas: { coordRange?: number[] & number[][] }[];
}
type Tip = { axisValue: string; marker: string; seriesName: string; value: number };

// Height bins: even steps on a log scale, 150 km to 50 000 km.
export const EDGES = (() => {
  const lo = Math.log(150),
    hi = Math.log(50000),
    n = 40;
  return Array.from({ length: n + 1 }, (_, k) => Math.exp(lo + ((hi - lo) * k) / n));
})();
export function binOf(h: number) {
  if (!(h > EDGES[0])) return 0;
  for (let k = 1; k < EDGES.length; k++) if (h < EDGES[k]) return k - 1;
  return EDGES.length - 2;
}
const km = (x: number) =>
  x >= 1000 ? `${nf.format(Math.round(x / 100) * 100)} km` : `${Math.round(x)} km`;

/** A brush that is always on: dragging in the chart selects. */
const brushOpts = (type: string) => ({
  toolbox: { show: false },
  brush: {
    brushType: type,
    xAxisIndex: type === "lineX" ? 0 : undefined,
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

/** A labelled line at a year on the history chart. */
const yearLine = (y: number, color: string, name: string) => ({
  xAxis: String(y),
  name,
  lineStyle: { color, type: "solid", width: 1.5 },
  label: {
    show: true,
    formatter: name,
    color,
    fontSize: 10,
    fontFamily: MONO,
    position: "insideEndTop",
  },
});

const make = (el: HTMLElement, id: string) =>
  echarts.init(el.querySelector<HTMLElement>(id), null, { renderer: "canvas" });

export class Charts {
  d: Catalogue;
  onFilter: (key: FilterKey, value: FilterValue) => void;
  height: echarts.ECharts;
  scatter: echarts.ECharts;
  owners: echarts.ECharts;
  history: echarts.ECharts;

  constructor(
    el: HTMLElement,
    data: Catalogue,
    onFilter: (key: FilterKey, value: FilterValue) => void,
  ) {
    this.d = data;
    this.onFilter = onFilter;
    this.height = make(el, "#c-height");
    this.scatter = make(el, "#c-scatter");
    this.owners = make(el, "#c-owners");
    this.history = make(el, "#c-history");
    this.wire();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    for (const c of [this.height, this.scatter, this.owners, this.history]) c.resize();
  }

  private wire() {
    this.height.setOption({ ...base(), ...brushOpts("lineX") });
    this.scatter.setOption({ ...base(), ...brushOpts("rect") });
    this.history.setOption({ ...base(), ...brushOpts("lineX") });
    // Brushing is always on: dragging in the chart selects, as in a game's drag-select.
    for (const c of [this.height, this.history]) {
      c.dispatchAction({
        type: "takeGlobalCursor",
        key: "brush",
        brushOption: { brushType: "lineX", brushMode: "single" },
      });
    }
    this.scatter.dispatchAction({
      type: "takeGlobalCursor",
      key: "brush",
      brushOption: { brushType: "rect", brushMode: "single" },
    });

    this.height.on("brushEnd", (e) => {
      const r = (e as Brushed).areas[0]?.coordRange as number[] | undefined;
      this.onFilter(
        "alt",
        r ? [EDGES[Math.max(0, r[0])], EDGES[Math.min(EDGES.length - 1, r[1] + 1)]] : null,
      );
    });
    this.scatter.on("brushEnd", (e) => {
      const r = (e as Brushed).areas[0]?.coordRange as [number, number][] | undefined;
      this.onFilter("box", r ? { incl: r[0], alt: r[1].map((y) => Math.pow(10, y)) } : null);
    });
    this.history.on("brushEnd", (e) => {
      const r = (e as Brushed).areas[0]?.coordRange as number[] | undefined;
      const years = this.d.history.years;
      this.onFilter(
        "years",
        r ? [years[Math.max(0, r[0])], years[Math.min(years.length - 1, r[1])]] : null,
      );
    });
    this.owners.on("click", (e) =>
      this.onFilter("owner", (e.data as { code?: string } | undefined)?.code ?? null),
    );
  }

  clearBrush(which: FilterKey) {
    const c = (
      { alt: this.height, box: this.scatter, years: this.history } as Record<
        string,
        echarts.ECharts
      >
    )[which];
    c?.dispatchAction({ type: "brush", areas: [] });
  }

  /* series: [{name, color}] in the order of the globe's colours; seriesOf(i) gives the index or
     -1 to leave the object out. pass(i, except) tells if object i passes all filters but one. */
  update({ series, seriesOf, pass, owner, ownerNames }: ChartUpdate) {
    const d = this.d,
      n = d.n;
    // Heights
    const hb = series.map(() => Array.from({ length: EDGES.length - 1 }, () => 0));
    for (let i = 0; i < n; i++) {
      const s = seriesOf(i);
      if (s >= 0 && pass(i, "alt")) hb[s][binOf(d.height[i])]++;
    }
    const labels = EDGES.slice(0, -1).map((e, k) => km(Math.sqrt(e * EDGES[k + 1])));
    this.height.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: axis({
          type: "category",
          data: labels,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => [2, 11, 17, 23, 28, 34].includes(k),
            formatter: (v: string) => v.replace(" km", ""),
          },
        }),
        yAxis: axis({
          type: "value",
          minInterval: 1,
          splitNumber: 3,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => (v >= 1000 ? `${v / 1000}k` : v),
          },
        }),
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } },
          formatter: (ps: Tip[]) =>
            `<b>${ps[0].axisValue}</b><br>` +
            ps
              .filter((p) => p.value)
              .map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`)
              .join("<br>"),
        },
        series: series.map((s, k) => ({
          name: s.name,
          type: "bar",
          stack: "h",
          data: hb[k],
          barCategoryGap: "12%",
          itemStyle: { color: s.color, borderRadius: k === series.length - 1 ? [2, 2, 0, 0] : 0 },
          large: false,
        })),
      },
      { replaceMerge: ["series"] },
    );

    // Inclination and height
    const pts: number[][][] = series.map(() => []),
      out: number[][] = [];
    for (let i = 0; i < n; i++) {
      const s = seriesOf(i);
      if (s < 0 || !(d.height[i] > 100)) continue;
      const p = [d.inclination[i], Math.log10(d.height[i])];
      if (pass(i, "box")) pts[s].push(p);
      else out.push(p);
    }
    this.scatter.setOption(
      {
        grid: { left: 40, right: 10, top: 8, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: 0,
          max: 180,
          interval: 30,
          axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" },
        }),
        yAxis: axis({
          type: "value",
          min: 2,
          max: Math.log10(50000),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => {
              const x = Math.pow(10, v);
              return [200, 1000, 5000, 20000].some((t) => Math.abs(Math.log10(t) - v) < 0.06)
                ? x >= 1000
                  ? `${Math.round(x / 1000)}k`
                  : Math.round(x)
                : "";
            },
          },
          interval: 0.1,
          splitLine: { show: false },
        }),
        tooltip: { show: false },
        series: [
          {
            name: "utenfor",
            type: "scatter",
            data: out,
            symbolSize: 2.5,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: "rgba(120,140,170,0.25)" },
            silent: true,
          },
          ...series.map((s, k) => ({
            name: s.name,
            type: "scatter",
            data: pts[k],
            symbolSize: 2.6,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: s.color, opacity: 0.8 },
          })),
        ],
      },
      { replaceMerge: ["series"] },
    );

    // Owners
    const count = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      if (seriesOf(i) < 0 || !pass(i, "owner")) continue;
      count.set(d.owner[i], (count.get(d.owner[i]) || 0) + 1);
    }
    const top = [...count.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .reverse();
    this.owners.setOption(
      {
        grid: { left: 112, right: 46, top: 4, bottom: 4 },
        xAxis: { type: "value", show: false, max: (v: { max: number }) => v.max * 1.02 },
        yAxis: {
          type: "category",
          data: top.map(([c]) => c),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: TEXT,
            fontSize: 11,
            width: 104,
            overflow: "truncate",
            formatter: (c: string) => ownerNames[c] || c,
          },
        },
        tooltip: {
          trigger: "item",
          formatter: (p: { data: { code: string }; value: number }) =>
            `${ownerNames[p.data.code] || p.data.code}: ${nf.format(p.value)}<br><span style="opacity:.7">${tr("Klikk for å vise bare disse", "Click to show only these")}</span>`,
        },
        series: [
          {
            type: "bar",
            barWidth: "62%",
            barMaxWidth: 16,
            cursor: "pointer",
            data: top.map(([c, v]) => ({
              value: v,
              code: c,
              itemStyle: {
                color: !owner || owner === c ? "#22d3ee" : "rgba(34,211,238,0.25)",
                borderRadius: [0, 3, 3, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: "#cfe3f5",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (p: { value: number }) => nf.format(p.value),
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  drawHistory(history: History, events: Record<string, EventCounts>) {
    const types = [
      ["payloads", "#22d3ee", tr("Satellitter", "Satellites")],
      ["rocketBodies", "#f59e0b", tr("Rakettrinn", "Rocket bodies")],
      ["debris", "#fb7185", tr("Rusk", "Debris")],
      ["unknown", "#64748b", tr("Ukjent", "Unknown")],
    ];
    const years = history.years;
    // The events lie two years apart, so their names would collide on the chart: the lines carry
    // only the year, and the caption under the chart names them.
    const lines = Object.entries(events).map(([k, e]) => ({
      xAxis: String(Number(e.date.slice(0, 4))),
      name: EVENT_WORDS[k as EventKey].name,
      label: { show: false },
    }));
    this.history.setOption({
      grid: { left: 40, right: 10, top: 14, bottom: 24 },
      xAxis: axis({
        type: "category",
        data: years.map(String),
        boundaryGap: false,
        axisLabel: {
          color: TEXT,
          fontSize: 10,
          fontFamily: MONO,
          interval: (_k: number, v: string) => Number(v) % 10 === 0,
        },
      }),
      yAxis: axis({
        type: "value",
        splitNumber: 3,
        axisLabel: {
          color: TEXT,
          fontSize: 10,
          fontFamily: MONO,
          formatter: (v: number) => (v >= 1000 ? `${v / 1000}k` : v),
        },
      }),
      tooltip: {
        trigger: "axis",
        formatter: (ps: Tip[]) =>
          `<b>${tr("Ved utgangen av", "At the end of")} ${ps[0].axisValue}</b><br>` +
          ps.map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`).join("<br>"),
      },
      series: types
        .map(([key, color, name], k): Record<string, unknown> => ({
          name,
          type: "line",
          stack: "a",
          symbol: "none",
          data: history.inOrbit[key],
          smooth: false,
          lineStyle: { width: 1, color },
          areaStyle: { color, opacity: 0.28 },
          markLine:
            k === 0
              ? {
                  silent: false,
                  symbol: "none",
                  tooltip: { trigger: "item", formatter: (p: { name: string }) => p.name },
                  lineStyle: { color: "rgba(251,113,133,0.55)", type: "dashed" },
                  data: lines,
                }
              : undefined,
        }))
        .concat([
          {
            name: "year",
            type: "line",
            data: [],
            silent: true,
            markLine: { symbol: "none", silent: true, data: [] },
          },
        ]),
    });
  }
  // The year shown by the time machine (null to clear), and the year it is compared with.
  markYear(year: number | null, compare: number | null = null) {
    this.history.setOption({
      series: [
        {},
        {},
        {},
        {},
        {
          markLine: {
            symbol: "none",
            silent: true,
            data:
              year == null
                ? []
                : [
                    yearLine(year, "#e2ecf7", String(year)),
                    ...(compare != null
                      ? [yearLine(compare, "rgba(159,179,200,0.7)", String(compare))]
                      : []),
                  ],
          },
        },
      ],
    });
  }
}

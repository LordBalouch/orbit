/* ORBIT: linked charts, as on levels 4 to 6. Each chart counts what passes every filter except
   its own, and selecting in a chart filters the scene and the other charts. */

import * as echarts from "echarts";
import { axis, base, MONO, nf, TEXT } from "./chart-style.ts";
import { LOCALE, tr } from "./language.ts";

const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

export type BrushType = "rect" | "lineX";
/** A brushed range: [from, to] on one axis, or a rectangle [[x0, x1], [y0, y1]]. */
export type Range = [number, number];
export type Brushed = Range | [Range, Range] | null;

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
export const countAxis = () =>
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
export const axisTip = (formatter: (ps: any[]) => string) => ({
  trigger: "axis",
  axisPointer: { type: "shadow", shadowStyle: { color: "rgba(34,211,238,0.06)" } },
  formatter,
});
/** The values covered by a brushed range of bins. */
export const binRange = (edges: readonly number[], r: Range | null): Range | null =>
  r ? [edges[Math.max(0, r[0])], edges[Math.min(edges.length - 1, r[1] + 1)]] : null;
export const logBins = (lo: number, hi: number, n: number) =>
  Array.from({ length: n + 1 }, (_, k) =>
    Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * k) / n),
  );
/** The bin a value falls in, by the bin edges (the first bin below, the last above). */
export function binIn(edges: readonly number[], x: number): number {
  if (!(x > edges[0])) return 0;
  let lo = 0;
  let hi = edges.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (edges[mid] <= x) lo = mid;
    else hi = mid;
  }
  return Math.min(lo, edges.length - 2);
}
export const emptyCounts = (edges: readonly number[]) =>
  Array.from({ length: edges.length - 1 }, () => 0);

export interface Group {
  name: string;
  color: string;
}
export type Pass = (i: number, except: string) => boolean;
export type OnFilter = (key: string, value: any) => void;

export class LinkedCharts {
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

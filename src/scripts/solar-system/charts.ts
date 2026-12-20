/* ORBIT level 2: the four linked charts (see shared/linked-charts.ts). Each chart counts the
   bodies that pass every filter except its own, and selecting in a chart filters the scene and
   the others. */

import { axis, MONO, nf, TEXT } from "../shared/chart-style.ts";
import { LOCALE, tr } from "../shared/language.ts";
import {
  type Group,
  LinkedCharts,
  type Pass,
  type Range,
  axisTip,
  binIn,
  binRange,
  countAxis,
  emptyCounts,
  logBins,
} from "../shared/linked-charts.ts";
import type { SmallBodies } from "./data.ts";

const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** Log-spaced bins: distance from the Sun 0.4 to 20 000 AU, the whole range of the data, fine
    enough to show the gaps in the asteroid belt; and diameter 0.1 to 3000 km. */
export const A_EDGES = logBins(0.4, 20000, 560);
export const D_EDGES = logBins(0.1, 3000, 45);
const middles = (edges: readonly number[]) =>
  edges.slice(0, -1).map((e, k) => Math.sqrt(e * edges[k + 1]));
/** Category axis labels only at round values: index of the bin holding each value -> its text. */
const ticksAt = (edges: readonly number[], values: readonly number[]) =>
  new Map(values.map((v) => [binIn(edges, v * 1.0001), nf.format(v)]));
const A_TICKS = ticksAt(A_EDGES, [0.5, 1, 2, 3, 5, 10, 30, 100, 1000, 10000]);
const D_TICKS = ticksAt(D_EDGES, [0.1, 1, 10, 100, 1000]);
const A_LABELS = middles(A_EDGES).map((x) => `${fmt2.format(x)} AU`);
const D_LABELS = middles(D_EDGES).map((x) =>
  x >= 10 ? `${nf.format(Math.round(x))} km` : `${fmt2.format(x)} km`,
);

/** The filters the charts set: distance range (AU), diameter range (km), a box of distance and
    inclination, a group. */
export interface Box {
  a: Range;
  i: Range;
}
export type Filter = "a" | "d" | "box" | "group";
export type FilterValue = Range | Box | number | null;

const categoryAxis = (labels: string[], ticks: Map<number, string>) =>
  axis({
    type: "category",
    data: labels,
    axisLabel: {
      color: TEXT,
      fontSize: 10,
      fontFamily: MONO,
      interval: (k: number) => ticks.has(k),
      formatter: (_: string, k: number) => ticks.get(k) ?? "",
    },
  });
const stackTip = (title: (value: string) => string) =>
  axisTip(
    (ps) =>
      `<b>${title(ps[0].axisValue)}</b><br>${ps
        .filter((p) => p.value)
        .map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`)
        .join("<br>")}`,
  );

export class SolarCharts extends LinkedCharts {
  private readonly d: SmallBodies;

  constructor(
    root: HTMLElement,
    data: SmallBodies,
    onFilter: (key: Filter, value: FilterValue) => void,
  ) {
    super(root, ["distance", "scatter", "groups", "size"]);
    this.d = data;
    this.brush("distance", "lineX", (r) => onFilter("a", binRange(A_EDGES, r as Range | null)));
    this.brush("size", "lineX", (r) => onFilter("d", binRange(D_EDGES, r as Range | null)));
    this.brush("scatter", "rect", (r) => {
      const box = r as [Range, Range] | null;
      onFilter("box", box ? { a: box[0], i: box[1] } : null);
    });
    this.charts.groups.on("click", (e: any) => onFilter("group", e.data?.k ?? null));
  }

  /** The charts for the bodies that pass; gaps: the Kirkwood gaps (AU). Returns how many have a
      measured diameter. */
  update(groups: readonly Group[], pass: Pass, group: number | null, gaps: readonly number[]) {
    const { d } = this;
    const n = d.name.length;

    // Distance from the Sun
    const distance = groups.map(() => emptyCounts(A_EDGES));
    for (let i = 0; i < n; i++) if (pass(i, "a")) distance[d.group[i]][binIn(A_EDGES, d.a[i])]++;
    this.charts.distance.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: categoryAxis(A_LABELS, A_TICKS),
        yAxis: countAxis(),
        tooltip: stackTip((x) => x),
        series: groups.map((s, k) => ({
          name: s.name,
          type: "bar",
          stack: "a",
          data: distance[k],
          barCategoryGap: "0%",
          itemStyle: { color: s.color },
          markLine:
            k === 0
              ? {
                  silent: true,
                  symbol: "none",
                  label: { show: false },
                  lineStyle: { color: "rgba(253,164,175,0.55)", type: "dashed" },
                  data: gaps.map((g) => ({ xAxis: binIn(A_EDGES, g) })),
                }
              : undefined,
        })),
      },
      { replaceMerge: ["series"] },
    );

    // Inclination against distance
    const inside: [number, number][][] = groups.map(() => []);
    const outside: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const p: [number, number] = [d.a[i], d.i[i]];
      if (pass(i, "box")) inside[d.group[i]].push(p);
      else outside.push(p);
    }
    const dots = { type: "scatter", symbolSize: 2.4, large: true, largeThreshold: 500 };
    this.charts.scatter.setOption(
      {
        grid: { left: 40, right: 10, top: 8, bottom: 26 },
        xAxis: axis({
          type: "log",
          logBase: 10,
          min: 0.4,
          max: 20000,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => nf.format(v),
          },
          splitLine: { show: false },
        }),
        yAxis: axis({
          type: "value",
          min: 0,
          max: 180,
          interval: 30,
          axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" },
        }),
        tooltip: { show: false },
        series: [
          {
            ...dots,
            name: "outside",
            data: outside,
            itemStyle: { color: "rgba(120,140,170,0.25)" },
            silent: true,
          },
          ...groups.map((s, k) => ({
            ...dots,
            name: s.name,
            data: inside[k],
            itemStyle: { color: s.color, opacity: 0.8 },
          })),
        ],
      },
      { replaceMerge: ["series"] },
    );

    // Groups
    const count = groups.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "group")) count[d.group[i]]++;
    this.bars(this.charts.groups, groups, count, group, 118, "");

    // Size (only bodies with a measured diameter)
    const size = groups.map(() => emptyCounts(D_EDGES));
    let measured = 0;
    for (let i = 0; i < n; i++) {
      const diameter = d.diameter[i];
      if (diameter === null || !pass(i, "d")) continue;
      size[d.group[i]][binIn(D_EDGES, diameter)]++;
      measured++;
    }
    this.charts.size.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: categoryAxis(D_LABELS, D_TICKS),
        yAxis: countAxis(),
        tooltip: stackTip((x) => `${tr("omkring", "around")} ${x}`),
        series: groups.map((s, k) => ({
          name: s.name,
          type: "bar",
          stack: "d",
          data: size[k],
          barCategoryGap: "10%",
          itemStyle: { color: s.color },
        })),
      },
      { replaceMerge: ["series"] },
    );
    return measured;
  }
}

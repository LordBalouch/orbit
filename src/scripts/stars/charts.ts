/* ORBIT level 3: the linked charts (see shared/linked-charts.ts), four for the stars and four
   for the exoplanets. */

import { axis, MONO, nf, TEXT } from "../shared/chart-style.ts";
import { LOCALE, tr } from "../shared/language.ts";
import {
  type Group,
  LinkedCharts,
  type Range,
  axisTip,
  binIn,
  binRange,
  countAxis,
  emptyCounts,
  logBins,
} from "../shared/linked-charts.ts";
import { LY_PER_PC, type Planets, type StarColumns } from "./catalogue.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const STARS = tr("stjerner", "stars");
const PLANETS = tr("planeter", "planets");

/** Distance in light years, 0 to 330 (the sample ends at 100 parsecs, 326 light years). */
export const DISTANCE_EDGES = Array.from({ length: 34 }, (_, k) => k * 10);
/** Speed relative to the Sun, km/s. */
export const SPEED_EDGES = Array.from({ length: 41 }, (_, k) => k * 10);
/** Planet radius in Earth radii, logarithmic: the gap near 1.8 (the radius valley) needs fine
    bins. */
export const RADIUS_EDGES = logBins(0.3, 30, 60);
/** The cells of the colour-magnitude diagram. */
export const HR = { c0: -0.6, c1: 4.6, nc: 104, m0: -2, m1: 20, nm: 88 } as const;
const SUN = { colour: 0.82, magnitude: 4.67 };
const EARTH = tr("jorda", "Earth");

// The planets of the solar system for scale in the mass-period chart (days, Earth masses), and
// which are labelled (Venus, Mars and Uranus sit next to labelled ones).
const SOLAR: readonly (readonly [string, string, number, number, boolean])[] = [
  ["Merkur", "Mercury", 88, 0.055, true],
  ["Venus", "Venus", 224.7, 0.815, false],
  ["Jorda", "Earth", 365.25, 1, true],
  ["Mars", "Mars", 687, 0.107, false],
  ["Jupiter", "Jupiter", 4333, 317.8, true],
  ["Saturn", "Saturn", 10759, 95.2, true],
  ["Uranus", "Uranus", 30687, 14.5, false],
  ["Neptun", "Neptune", 60190, 17.1, true],
];
const short = (v: number) => (v >= 1000 ? `${nf.format(v / 1000)}k` : nf.format(v));
/** Every fifth bin labelled with its lower edge. */
const everyFifth = (edges: readonly number[]) =>
  new Map(edges.slice(0, -1).flatMap((e, k) => (k % 5 === 0 ? [[k, String(e)] as const] : [])));

export type StarFilter = "hr" | "distance" | "type" | "speed";
export type PlanetFilter = "years" | "massPeriod" | "method" | "radius";
export type Filter = StarFilter | PlanetFilter;
/** A rectangle in the colour-magnitude diagram or the mass-period chart: x and y ranges. */
export interface Rectangle {
  x: Range;
  y: Range;
}
export type FilterValue = Range | Rectangle | number | null;
const CHART_OF: Partial<Record<Filter, string>> = {
  hr: "hr",
  distance: "distance",
  speed: "speed",
  years: "years",
  massPeriod: "mass-period",
  radius: "radius",
};

const rectangle = (r: unknown): Rectangle | null => {
  const [x, y] = (r ?? []) as Range[];
  return x && y ? { x, y } : null;
};

const logAxis = (min: number, max: number) => ({
  type: "log",
  logBase: 10,
  min,
  max,
  axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: short },
});

export class StarCharts extends LinkedCharts {
  private firstYear = 1989;

  constructor(root: HTMLElement, onFilter: (key: Filter, value: FilterValue) => void) {
    super(root, ["hr", "distance", "types", "speed", "years", "mass-period", "methods", "radius"]);
    this.brush("distance", "lineX", (r) =>
      onFilter("distance", binRange(DISTANCE_EDGES, r as Range)),
    );
    this.brush("speed", "lineX", (r) => onFilter("speed", binRange(SPEED_EDGES, r as Range)));
    this.brush("radius", "lineX", (r) => onFilter("radius", binRange(RADIUS_EDGES, r as Range)));
    this.brush("years", "lineX", (r) => {
      const range = r as Range | null;
      onFilter("years", range ? [this.firstYear + range[0], this.firstYear + range[1]] : null);
    });
    this.brush("hr", "rect", (r) => onFilter("hr", rectangle(r)));
    this.brush("mass-period", "rect", (r) => onFilter("massPeriod", rectangle(r)));
    this.charts.types.on("click", (e: any) => onFilter("type", e.data?.k ?? null));
    this.charts.methods.on("click", (e: any) => onFilter("method", e.data?.k ?? null));
  }

  clearFilter(key: Filter): void {
    const chart = CHART_OF[key];
    if (chart) this.clearBrush(chart);
  }

  /** The stars: pass(i, except) says whether star i passes every filter but one; types and the
      chosen type colour the bars. Returns how many have a known speed. */
  updateStars(
    S: StarColumns,
    pass: (i: number, except: StarFilter) => boolean,
    types: readonly Group[],
    type: number | null,
  ): { known: number } {
    this.updateHr(S, pass);
    const distances = emptyCounts(DISTANCE_EDGES);
    const count = types.map(() => 0);
    const speeds = emptyCounts(SPEED_EDGES);
    let known = 0;
    for (let i = 0; i < S.n; i++) {
      if (!S.inSample[i]) continue;
      if (pass(i, "distance")) distances[binIn(DISTANCE_EDGES, S.distance[i] * LY_PER_PC)]++;
      if (pass(i, "type")) count[S.type[i]]++;
      if (S.speed[i] >= 0 && pass(i, "speed")) {
        speeds[binIn(SPEED_EDGES, S.speed[i])]++;
        known++;
      }
    }
    this.histogram(
      this.charts.distance,
      DISTANCE_EDGES,
      distances,
      tr("lysår", "light years"),
      everyFifth(DISTANCE_EDGES),
      STARS,
    );
    this.bars(this.charts.types, types, count, type, 104, STARS);
    // Speed on a logarithmic axis: the fast ones are few.
    this.charts.speed.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: axis({
          type: "category",
          data: SPEED_EDGES.slice(0, -1).map((e) => `${e}–${e + 10} km/s`),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: 4,
            formatter: (_: string, k: number) => String(SPEED_EDGES[k]),
          },
        }),
        yAxis: axis({
          type: "log",
          min: 1,
          logBase: 10,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => (v >= 1000 ? `${v / 1000}k` : v),
          },
        }),
        tooltip: axisTip(
          (ps) => `<b>${ps[0].axisValue}</b><br>${nf.format(ps[0].value || 0)} ${STARS}`,
        ),
        series: [
          {
            type: "bar",
            data: speeds.map((v) => v || null),
            barCategoryGap: "8%",
            itemStyle: { color: "#22d3ee", borderRadius: [2, 2, 0, 0] },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
    return { known };
  }

  /* The colour-magnitude diagram, as cells: how many stars in each (sequential, one hue). The
     stars that do not pass the other filters stay as a grey shadow underneath. */
  private updateHr(S: StarColumns, pass: (i: number, except: StarFilter) => boolean): void {
    const on = new Map<number, number>();
    const off = new Map<number, number>();
    const cw = (HR.c1 - HR.c0) / HR.nc;
    const mh = (HR.m1 - HR.m0) / HR.nm;
    for (let i = 0; i < S.n; i++) {
      if (!S.inHr[i]) continue;
      const a = Math.floor((S.colour[i] - HR.c0) / cw);
      const b = Math.floor((S.magnitude[i] - HR.m0) / mh);
      if (a < 0 || a >= HR.nc || b < 0 || b >= HR.nm) continue;
      const key = a * 1000 + b;
      const cells = pass(i, "hr") ? on : off;
      cells.set(key, (cells.get(key) ?? 0) + 1);
    }
    const points = (cells: Map<number, number>) =>
      [...cells].map(([key, v]) => [
        HR.c0 + (Math.floor(key / 1000) + 0.5) * cw,
        HR.m0 + ((key % 1000) + 0.5) * mh,
        v,
      ]);
    const box = this.charts.hr.getDom().getBoundingClientRect();
    const size = [
      Math.max(2, ((box.width - 46) / HR.nc) * 1.02),
      Math.max(2, ((box.height - 34) / HR.nm) * 1.02),
    ];
    const sun = tr("Sola", "The Sun");
    this.charts.hr.setOption(
      {
        grid: { left: 36, right: 8, top: 8, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: HR.c0,
          max: HR.c1,
          interval: 1,
          name: tr("farge (BP−RP)", "colour (BP−RP)"),
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis({
          type: "value",
          min: HR.m0,
          max: HR.m1,
          inverse: true,
          interval: 4,
          splitLine: { show: false },
        }),
        visualMap: {
          show: false,
          seriesIndex: 1,
          type: "continuous",
          min: 1,
          max: 400,
          inRange: { color: ["#164e63", "#0e7490", "#22d3ee", "#a5f3fc", "#ecfeff"] },
        },
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            p.seriesName === "sun"
              ? sun
              : `${nf.format(p.value[2])} ${STARS}<br><span style="opacity:.7">${tr("farge", "colour")} ${fmt1.format(p.value[0])}, ${tr("lysstyrke", "magnitude")} ${fmt1.format(p.value[1])}</span>`,
        },
        series: [
          {
            name: "others",
            type: "scatter",
            data: points(off),
            symbol: "rect",
            symbolSize: size,
            itemStyle: { color: "rgba(120,140,170,0.22)" },
            silent: true,
          },
          { name: "chosen", type: "scatter", data: points(on), symbol: "rect", symbolSize: size },
          {
            name: "sun",
            type: "scatter",
            data: [[SUN.colour, SUN.magnitude]],
            symbolSize: 9,
            symbol: "circle",
            itemStyle: { color: "transparent", borderColor: "#fde68a", borderWidth: 1.5 },
            label: {
              show: true,
              formatter: tr("Sola", "Sun"),
              position: "right",
              color: "#fde68a",
              fontSize: 10,
              fontFamily: MONO,
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  /** The exoplanets: pass(i, except) as for the stars; methods and the chosen one colour the
      bars; until: the year on the timeline. Returns how many have a measured radius. */
  updatePlanets(
    P: Planets,
    pass: (i: number, except: PlanetFilter) => boolean,
    methods: readonly Group[],
    method: number | null,
    until: number,
    lastYear: number,
  ): { measured: number } {
    const first = this.firstYear;
    const years = Array.from({ length: lastYear - first + 1 }, (_, k) => first + k);
    const perYear = methods.map(() => years.map(() => 0));
    const points: number[][][] = methods.map(() => []);
    const outside: number[][] = [];
    const count = methods.map(() => 0);
    const radii = emptyCounts(RADIUS_EDGES);
    let measured = 0;
    for (let i = 0; i < P.n; i++) {
      if (pass(i, "years") && P.year[i] >= first) perYear[P.method[i]][P.year[i] - first]++;
      const [period, mass, radius] = [P.period[i], P.mass[i], P.radius[i]];
      if (mass !== null && period !== null) {
        if (pass(i, "massPeriod")) points[P.method[i]].push([period, mass]);
        else outside.push([period, mass]);
      }
      if (pass(i, "method")) count[P.method[i]]++;
      if (radius !== null && pass(i, "radius")) {
        radii[binIn(RADIUS_EDGES, radius)]++;
        measured++;
      }
    }
    this.charts.years.setOption(
      {
        grid: { left: 40, right: 8, top: 8, bottom: 24 },
        xAxis: axis({
          type: "category",
          data: years.map(String),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => years[k] % 5 === 0,
          },
        }),
        yAxis: countAxis(),
        tooltip: axisTip(
          (ps) =>
            `<b>${ps[0].axisValue}</b><br>${ps
              .filter((p) => p.value)
              .map((p) => `${p.marker}${p.seriesName}: ${nf.format(p.value)}`)
              .join("<br>")}`,
        ),
        series: methods.map((m, k) => ({
          name: m.name,
          type: "bar",
          stack: "y",
          data: perYear[k],
          barCategoryGap: "12%",
          itemStyle: { color: m.color },
          markArea:
            k === 0 && until < lastYear
              ? {
                  silent: true,
                  itemStyle: { color: "rgba(2,4,10,0.55)" },
                  data: [[{ xAxis: String(Math.floor(until) + 1) }, { xAxis: String(lastYear) }]],
                }
              : undefined,
        })),
      },
      { replaceMerge: ["series"] },
    );
    this.updateMassPeriod(points, outside, methods);
    this.bars(this.charts.methods, methods, count, method, 118, PLANETS);
    this.updateRadius(radii);
    return { measured };
  }

  /** Mass against orbital period (measured masses only), with the solar system for scale. */
  private updateMassPeriod(
    points: number[][][],
    outside: number[][],
    methods: readonly Group[],
  ): void {
    this.charts["mass-period"].setOption(
      {
        grid: { left: 40, right: 20, top: 8, bottom: 26 },
        xAxis: axis({
          ...logAxis(0.1, 1e6),
          splitLine: { show: false },
          name: tr("omløpstid, dager", "period, days"),
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis(logAxis(0.01, 1e5)),
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            p.seriesName === "solar"
              ? p.data.name
              : tr(
                  `${fmt1.format(p.value[1])} × jorda, ${fmt1.format(p.value[0])} dager`,
                  `${fmt1.format(p.value[1])} × Earth, ${fmt1.format(p.value[0])} days`,
                ),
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
          ...methods.map((m, k) => ({
            name: m.name,
            type: "scatter",
            data: points[k],
            symbolSize: 3.4,
            itemStyle: { color: m.color, opacity: 0.8 },
          })),
          {
            name: "solar",
            type: "scatter",
            data: SOLAR.map(([no, en, period, mass, labelled]) => ({
              name: tr(no, en),
              value: [period, mass],
              label: { show: labelled },
            })),
            symbolSize: 7,
            itemStyle: { color: "transparent", borderColor: "#e2ecf7", borderWidth: 1.2 },
            label: {
              show: true,
              position: "right",
              formatter: (p: any) => p.data.name,
              color: "#e2ecf7",
              fontSize: 9.5,
              fontFamily: MONO,
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  /** Radius (only planets seen passing in front of their star, where the radius is measured). */
  private updateRadius(radii: number[]): void {
    const middle = RADIUS_EDGES.slice(0, -1).map((e, k) => Math.sqrt(e * RADIUS_EDGES[k + 1]));
    const ticks = new Map(
      [0.5, 1, 2, 4, 10, 20].map((v) => [binIn(RADIUS_EDGES, v * 1.0001), fmt1.format(v)]),
    );
    const references: [string, number][] = [
      [tr("Jorda", "Earth"), 1],
      [tr("Neptun", "Neptune"), 3.88],
      ["Jupiter", 11.21],
    ];
    this.charts.radius.setOption(
      {
        grid: { left: 40, right: 8, top: 14, bottom: 24 },
        xAxis: axis({
          type: "category",
          data: middle.map((v) => `${fmt1.format(v)} × ${EARTH}`),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => ticks.has(k),
            formatter: (_: string, k: number) => ticks.get(k) ?? "",
          },
        }),
        yAxis: countAxis(),
        tooltip: axisTip(
          (ps) =>
            `<b>${tr("omkring", "about")} ${ps[0].axisValue}</b><br>${nf.format(ps[0].value)} ${PLANETS}`,
        ),
        series: [
          {
            type: "bar",
            data: radii,
            barCategoryGap: "6%",
            itemStyle: { color: "#22d3ee" },
            markLine: {
              silent: true,
              symbol: "none",
              lineStyle: { color: "rgba(226,236,247,0.45)", type: "dashed" },
              label: {
                show: true,
                position: "end",
                formatter: (p: any) => p.name,
                color: "#e2ecf7",
                fontSize: 9.5,
                fontFamily: MONO,
              },
              data: references.map(([name, v]) => ({ name, xAxis: binIn(RADIUS_EDGES, v) })),
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }
}

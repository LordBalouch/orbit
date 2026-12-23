/* ORBIT level 4: the linked charts (see shared/linked-charts.ts), four for the nearby galaxies
   and four for the large-scale map. */

import { axis, MONO, nf, TEXT } from "../shared/chart-style.ts";
import { LOCALE, tr } from "../shared/language.ts";
import {
  type Group,
  LinkedCharts,
  type OnFilter,
  type Pass,
  type Range,
  binIn,
  binRange,
  emptyCounts,
  logBins,
} from "../shared/linked-charts.ts";
import type { NearbyGalaxy } from "./data.ts";
import { FIT_FROM, FIT_TO } from "./hubble-law.ts";

export type { Group };

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const MLY_PER_MPC = 3.261563777;
const GALAXIES = tr("galakser", "galaxies");

// Nearby: distance in million light years, diameter in thousand light years.
const NEAR_EDGES = Array.from({ length: 44 }, (_, k) => k * 2);
const SIZE_EDGES = logBins(0.1, 400, 40);
// Far: light travel time in million years, absolute brightness (K band).
const TIME_EDGES = Array.from({ length: 49 }, (_, k) => k * 50);
const LUMINOSITY_EDGES = Array.from({ length: 41 }, (_, k) => -27 + k * 0.25);

/** The filters: what the scene filters on, and the chart each is brushed in. */
export type FilterKey =
  | "hubble"
  | "nearDistance"
  | "nearType"
  | "size"
  | "sky"
  | "surveyTime"
  | "surveyType"
  | "luminosity";
const BRUSH: Partial<Record<FilterKey, string>> = {
  hubble: "hubble",
  nearDistance: "near-distance",
  size: "size",
  sky: "sky",
  surveyTime: "survey-time",
  luminosity: "luminosity",
};

/** A rectangle on the Hubble diagram (distance Mly, velocity km/s) or the sky (l, b degrees). */
export interface Rectangle {
  x: Range;
  y: Range;
}

/** The large-scale map, per galaxy: galactic longitude and latitude (degrees), light travel
    time (Myr), absolute K magnitude (or NaN), and type. */
interface SurveyForCharts {
  n: number;
  lon: Float32Array;
  lat: Float32Array;
  lookback: number[];
  magnitude: Float32Array;
  group: number[];
}

/** A brushed rectangle, or null. */
const rectangle = (r: unknown): Rectangle | null => {
  const [x, y] = (r as [Range, Range] | null) ?? [];
  return x && y ? { x, y } : null;
};

/** The dashed line in the Hubble diagram, at h km/s per Mpc, with the band used for the fit. */
const hubbleLine = (h: number) => ({
  id: "hubble-line",
  name: "Hubble",
  type: "line",
  data: [
    [0, 0],
    [90, (90 / MLY_PER_MPC) * h],
  ],
  symbol: "none",
  lineStyle: { color: "rgba(226,236,247,0.55)", type: "dashed", width: 1 },
  markArea: {
    silent: true,
    itemStyle: { color: "rgba(148,180,220,0.07)" },
    data: [[{ xAxis: FIT_FROM * MLY_PER_MPC }, { xAxis: FIT_TO * MLY_PER_MPC }]],
  },
});

export class GalaxyCharts extends LinkedCharts {
  /** The slope of the dashed line, km/s per Mpc. */
  private hubble = 70;

  /** Move the dashed line («Mål Hubbles lov selv»). */
  setHubble(h: number): void {
    this.hubble = h;
    this.charts.hubble.setOption({ series: [hubbleLine(h)] });
  }

  constructor(root: HTMLElement, onFilter: OnFilter) {
    super(root, [
      "hubble",
      "near-distance",
      "near-types",
      "size",
      "sky",
      "survey-time",
      "survey-types",
      "luminosity",
    ]);
    this.brush("near-distance", "lineX", (r) =>
      onFilter("nearDistance", binRange(NEAR_EDGES, r as Range | null)),
    );
    this.brush("size", "lineX", (r) => onFilter("size", binRange(SIZE_EDGES, r as Range | null)));
    this.brush("survey-time", "lineX", (r) =>
      onFilter("surveyTime", binRange(TIME_EDGES, r as Range | null)),
    );
    this.brush("luminosity", "lineX", (r) =>
      onFilter("luminosity", binRange(LUMINOSITY_EDGES, r as Range | null)),
    );
    this.brush("hubble", "rect", (r) => onFilter("hubble", rectangle(r)));
    this.brush("sky", "rect", (r) => onFilter("sky", rectangle(r)));
    this.charts["near-types"].on("click", (e: any) => onFilter("nearType", e.data?.k ?? null));
    this.charts["survey-types"].on("click", (e: any) => onFilter("surveyType", e.data?.k ?? null));
  }

  /** Clear the brush of a filter. */
  clearFilter(key: FilterKey): void {
    const id = BRUSH[key];
    if (id) this.clearBrush(id);
  }

  /** The nearby galaxies. Returns how many have a measured size. */
  updateNearby(
    nearby: readonly NearbyGalaxy[],
    pass: Pass,
    groups: readonly Group[],
    chosen: number | null,
  ): { known: number } {
    // Hubble diagram: velocity against the measured distance.
    const points: [number, number][][] = groups.map(() => []);
    const out: [number, number][] = [];
    nearby.forEach((g, i) => {
      if (g.velocity === null) return;
      const p: [number, number] = [g.distance * MLY_PER_MPC, g.velocity];
      if (pass(i, "hubble")) points[g.group].push(p);
      else out.push(p);
    });
    this.charts.hubble.setOption(
      {
        grid: { left: 46, right: 10, top: 10, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: 0,
          max: 90,
          name: tr("avstand, millioner lysår", "distance, million light years"),
          nameLocation: "middle",
          nameGap: 18,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis({ type: "value", min: -400, max: 2000, interval: 400 }),
        tooltip: {
          trigger: "item",
          formatter: (p: any) =>
            p.seriesName === "Hubble"
              ? `${tr("Hubbles lov", "Hubble&#39;s law")}: ${fmt1.format(this.hubble)} ${tr("km/s per megaparsec", "km/s per megaparsec")}`
              : `${fmt1.format(p.value[0])} ${tr("mill. lysår", "million light years")}, ${nf.format(p.value[1])} km/s`,
        },
        series: [
          {
            name: "outside",
            type: "scatter",
            data: out,
            symbolSize: 3.5,
            itemStyle: { color: "rgba(120,140,170,0.25)" },
            silent: true,
          },
          ...groups.map((g, k) => ({
            name: g.name,
            type: "scatter",
            data: points[k],
            symbolSize: 4,
            itemStyle: { color: g.color, opacity: 0.85 },
          })),
          hubbleLine(this.hubble),
        ],
      },
      { replaceMerge: ["series"] },
    );

    const distances = emptyCounts(NEAR_EDGES);
    nearby.forEach((g, i) => {
      if (pass(i, "nearDistance")) distances[binIn(NEAR_EDGES, g.distance * MLY_PER_MPC)]++;
    });
    this.histogram(
      this.charts["near-distance"],
      NEAR_EDGES,
      distances,
      tr("mill. lysår", "million light years"),
      new Map([0, 10, 20, 30, 40, 50, 60, 70, 80].map((v) => [v / 2, String(v)])),
      GALAXIES,
    );

    const count = groups.map(() => 0);
    nearby.forEach((g, i) => {
      if (pass(i, "nearType")) count[g.group]++;
    });
    this.bars(this.charts["near-types"], groups, count, chosen, 150, GALAXIES);

    const sizes = emptyCounts(SIZE_EDGES);
    let known = 0;
    nearby.forEach((g, i) => {
      if (g.diameter === null || !pass(i, "size")) return;
      sizes[binIn(SIZE_EDGES, g.diameter * MLY_PER_MPC)]++;
      known++;
    });
    this.histogram(
      this.charts.size,
      SIZE_EDGES,
      sizes,
      tr("tusen lysår", "thousand light years"),
      new Map([0.1, 1, 10, 100].map((v) => [binIn(SIZE_EDGES, v * 1.0001), fmt1.format(v)])),
      GALAXIES,
    );
    return { known };
  }

  /** The large-scale map. */
  updateSurvey(
    survey: SurveyForCharts,
    pass: Pass,
    groups: readonly Group[],
    chosen: number | null,
  ): void {
    const { n } = survey;
    const points: [number, number][][] = groups.map(() => []);
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const p: [number, number] = [survey.lon[i], survey.lat[i]];
      if (pass(i, "sky")) points[survey.group[i]].push(p);
      else out.push(p);
    }
    const degrees = { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: "{value}°" };
    this.charts.sky.setOption(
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
            name: "outside",
            type: "scatter",
            data: out,
            symbolSize: 1.6,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: "rgba(120,140,170,0.22)" },
            silent: true,
          },
          ...groups.map((g, k) => ({
            name: g.name,
            type: "scatter",
            data: points[k],
            symbolSize: 1.6,
            large: true,
            largeThreshold: 500,
            itemStyle: { color: g.color, opacity: 0.75 },
          })),
        ],
      },
      { replaceMerge: ["series"] },
    );

    const times = emptyCounts(TIME_EDGES);
    for (let i = 0; i < n; i++) {
      if (pass(i, "surveyTime")) times[binIn(TIME_EDGES, survey.lookback[i])]++;
    }
    this.histogram(
      this.charts["survey-time"],
      TIME_EDGES,
      times,
      tr("mill. år", "million years"),
      new Map([0, 500, 1000, 1500, 2000].map((v) => [v / 50, nf.format(v)])),
      GALAXIES,
    );

    const count = groups.map(() => 0);
    for (let i = 0; i < n; i++) if (pass(i, "surveyType")) count[survey.group[i]]++;
    this.bars(this.charts["survey-types"], groups, count, chosen, 150, GALAXIES);

    const luminosity = emptyCounts(LUMINOSITY_EDGES);
    for (let i = 0; i < n; i++) {
      const m = survey.magnitude[i];
      if (!Number.isNaN(m) && pass(i, "luminosity")) luminosity[binIn(LUMINOSITY_EDGES, m)]++;
    }
    this.histogram(
      this.charts.luminosity,
      LUMINOSITY_EDGES,
      luminosity,
      "",
      new Map([-27, -25, -23, -21, -19, -17].map((v) => [(v + 27) * 4, String(v)])),
      GALAXIES,
      "#f59e0b",
    );
  }
}

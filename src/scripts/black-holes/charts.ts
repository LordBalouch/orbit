/* ORBIT, black holes: the charts. Three for the stars round Sagittarius A*, four for the
   mergers. Clicking a point or a bar locks that star or merger in the scene. */

import * as echarts from "../shared/echarts";
import { axis, base, MONO, nf, TEXT } from "../shared/chart-style.ts";
import { EN, LOCALE, tr } from "../shared/language.ts";
import type { MergerColumns, SStar } from "./data.ts";
import { lookbackMyr, nextPericentre, sStar } from "./physics.ts";

type MergerKind = MergerColumns["kind"][number];
export type ChartPick = { kind: "star"; k: number } | { kind: "merger"; k: number };
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
export const KIND_COLORS: Record<MergerKind, string> = {
  BBH: "#fb923c",
  NSBH: "#a78bfa",
  BNS: "#22d3ee",
};
export const KIND_NAMES: Record<MergerKind, string> = EN
  ? { BBH: "Two black holes", NSBH: "Black hole and neutron star", BNS: "Two neutron stars" }
  : { BBH: "To svarte hull", NSBH: "Svart hull og nøytronstjerne", BNS: "To nøytronstjerner" };
const CLICK = tr("Klikk for å låse", "Click to lock");
const SOLM = tr("solmasser", "solar masses");
export const STAR_COLORS: Record<SStar["kind"], string> = {
  early: "#a5c8ff",
  late: "#ffb46b",
  "": "#cbd5e1",
};
const KINDS: MergerKind[] = ["BBH", "NSBH", "BNS"];
const PLUTO_AU = 39.5;
const logAxis = (name: string, extra: Record<string, unknown> = {}) =>
  axis({
    type: "log",
    name,
    nameLocation: "middle",
    nameGap: 20,
    nameTextStyle: { color: TEXT, fontSize: 10 },
    axisLabel: {
      color: TEXT,
      fontSize: 10,
      fontFamily: MONO,
      formatter: (v: number) => nfs.format(v),
    },
    ...extra,
  });

export class HoleCharts {
  private readonly c: Record<string, echarts.ECharts>;

  constructor(root: HTMLElement, onPick: (pick: ChartPick) => void) {
    const make = (id: string) =>
      echarts.init(root.querySelector(id) as HTMLElement, null, { renderer: "canvas" });
    this.c = Object.fromEntries(
      ["track", "orbits", "speed", "masses", "years", "travel", "energy"].map((k) => [
        k,
        make(`#c-${k}`),
      ]),
    );
    for (const c of Object.values(this.c)) c.setOption(base());
    for (const k of ["orbits", "speed"]) {
      this.c[k].on("click", (e: any) => {
        if (e.data?.k !== undefined) onPick({ kind: "star", k: e.data.k });
      });
    }
    for (const k of ["masses", "energy"]) {
      this.c[k].on("click", (e: any) => {
        if (e.data?.k !== undefined) onPick({ kind: "merger", k: e.data.k });
      });
    }
    window.addEventListener("resize", () => this.resize());
  }

  resize(): void {
    for (const c of Object.values(this.c)) c.resize();
  }

  /** The stars round Sagittarius A*; chosen: the star shown in the distance chart (index). */
  updateStars(stars: readonly SStar[], chosen: number, year: number): void {
    const sel = chosen;
    const s = stars[sel];
    // Distance from the black hole over 50 years round now.
    const y0 = Math.floor(year / 5) * 5 - 25;
    const pts: [number, number][] = [];
    const p = [0, 0, 0];
    for (let k = 0; k <= 1000; k++) {
      const y = y0 + (k / 1000) * 50;
      pts.push([y, Math.hypot(...sStar(s, y, p))]);
    }
    const peris: number[] = [];
    for (let t = nextPericentre(s, y0); t < y0 + 50; t += s.period) peris.push(t);
    this.c.track.setOption(
      {
        grid: { left: 52, right: 12, top: 20, bottom: 26 },
        xAxis: axis({
          type: "value",
          min: y0,
          max: y0 + 50,
          interval: 10,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => String(v),
          },
        }),
        yAxis: axis({
          type: "value",
          min: 0,
          splitNumber: 3,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            formatter: (v: number) => nf.format(v),
          },
        }),
        tooltip: {
          trigger: "axis",
          formatter: (ps: any[]) =>
            `${Math.floor(ps[0].value[0])}: ${nf.format(Math.round(ps[0].value[1]))} AU`,
        },
        series: [
          {
            type: "line",
            data: pts,
            symbol: "none",
            lineStyle: { color: STAR_COLORS[s.kind], width: 2 },
            areaStyle: { color: "rgba(165,200,255,0.06)" },
            markLine: {
              symbol: "none",
              silent: true,
              label: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (m: any) => m.name },
              data: [
                {
                  xAxis: year,
                  name: tr("nå", "now"),
                  lineStyle: { color: "#22d3ee", type: "solid", width: 1 },
                },
                ...peris.map((t) => ({
                  xAxis: t,
                  name: String(Math.floor(t)),
                  lineStyle: { color: "rgba(251,146,60,0.55)", type: "dashed", width: 1 },
                })),
              ],
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );

    // Period against closest approach, both on log scales; Pluto's distance for scale.
    const groups: Record<string, unknown[]> = {};
    stars.forEach((x, k) => {
      groups[x.kind] ??= [];
      groups[x.kind].push({
        value: [x.period, x.pericentre],
        k,
        name: x.name,
        symbolSize: k === sel ? 11 : 6,
        itemStyle: {
          color: STAR_COLORS[x.kind],
          borderColor: k === sel ? "#fff" : "transparent",
          borderWidth: 1.5,
        },
      });
    });
    this.c.orbits.setOption(
      {
        grid: { left: 52, right: 12, top: 12, bottom: 34 },
        xAxis: logAxis(tr("omløpstid, år", "period, years"), {
          min: 5,
          max: 2000,
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            showMaxLabel: false,
            formatter: (v: number) => nfs.format(v),
          },
        }),
        yAxis: logAxis("", { min: 50, max: 50000 }),
        tooltip: {
          trigger: "item",
          formatter: (q: any) =>
            q.data?.name
              ? tr(
                  `<b>${q.data.name}</b><br>rundt på ${nfs.format(q.value[0])} år<br>nærmest ${nf.format(Math.round(q.value[1]))} AU`,
                  `<b>${q.data.name}</b><br>round in ${nfs.format(q.value[0])} years<br>closest ${nf.format(Math.round(q.value[1]))} AU`,
                ) + `<br><span style="opacity:.7">${CLICK}</span>`
              : "",
        },
        series: [
          ...Object.entries(groups).map(([t, data]) => ({
            type: "scatter",
            data,
            cursor: "pointer",
            name: t,
          })),
          {
            type: "line",
            silent: true,
            data: [
              [5, PLUTO_AU * 10],
              [2000, PLUTO_AU * 10],
            ],
            symbol: "none",
            lineStyle: { color: "rgba(226,236,247,0.35)", type: "dashed", width: 1 },
            endLabel: {
              show: true,
              formatter: "10 × Pluto",
              color: TEXT,
              fontSize: 9,
              fontFamily: MONO,
              offset: [-62, -8],
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );

    // The fastest: top speed at the closest point, in per cent of light speed.
    const order = stars
      .map((_, k) => k)
      .sort((a, b) => stars[b].topSpeed - stars[a].topSpeed)
      .slice(0, 10)
      .reverse();
    this.c.speed.setOption(
      {
        grid: { left: 44, right: 58, top: 4, bottom: 4 },
        xAxis: { type: "value", show: false, max: (v: { max: number }) => v.max * 1.05 },
        yAxis: {
          type: "category",
          data: order.map((k) => stars[k].name),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: TEXT, fontSize: 11, fontFamily: MONO, interval: 0 },
        },
        tooltip: {
          trigger: "item",
          formatter: (q: any) =>
            `<b>${stars[q.data.k].name}</b>: ${nf.format(Math.round(stars[q.data.k].topSpeed))} km/s ${tr("nærmest hullet", "closest to the hole")}<br><span style="opacity:.7">${CLICK}</span>`,
        },
        series: [
          {
            type: "bar",
            barWidth: "62%",
            barMaxWidth: 14,
            cursor: "pointer",
            data: order.map((k) => ({
              value: (stars[k].topSpeed / 299792.458) * 100,
              k,
              itemStyle: {
                color: STAR_COLORS[stars[k].kind],
                opacity: k === sel ? 1 : 0.7,
                borderRadius: [0, 3, 3, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: "#cfe3f5",
              fontSize: 10,
              fontFamily: MONO,
              formatter: (q: any) => `${nf1.format(q.value)} %`,
            },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );
  }

  /** The mergers; chosen: the merger shown (index or -1). */
  updateMergers(E: MergerColumns, chosen: number): void {
    const sel = chosen;
    const n = E.name.length;
    const types = KINDS;
    const pt = (k: number, value: [number, number]) => ({
      value,
      k,
      name: E.name[k],
      symbolSize: k === sel ? 12 : 5.5,
      itemStyle: {
        color: KIND_COLORS[E.kind[k]],
        opacity: k === sel ? 1 : 0.75,
        borderColor: k === sel ? "#fff" : "transparent",
        borderWidth: 1.5,
      },
    });
    const tip = (q: any) =>
      q.data?.name
        ? `<b>${q.data.name}</b><br>${nfs.format(E.mass1[q.data.k])} + ${nfs.format(E.mass2[q.data.k])} ${SOLM}<br><span style="opacity:.7">${CLICK}</span>`
        : "";
    this.c.masses.setOption(
      {
        grid: { left: 46, right: 12, top: 10, bottom: 34 },
        xAxis: logAxis(tr("den tyngste, solmasser", "the heavier, solar masses"), {
          min: 1,
          max: 200,
        }),
        yAxis: logAxis("", { min: 1, max: 200 }),
        tooltip: { trigger: "item", formatter: tip },
        series: types.map((t) => ({
          type: "scatter",
          name: t,
          cursor: "pointer",
          data: [...Array(n).keys()]
            .filter((k) => E.kind[k] === t)
            .map((k) => pt(k, [E.mass1[k], E.mass2[k]])),
        })),
      },
      { replaceMerge: ["series"] },
    );

    const years = [...new Set(E.date.map((d) => Number(d.slice(0, 4))))].sort((a, b) => a - b);
    this.c.years.setOption(
      {
        grid: { left: 34, right: 8, top: 10, bottom: 22 },
        xAxis: axis({
          type: "category",
          data: years.map(String),
          axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO },
        }),
        yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3 }),
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(251,146,60,0.06)" } },
          formatter: (ps: any[]) =>
            `<b>${ps[0].axisValue}</b><br>${ps
              .filter((p) => p.value)
              .map((p) => `${KIND_NAMES[p.seriesName as MergerKind]}: ${p.value}`)
              .join("<br>")}`,
        },
        series: types.map((t) => ({
          type: "bar",
          name: t,
          stack: "all",
          barCategoryGap: "20%",
          data: years.map(
            (y) => E.date.filter((d, k) => E.kind[k] === t && Number(d.slice(0, 4)) === y).length,
          ),
          itemStyle: { color: KIND_COLORS[t] },
        })),
      },
      { replaceMerge: ["series"] },
    );

    // How long the waves travelled, from the redshift (billions of years).
    const edges = Array.from({ length: 21 }, (_, k) => k * 0.5);
    const counts = Array.from({ length: 20 }, () => 0);
    for (let k = 0; k < n; k++) {
      const z = E.redshift[k];
      if (z !== null) counts[Math.min(19, Math.floor(lookbackMyr(z) / 500))]++;
    }
    this.c.travel.setOption(
      {
        grid: { left: 34, right: 8, top: 10, bottom: 22 },
        xAxis: axis({
          type: "category",
          data: edges.slice(0, -1).map((e, k) => `${nf1.format(e)}–${nf1.format(edges[k + 1])}`),
          axisLabel: {
            color: TEXT,
            fontSize: 10,
            fontFamily: MONO,
            interval: (k: number) => k % 4 === 0,
            formatter: (v: string) => v.split("–")[0],
          },
        }),
        yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3 }),
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(251,146,60,0.06)" } },
          formatter: (ps: any[]) =>
            `${ps[0].axisValue} ${tr("milliarder år", "billion years")}: ${ps[0].value}`,
        },
        series: [
          {
            type: "bar",
            data: counts,
            barCategoryGap: "8%",
            itemStyle: { color: "#fb923c", borderRadius: [2, 2, 0, 0] },
          },
        ],
      },
      { replaceMerge: ["series"] },
    );

    // Mass in, and mass that became waves.
    this.c.energy.setOption(
      {
        grid: { left: 40, right: 12, top: 10, bottom: 34 },
        xAxis: axis({
          type: "value",
          min: 0,
          name: tr("samlet masse før, solmasser", "total mass before, solar masses"),
          nameLocation: "middle",
          nameGap: 20,
          nameTextStyle: { color: TEXT, fontSize: 10 },
        }),
        yAxis: axis({ type: "value", min: 0 }),
        tooltip: {
          trigger: "item",
          formatter: (q: any) =>
            q.data?.name
              ? `<b>${q.data.name}</b><br>${nf1.format(q.value[1])} ${tr("solmasser ble til bølger", "solar masses became waves")}<br><span style="opacity:.7">${CLICK}</span>`
              : "",
        },
        series: types.map((t) => ({
          type: "scatter",
          name: t,
          cursor: "pointer",
          data: [...Array(n).keys()].flatMap((k) => {
            const final = E.finalMass[k];
            const total = E.mass1[k] + E.mass2[k];
            return E.kind[k] === t && t === "BBH" && final && total > final
              ? [pt(k, [total, total - final])]
              : [];
          }),
        })),
      },
      { replaceMerge: ["series"] },
    );
  }
}

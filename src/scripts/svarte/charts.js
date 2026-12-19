/* ORBIT, black holes: the charts. Three for the stars round Sagittarius A*, four for the
   mergers. Clicking a point or a bar locks that star or merger in the scene. */

import { axis, base, MONO, nf, TEXT } from "../charts.js";
import { lookbackMyr, nextPericentre, orbitSpeed, sStar } from "./fysikk.js";
import { tr, EN, LOCALE } from "../shared/language.ts";

import * as echarts from "echarts";
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
export const TYPE_COLORS = { BBH: "#fb923c", NSBH: "#a78bfa", BNS: "#22d3ee" };
export const TYPE_NAMES = EN ? { BBH: "Two black holes", NSBH: "Black hole and neutron star", BNS: "Two neutron stars" }
  : { BBH: "To svarte hull", NSBH: "Svart hull og nøytronstjerne", BNS: "To nøytronstjerner" };
const CLICK = tr("Klikk for å låse", "Click to lock");
const SOLM = tr("solmasser", "solar masses");
export const STAR_COLORS = { tidlig: "#a5c8ff", sen: "#ffb46b", "": "#cbd5e1" };
const PLUTO_AU = 39.5;
const logAxis = (name, extra = {}) => axis({ type: "log", name, nameLocation: "middle", nameGap: 20, nameTextStyle: { color: TEXT, fontSize: 10 },
  axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => nfs.format(v) }, ...extra });

export class HoleCharts {
  constructor(el, onPick) {
    const make = (id) => echarts.init(el.querySelector(id), null, { renderer: "canvas" });
    this.c = Object.fromEntries(["track", "orbits", "speed", "masses", "years", "travel", "energy"].map((k) => [k, make(`#c-${k}`)]));
    for (const c of Object.values(this.c)) c.setOption(base());
    for (const k of ["orbits", "speed"]) this.c[k].on("click", (e) => e.data?.k != null && onPick({ kind: "star", k: e.data.k }));
    for (const k of ["masses", "energy"]) this.c[k].on("click", (e) => e.data?.k != null && onPick({ kind: "event", k: e.data.k }));
    window.addEventListener("resize", () => this.resize());
  }
  resize() {
    for (const c of Object.values(this.c)) c.resize();
  }

  /* The stars. stars: the list from sentrum.json; mass: the black hole's; sel: the star shown in
     the distance chart (index); year: now. */
  updateStars({ stars, mass, sel, year }) {
    const s = stars[sel];
    // Distance from the black hole over 50 years round now.
    const y0 = Math.floor(year / 5) * 5 - 25, pts = [], p = [0, 0, 0];
    for (let k = 0; k <= 1000; k++) {
      const y = y0 + (k / 1000) * 50;
      pts.push([y, Math.hypot(...sStar(s, y, p))]);
    }
    const peris = [];
    for (let t = nextPericentre(s, y0); t < y0 + 50; t += s.P) peris.push(t);
    this.c.track.setOption({
      grid: { left: 52, right: 12, top: 20, bottom: 26 },
      xAxis: axis({ type: "value", min: y0, max: y0 + 50, interval: 10, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => String(v) } }),
      yAxis: axis({ type: "value", min: 0, splitNumber: 3, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (v) => nf.format(v) } }),
      tooltip: { trigger: "axis", formatter: (ps) => `${Math.floor(ps[0].value[0])}: ${nf.format(Math.round(ps[0].value[1]))} AU` },
      series: [
        { type: "line", data: pts, symbol: "none", lineStyle: { color: STAR_COLORS[s.type], width: 2 }, areaStyle: { color: "rgba(165,200,255,0.06)" },
          markLine: { symbol: "none", silent: true, label: { color: TEXT, fontSize: 10, fontFamily: MONO, formatter: (m) => m.name },
            data: [{ xAxis: year, name: tr("nå", "now"), lineStyle: { color: "#22d3ee", type: "solid", width: 1 } },
              ...peris.map((t) => ({ xAxis: t, name: String(Math.floor(t)), lineStyle: { color: "rgba(251,146,60,0.55)", type: "dashed", width: 1 } }))] } },
      ],
    }, { replaceMerge: ["series"] });

    // Period against closest approach, both on log scales; Pluto's distance for scale.
    const groups = {};
    stars.forEach((x, k) => (groups[x.type] ||= []).push({ value: [x.P, x.rp], k, name: x.navn,
      symbolSize: k === sel ? 11 : 6, itemStyle: { color: STAR_COLORS[x.type], borderColor: k === sel ? "#fff" : "transparent", borderWidth: 1.5 } }));
    this.c.orbits.setOption({
      grid: { left: 52, right: 12, top: 12, bottom: 34 },
      xAxis: logAxis(tr("omløpstid, år", "period, years"), { min: 5, max: 2000, axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, showMaxLabel: false, formatter: (v) => nfs.format(v) } }),
      yAxis: logAxis("", { min: 50, max: 50000 }),
      tooltip: { trigger: "item", formatter: (q) => q.data?.name ? tr(`<b>${q.data.name}</b><br>rundt på ${nfs.format(q.value[0])} år<br>nærmest ${nf.format(Math.round(q.value[1]))} AU`, `<b>${q.data.name}</b><br>round in ${nfs.format(q.value[0])} years<br>closest ${nf.format(Math.round(q.value[1]))} AU`) + `<br><span style="opacity:.7">${CLICK}</span>` : "" },
      series: [
        ...Object.entries(groups).map(([t, data]) => ({ type: "scatter", data, cursor: "pointer", name: t })),
        { type: "line", silent: true, data: [[5, PLUTO_AU * 10], [2000, PLUTO_AU * 10]], symbol: "none", lineStyle: { color: "rgba(226,236,247,0.35)", type: "dashed", width: 1 },
          endLabel: { show: true, formatter: "10 × Pluto", color: TEXT, fontSize: 9, fontFamily: MONO, offset: [-62, -8] } },
      ],
    }, { replaceMerge: ["series"] });

    // The fastest: top speed at the closest point, in per cent of light speed.
    const order = stars.map((x, k) => k).sort((a, b) => stars[b].vmax - stars[a].vmax).slice(0, 10).reverse();
    this.c.speed.setOption({
      grid: { left: 44, right: 58, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false, max: (v) => v.max * 1.05 },
      yAxis: { type: "category", data: order.map((k) => stars[k].navn), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: TEXT, fontSize: 11, fontFamily: MONO, interval: 0 } },
      tooltip: { trigger: "item", formatter: (q) => `<b>${stars[q.data.k].navn}</b>: ${nf.format(Math.round(stars[q.data.k].vmax))} km/s ${tr("nærmest hullet", "closest to the hole")}<br><span style="opacity:.7">${CLICK}</span>` },
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 14, cursor: "pointer",
        data: order.map((k) => ({ value: (stars[k].vmax / 299792.458) * 100, k, itemStyle: { color: STAR_COLORS[stars[k].type], opacity: k === sel ? 1 : 0.7, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: "#cfe3f5", fontSize: 10, fontFamily: MONO, formatter: (q) => `${nf1.format(q.value)} %` } }],
    }, { replaceMerge: ["series"] });
    return { speedNow: orbitSpeed(mass, s.a, Math.hypot(...sStar(s, year, p))) };
  }

  /* The mergers. E: columns from kollisjoner.json; sel: the merger locked (index or -1). */
  updateEvents({ E, sel }) {
    const n = E.navn.length, types = ["BBH", "NSBH", "BNS"];
    const pt = (k, value) => ({ value, k, name: E.navn[k], symbolSize: k === sel ? 12 : 5.5,
      itemStyle: { color: TYPE_COLORS[E.type[k]], opacity: k === sel ? 1 : 0.75, borderColor: k === sel ? "#fff" : "transparent", borderWidth: 1.5 } });
    const tip = (q) => q.data?.name ? `<b>${q.data.name}</b><br>${nfs.format(E.m1[q.data.k])} + ${nfs.format(E.m2[q.data.k])} ${SOLM}<br><span style="opacity:.7">${CLICK}</span>` : "";
    this.c.masses.setOption({
      grid: { left: 46, right: 12, top: 10, bottom: 34 },
      xAxis: logAxis(tr("den tyngste, solmasser", "the heavier, solar masses"), { min: 1, max: 200 }),
      yAxis: logAxis("", { min: 1, max: 200 }),
      tooltip: { trigger: "item", formatter: tip },
      series: types.map((t) => ({ type: "scatter", name: t, cursor: "pointer", data: [...Array(n).keys()].filter((k) => E.type[k] === t).map((k) => pt(k, [E.m1[k], E.m2[k]])) })),
    }, { replaceMerge: ["series"] });

    const years = [...new Set(E.dato.map((d) => Number(d.slice(0, 4))))].sort();
    this.c.years.setOption({
      grid: { left: 34, right: 8, top: 10, bottom: 22 },
      xAxis: axis({ type: "category", data: years.map(String), axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO } }),
      yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3 }),
      tooltip: { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(251,146,60,0.06)" } },
        formatter: (ps) => `<b>${ps[0].axisValue}</b><br>${ps.filter((p) => p.value).map((p) => `${TYPE_NAMES[p.seriesName]}: ${p.value}`).join("<br>")}` },
      series: types.map((t) => ({ type: "bar", name: t, stack: "all", barCategoryGap: "20%",
        data: years.map((y) => E.dato.filter((d, k) => E.type[k] === t && Number(d.slice(0, 4)) === y).length), itemStyle: { color: TYPE_COLORS[t] } })),
    }, { replaceMerge: ["series"] });

    // How long the waves travelled, from the redshift (billions of years).
    const edges = Array.from({ length: 21 }, (_, k) => k * 0.5), counts = new Array(20).fill(0);
    for (let k = 0; k < n; k++) if (E.z[k] != null) counts[Math.min(19, Math.floor(lookbackMyr(E.z[k]) / 500))]++;
    this.c.travel.setOption({
      grid: { left: 34, right: 8, top: 10, bottom: 22 },
      xAxis: axis({ type: "category", data: edges.slice(0, -1).map((e, k) => `${nf1.format(e)}–${nf1.format(edges[k + 1])}`),
        axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO, interval: (k) => k % 4 === 0, formatter: (v) => v.split("–")[0] } }),
      yAxis: axis({ type: "value", minInterval: 1, splitNumber: 3 }),
      tooltip: { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: "rgba(251,146,60,0.06)" } }, formatter: (ps) => `${ps[0].axisValue} ${tr("milliarder år", "billion years")}: ${ps[0].value}` },
      series: [{ type: "bar", data: counts, barCategoryGap: "8%", itemStyle: { color: "#fb923c", borderRadius: [2, 2, 0, 0] } }],
    }, { replaceMerge: ["series"] });

    // Mass in, and mass that became waves.
    this.c.energy.setOption({
      grid: { left: 40, right: 12, top: 10, bottom: 34 },
      xAxis: axis({ type: "value", min: 0, name: tr("samlet masse før, solmasser", "total mass before, solar masses"), nameLocation: "middle", nameGap: 20, nameTextStyle: { color: TEXT, fontSize: 10 } }),
      yAxis: axis({ type: "value", min: 0 }),
      tooltip: { trigger: "item", formatter: (q) => q.data?.name ? `<b>${q.data.name}</b><br>${nf1.format(q.value[1])} ${tr("solmasser ble til bølger", "solar masses became waves")}<br><span style="opacity:.7">${CLICK}</span>` : "" },
      series: types.map((t) => ({ type: "scatter", name: t, cursor: "pointer",
        data: [...Array(n).keys()].filter((k) => E.type[k] === t && t === "BBH" && E.mf[k] && E.m1[k] + E.m2[k] > E.mf[k]).map((k) => pt(k, [E.m1[k] + E.m2[k], E.m1[k] + E.m2[k] - E.mf[k]])) })),
    }, { replaceMerge: ["series"] });
  }
}

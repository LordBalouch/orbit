/* The climate: each year since 1880 coloured by how much warmer or colder it was than
   1951–1980, the warming stripes, the carbon dioxide and the Arctic sea ice. */

import { lonLat } from "../scene.ts";
import { lonLatAt } from "../places.ts";
import { ClimateLayer, CLIMATE_STOPS, type ClimateFile } from "../climate.ts";
import { ramp } from "../sea.ts";
import { load } from "../app.ts";
import { tr } from "../../shared/language.ts";
import { $, closest, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

const YEARS_PER_SECOND = 10;
const deg = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf1.format(Math.abs(v))} °C`;
const rgb = (c: number[]) => `rgb(${c.join(",")})`;
const scaleBar = `<div class="wx-scale"><i style="background:linear-gradient(90deg,${CLIMATE_STOPS.map((s) => s[1]).join(",")})"></i><span>−3 °C</span><span>+3 °C</span></div>`;

/** The mean of a yearly value over from–to, skipping the years without one. */
function mean(from: number, to: number, get: (year: number) => number | null) {
  let s = 0,
    n = 0;
  for (let y = from; y <= to; y++) {
    const v = get(y);
    if (v != null) {
      s += v;
      n++;
    }
  }
  return n ? s / n : null;
}

/** A small line chart of a series from `first`, with a dot at `year` (if inside it). */
function spark(values: number[], first: number, year: number, color: string) {
  const W = 300,
    H = 54,
    lo = Math.min(...values),
    hi = Math.max(...values);
  const x = (k: number) => (k / Math.max(1, values.length - 1)) * (W - 8) + 4,
    y = (v: number) => H - 6 - ((v - lo) / (hi - lo || 1)) * (H - 12);
  const pts = values.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const k = year - first;
  const dot =
    k >= 0 && k < values.length
      ? `<circle cx="${x(k).toFixed(1)}" cy="${y(values[k]).toFixed(1)}" r="3.5" fill="#fff"/>`
      : "";
  return `<svg class="clim-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>${dot}</svg>`;
}

export function createClimate(app: App) {
  const { scene, state, panel } = app;
  const layer = new ClimateLayer(scene);
  const st = { err: null as string | null, year: 0, playing: false, playFrom: 0 };
  let loading: Promise<void> | null = null;
  function loadData() {
    loading ??= Promise.all([
      load<ClimateFile>("climate"),
      fetch("data/earth/climate.bin").then((r) =>
        r.ok ? r.arrayBuffer() : Promise.reject(new Error(`climate.bin: ${r.status}`)),
      ),
    ]).then(([file, buf]) => {
      const data = new Int8Array(buf);
      if (data.length !== (file.last - file.first + 1) * file.rows * file.columns)
        throw new Error("climate.bin har feil lengde");
      layer.setData(file, data);
      const y = Number(hashGet("climyear"));
      st.year = y >= file.first && y <= file.last ? y : file.last;
    });
    loading.catch((err: Error) => {
      st.err = err.message;
      loading = null;
    });
    return loading;
  }

  function setYear(year: number) {
    const f = layer.file;
    if (!f) return;
    st.year = Math.max(f.first, Math.min(f.last, Math.round(year)));
    hashSet("climyear", st.year === f.last ? null : st.year);
    layer.paint(st.year);
    if (state.mode === "climate" && state.selected < 0) climatePanel();
  }

  function enter() {
    loadData().then(
      () => state.mode === "climate" && setYear(st.year),
      () => state.mode === "climate" && state.selected < 0 && climatePanel(),
    );
    scene.setMarker(state.observer.lon, state.observer.lat);
    // Europe, the Arctic and Africa: where the warming is strongest and weakest side by side.
    scene.flyTo(scene.earth.localToWorld(lonLat(20, 45)), 3.2);
  }

  function climatePanel() {
    panel.hidden = false;
    const f = layer.file;
    if (!f) {
      panel.innerHTML = `<div class="kicker">${tr("Klimaet", "The climate")}</div><h2>${st.err ? tr("Fikk ikke lastet klimadataene", "Could not load the climate data") : tr("Henter klimadataene …", "Fetching the climate data …")}</h2>`;
      return;
    }
    const y = st.year,
      g = f.global[y - f.first];
    const o = state.observer,
      you = o.name === tr("deg", "you"),
      who = you ? tr("der du er", "where you are") : esc(o.name),
      where = you ? who : `${tr("i", "in")} ${esc(o.name)}`;
    const here = layer.at(y, o.lon, o.lat);
    // The last ten years against 1880–1909, where you are and over the globe.
    const localNow = mean(f.last - 9, f.last, (yy) => layer.at(yy, o.lon, o.lat)),
      localThen = mean(1880, 1909, (yy) => layer.at(yy, o.lon, o.lat)),
      globalNow = mean(f.last - 9, f.last, (yy) => f.global[yy - f.first]),
      globalThen = mean(1880, 1909, (yy) => f.global[yy - f.first]);
    const co2 = y >= f.co2.first ? f.co2.ppm[y - f.co2.first] : null,
      ice = y >= f.ice.first ? f.ice.extent[y - f.ice.first] : null;
    const stripes = f.global
      .map(
        (v, k) =>
          `<i data-clim-year="${f.first + k}" style="background:${rgb(ramp(CLIMATE_STOPS, v * 2))}"${f.first + k === y ? ' class="on"' : ""} title="${f.first + k}: ${deg(v)}"></i>`,
      )
      .join("");
    panel.innerHTML = `<div class="tm"><div class="kicker">${tr("Klimaet · NASA GISTEMP", "The climate · NASA GISTEMP")}</div>
      <div class="tm-year">${y}</div>
      <div class="tm-sub">${tr("Hvor mye varmere eller kaldere året var enn 1951–1980", "How much warmer or colder the year was than 1951–1980")}</div>
      <input type="range" id="clim-year" min="${f.first}" max="${f.last}" step="1" value="${y}" aria-label="${tr("År", "Year")}">
      <div class="ticks"><span>${f.first}</span><span>1920</span><span>1960</span><span>2000</span><span>${f.last}</span></div>
      <div class="row">
        <button type="button" class="btn primary" data-clim="play" data-dock>${st.playing ? "❚❚ Pause" : tr(`▶ Spill av fra ${f.first}`, `▶ Play from ${f.first}`)}</button>
        <button type="button" class="btn" data-clim="last">${tr("Siste år", "Latest year")}</button>
      </div>
      <div class="kicker" style="margin-top:12px">${tr("Varmestripene", "The warming stripes")}</div>
      <div class="clim-stripes" role="group" aria-label="${tr("Ett år per stripe", "One year per stripe")}">${stripes}</div>
      <p class="muted small">${tr(`Én stripe per år for hele jorda, ${f.first}–${f.last}. Klikk en stripe for å se året.`, `One stripe a year for the whole Earth, ${f.first}–${f.last}. Click a stripe to see the year.`)}</p>
      <div class="live"><div><span>${tr("Hele jorda", "The whole Earth")}</span><b>${deg(g)}</b></div>
        <div><span>${who}</span><b>${here == null ? "–" : deg(here)}</b></div>
        ${co2 != null ? `<div><span>CO₂</span><b>${nf1.format(co2)} ppm</b></div>` : ""}
        ${ice != null ? `<div><span>${tr("Havis sept.", "Sea ice Sept.")}</span><b>${nf1.format(ice)} mill. km²</b></div>` : ""}</div>
      <p>${tr(
        `I ${y} var jorda som helhet ${nf1.format(Math.abs(g))} °C ${g >= 0 ? "varmere" : "kaldere"} enn snittet for 1951–1980.`,
        `In ${y} the Earth as a whole was ${nf1.format(Math.abs(g))} °C ${g >= 0 ? "warmer" : "colder"} than the 1951–1980 average.`,
      )}${
        localNow != null && localThen != null && globalNow != null && globalThen != null
          ? ` ${tr(
              `De siste ti årene (${f.last - 9}–${f.last}) har vært <b>${nf1.format(localNow - localThen)} °C</b> varmere enn 1880–1909 ${where}, mot ${nf1.format(globalNow - globalThen)} °C for hele jorda.`,
              `The last ten years (${f.last - 9}–${f.last}) have been <b>${nf1.format(localNow - localThen)} °C</b> warmer than 1880–1909 ${where}, against ${nf1.format(globalNow - globalThen)} °C for the whole Earth.`,
            )}`
          : ""
      }</p>
      <p>${tr(
        "Land blir varmere enn hav, og Arktis blir varmet opp tre–fire ganger så fort som resten av jorda: når isen og snøen smelter, blir mørkere hav og land liggende igjen og tar opp mer av sollyset.",
        "Land warms faster than sea, and the Arctic is warming three to four times as fast as the rest of the Earth: as the ice and snow melt, darker sea and land are left to soak up more of the sunlight.",
      )}</p>
      <div class="kicker" style="margin-top:12px">${tr("CO₂ i lufta", "CO₂ in the air")} · Mauna Loa · ${f.co2.first}–${f.co2.first + f.co2.ppm.length - 1}</div>
      ${spark(f.co2.ppm, f.co2.first, y, "#a3a3a3")}
      <p class="muted small">${tr(`Fra ${nf1.format(f.co2.ppm[0])} ppm i ${f.co2.first} til ${nf1.format(f.co2.ppm[f.co2.ppm.length - 1])} ppm. Før industrien var det rundt 280 ppm.`, `From ${nf1.format(f.co2.ppm[0])} ppm in ${f.co2.first} to ${nf1.format(f.co2.ppm[f.co2.ppm.length - 1])} ppm. Before industry it was about 280 ppm.`)}</p>
      <div class="kicker" style="margin-top:12px">${tr("Havisen i Arktis i september", "The Arctic sea ice in September")} · ${f.ice.first}–${f.ice.first + f.ice.extent.length - 1}</div>
      ${spark(f.ice.extent, f.ice.first, y, "#7dd3fc")}
      <p class="muted small">${tr(`Fra ${nf1.format(f.ice.extent[0])} millioner km² i ${f.ice.first} til ${nf1.format(f.ice.extent[f.ice.extent.length - 1])}; minst var ${nf1.format(Math.min(...f.ice.extent))} i ${f.ice.first + f.ice.extent.indexOf(Math.min(...f.ice.extent))}.`, `From ${nf1.format(f.ice.extent[0])} million km² in ${f.ice.first} to ${nf1.format(f.ice.extent[f.ice.extent.length - 1])}; the smallest was ${nf1.format(Math.min(...f.ice.extent))} in ${f.ice.first + f.ice.extent.indexOf(Math.min(...f.ice.extent))}.`)}</p>
      <p class="note">${tr(
        `Temperaturen er NASA GISTEMP v4 (land og hav, glattet over 1 200 km), her hvert fjerde breddegrad og lengdegrad, via NOAA PSL; uten farge der det ikke fantes målinger. CO₂ er årssnittet ved Mauna Loa (NOAA GML, Keeling-kurven), havisen fra NSIDC Sea Ice Index. Hele jorda er snittet av rutene vektet etter areal, ${nf.format(f.last - f.first + 1)} år.`,
        `The temperature is NASA GISTEMP v4 (land and sea, smoothed over 1,200 km), here every fourth degree of latitude and longitude, via NOAA PSL; no colour where there were no measurements. The CO₂ is the yearly mean at Mauna Loa (NOAA GML, the Keeling curve), the sea ice from the NSIDC Sea Ice Index. The whole Earth is the mean of the cells weighted by area, ${nf.format(f.last - f.first + 1)} years.`,
      )}</p></div>`;
  }

  $("#side").addEventListener("click", (e) => {
    if (state.mode !== "climate" || !layer.file) return;
    const s = closest(e, "[data-clim-year]");
    if (s) {
      st.playing = false;
      setYear(Number(s.dataset.climYear));
      return;
    }
    const b = closest(e, "[data-clim]");
    if (!b) return;
    if (b.dataset.clim === "play") {
      st.playing = !st.playing;
      if (st.playing && st.year >= layer.file.last) setYear(layer.file.first);
      st.playFrom = performance.now() - ((st.year - layer.file.first) / YEARS_PER_SECOND) * 1000;
      climatePanel();
    } else if (b.dataset.clim === "last") {
      st.playing = false;
      setYear(layer.file.last);
    }
  });
  $("#side").addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id !== "clim-year" || state.mode !== "climate") return;
    st.playing = false;
    const label = panel.querySelector(".tm-year");
    if (label) label.textContent = el.value;
    layer.paint(Number(el.value));
  });
  $("#side").addEventListener("change", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === "clim-year" && state.mode === "climate") setYear(Number(el.value));
  });

  // The anomaly under the pointer, or null.
  function tip(x: number, y: number): string | null {
    const ll = layer.file && lonLatAt(scene, x, y);
    const v = ll && layer.at(st.year, ll[0], ll[1]);
    if (!ll || v == null) return null;
    return `<b>${deg(v)}</b><span>${tr(`i ${st.year} mot 1951–1980`, `in ${st.year} against 1951–1980`)}</span>`;
  }

  return {
    enter,
    tip,
    panel: climatePanel,
    legend: () => scaleBar,
    setVisible(on: boolean) {
      layer.setVisible(on);
      if (on) return;
      st.playing = false;
      if (hashGet("climyear")) hashSet("climyear", null);
    },
    frame(now: number) {
      const f = layer.file;
      if (!st.playing || state.mode !== "climate" || !f) return;
      const y = Math.min(
        f.last,
        f.first + Math.floor(((now - st.playFrom) / 1000) * YEARS_PER_SECOND),
      );
      if (y === st.year) return;
      if (y >= f.last) st.playing = false;
      setYear(y);
    },
  };
}

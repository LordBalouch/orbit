/* The weather, the sea and space weather. */

import * as echarts from "../../shared/echarts";
import { lonLat } from "../scene.ts";
import { SpaceWeather, kpText, kpColor, sunHeight } from "../space-weather.ts";
import { SunNow } from "../sun.ts";
import {
  Weather,
  WeatherCharts,
  SPEEDUP,
  TEMP_STOPS,
  RAIN_STOPS,
  fromDir,
  fmtT,
  fmtWind,
  fmtRain,
  fmtLat,
  type WeatherLayer,
} from "../weather.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { $, STILL, esc, nf, nf1 } from "../format.ts";
import { Ocean, SEA_STOPS, ANOMALY_STOPS, ICE_STOPS, type SeaLayer } from "../sea.ts";
import { Currents, Waves, WAVE_STOPS, CURRENT_SPEEDUP } from "../currents.ts";
import type { App } from "../app.ts";

const wxWhen = (ms: number) =>
  new Date(ms).toLocaleString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const fmtLon = (v: number) => `${Math.abs(v)}° ${v >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const scaleBar = (stops: readonly (readonly [number, string])[], unit: string) =>
  `<div class="wx-scale"><i style="background:linear-gradient(90deg,${stops.map((st) => st[1]).join(",")})"></i><span>${nf.format(stops[0][0])}${unit}</span><span>${nf.format(stops[stops.length - 1][0])}${unit}</span></div>`;
const place = (p: { lat: number; lon: number }) =>
  `${fmtLat(Math.round(p.lat))}, ${fmtLon(Math.round(p.lon))}`;
const compass = (deg: number) =>
  tr("N NØ Ø SØ S SV V NV", "N NE E SE S SW W NW").split(" ")[
    Math.round((((deg % 360) + 360) % 360) / 45) % 8
  ];
const motionBtn = (k: "currents" | "waves", on: boolean, no: string, en: string) =>
  `<button type="button" class="btn small" data-olayer="${k}" aria-pressed="${on}">${tr(no, en)}</button>`;
const dayOf = (iso: string, hour: boolean) =>
  new Date(iso.length > 10 ? iso : `${iso}T12:00:00Z`).toLocaleString(LOCALE, {
    day: "numeric",
    month: "long",
    ...(hour ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
const sign = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf1.format(Math.abs(v))}`;

export function createWeather(app: App) {
  const { scene, state, panel } = app;
  const weather = new Weather(scene, { still: STILL });
  // The sea (hav.js): one of its layers instead of the weather's temperature or rain.
  const ocean = new Ocean(scene);
  // The sea in motion: the currents as streams (on top of anything) and the waves as a colour
  // (one of the colours, like the sea's layers).
  const currents = new Currents(scene);
  const waves = new Waves(scene);
  function setOcean(k: SeaLayer | "waves" | "currents") {
    if (k === "currents") currents.setShow(!currents.show);
    else if (k === "waves") {
      waves.setShow(!waves.show);
      if (waves.show) {
        ocean.setLayer("none");
        weather.setLayer("none");
      }
    } else {
      ocean.setLayer(ocean.layer === k ? "none" : k);
      if (ocean.layer !== "none") {
        weather.setLayer("none");
        waves.setShow(false);
      }
    }
    app.filters.legend();
    if (state.mode === "weather" && state.selected < 0) weatherPanel();
  }
  const space = new SpaceWeather(scene);
  const sunNow = new SunNow();
  let kpChart: echarts.ECharts | null = null;
  space.onUpdate(() => {
    if (state.mode !== "weather") return;
    app.filters.legend();
    weatherRefresh(true);
  });
  let wcharts: WeatherCharts | null = null,
    wxError: string | null = null,
    wxDrawn: { t: number; lat: number | null; lon: number | null; real: number } = {
      t: 0,
      lat: null,
      lon: null,
      real: 0,
    };
  async function enterWeather() {
    sunNow.load().then(
      () => state.mode === "weather" && state.selected < 0 && weatherPanel(),
      () => {},
    );
    Promise.all([currents.load(), waves.load()]).then(
      () => state.mode === "weather" && state.selected < 0 && weatherPanel(),
      () => {},
    );
    ocean.load().then(
      () => state.mode === "weather" && state.selected < 0 && weatherPanel(),
      () => {},
    );
    try {
      await weather.load();
    } catch (err) {
      wxError = (err as Error).message;
    }
    if (state.mode !== "weather") return;
    weather.setVisible(true);
    app.filters.legend();
    if (!wcharts && weather.meta) {
      wcharts = new WeatherCharts($("#analysis"));
      const wc = wcharts,
        kp = echarts.init($("#c-kp"), null, { renderer: "canvas" });
      kpChart = kp;
      window.addEventListener("resize", () => kp.resize());
      window.setTimeout(() => {
        wc.resize();
        kp.resize();
      }, 50);
    }
    weatherRefresh(true);
  }
  function weatherLegend() {
    return `<button type="button" class="lg" data-wlayer="temperature" aria-pressed="${weather.layer === "temperature"}"><i style="background:#f97316"></i>${tr("Temperatur", "Temperature")}</button>
      <button type="button" class="lg" data-wlayer="rain" aria-pressed="${weather.layer === "rain"}"><i style="background:#3b82f6"></i>${tr("Regn", "Rain")}</button>
      <button type="button" class="lg" data-wind aria-pressed="${weather.wind}"><i style="background:#bfeaff"></i>${tr("Vind", "Wind")}</button>
      <button type="button" class="lg" data-aurora aria-pressed="${space.show}"><i style="background:#34d399"></i>${tr("Nordlys", "Aurora")}${space.ovation ? `<span>Kp ${space.kpNow().last?.kp.toFixed(1) ?? "–"}</span>` : ""}</button>
      ${weather.layer === "temperature" ? scaleBar(TEMP_STOPS, " °C") : weather.layer === "rain" ? scaleBar(RAIN_STOPS, tr(" mm/t", " mm/h")) : ""}
      ${waves.show ? scaleBar(WAVE_STOPS, " m") : ""}
      ${ocean.layer === "temperature" ? scaleBar(SEA_STOPS, " °C") : ocean.layer === "anomaly" ? scaleBar(ANOMALY_STOPS, " °C") : ocean.layer === "ice" ? scaleBar(ICE_STOPS, " %") : ""}`;
  }
  function weatherPanel() {
    panel.hidden = false;
    const head = `<div class="kicker">${tr("Været på jorda · GFS-modellen", "The weather on Earth · the GFS model")}</div>`;
    if (!weather.meta) {
      panel.innerHTML = `${head}<h2>${wxError ? tr("Fikk ikke lastet været", "Could not load the weather") : tr("Laster været …", "Loading the weather …")}</h2>`;
      return;
    }
    const t = app.simNow(),
      [t0, t1] = weather.range,
      o = state.observer;
    const x = weather.sample(o.lon, o.lat, t),
      e = weather.extremes(t);
    const where =
      o.name === tr("deg", "you")
        ? tr("Der du er", "Where you are")
        : `${tr("I", "In")} ${esc(o.name)}`;
    const ext: ["hot" | "cold" | "wind" | "rain", string, string][] = [
      ["hot", tr("Varmest", "Warmest"), fmtT(e.hot.value)],
      ["cold", tr("Kaldest", "Coldest"), fmtT(e.cold.value)],
      ["wind", tr("Mest vind", "Windiest"), fmtWind(e.wind.value)],
      ["rain", tr("Mest regn", "Wettest"), fmtRain(e.rain.value)],
    ];
    const outside = t < t0 - 5400e3 || t > t1 + 5400e3;
    const age = (Date.now() - Date.parse(weather.meta.fetched)) / 864e5;
    panel.innerHTML = `${head}<h2>${esc(wxWhen(Math.max(t0, Math.min(t1, t))))}</h2>
      <div class="kicker" style="margin-top:12px">${where}</div>
      <div class="live"><div><span>${tr("Temperatur", "Temperature")}</span><b>${fmtT(x.T)}</b></div><div><span>${tr("Vind", "Wind")}</span><b>${fmtWind(Math.hypot(x.u, x.v))} ${fromDir(x.u, x.v)}</b></div><div><span>${tr("Regn", "Rain")}</span><b>${fmtRain(x.rain)}</b></div></div>
      <div class="row"><button type="button" class="btn" data-act="locate">${tr("Bruk min posisjon", "Use my location")}</button><button type="button" class="btn" data-wx="here">${tr("Fly hit", "Fly here")}</button></div>
      ${spaceSection()}
      ${sunNow.section()}
      ${oceanSection()}
      <div class="kicker" style="margin-top:16px">${tr("Ytterpunktene på jorda nå", "The extremes on Earth now")}</div>
      <ul class="list">${ext.map(([k, name, v]) => `<li><button type="button" data-wx="${k}"><span>${name} · <b>${v}</b></span><small>${place(e[k])}</small></button></li>`).join("")}</ul>
      ${outside ? `<p class="note warn">${tr("Tiden du ser, er utenfor varselet. Været vises slik det er ved nærmeste ende.", "The time shown is outside the forecast. The weather is shown as at the nearest end.")}</p>` : ""}
      ${age >= 2 ? `<p class="note warn">${tr(`Værdataene er ${Math.floor(age)} dager gamle.`, `The weather data is ${Math.floor(age)} days old.`)}</p>` : ""}
      <p class="note">${tr(`Varselet går fra ${esc(wxWhen(t0))} til ${esc(wxWhen(t1))}, i steg på tre timer. Tidsknappene øverst spoler været også: med ×1000 går døgnet på halvannet minutt.`, `The forecast runs from ${esc(wxWhen(t0))} to ${esc(wxWhen(t1))}, in steps of three hours. The time buttons at the top run the weather too: at ×1000 the day passes in a minute and a half.`)}</p>
      <p class="note">${tr(`Strømmene er vinden 10 meter over bakken. De går ${nf.format(SPEEDUP)} ganger fortere enn lufta, så mønsteret synes, men retningen og forskjellene i fart er modellens. Rutenettet er 1,5 grader, rundt 170 km, så byger og vind i fjordene kommer ikke med. Satellittene er dempet.`, `The streams are the wind 10 metres above the ground. They move ${nf.format(SPEEDUP)} times faster than the air, so the pattern shows, but the direction and the differences in speed are the model's. The grid is 1.5 degrees, about 170 km, so showers and wind in the fjords are not in it. The satellites are dimmed.`)}</p>`;
  }
  function oceanSection() {
    const m = ocean.meta;
    if (!m) return "";
    const day = new Date(`${m.day}T12:00:00Z`).toLocaleDateString(LOCALE, {
      day: "numeric",
      month: "long",
    });
    const btn = (k: SeaLayer, no: string, en: string) =>
      `<button type="button" class="btn small" data-olayer="${k}" aria-pressed="${ocean.layer === k}">${tr(no, en)}</button>`;
    return `<div class="kicker" style="margin-top:16px">${tr("Havet", "The sea")} · ${esc(day)}</div>
      <div class="live"><div><span>${tr("Havflaten i snitt", "Sea surface, average")}</span><b>${nf1.format(m.meanC)} °C</b></div>
        <div><span>${tr("Mot normalen", "Against normal")}</span><b>${sign(m.anomalyC)} °C</b></div>
        <div><span>${tr("Varmest", "Warmest")}</span><b>${nf1.format(m.warmest.c)} °C</b></div></div>
      <p>${tr("Havisen dekker", "The sea ice covers")} <b>${nf1.format(m.iceNorthMkm2)}</b> ${tr("millioner km² i nord og", "million km² in the north and")} <b>${nf1.format(m.iceSouthMkm2)}</b> ${tr("i sør.", "in the south.")}</p>
      <div class="row">${btn("temperature", "Havtemperatur", "Sea temperature")}${btn("anomaly", "Mot normalen", "Against normal")}${btn("ice", "Sjøis", "Sea ice")}</div>
      <p class="note">${tr("Fra NOAA Coral Reef Watch, satellittmålinger hver dag, 5 km. «Mot normalen» er avviket fra snittet for årstiden 1985–2012; rødt er hav som er varmere enn vanlig. Havisen er arealet med minst 15 % is, regnet på et rutenett på en halv grad, så tallet blir litt lavere enn NSIDC sitt.", "From NOAA Coral Reef Watch, satellite measurements every day, 5 km. «Against normal» is the difference from the average for the time of year 1985–2012; red is sea warmer than usual. The sea ice is the area with at least 15 % ice, counted on a half-degree grid, so the figure comes out a little lower than NSIDC's.")}</p>
      ${motionSection()}`;
  }
  function motionSection() {
    const c = currents.meta,
      w = waves.meta;
    if (!c && !w) return "";
    return `<div class="kicker" style="margin-top:16px">${tr("Strømmer og bølger", "Currents and waves")}</div>
      ${
        w
          ? `<div class="live"><div><span>${tr("Bølgehøyde i snitt", "Wave height, average")}</span><b>${nf1.format(w.meanM)} m</b></div>
        <div><span>${tr("Høyest", "Highest")}</span><b>${nf1.format(w.highest.m)} m</b></div>
        <div><span>${tr("Hav med over 4 m", "Sea with over 4 m")}</span><b>${nf.format(Math.round(w.over4 * 100))} %</b></div></div>`
          : ""
      }
      <div class="row">${motionBtn("currents", currents.show, "Havstrømmer", "Currents")}${motionBtn("waves", waves.show, "Bølger", "Waves")}${w ? `<button type="button" class="btn small" data-wx="wave">${tr("Fly til de høyeste bølgene", "Fly to the highest waves")}</button>` : ""}</div>
      <p class="note">${tr(`Strømmene er havstrømmene i overflaten regnet ut fra havhøyden som satellittene måler (NOAA CoastWatch${c ? `, ${esc(dayOf(c.day, false))}` : ""}). Der havet står høyere, renner vannet rundt toppen, slik Golfstrømmen og Kuroshio gjør. De går ${nf.format(CURRENT_SPEEDUP)} ganger fortere enn vannet, og nær ekvator virker ikke metoden, så der er de utelatt. Bølgene er den signifikante bølgehøyden, snittet av den høyeste tredjedelen av bølgene, fra bølgemodellen WaveWatch III${w ? ` for ${esc(dayOf(w.time, true))}` : ""}.`, `The streams are the surface currents worked out from the height of the sea that the satellites measure (NOAA CoastWatch${c ? `, ${esc(dayOf(c.day, false))}` : ""}). Where the sea stands higher, the water flows round the top, as the Gulf Stream and the Kuroshio do. They move ${nf.format(CURRENT_SPEEDUP)} times faster than the water, and close to the equator the method does not work, so they are left out there. The waves are the significant wave height, the average of the highest third of the waves, from the wave model WaveWatch III${w ? ` for ${esc(dayOf(w.time, true))}` : ""}.`)}</p>`;
  }
  function spaceSection() {
    const head = `<div class="kicker" style="margin-top:16px">${tr("Romvær og nordlys nå", "Space weather and aurora now")}</div>`;
    if (!space.when)
      return `${head}<p class="muted">${tr("Henter fra NOAA …", "Fetching from NOAA …")}</p>`;
    if (!space.ovation && !space.kp.length)
      return `${head}<p class="muted">${tr("Fikk ikke kontakt med NOAA.", "Could not reach NOAA.")}</p>`;
    const o = state.observer,
      { last: kpLast, max } = space.kpNow();
    const over = space.at(o.lon, o.lat),
      north = space.nearPole(o.lon, o.lat);
    const sun = sunHeight(scene, o.lon, o.lat),
      dark = sun < -6;
    const chance =
      north == null
        ? "–"
        : north >= 30
          ? tr("god", "good")
          : north >= 10
            ? tr("mulig", "possible")
            : tr("liten", "low");
    const scale = (k: string) => {
      const v = space.scales?.[k];
      return typeof v === "object" ? v.Scale : null;
    };
    const g = scale("G"),
      s = scale("S"),
      r = scale("R");
    return `${head}
      <div class="live"><div><span>Kp</span><b style="color:${kpLast ? kpColor(kpLast.kp) : "inherit"}">${kpLast ? `${kpLast.kp.toFixed(1)} ${kpText(kpLast.kp)}` : "–"}</b></div>
        <div><span>${tr("Solvind", "Solar wind")}</span><b>${space.wind ? `${nf.format(Number(space.wind.proton_speed))} km/s` : "–"}</b></div>
        <div><span>Bz</span><b>${space.mag ? `${Number(space.mag.bz_gsm) > 0 ? "+" : ""}${space.mag.bz_gsm} nT` : "–"}</b></div>
        <div class="wide"><span>${tr("Nordlys", "Aurora")} · ${o.name === tr("deg", "you") ? tr("der du er", "where you are") : esc(o.name)}</span><b>${tr(`Sjanse ${chance}`, `Chance ${chance}`)} · ${over ?? "–"} % ${tr("rett over", "overhead")}, ${north ?? "–"} % ${tr("mot polen", "towards the pole")} · ${dark ? tr("mørkt nå", "dark now") : tr("for lyst nå", "too light now")}</b></div></div>
      <p class="note">${tr(`Høyeste Kp varslet neste døgn: ${max != null ? max.toFixed(1) : "–"}. NOAAs skalaer nå: geomagnetisk storm G${g ?? 0}, strålingsstorm S${s ?? 0}, radioforstyrrelser R${r ?? 0}. Nordlyset er NOAAs OVATION-modell for den neste timen: prosent sjanse for nordlys rett over. Nordlys høyt over et sted rundt 1 000 km mot polen kan ses lavt på himmelen derfra. Kp 5 eller mer er en geomagnetisk storm.`, `Highest Kp forecast for the next day: ${max != null ? max.toFixed(1) : "–"}. NOAA's scales now: geomagnetic storm G${g ?? 0}, radiation storm S${s ?? 0}, radio blackout R${r ?? 0}. The aurora is NOAA's OVATION model for the next hour: per cent chance of aurora overhead. Aurora high over a place some 1,000 km towards the pole can be seen low in the sky from there. Kp 5 or more is a geomagnetic storm.`)}</p>`;
  }
  // The panel and the charts follow the clock: redrawn when the time on the page has moved
  // a quarter of an hour, or the place has changed.
  function weatherRefresh(force = false) {
    if (state.mode !== "weather" || !weather.meta) return;
    const t = app.simNow(),
      o = state.observer;
    if (
      !force &&
      Math.abs(t - wxDrawn.t) < 900e3 &&
      Date.now() - wxDrawn.real < 60e3 &&
      o.lat === wxDrawn.lat &&
      o.lon === wxDrawn.lon
    )
      return;
    wxDrawn = { t, lat: o.lat, lon: o.lon, real: Date.now() };
    if (state.selected < 0) weatherPanel();
    wcharts?.draw(weather, { name: o.name, lat: o.lat, lon: o.lon }, t);
    if (kpChart && space.kp.length) space.drawKp(kpChart);
  }
  window.setInterval(() => weatherRefresh(), 1000);
  function weatherFly(kind: "here" | "hot" | "cold" | "wind" | "rain" | "wave") {
    if (kind === "wave") {
      if (waves.meta) {
        const { lon, lat } = waves.meta.highest;
        scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 2.2);
        if (!waves.show) setOcean("waves");
      }
      return;
    }
    if (!weather.meta) return;
    const p = kind === "here" ? state.observer : weather.extremes(app.simNow())[kind];
    if (!p) return;
    scene.flyTo(scene.earth.localToWorld(lonLat(p.lon, p.lat)), 2.2);
  }
  // A click in the legend: true if it was one of the weather's buttons.
  function legendClick(b: HTMLElement) {
    if (b.dataset.aurora != null) space.toggle();
    else if (b.dataset.wlayer) {
      weather.setLayer(
        weather.layer === b.dataset.wlayer ? "none" : (b.dataset.wlayer as WeatherLayer),
      );
      if (weather.layer !== "none") {
        ocean.setLayer("none");
        waves.setShow(false);
      }
    } else if (b.dataset.olayer) setOcean(b.dataset.olayer as SeaLayer);
    else if (b.dataset.wind != null) weather.setWind(!weather.wind);
    else return false;
    return true;
  }
  // The weather and the sea at a place, for the place card ("" when there is none).
  async function at(lon: number, lat: number) {
    let wx = "",
      sea = "";
    try {
      await weather.load();
      const w = weather.sample(
        lon,
        lat,
        Math.max(weather.range[0], Math.min(weather.range[1], app.simNow())),
      );
      wx = `${fmtT(w.T)} · ${tr("vind", "wind")} ${fmtWind(Math.hypot(w.u, w.v))}${w.rain >= 0.1 ? ` · ${fmtRain(w.rain)}` : ""}`;
    } catch {
      /* no weather: leave it out */
    }
    try {
      await ocean.load();
      const s = ocean.at(lon, lat);
      if (s)
        sea = `${nf1.format(s.c)} °C${s.anomaly != null ? ` (${s.anomaly > 0 ? "+" : s.anomaly < 0 ? "−" : ""}${nf1.format(Math.abs(s.anomaly))} ${tr("mot normalen", "against normal")})` : ""}${s.ice >= 15 ? ` · ${nf.format(s.ice)} % ${tr("is", "ice")}` : ""}`;
    } catch {
      /* no sea data: leave it out */
    }
    try {
      await Promise.all([currents.load(), waves.load()]);
      const w = waves.at(lon, lat),
        c = currents.at(lon, lat);
      const parts = [
        w &&
          `${tr("bølger", "waves")} ${nf1.format(w.m)} m ${tr("fra", "from")} ${compass(w.from)}, ${nf.format(Math.round(w.s))} s`,
        c &&
          `${tr("strøm", "current")} ${nf1.format(Math.hypot(c[0], c[1]))} m/s ${tr("mot", "towards")} ${compass((Math.atan2(c[0], c[1]) * 180) / Math.PI)}`,
      ].filter(Boolean);
      if (parts.length) sea = [sea, parts.join(" · ")].filter(Boolean).join(" · ");
    } catch {
      /* no currents or waves: leave them out */
    }
    return { wx, sea };
  }
  // The picture of the Sun: the spots or the corona.
  function sunPicture(k: "spots" | "corona") {
    sunNow.picture = k;
    if (state.selected < 0) weatherPanel();
  }
  return {
    weather,
    legendClick,
    sunPicture,
    at,
    setVisible(on: boolean) {
      weather.setVisible(on);
      ocean.setVisible(on);
      currents.setVisible(on);
      waves.setVisible(on);
      space.setVisible(on);
    },
    frame(t: number, dt: number, running: boolean) {
      weather.frame(t, dt, running);
      currents.frame(dt, running);
      space.frame(Math.abs(t - Date.now()) < 3 * 3600e3);
    },
    ocean,
    space,
    setOcean,
    enter: enterWeather,
    legend: weatherLegend,
    panel: weatherPanel,
    refresh: weatherRefresh,
    fly: weatherFly,
    resize() {
      wcharts?.resize();
      kpChart?.resize();
    },
  };
}

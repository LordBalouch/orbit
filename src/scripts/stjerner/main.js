/* ORBIT, level 3: the stars and their planets. Wires the data, the two clocks (the stars' motion
   over a hundred thousand years, and the exoplanets by year of discovery), the scene, the labels,
   the side panel and the charts. Same controls and look as levels 1 and 2. */

import { KMS_PC_YR, StarScene } from "./scene.js";
import { lin } from "../sol/scene.js";
import { HR, StarCharts } from "./charts.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { tr, cite, EN, LOCALE } from "../shared/language.ts";

const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const LY = 3.261563777; // light years per parsec
const EPOCH = 2016.0;
const NOW = 1970 + Date.now() / (365.2425 * 864e5);
const YEAR_NOW = new Date().getUTCFullYear();
const SPAN = 100000; // the stars' clock runs a hundred thousand years each way
const SUN = { mg: 4.67, c: 0.82 };
const MODE_VIEW = { stjerner: 260, planeter: 5200 };
const WARPS = {
  stjerner: EN ? [[0, "❚❚", "Pause (space)"], [100, "100 yr/s", "A hundred years per second (2)"], [1000, "1,000 yr/s", "A thousand years per second (3)"], [10000, "10,000 yr/s", "Ten thousand years per second (4)"]]
    : [[0, "❚❚", "Pause (mellomrom)"], [100, "100 år/s", "Hundre år per sekund (2)"], [1000, "1 000 år/s", "Tusen år per sekund (3)"], [10000, "10 000 år/s", "Ti tusen år per sekund (4)"]],
  planeter: EN ? [[0, "❚❚", "Pause (space)"], [1, "1 yr/s", "One year per second (2)"], [3, "3 yr/s", "Three years per second (3)"]]
    : [[0, "❚❚", "Pause (mellomrom)"], [1, "1 år/s", "Ett år per sekund (2)"], [3, "3 år/s", "Tre år per sekund (3)"]],
};
const METHOD_COLORS = ["#22d3ee", "#f59e0b", "#a78bfa", "#fb7185", "#64748b"];
const TYPE_ONE = EN ? ["Hot blue star", "White star (A)", "Yellow-white star (F)", "Yellow star (G), like the Sun", "Orange dwarf (K)", "Red dwarf (M)", "Giant", "White dwarf"]
  : ["Varm blå stjerne", "Hvit stjerne (A)", "Gulhvit stjerne (F)", "Gul stjerne (G), som sola", "Oransje dverg (K)", "Rød dverg (M)", "Kjempe", "Hvit dverg"];
const TYPES_EN = ["B and hotter", "A", "F", "G (like the Sun)", "K", "M and cooler", "Giants", "White dwarfs"];
const METHODS_EN = ["Transit", "Radial velocity", "Microlensing", "Direct imaging", "Other"];
const LYW = tr("lysår", "light years");
const TYPE_COLORS = ["#9bb2ff", "#cad7ff", "#f8f7ff", "#fff1d6", "#ffcc8f", "#ff9a50", "#ffb46b", "#b9d3ff"];
// Star colours by BP-RP (after Mitchell Charity's blackbody colours of stars).
const COLOR_STOPS = [[-0.4, "#9bb2ff"], [-0.1, "#aabfff"], [0, "#cad7ff"], [0.37, "#f8f7ff"], [0.73, "#fff4ea"], [0.98, "#ffe5c6"],
  [1.4, "#ffcc8f"], [1.84, "#ffb46b"], [2.6, "#ff9a50"], [3.5, "#ff7f3f"], [4.5, "#ff6a3a"]];

// The calendar year y falls in: 2026.96 is still 2026. Year 0 is 1 BC (astronomical years).
const yearText = (y) => {
  const yr = Math.floor(y);
  return yr >= 1 ? `${tr("år", "year")} ${yr > 9999 ? nf.format(yr) : yr}` : `${nf.format(1 - yr)} ${tr("f.Kr.", "BC")}`;
};
const lyText = (pc) => (pc * LY < 10 ? `${nf2.format(pc * LY)} ${LYW}` : `${nf.format(Math.round(pc * LY))} ${LYW}`);
const hex = (h) => lin(h);
// "in 3 000 years" or "3 000 years ago"
const inYears = (dy) => (dy > 0 ? tr(`om ${nf.format(Math.round(dy))} år`, `in ${nf.format(Math.round(dy))} years`) : tr(`for ${nf.format(Math.round(-dy))} år siden`, `${nf.format(Math.round(-dy))} years ago`));
const LOCKED = tr("Mål låst", "Target locked");
const PLW = tr("planeter", "planets");

function starColor(c) {
  let k = 0;
  while (k < COLOR_STOPS.length - 2 && c > COLOR_STOPS[k + 1][0]) k++;
  const [c0, h0] = COLOR_STOPS[k], [c1, h1] = COLOR_STOPS[k + 1];
  const f = Math.max(0, Math.min(1, (c - c0) / (c1 - c0)));
  const a = hex(h0), b = hex(h1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
// Surface temperature from colour (Mucciarelli & Bellazzini 2020, dwarfs, 0.39 < BP-RP < 1.5);
// outside that range only a rough guess.
function temperature(c) {
  const t = 5040 / (0.4929 + 0.5092 * c - 0.0353 * c * c);
  return { t, sure: c > 0.39 && c < 1.5 };
}

async function main() {
  if (STILL) document.body.classList.add("still");
  const get = async (name, kind = "json") => {
    const r = await fetch(`data/stjerner/${name}`);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return kind === "json" ? r.json() : r.arrayBuffer();
  };
  const [meta, named, exo, bin] = await Promise.all([get("meta.json"), get("navn.json"), get("eksoplaneter.json"), get("stjerner.bin", "bin")]);
  const params = new URLSearchParams(location.hash.slice(1));
  // The black holes of the Milky Way (shown with the black-hole button), and Sagittarius A*.
  // Read from level 5's English files, with the keys this page still uses until it moves to TypeScript.
  const [bhNear, bhCentre] = await Promise.all(["nearby", "centre"].map((f) => fetch(`data/black-holes/${f}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  const BH_SLAG = { dormant: "sovende", "x-ray": "røntgen" };
  const BH = (bhNear || []).map((b) => ({ navn: b.name, katalog: b.catalogue, wiki: b.wiki, d: b.distance, omtrent: b.approximate, masse: b.mass, p: b.position, kilde: b.source, slag: BH_SLAG[b.kind] }))
    .concat(bhCentre ? [{ navn: "Sagittarius A*", wiki: "Sagittarius A*", d: bhCentre.sagittarius.distance, masse: bhCentre.sagittarius.mass, p: bhCentre.sagittarius.position,
    kilde: "Gillessen mfl. 2017", slag: "supermassivt" }] : []);
  const NB = BH.length;

  // ---------- the stars ----------
  const n = meta.n, L = meta.layout, F = meta.flagg;
  const pos = new Float32Array(bin, L.pos.offset, n * 3);
  const vel16 = new Int16Array(bin, L.vel.offset, n * 3), mg16 = new Int16Array(bin, L.mg.offset, n), c16 = new Int16Array(bin, L.c.offset, n);
  const flags = new Uint8Array(bin, L.flags.offset, n);
  const vel = new Float32Array(n * 3), mg = new Float32Array(n), col = new Float32Array(n);
  const S = { n, c: col, mg, d: new Float32Array(n), speed: new Float32Array(n), type: new Uint8Array(n), inSample: new Uint8Array(n), inHr: new Uint8Array(n) };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) vel[i * 3 + k] = vel16[i * 3 + k] / 50;
    mg[i] = mg16[i] / 1000;
    col[i] = c16[i] / 1000;
    S.d[i] = Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    S.speed[i] = flags[i] & F.rv ? Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]) : NaN;
    S.type[i] = flags[i] & 7;
    S.inSample[i] = flags[i] & F.utenfor ? 0 : 1;
    S.inHr[i] = S.inSample[i] && !(flags[i] & F.hipparcos) ? 1 : 0;
  }
  const nameOfStar = new Map(named.map(([i, name, short]) => [i, { name, short }]));

  // ---------- the exoplanets ----------
  const Y = exo.sys, nsys = Y.navn.length;
  const P = { ...exo.pl, n: exo.pl.navn.length };
  const planetsOf = Array.from({ length: nsys }, () => []);
  for (let i = 0; i < P.n; i++) planetsOf[P.sys[i]].push(i);
  const sysOfStar = new Map();
  Y.stjerne.forEach((s, k) => s >= 0 && sysOfStar.set(s, k));
  const methods = (EN ? METHODS_EN : exo.metoder).map((name, k) => ({ name, color: METHOD_COLORS[k] }));
  const TYPER = EN ? TYPES_EN : meta.typer;
  const types = TYPER.map((name, k) => ({ name, color: TYPE_COLORS[k] }));

  // ---------- scene ----------
  const scene = new StarScene($("#gl"), { still: STILL });
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set(starColor(col[i]), i * 3);
  // One more point after the stars: the Sun, drawn as a star when the sky is seen from another.
  const pos1 = new Float32Array((n + 1) * 3), vel1 = new Float32Array((n + 1) * 3), mg1 = new Float32Array(n + 1), col1 = new Float32Array((n + 1) * 3);
  pos1.set(pos);
  vel1.set(vel);
  mg1.set(mg);
  mg1[n] = SUN.mg;
  col1.set(colors);
  col1.set(starColor(SUN.c), n * 3);
  scene.setStars(n + 1, pos1, vel1, mg1, col1);
  scene.setStarOn(n, false);
  // The stars farther out than 100 parsecs that are there only because the eye can see them from
  // the Earth: shown only in the sky seen from a star.
  const skyOnly = [], skyOnlyMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (flags[i] & F.utenfor && !(flags[i] & F.navn)) (skyOnly.push(i), (skyOnlyMask[i] = 1));
  scene.setStarsOn(skyOnly, false);
  const RINGS_LY = [10, 50, 100, 200, 326, 1000, 3000, 10000];
  scene.setGrid(RINGS_LY.map((ly) => ly / LY));
  // Markers: 0 the Sun, 1 the selected star (drawn exactly; its own point is hidden), 2.. the
  // planetary systems.
  const M0 = 2;
  const mColors = new Float32Array((M0 + nsys) * 3), mSizes = new Float32Array(M0 + nsys);
  mColors.set(hex("#fff1d6"), 0);
  mSizes[0] = 7;
  for (let k = 0; k < nsys; k++) mColors.set(hex(METHOD_COLORS[Y.metode[k]]), (M0 + k) * 3);
  scene.setMarkers(mColors, mSizes);
  scene.setMarker(0, [0, 0, 0]);
  for (let k = 0; k < nsys; k++) scene.setMarker(M0 + k, Y.x[k] == null ? null : [Y.x[k], Y.y[k], Y.z[k]]);
  scene.setHoleMarkers(Math.max(1, NB), 18);
  BH.forEach((b, k) => scene.setHoleMarker(k, b.p));
  scene.holeMarks.visible = false;

  // ---------- clocks ----------
  const clocks = {
    stjerner: { base: NOW, perf: performance.now(), warp: 0, before: 1000, min: NOW - SPAN, max: NOW + SPAN, now: NOW },
    planeter: { base: YEAR_NOW + 0.999, perf: performance.now(), warp: 0, before: 1, min: 1989, max: YEAR_NOW + 0.999, now: YEAR_NOW + 0.999 },
  };
  const state = { mode: "stjerner", sel: null, following: false, type: null, dist: null, speed: null, hr: null,
    years: null, mp: null, method: null, radius: null, hidden: new Set(), bh: false, radio: false };
  // The sky seen from a star (null when not): { sel, vp: { i, at(out) }, p, lines }.
  let sky = null;
  const clk = () => clocks[state.mode];
  const valueOf = (c) => Math.min(c.max, Math.max(c.min, c.base + ((performance.now() - c.perf) / 1000) * c.warp));
  const starYear = () => valueOf(clocks.stjerner);
  const planetYear = () => valueOf(clocks.planeter);
  function setTime(v, c = clk()) {
    c.base = Math.min(c.max, Math.max(c.min, v));
    c.perf = performance.now();
  }
  function setWarp(w) {
    const c = clk();
    setTime(valueOf(c), c);
    if (w === 0 && c.warp !== 0) c.before = c.warp;
    // Playing the discoveries from the end starts them from the beginning.
    if (w > 0 && state.mode === "planeter" && valueOf(c) >= c.max - 0.01) setTime(c.min, c);
    c.warp = w;
    $$("#warp button[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)));
  }
  const backToNow = () => {
    setTime(clk().now);
    setWarp(0);
  };
  function warpButtons() {
    $("#warp").innerHTML = WARPS[state.mode].map(([w, label, title]) => `<button type="button" data-w="${w}" title="${title}">${label}</button>`).join("") +
      `<button type="button" data-now title="${tr("Tilbake til i dag (N)", "Back to today (N)")}">${tr("I DAG", "TODAY")}</button>`;
    const c = clk(), year = $("#year");
    year.min = c.min;
    year.max = c.max;
    year.step = state.mode === "stjerner" ? 10 : 0.01;
    setWarp(c.warp);
  }

  // ---------- positions ----------
  const tmp = [0, 0, 0];
  function starAt(i, out = [0, 0, 0], t = starYear() - EPOCH) {
    const k = t * KMS_PC_YR;
    out[0] = pos[i * 3] + vel[i * 3] * k;
    out[1] = pos[i * 3 + 1] + vel[i * 3 + 1] * k;
    out[2] = pos[i * 3 + 2] + vel[i * 3 + 2] * k;
    return out;
  }
  function posOf(sel, out = [0, 0, 0]) {
    if (!sel) return null;
    if (sel.kind === "sun") return ((out[0] = out[1] = out[2] = 0), out);
    if (sel.kind === "star") return starAt(sel.k, out);
    if (sel.kind === "bh") return ((out[0] = BH[sel.k].p[0]), (out[1] = BH[sel.k].p[1]), (out[2] = BH[sel.k].p[2]), out);
    const k = sel.k;
    if (Y.x[k] == null) return null;
    out[0] = Y.x[k]; out[1] = Y.y[k]; out[2] = Y.z[k];
    return out;
  }
  // Every star on the CPU at the year shown, for pointing and clicking.
  const cache = new Float32Array(n * 3);
  let cacheAt = -1, cacheT = NaN;
  function starCache() {
    const t = starYear() - EPOCH;
    if (performance.now() - cacheAt < 300 && Math.abs(t - cacheT) < 5) return cache;
    const k = t * KMS_PC_YR;
    for (let i = 0; i < n * 3; i++) cache[i] = pos[i] + vel[i] * k;
    cacheAt = performance.now();
    cacheT = t;
    return cache;
  }

  // ---------- filters ----------
  const starFiltered = () => state.type != null || state.dist || state.speed || state.hr;
  function passStar(i, except) {
    if (!S.inSample[i]) return !starFiltered();
    if (except !== "type" && state.type != null && S.type[i] !== state.type) return false;
    if (except !== "dist" && state.dist && !(S.d[i] * LY >= state.dist[0] && S.d[i] * LY < state.dist[1])) return false;
    if (except !== "speed" && state.speed && !(S.speed[i] >= state.speed[0] && S.speed[i] < state.speed[1])) return false;
    if (except !== "hr" && state.hr) {
      const b = state.hr;
      if (!S.inHr[i] || S.c[i] < b.c[0] || S.c[i] > b.c[1] || S.mg[i] < Math.min(...b.mg) || S.mg[i] > Math.max(...b.mg)) return false;
    }
    return true;
  }
  function passPlanet(i, except) {
    const m = P.metode[i];
    if (except !== "years" && P.aar[i] > planetYear()) return false;
    if (except !== "method" && (state.hidden.has(m) || (state.method != null && m !== state.method))) return false;
    if (except !== "years" && state.years && (P.aar[i] < state.years[0] || P.aar[i] > state.years[1])) return false;
    if (except !== "mp" && state.mp) {
      const b = state.mp;
      if (P.m[i] == null || P.per[i] == null || P.per[i] < b.p[0] || P.per[i] > b.p[1] || P.m[i] < b.m[0] || P.m[i] > b.m[1]) return false;
    }
    if (except !== "radius" && state.radius && !(P.r[i] >= state.radius[0] && P.r[i] < state.radius[1])) return false;
    return true;
  }

  const vis = new Float32Array(n), sysVis = new Uint8Array(nsys);
  let charts = null, lastPlanetYear = -1;
  function apply() {
    if (state.mode === "stjerner") {
      let shown = 0;
      for (let i = 0; i < n; i++) {
        vis[i] = passStar(i, null) ? 1 : 0;
        shown += vis[i] && S.inSample[i];
      }
      scene.setStarVisible(vis);
      scene.setStarFloor(starFiltered() ? 0.45 : 0.05);
      for (let k = 0; k < nsys; k++) mSizes[M0 + k] = 0;
      $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(meta.i_utvalget)} ${tr("stjerner", "stars")}`;
      const r = charts?.updateStars({ S, pass: passStar, types, type: state.type });
      if (r) $("#speed-note").textContent = tr(`km/s i forhold til sola, bare de ${nf.format(r.known)} med kjent fart i alle retninger`, `km/s relative to the Sun, only the ${nf.format(r.known)} with known speed in every direction`);
    } else {
      sysVis.fill(0);
      let planets = 0;
      for (let i = 0; i < P.n; i++) {
        if (!passPlanet(i, null)) continue;
        sysVis[P.sys[i]] = 1;
        planets++;
      }
      let systems = 0;
      for (let k = 0; k < nsys; k++) {
        mSizes[M0 + k] = sysVis[k] && Y.x[k] != null ? 5.5 : 0;
        systems += sysVis[k];
      }
      $("#shown").innerHTML = tr(`<b>${nf.format(planets)}</b> planeter i ${nf.format(systems)} systemer`, `<b>${nf.format(planets)}</b> planets in ${nf.format(systems)} systems`);
      const r = charts?.updatePlanets({ P, pass: passPlanet, methods, method: state.method, until: planetYear(), yearMax: YEAR_NOW });
      if (r) $("#radius-note").textContent = tr(`× jorda, bare de ${nf.format(r.measured)} med målt radius`, `× Earth, only the ${nf.format(r.measured)} with a measured radius`);
      lastPlanetYear = Math.floor(planetYear());
    }
    markSelected();
    legend();
    chips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(apply, 30);
  };

  function legend() {
    const box = $("#legend");
    if (state.mode === "stjerner") {
      box.innerHTML = types.map((t, k) => `<button type="button" class="lg" data-type="${k}" aria-pressed="${state.type == null || state.type === k}"><i style="background:${t.color}"></i>${esc(t.name)}<span>${nf.format(meta.per_type[k])}</span></button>`).join("");
    } else {
      const per = methods.map(() => 0);
      for (let i = 0; i < P.n; i++) per[P.metode[i]]++;
      box.innerHTML = methods.map((m, k) => `<button type="button" class="lg" data-method="${k}" aria-pressed="${!state.hidden.has(k)}"><i style="background:${m.color}"></i>${esc(m.name)}<span>${nf.format(per[k])}</span></button>`).join("");
    }
  }
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.type) {
      const k = Number(b.dataset.type);
      state.type = state.type === k ? null : k;
    } else if (b.dataset.method) {
      const k = Number(b.dataset.method);
      state.hidden.has(k) ? state.hidden.delete(k) : state.hidden.add(k);
    }
    apply();
  });

  const EARTHX = tr(" × jorda", " × Earth");
  const range = (a, b, unit, f = nf) => `${f.format(a)}–${f.format(b)}${unit}`;
  function chips() {
    const c = [];
    if (state.mode === "stjerner") {
      if (state.dist) c.push(["dist", `${tr("Avstand", "Distance")} ${range(state.dist[0], state.dist[1], ` ${LYW}`)}`]);
      if (state.hr) c.push(["hr", `${tr("Farge", "Colour")} ${range(state.hr.c[0], state.hr.c[1], "", nf1)}, ${tr("lysstyrke", "magnitude")} ${range(Math.min(...state.hr.mg), Math.max(...state.hr.mg), "", nf1)}`]);
      if (state.type != null) c.push(["type", `Type: ${TYPER[state.type]}`]);
      if (state.speed) c.push(["speed", `${tr("Fart", "Speed")} ${range(state.speed[0], state.speed[1], " km/s")}`]);
    } else {
      if (state.years) c.push(["years", `${tr("Funnet", "Found")} ${Math.round(state.years[0])}–${Math.round(state.years[1])}`]);
      if (state.mp) c.push(["mp", `${tr("Omløpstid", "Period")} ${range(state.mp.p[0], state.mp.p[1], " d", nfs)}, ${tr("masse", "mass")} ${range(state.mp.m[0], state.mp.m[1], EARTHX, nfs)}`]);
      if (state.method != null) c.push(["method", `${tr("Metode", "Method")}: ${methods[state.method].name}`]);
      if (state.radius) c.push(["radius", `Radius ${range(state.radius[0], state.radius[1], EARTHX, nf1)}`]);
    }
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`).join("") +
      (c.length > 1 ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>` : "");
  }
  const FILTERS = { stjerner: ["dist", "hr", "type", "speed"], planeter: ["years", "mp", "method", "radius"] };
  function clearFilters(keys) {
    for (const k of keys) {
      state[k] = null;
      charts?.clearBrush(k);
    }
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (!b) return;
    clearFilters(b.dataset.clear === "all" ? FILTERS[state.mode] : [b.dataset.clear]);
    apply();
  });

  // ---------- modes ----------
  function setMode(mode, fly = true) {
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    mode === "stjerner" ? h.delete("modus") : h.set("modus", mode);
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    scene.setStarDim(mode === "stjerner" ? 1 : 0.3);
    warpButtons();
    if (fly && !state.sel) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b && b.dataset.mode !== state.mode) {
      if (sky) exitSky();
      if (state.sel && state.sel.kind !== "sun") select(null);
      setMode(b.dataset.mode);
    }
  });

  // ---------- names and labels ----------
  const sysName = (k) => Y.iau[k] ? `${Y.iau[k]} (${Y.navn[k]})` : Y.navn[k];
  const starName = (i) => nameOfStar.get(i)?.name || (sysOfStar.has(i) ? Y.navn[sysOfStar.get(i)] : null);
  const nameOf = (sel) => sel.kind === "sun" ? tr("Sola", "Sun") : sel.kind === "bh" ? BH[sel.k].navn : sel.kind === "sys" ? (Y.iau[sel.k] || Y.navn[sel.k])
    : starName(sel.k) || (ids ? idText(sel.k) : tr("Stjerne", "Star"));
  let ids = null;
  const idText = (i) => {
    const id = ids[i];
    return id < 0n ? `HIP ${-id}` : `Gaia DR3 ${id}`;
  };
  async function loadIds() {
    if (!ids) ids = new BigInt64Array(await get("ider.bin", "bin"));
    return ids;
  }

  const labelBox = $("#labels");
  const mkLabel = (text, cls) => {
    const el = document.createElement("span");
    el.className = `label ${cls}`;
    el.textContent = text;
    labelBox.appendChild(el);
    return el;
  };
  const sunLabel = { sel: { kind: "sun" }, el: mkLabel(tr("Sola", "Sun"), "sun") };
  const starLabels = named.map(([i, name]) => ({ sel: { kind: "star", k: i }, el: mkLabel(name, "planet") }));
  const sysLabels = [];
  for (let k = 0; k < nsys; k++) if (Y.iau[k] || Y.d[k] < 15) sysLabels.push({ sel: { kind: "sys", k }, el: mkLabel(Y.iau[k] || Y.navn[k], "craft") });
  const selLabel = { sel: null, el: mkLabel("", "planet") };
  const ringLabels = RINGS_LY.map((ly) => ({ p: [0, -ly / LY, 0], el: mkLabel(ly === 326 ? tr("326 lysår, utvalgets kant", "326 light years, the edge of the sample") : `${nf.format(ly)} ${LYW}`, "dwarf") }));
  const centreLabel = { el: mkLabel(tr("→ mot sentrum av Melkeveien, 26 000 lysår", "→ towards the centre of the Milky Way, 26,000 light years"), "dwarf") };
  const bhLabels = BH.map((b, k) => ({ sel: { kind: "bh", k }, el: mkLabel(b.navn, "bh") }));
  const allLabels = [sunLabel, ...starLabels, ...sysLabels, selLabel, ...ringLabels, centreLabel, ...bhLabels];
  const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;

  function drawLabels() {
    for (const l of allLabels) l.el.hidden = true;
    if (cons) for (const c of cons.list) c.el.hidden = true;
    if (radio) {
      radio.bubble.el.hidden = true;
      for (const l of radio.labels.values()) l.el.hidden = true;
    }
    if (sky) return skyLabels();
    const placed = [];
    const cam = scene.camera.position, viewD = cam.distanceTo(scene.controls.target);
    const put = (l, p, important = false) => {
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) return false;
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      const box = [[9, -8], [9, 8], [-w - 9, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find((b) => important || free(b));
      if (!box) return false;
      placed.push(box);
      l.el.hidden = false;
      l.el.style.transform = `translate(${box.x}px, ${box.y}px)`;
      return true;
    };
    if (state.sel) {
      selLabel.el.textContent = nameOf(state.sel);
      put(selLabel, posOf(state.sel, [0, 0, 0]), true);
    }
    put(sunLabel, [0, 0, 0], true);
    if (state.radio && radio) radioLabels(put);
    if (state.bh) for (const l of bhLabels) if (!same(l.sel, state.sel)) put(l, BH[l.sel.k].p, true);
    if (state.mode === "stjerner") {
      // Named stars, the brightest as seen from the camera first.
      const lit = [];
      for (const l of starLabels) {
        if (same(l.sel, state.sel) || !vis[l.sel.k]) continue;
        const p = starAt(l.sel.k, [0, 0, 0]);
        const d = Math.hypot(p[0] - cam.x, p[1] + cam.z, p[2] - cam.y);
        lit.push([mg[l.sel.k] + 5 * Math.log10(Math.max(d, 1e-3)) - 5, l, p]);
      }
      lit.sort((a, b) => a[0] - b[0]);
      let shown = 0;
      for (const [, l, p] of lit) if (shown < 40 && put(l, p)) shown++;
    } else {
      const near = sysLabels.filter((l) => sysVis[l.sel.k] && !same(l.sel, state.sel) && Y.x[l.sel.k] != null)
        .map((l) => [Math.hypot(Y.x[l.sel.k] - cam.x, Y.y[l.sel.k] + cam.z, Y.z[l.sel.k] - cam.y), l]).sort((a, b) => a[0] - b[0]);
      let shown = 0;
      for (const [, l] of near) if (shown < 30 && put(l, posOf(l.sel, [0, 0, 0]))) shown++;
    }
    for (const r of ringLabels) if (-r.p[1] > viewD * 0.05 && -r.p[1] < viewD * 1.6) put(r, r.p);
    put(centreLabel, [Math.min(viewD * 0.7, 9000), 0, 0]);
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const keyOf = (sel) => (sel.kind === "sun" ? tr("Sola", "Sun") : sel.kind === "bh" ? `bh:${BH[sel.k].navn}` : sel.kind === "sys" ? `sys:${Y.navn[sel.k]}` : starName(sel.k) ? starName(sel.k) : `stjerne:${sel.k}`);
  function fromKey(key) {
    if (!key) return null;
    if (key === "Sola" || key === "Sun") return { kind: "sun" };
    if (key.startsWith("bh:")) {
      const k = BH.findIndex((b) => b.navn === key.slice(3));
      return k >= 0 ? { kind: "bh", k } : null;
    }
    if (key.startsWith("sys:")) {
      const k = Y.navn.indexOf(key.slice(4));
      return k >= 0 ? { kind: "sys", k } : null;
    }
    if (key.startsWith("stjerne:")) {
      const k = Number(key.slice(8));
      return k >= 0 && k < n ? { kind: "star", k } : null;
    }
    const hit = named.find(([, name]) => name.toLowerCase() === key.toLowerCase());
    return hit ? { kind: "star", k: hit[0] } : null;
  }
  let shownStar = -1;
  function markSelected() {
    if (shownStar >= 0) scene.setStarOn(shownStar, true);
    shownStar = state.sel?.kind === "star" ? state.sel.k : -1;
    if (shownStar >= 0) {
      scene.setStarOn(shownStar, false);
      mColors.set(colors.subarray(shownStar * 3, shownStar * 3 + 3), 3);
      mSizes[1] = sky ? 0 : 9;
    } else mSizes[1] = 0;
    if (sky?.vp.i >= 0) scene.setStarOn(sky.vp.i, false);
    mSizes[0] = sky ? 0 : 7;
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
  }
  function select(sel, fly = false) {
    if (sky && !same(sel, sky.sel) && !(sel?.kind === "sun" && sky.sel.kind === "sun")) exitSky(false);
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    markSelected();
    if (!sel) return side();
    dossier(sel);
    const p = posOf(sel);
    if (fly && p) {
      scene.flyTo(p, viewDistance(sel, p));
      toggleFollow(true);
    }
  }
  // How close to come: near enough to see the neighbourhood.
  const viewDistance = (sel, p) => (sel.kind === "sun" ? 6 : Math.max(sel.kind === "sys" ? 2 : sel.kind === "bh" ? 8 : 1.2, Math.hypot(...p) * 0.06));
  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
    });
    scene.setPivot(state.following ? { minDistance: 0.002, follow: true } : { minDistance: 0.002 });
  }

  // ---------- the sky seen from a star ----------
  /* Stand on a star, or on the Earth, and look round. The camera sits at the star and turns on
     the spot, the stars are as bright as they look to the eye from there, the Sun is one of them,
     and the constellations we know are drawn between the same real stars, so they bend out of
     shape the farther from home you go, and as the star clock runs. */
  const SKY_MAX = 50; // parsecs: farther out, too many of the stars that would shine there are missing
  const SKY_EYE = 6.5; // the faintest star the eye can see
  const EPS = 1e-5; // the camera sits this far (parsecs, 2 AU) behind the star
  // ICRS (J2000) to galactic.
  const AG = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.44482963, 0.7469822445], [-0.867666149, -0.1980763734, 0.4559837762]];
  function galDir(ra, dec) {
    const a = (ra * Math.PI) / 180, d = (dec * Math.PI) / 180;
    const e = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
    return AG.map((r) => r[0] * e[0] + r[1] * e[1] + r[2] * e[2]);
  }
  function vpOf(sel) {
    if (!sel) return null;
    if (sel.kind === "sun") return { i: -1, at: (o) => ((o[0] = o[1] = o[2] = 0), o) };
    const i = sel.kind === "star" ? sel.k : sel.kind === "sys" ? Y.stjerne[sel.k] : -2;
    if (i >= 0) return S.d[i] <= SKY_MAX ? { i, at: (o) => starAt(i, o) } : null;
    const k = sel.k;
    if (sel.kind !== "sys" || Y.x[k] == null || Math.hypot(Y.x[k], Y.y[k], Y.z[k]) > SKY_MAX) return null;
    return { i: -2, at: (o) => ((o[0] = Y.x[k]), (o[1] = Y.y[k]), (o[2] = Y.z[k]), o) };
  }
  const skyButton = (sel) => (vpOf(sel) ? `<button type="button" class="btn" data-act="sky" title="${tr("Se himmelen slik den ser ut herfra", "See the sky as it looks from here")}">${sel.kind === "sun" ? tr("Himmelen fra jorda", "The sky from the Earth") : tr("Himmelen herfra", "The sky from here")}</button>` : "");

  /* The constellations (lines from d3-celestial, Olaf Frohn, BSD 3-clause): each corner is
     matched once to the nearest star that the eye can see from the Earth, within 0.4 degrees.
     The dozen corners with no such star in the data (Mira, Epsilon Aurigae ...) are left out,
     with the lines to them. */
  let cons = null;
  async function loadCons() {
    if (cons) return cons;
    const data = await fetch("data/stjernebilder.json").then((r) => r.json());
    const cand = [];
    for (let i = 0; i < n; i++) if (mg[i] + 5 * Math.log10(S.d[i]) - 5 < 6.6) cand.push(i);
    const u = new Float32Array(cand.length * 3);
    cand.forEach((i, k) => u.set([pos[i * 3] / S.d[i], pos[i * 3 + 1] / S.d[i], pos[i * 3 + 2] / S.d[i]], k * 3));
    const near = Math.cos((0.4 * Math.PI) / 180), segs = [], list = [];
    for (const c of data.bilder) {
      const members = new Set();
      for (const line of c.l) {
        let prev = -1;
        for (const [ra, dec] of line) {
          const g = galDir(ra, dec);
          let best = -1, bd = near;
          for (let k = 0; k < cand.length; k++) {
            const dot = u[k * 3] * g[0] + u[k * 3 + 1] * g[1] + u[k * 3 + 2] * g[2];
            if (dot > bd) {
              bd = dot;
              best = cand[k];
            }
          }
          if (best >= 0) members.add(best);
          if (prev >= 0 && best >= 0 && prev !== best) segs.push(prev, best);
          prev = best;
        }
      }
      const el = mkLabel(c.la, "con");
      el.hidden = true;
      list.push({ id: c.id, name: c.la, rank: c.rank, stars: [...members], el, g: c.g });
    }
    cons = { segs: Int32Array.from(segs), list };
    scene.setSkyLines(segs.length / 2);
    return cons;
  }
  /* The star we stand on, and close companions the data cannot place right as seen from it: a
     star in almost the same direction from the Sun (within 3 arcminutes) whose distance is
     measured separately, so that the error puts it far in front or behind (Toliman, Alpha
     Centauri B, would shine at magnitude -5 from Rigil Kentaurus, though it is 23 AU away and
     really outshines the full Moon). They are left out. */
  const here = (i) => i === sky.vp.i || sky.comp.has(i);
  /* The constellation a direction (galactic unit vector) falls in, by the IAU boundaries as seen
     from the Earth. The boundaries run along right ascension and declination, so the test is
     done flat in those: a ray from the point crosses the boundary an odd number of times when
     the point is inside. Right ascension in a boundary runs on past 180 degrees where it has to,
     and the two round the poles are closed over the pole. */
  function conOf(d) {
    const e = [0, 1, 2].map((k) => AG[0][k] * d[0] + AG[1][k] * d[1] + AG[2][k] * d[2]);
    const ra = (Math.atan2(e[1], e[0]) * 180) / Math.PI, dec = (Math.asin(Math.max(-1, Math.min(1, e[2]))) * 180) / Math.PI;
    const inside = (r, x) => {
      let k = false;
      for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const [xa, ya] = r[a], [xb, yb] = r[b];
        if (ya > dec !== yb > dec && x < ((xb - xa) * (dec - ya)) / (yb - ya) + xa) k = !k;
      }
      return k;
    };
    return cons.list.find((con) => [0, 360, -360, 720, -720].some((s) => inside(con.g, ra + s))) || null;
  }
  // The lines between the stars where they are now; a line to the star we stand on is left out.
  const qa = [0, 0, 0], qb = [0, 0, 0];
  function skyLines() {
    if (!cons || !scene.skyPos) return;
    const a = scene.skyPos.array, s = cons.segs;
    for (let j = 0; j < s.length; j += 2) {
      starAt(s[j], qa);
      starAt(s[j + 1], qb);
      if (here(s[j])) qa.splice(0, 3, ...qb);
      if (here(s[j + 1])) qb.splice(0, 3, ...qa);
      a.set([qa[0], qa[2], -qa[1], qb[0], qb[2], -qb[1]], j * 3);
    }
  }

  async function enterSky(sel) {
    const vp = vpOf(sel);
    if (!vp) return;
    if (state.mode !== "stjerner") setMode("stjerner", false);
    if (!same(sel, state.sel) && !(sel.kind === "sun" && state.sel?.kind === "sun")) select(sel);
    toggleFollow(false);
    await Promise.all([loadCons(), loadIds()]);
    if (sky) exitSky(false);
    const p0 = vp.at([0, 0, 0]), comp = new Set();
    if (vp.i >= 0) {
      for (let i = 0; i < n; i++) {
        if (i === vp.i || Math.abs(pos[i * 3] - p0[0]) > 0.5 || Math.hypot(pos[i * 3] - p0[0], pos[i * 3 + 1] - p0[1], pos[i * 3 + 2] - p0[2]) > 0.5) continue;
        const cos = (pos[i * 3] * p0[0] + pos[i * 3 + 1] * p0[1] + pos[i * 3 + 2] * p0[2]) / (S.d[i] * Math.hypot(...p0));
        if (cos > Math.cos((0.05 * Math.PI) / 180)) comp.add(i);
      }
    }
    sky = { sel, vp, comp, p: [0, 0, 0], lines: scene.skyLinesOn !== false };
    const h = new URLSearchParams(location.hash.slice(1));
    h.set("himmel", keyOf(sel));
    h.delete("velg");
    window.history.replaceState(null, "", `#${h}`);
    scene.setSky(true);
    scene.setStarsOn(skyOnly, true);
    scene.setStarOn(n, vp.i !== -1);
    scene.setStarsOn(comp, false);
    scene.holeMarks.visible = false;
    document.body.classList.add("sky");
    markSelected();
    // Look towards the Sun; from the Earth, towards Orion.
    const p = vp.at([0, 0, 0]), d = Math.hypot(...p);
    const look = vp.i === -1 || d < 1e-6 ? galDir(83.8, -1.2) : p.map((x) => -x / d);
    scene.controls.target.set(p[0], p[2], -p[1]);
    scene.camera.position.set(p[0] - look[0] * EPS, p[2] - look[2] * EPS, -p[1] + look[1] * EPS);
    scene.controls.minDistance = 0;
    skyPanel();
    skyLive();
  }
  function exitSky(back = true) {
    if (!sky) return;
    const s = sky;
    sky = null;
    scene.setSky(false);
    scene.setStarsOn(skyOnly, false);
    scene.setStarOn(n, false);
    if (s.vp.i >= 0) scene.setStarOn(s.vp.i, true);
    scene.setStarsOn(s.comp, true);
    scene.holeMarks.visible = state.bh;
    document.body.classList.remove("sky");
    markSelected();
    const h = new URLSearchParams(location.hash.slice(1));
    h.delete("himmel");
    if (state.sel) h.set("velg", keyOf(state.sel));
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    if (!back) return;
    // Pull out from the star.
    const p = s.vp.at([0, 0, 0]);
    scene.flyTo(p, state.sel ? viewDistance(state.sel, p) : 6, 2400);
    if (state.sel) {
      toggleFollow(true);
      dossier(state.sel);
    } else {
      toggleFollow(false);
      side();
    }
  }
  $("#gl").addEventListener("wheel", (e) => {
    if (!sky) return;
    e.preventDefault();
    scene.setFov(scene.camera.fov * Math.exp((e.deltaMode === 1 ? 33 : 1) * e.deltaY * 0.0012));
  }, { passive: false });

  const skyTitle = () => (sky.vp.i === -1 ? tr("Himmelen fra jorda", "The sky from the Earth") : `${tr("Himmelen fra", "The sky from")} ${nameOf(sky.sel)}`);
  function skyPanel() {
    panel.hidden = false;
    const home = sky.vp.i === -1;
    panel.innerHTML = `<div class="kicker">${tr("Himmelen herfra", "The sky from here")}</div><h2>${esc(skyTitle())}</h2>
      ${liveBox(home ? [tr("Klarest", "Brightest"), tr("Nest klarest", "Next brightest"), tr("Synlige for øyet", "Visible to the eye")] : [tr("Sola herfra", "The Sun from here"), tr("Klarest", "Brightest"), tr("Synlige for øyet", "Visible to the eye")])}
      <div class="row"><button type="button" class="btn primary" data-act="lines" aria-pressed="${sky.lines}">${tr("Stjernebilder", "Constellations")}</button><button type="button" class="btn ghost" data-act="skyexit">${tr("Tilbake", "Back")} <kbd>Esc</kbd></button></div>
      <p class="muted">${tr("Dra for å se deg rundt, og rull for å zoome. Spol tiden, så ser du stjernebildene endre seg over hundre tusen år.", "Drag to look round, and scroll to zoom. Run time to watch the constellations change over a hundred thousand years.")}</p>
      ${home ? "" : `<p class="muted">${tr("Strekene er stjernebildene slik vi kjenner dem fra jorda, tegnet mellom de samme stjernene. Jo lenger hjemmefra, jo mer forvridd blir de.", "The lines are the constellations as we know them from the Earth, drawn between the same stars. The farther from home, the more they are bent out of shape.")}</p>`}
      ${sky.comp.size ? `<p class="note">${tr("Utelatt", "Left out")}: ${[...sky.comp].map((i) => esc(starName(i) || idText(i))).join(", ")}. ${tr("Følgestjernen er så nær at avstandene i dataene ikke er presise nok til å vise den riktig herfra.", "The companion is so close that the distances in the data are not precise enough to show it right from here.")}</p>` : ""}
      <p class="note">${tr("Stjerner lenger ute enn 326 lysår er med bare når de er synlige for øyet fra jorda, så herfra kan himmelen være litt tommere enn den egentlig er. Strekene i stjernebildene er fra d3-celestial (Olaf Frohn, BSD-lisens).", "Stars farther out than 326 light years are included only when the eye can see them from the Earth, so from here the sky may be a little emptier than it really is. The constellation lines are from d3-celestial (Olaf Frohn, BSD licence).")}</p>`;
  }
  // How bright the stars look from here, the brightest, and the Sun among the constellations.
  function skyLive() {
    const live = $("#live");
    if (!live || !sky) return;
    const c = starCache(), q = sky.vp.at(sky.p);
    let seen = 0;
    const top = [[99, -1], [99, -1]];
    for (let i = 0; i < n; i++) {
      if (here(i)) continue;
      const dx = c[i * 3] - q[0], dy = c[i * 3 + 1] - q[1], dz = c[i * 3 + 2] - q[2];
      const m = mg[i] + 1.0857362 * Math.log(dx * dx + dy * dy + dz * dz) - 5;
      if (m < SKY_EYE) seen++;
      if (m < top[1][0]) {
        top[1] = [m, i];
        top.sort((a, b) => a[0] - b[0]);
      }
    }
    const ds = Math.hypot(...q), mSun = ds > 0 ? SUN.mg + 5 * Math.log10(ds) - 5 : -99;
    if (sky.vp.i !== -1 && mSun < SKY_EYE) seen++;
    const star = ([m, i]) => `${esc(starName(i) || idText(i))} <span class="muted">${nf1.format(m)}</span>`;
    const cells = [];
    if (sky.vp.i === -1) cells.push([tr("Klarest", "Brightest"), star(top[0])], [tr("Nest klarest", "Next brightest"), star(top[1])]);
    else {
      // Which constellation the Sun is in, by the boundaries drawn from the Earth: from a star
      // nearby, the stars behind it are almost where we see them.
      const con = conOf([-q[0] / ds, -q[1] / ds, -q[2] / ds]);
      const where = con ? ` ${tr("i", "in")} ${esc(con.name)}` : "";
      cells.push([tr("Sola herfra", "The Sun from here"), `${tr("størrelse", "magnitude")} ${nf1.format(mSun)}${where}${mSun > SKY_EYE ? ` <span class="muted">${tr("(for svak for øyet)", "(too faint for the eye)")}</span>` : ""}`, true],
        [tr("Klarest", "Brightest"), mSun < top[0][0] ? `${tr("Sola", "The Sun")} <span class="muted">${nf1.format(mSun)}</span>` : star(top[0])]);
    }
    cells.push([tr("Synlige for øyet", "Visible to the eye"), nf.format(seen)]);
    live.innerHTML = cells.map(([k, v, wide]) => `<div${wide ? ' class="wide"' : ""}><span>${k}</span><b>${v}</b></div>`).join("");
  }
  // Labels in the sky: the Sun, the brightest named stars, the constellations.
  function skyLabels() {
    const placed = [];
    const q = sky.vp.at([0, 0, 0]);
    const put = (l, p, important = false) => {
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) return false;
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      const box = [[9, -8], [9, 8], [-w - 9, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find((b) => important || free(b));
      if (!box) return false;
      placed.push(box);
      l.el.hidden = false;
      l.el.style.transform = `translate(${box.x}px, ${box.y}px)`;
      return true;
    };
    if (sky.vp.i !== -1) put(sunLabel, [0, 0, 0], true);
    const lit = [];
    for (const l of starLabels) {
      if (here(l.sel.k)) continue;
      const p = starAt(l.sel.k, [0, 0, 0]);
      const m = mg[l.sel.k] + 5 * Math.log10(Math.max(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), 1e-6)) - 5;
      if (m < 2.5) lit.push([m, l, p]);
    }
    lit.sort((a, b) => a[0] - b[0]);
    let shown = 0;
    for (const [, l, p] of lit) if (shown < 25 && put(l, p)) shown++;
    if (!sky.lines) return;
    // A constellation's name where its stars are, as seen from here.
    for (const con of cons.list.slice().sort((a, b) => a.rank - b.rank)) {
      let x = 0, y = 0, z = 0;
      for (const i of con.stars) {
        if (here(i)) continue;
        const p = starAt(i, tmp), dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], dd = Math.hypot(dx, dy, dz);
        x += dx / dd;
        y += dy / dd;
        z += dz / dd;
      }
      const dd = Math.hypot(x, y, z);
      if (dd > 0) put(con, [q[0] + x / dd, q[1] + y / dd, q[2] + z / dd]);
    }
  }

  // ---------- who has heard us? ----------
  /* The radio bubble: television strong enough to get out through the ionosphere is usually
     dated to the Berlin Olympics in August 1936, and has gone out at the speed of light since.
     And the messages sent on purpose to other stars (Wikipedia's list of interstellar radio
     messages), each to the star in the data within 2 arcminutes and at about the distance given;
     where there is none (Messier 13, TZ Arietis), at the distance given. */
  const TV = 1936.58;
  let radio = null;
  async function loadRadio() {
    if (radio) return radio;
    const data = await fetch("data/meldinger.json").then((r) => r.json());
    const near = Math.cos(((2 / 60) * Math.PI) / 180);
    const list = data.meldinger.map((m) => {
      const g = galDir(m.ra, m.dec);
      const [y, mo = 1, da = 1] = m.sendt.split("-").map(Number);
      let best = -1, bd = near;
      for (let i = 0; i < n; i++) {
        const dot = (pos[i * 3] * g[0] + pos[i * 3 + 1] * g[1] + pos[i * 3 + 2] * g[2]) / S.d[i];
        if (dot > bd) {
          bd = dot;
          best = i;
        }
      }
      if (best >= 0 && Math.abs((S.d[best] * LY) / m.ly - 1) > 0.25) best = -1;
      return { name: (EN && m.navn_en) || m.navn, target: (EN && m.mal_en) || m.mal, wiki: m.wiki, sent: y, year: y + (mo - 1) / 12 + (da - 1) / 365.25,
        i: best, fixed: best < 0 ? g.map((x) => (x * m.ly) / LY) : null };
    });
    const labels = new Map();
    for (const m of list) {
      if (m.i < 0 || labels.has(m.i)) continue;
      const el = mkLabel(m.target, "radio");
      el.hidden = true;
      labels.set(m.i, { el });
    }
    const bubble = { el: mkLabel("", "bubble") };
    bubble.el.hidden = true;
    radio = { list, labels, bubble };
    scene.setRadio(list.length);
    scene.showRadio(state.radio);
    return radio;
  }
  const targetAt = (m, out = [0, 0, 0]) => (m.i >= 0 ? starAt(m.i, out) : ((out[0] = m.fixed[0]), (out[1] = m.fixed[1]), (out[2] = m.fixed[2]), out));
  const arrival = (m) => m.year + Math.hypot(...targetAt(m)) * LY;
  const yearOf = (y) => (y > 9999 ? nf.format(Math.floor(y)) : String(Math.floor(y)));
  function msgStatus(m, y = starYear()) {
    const a = arrival(m);
    if (y < m.year) return tr(`sendes ${m.sent}`, `to be sent in ${m.sent}`);
    return a <= y ? tr(`kom fram ${yearOf(a)}`, `arrived ${yearOf(a)}`) : tr(`kommer fram ${yearOf(a)}`, `arrives ${yearOf(a)}`);
  }
  const bubbleR = (y = starYear()) => Math.max(0, (y - TV) / LY);
  function radioFrame() {
    const y = starYear();
    scene.updateRadio(bubbleR(y), radio.list.map((m) => {
      const to = targetAt(m), d = Math.hypot(...to), t = Math.max(0, (y - m.year) / LY);
      return [t >= d ? null : to.map((x) => (x * t) / d), to];
    }));
  }
  async function setRadioOn(on) {
    state.radio = on;
    $("#toggle-radio").setAttribute("aria-pressed", String(on));
    const h = new URLSearchParams(location.hash.slice(1));
    on ? h.set("radio", "1") : h.delete("radio");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    scene.showRadio(on);
    if (on) await loadRadio();
    if (state.radio !== on) return;
    side();
    if (on && !state.sel && !sky) scene.flyTo([0, 0, 0], Math.max(80, bubbleR() * 4.5));
  }
  $("#toggle-radio").addEventListener("click", () => setRadioOn(!state.radio));
  loadRadio();

  function radioPanel() {
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Hvem har hørt oss?", "Who has heard us?")}</div><h2 id="radio-h"></h2>
      ${liveBox([tr("Boblen", "The bubble"), tr("Stjerner inni", "Stars inside"), tr("Planetsystemer", "Planetary systems")])}
      <p class="muted">${tr("Fjernsyn sterkt nok til å slippe ut gjennom ionosfæren regnes ofte fra OL i Berlin i august 1936. Siden har fjernsyn, radio og radar lekket ut med lysets fart, og boblen vokser med ett lysår i året. Men lekkasjen svekkes med kvadratet av avstanden: med mottakere som våre egne ville den druknet i støy lenge før kanten av boblen.",
        "Television strong enough to get out through the ionosphere is usually dated to the Berlin Olympics in August 1936. Since then television, radio and radar have leaked out at the speed of light, and the bubble grows by a light year every year. But the leak weakens with the square of the distance: with receivers like our own it would drown in noise long before the edge of the bubble.")}</p>
      <p class="muted">${tr("De rettede meldingene er mye sterkere i én retning. Den lyse delen av strekene er så langt de har kommet. Spol tiden for å se dem reise.", "The messages sent on purpose are much stronger in one direction. The bright part of each line is how far it has come. Run time to watch them travel.")}</p>
      <div class="kicker" style="margin-top:12px">${tr("Meldinger sendt mot stjerner", "Messages sent to stars")}</div>
      <ul class="list stack" id="radio-list"></ul>
      <p class="note">${tr("Meldingene: Wikipedia, «List of interstellar radio messages». Avstandene er fra stjernekartet; Messier 13 og TZ Arietis er ikke med i det og har avstanden fra Wikipedia.", "The messages: Wikipedia, “List of interstellar radio messages”. The distances are from the star map; Messier 13 and TZ Arietis are not in it and have the distance from Wikipedia.")}</p>`;
    radioLive(true);
  }
  function radioLive(all = false) {
    const h = $("#radio-h"), live = $("#live");
    if (!h || !live || !radio) return;
    const y = starYear(), r = bubbleR(y);
    h.textContent = y < TV ? tr("Ingen fjernsyn ennå", "No television yet") : `${tr("Radioboblen er", "The radio bubble is")} ${nf.format(Math.round(r * LY))} ${LYW}`;
    const c = starCache();
    let stars = 0, systems = 0, planets = 0;
    for (let i = 0; i < n; i++) if (S.inSample[i] && c[i * 3] ** 2 + c[i * 3 + 1] ** 2 + c[i * 3 + 2] ** 2 < r * r) stars++;
    for (let k = 0; k < nsys; k++) if (Y.d[k] != null && Y.d[k] < r) (systems++, (planets += planetsOf[k].length));
    const cells = [[tr("Boblen", "The bubble"), `${nf.format(Math.round(r * LY))} ${LYW}`],
      [tr("Stjerner inni", "Stars inside"), r > 100 ? `${tr("alle", "all")} ${nf.format(stars)}` : nf.format(stars)],
      [tr("Planetsystemer", "Planetary systems"), `${nf.format(systems)} <span class="muted">${nf.format(planets)} ${PLW}</span>`]];
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
    if (!all && Math.floor(y) === radio.shownYear) return;
    radio.shownYear = Math.floor(y);
    const order = radio.list.slice().sort((a, b) => arrival(a) - arrival(b));
    $("#radio-list").innerHTML = order.map((m) => `<li><button type="button" ${m.i >= 0 ? `data-pick="star:${m.i}"` : "disabled"}><span>${esc(m.target)}</span><small>${esc(m.name)}, ${m.sent} · ${msgStatus(m, y)}</small></button></li>`).join("");
  }
  // Labels: the bubble's edge, and the stars messages are sent to.
  function radioLabels(put) {
    const r = bubbleR();
    if (r > 0) {
      radio.bubble.el.textContent = `${tr("Radioboblen", "The radio bubble")} · ${nf.format(Math.round(r * LY))} ${LYW}`;
      put(radio.bubble, [0, 0, r], true);
    }
    for (const [i, l] of radio.labels) if (!same(state.sel, { kind: "star", k: i })) put(l, starAt(i, [0, 0, 0]));
  }

  const wikiCache = new Map();
  function wiki(lang, title) {
    const key = `${lang}:${title}`;
    if (!wikiCache.has(key)) {
      wikiCache.set(key, fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
        .then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    return wikiCache.get(key);
  }
  // Only an article about a star or a planetary system: a name like Castor or Mira also means
  // other things.
  const ABOUT = /stjerne|stjernebilde|dvergstjerne|planet|\bstar\b|stellar|binary|dwarf|giant|exoplanet|system/i;
  async function story(sel, tries, none) {
    const box = $("#wiki");
    if (EN) tries = tries.filter((t) => t[0] === "en").map(([l, t]) => [l, t]);
    for (const [lang, title, note] of tries) {
      if (!title) continue;
      const s = await wiki(lang, title);
      if (!same(state.sel, sel) && !(state.sel?.kind === "sun" && sel.kind === "sun")) return;
      if (s && s.extract && s.type !== "disambiguation" && ABOUT.test(`${s.description || ""} ${s.extract}`)) {
        const img = s.thumbnail?.source;
        box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
          <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
          <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the full article ↗")}</a>
          <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
        return;
      }
    }
    box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${esc(none)}</p>`;
  }

  const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>`;
  const buttons = (extra = "") => `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}" title="${tr("Kameraet følger målet (F)", "The camera follows the target (F)")}">${state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera")}</button>${extra}<button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Release")} <kbd>Esc</kbd></button></div>`;
  const liveBox = (cells) => `<div class="live" id="live">${cells.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;
  const SUNW = tr("sola", "the Sun");
  const lum = (m) => Math.pow(10, -0.4 * (m - SUN.mg));
  const lumText = (x) => (x >= 10 ? `${nf.format(Math.round(x))} × ${SUNW}` : x >= 0.01 ? `${nfs.format(x)} × ${SUNW}` : `1/${nf.format(Math.round(1 / x))} ${tr("av sola", "of the Sun")}`);

  // Closest approach to the Sun, with straight-line motion (good for a few hundred thousand years).
  function closest(i) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], v = [vel[i * 3] * KMS_PC_YR, vel[i * 3 + 1] * KMS_PC_YR, vel[i * 3 + 2] * KMS_PC_YR];
    const vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
    if (!vv) return null;
    const t = -(p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / vv;
    return { year: EPOCH + t, d: Math.hypot(p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t) };
  }

  const BH_KIND = EN ? { sovende: "Dormant black hole", røntgen: "Black hole in an X-ray binary", supermassivt: "Supermassive black hole" } : { sovende: "Sovende svart hull", røntgen: "Svart hull i en røntgendobbeltstjerne", supermassivt: "Supermassivt svart hull" };
  const BH_NOTE = EN ? {
    sovende: "No gas falls in, so the hole is completely dark. Gaia found it because the companion star wobbles back and forth round something invisible and heavy.",
    røntgen: "The hole tears gas off a companion star. The gas gets so hot before it falls in that it shines in X-rays. BlackCAT has both confirmed black holes and candidates.",
    supermassivt: "The centre of the Milky Way. The stars round it move in orbits that only such a heavy, small object can hold.",
  } : {
    sovende: "Ingen gass faller inn, så hullet er helt mørkt. Gaia fant det fordi følgestjernen vugger fram og tilbake rundt noe usynlig og tungt.",
    røntgen: "Hullet river gass av en følgestjerne. Gassen blir så varm før den faller inn at den lyser i røntgen. BlackCAT har både bekreftede svarte hull og kandidater.",
    supermassivt: "Sentrum av Melkeveien. Stjernene rundt det går i baner som bare et så tungt og lite objekt kan holde.",
  };
  async function dossier(sel) {
    if (sky) return skyPanel();
    panel.hidden = false;
    if (sel.kind === "bh") {
      const b = BH[sel.k];
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${esc(BH_KIND[b.slag])}</div><h2>${esc(b.navn)}</h2>
        ${b.katalog ? `<div class="sub mono">${esc(b.katalog)}</div>` : ""}
        ${buttons(b.slag === "supermassivt" ? `<button type="button" class="btn bh" data-act="bhpage">${tr("Åpne svarte hull", "Open black holes")}</button>` : "")}
        ${facts([
          [tr("Avstand", "Distance"), `${b.omtrent ? tr("omtrent ", "about ") : ""}${lyText(b.d)}`],
          [tr("Masse", "Mass"), b.masse ? `${b.masse >= 1e6 ? `${nf1.format(b.masse / 1e6)} ${tr("millioner", "million")}` : nfs.format(b.masse)} ${tr("solmasser", "solar masses")}` : `<span class="muted">${tr("ikke i katalogen", "not in the catalogue")}</span>`, true],
          [tr("Kilde", "Source"), cite(b.kilde)],
        ])}
        <p class="muted">${esc(BH_NOTE[b.slag])}</p>
        ${b.slag === "supermassivt" ? `<p class="muted">${tr("Stjernene rundt det og lyset som bøyes, ser du på siden om svarte hull.", "The stars round it and the bending light are on the black holes page.")}</p>` : ""}
        <div id="wiki" class="wiki"></div>`;
      story(sel, b.wiki ? [["no", b.wiki], ["en", b.wiki, "fra engelsk Wikipedia"]] : [], tr("Ingen egen artikkel om dette svarte hullet.", "No article of its own about this black hole."));
      return;
    }
    if (sel.kind === "sun") {
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Stjerne · Gul dverg (G2)", "Star · Yellow dwarf (G2)")}</div><h2>${tr("Sola", "The Sun")}</h2>${buttons(skyButton(sel))}
        ${facts([[tr("Temperatur", "Temperature"), tr("5 772 K", "5,772 K")], [tr("Farge (BP−RP)", "Colour (BP−RP)"), tr("0,82", "0.82")], [tr("Absolutt størrelse (G)", "Absolute magnitude (G)"), tr("4,67", "4.67")], [tr("Alder", "Age"), tr("4,6 milliarder år", "4.6 billion years")],
          [tr("Fart rundt Melkeveien", "Speed round the Milky Way"), tr("omtrent 230 km/s, mot høyre i bildet", "about 230 km/s, towards the right of the picture")]])}
        <p class="muted">${tr("Alle avstander og farter på dette nivået er målt fra sola.", "Every distance and speed on this level is measured from the Sun.")}</p><div id="wiki" class="wiki"></div>`;
      story(sel, [["no", "Solen"], ["en", "Sun", "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
      return;
    }
    if (sel.kind === "star") {
      const i = sel.k, f = flags[i], c = col[i], m = mg[i], hip = f & F.hipparcos;
      const nm = nameOfStar.get(i), sys = sysOfStar.get(i);
      const temp = temperature(c), cl = closest(i);
      const rv = f & F.rv || 0;
      await loadIds();
      if (!same(state.sel, sel) || sky) return;
      const title = nm?.name || (sys != null ? Y.navn[sys] : idText(i));
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${esc(TYPE_ONE[S.type[i]])}</div><h2>${esc(title)}</h2>
        ${nm ? `<div class="sub mono">${esc(nm.short)} · ${esc(idText(i))}</div>` : sys != null && title !== idText(i) ? `<div class="sub mono">${esc(idText(i))}</div>` : ""}
        ${liveBox([tr("Avstand", "Distance"), tr("Sett herfra", "Seen from here"), tr("Fart", "Speed")])}${buttons((sys != null ? `<button type="button" class="btn" data-act="system" data-k="${sys}">${tr("Planetene", "The planets")} (${planetsOf[sys].length})</button>` : "") + skyButton(sel))}
        ${facts([
          ["Type", `${TYPER[S.type[i]]} <span class="muted">${tr("(anslått fra farge og lysstyrke)", "(estimated from colour and brightness)")}</span>`, true],
          [tr("Temperatur", "Temperature"), EN ? `${temp.sure ? "about" : "roughly"} ${nf.format(Math.round(temp.t / 100) * 100)} K <span class="muted">(from the colour)</span>` : `${temp.sure ? "" : "grovt "}omtrent ${nf.format(Math.round(temp.t / 100) * 100)} K <span class="muted">(fra fargen)</span>`, true],
          [tr("Lysstyrke", "Luminosity"), `${lumText(lum(m))} <span class="muted">${tr("(i Gaias G-bånd)", "(in Gaia&#39;s G band)")}</span>`, true],
          [tr("Absolutt størrelse (G)", "Absolute magnitude (G)"), nf2.format(m)],
          [tr("Farge (BP−RP)", "Colour (BP−RP)"), nf2.format(c)],
          cl && rv ? [tr("Nærmest sola", "Closest to the Sun"), `${lyText(cl.d)} ${inYears(cl.year - NOW)} <span class="muted">${tr("(rett linje)", "(straight line)")}</span>`, true] : null,
          !rv ? [tr("Bevegelse", "Motion"), `<span class="muted">${tr("Bare farten på tvers av synslinja er målt, ikke farten mot eller fra oss.", "Only the speed across the line of sight is measured, not the speed towards or away from us.")}</span>`, true] : null,
          radio?.list.some((m) => m.i === i) ? [tr("Melding fra jorda", "Message from Earth"), radio.list.filter((m) => m.i === i).map((m) => `${esc(m.name)} ${m.sent}, ${msgStatus(m)}`).join("<br>"), true] : null,
          [tr("Kilde", "Source"), hip ? `Hipparcos <span class="muted">${tr("(Gaia måler ikke så klare stjerner; farge og lysstyrke er omregnet)", "(Gaia does not measure stars this bright; colour and brightness are converted)")}</span>` : "ESA Gaia DR3", true],
          f & F.utenfor ? [tr("Utvalget", "Sample"), `<span class="muted">${f & F.navn ? tr("Lenger unna enn 100 parsec. Med fordi den har et offisielt navn, men ikke med i grafene.", "Further away than 100 parsecs. Included because it has an official name, but not in the charts.")
            : tr("Lenger unna enn 100 parsec. Med fordi den er synlig for øyet fra jorda, men bare i himmelen sett fra en stjerne.", "Further away than 100 parsecs. Included because the eye can see it from the Earth, but only in the sky seen from a star.")}</span>`, true] : null,
        ])}
        <div id="wiki" class="wiki"></div>`;
      const t = nm?.name || (sys != null ? Y.navn[sys] : null);
      story(sel, t ? [["no", t], ["en", `${t} (star)`, "fra engelsk Wikipedia"], ["en", t, "fra engelsk Wikipedia"]] : [],
        t ? tr("Ingen artikkel om denne.", "No article about this one.") : tr("Den har ikke noe navn, bare et nummer i katalogen, og ingen artikkel.", "It has no name, only a catalogue number, and no article."));
      return;
    }
    const k = sel.k, pl = planetsOf[k].slice().sort((a, b) => (P.per[a] ?? 1e9) - (P.per[b] ?? 1e9));
    const star = Y.stjerne[k];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Planetsystem", "Planetary system")} · ${pl.length} ${pl.length === 1 ? "planet" : PLW}</div><h2>${esc(Y.iau[k] || Y.navn[k])}</h2>
      ${Y.iau[k] ? `<div class="sub mono">${esc(Y.navn[k])}</div>` : ""}
      ${liveBox([tr("Avstand", "Distance"), tr("Første funn", "First found"), tr("Stjernen", "The star")])}${buttons((star >= 0 ? `<button type="button" class="btn" data-act="star" data-k="${star}">${tr("Stjernen", "The star")}</button>` : "") + skyButton(sel))}
      ${systemDiagram(k, pl)}
      <table class="planets"><thead><tr>${tr("<th>Planet</th><th>Funnet</th><th>Omløp</th><th>Radius</th><th>Masse</th>", "<th>Planet</th><th>Found</th><th>Period</th><th>Radius</th><th>Mass</th>")}</tr></thead><tbody>
      ${pl.map((i) => `<tr><td><i style="background:${METHOD_COLORS[P.metode[i]]}"></i>${esc(P.navn[i].replace(Y.navn[k], "").trim() || P.navn[i])}</td><td>${P.aar[i]}</td>
        <td>${P.per[i] != null ? (P.per[i] < 1000 ? `${nfs.format(P.per[i])} d` : `${nfs.format(P.per[i] / 365.25)} ${tr("år", "yr")}`) : "–"}</td>
        <td>${P.r[i] != null ? nfs.format(P.r[i]) : "–"}</td><td>${P.m[i] != null ? `${P.minst[i] ? "≥ " : ""}${nfs.format(P.m[i])}` : "–"}</td></tr>`).join("")}
      </tbody></table>
      <p class="note">${tr("Radius og masse i forhold til jorda, bare der de er målt. «≥» er minstemasse: metoden ser ikke hvor skrått banen ligger.", "Radius and mass relative to Earth, only where measured. “≥” is a minimum mass: the method cannot see how tilted the orbit is.")}</p>
      ${facts([
        Y.spek[k] ? [tr("Spektraltype", "Spectral type"), Y.spek[k]] : null,
        Y.teff[k] ? [tr("Temperatur", "Temperature"), `${nf.format(Math.round(Y.teff[k]))} K`] : null,
        Y.rad[k] ? ["Radius", `${nfs.format(Y.rad[k])} × ${SUNW}`] : null,
        Y.masse[k] ? [tr("Masse", "Mass"), `${nfs.format(Y.masse[k])} × ${SUNW}`] : null,
        Y.hz[k] ? [tr("Beboelig sone", "Habitable zone"), `${nfs.format(Y.hz[k][0])}–${nfs.format(Y.hz[k][1])} AU <span class="muted">${tr("(omtrentlig: der vann kan være flytende)", "(approximate: where water can be liquid)")}</span>`, true] : null,
        Y.stjerner[k] > 1 ? [tr("Stjerner i systemet", "Stars in the system"), String(Y.stjerner[k])] : null,
        [tr("Funnet med", "Found by"), [...new Set(pl.map((i) => methods[P.metode[i]].name))].join(", ")],
        [tr("Kilde", "Source"), "NASA Exoplanet Archive"],
      ])}
      <div id="wiki" class="wiki"></div>`;
    story(sel, [["no", Y.iau[k]], ["en", Y.iau[k] ? `${Y.iau[k]} (star)` : null, "fra engelsk Wikipedia"], ["en", Y.navn[k], "fra engelsk Wikipedia"]], tr("Ingen artikkel om dette systemet.", "No article about this system."));
  }

  /* The system seen from above: orbits as circles (their tilt and shape are left out), the
     habitable zone in green, Earth's orbit dashed for scale. Where each planet is on its orbit
     is not known, so they are spread round evenly. */
  function systemDiagram(k, pl) {
    const mass = Y.masse[k] || 1;
    const a = pl.map((i) => P.a[i] ?? (P.per[i] != null ? Math.cbrt(mass * (P.per[i] / 365.25) ** 2) : null));
    const known = a.filter((x) => x != null);
    if (!known.length) return "";
    const hz = Y.hz[k];
    const outer = Math.max(...known, hz ? Math.min(hz[1], Math.max(...known) * 3) : 0) * 1.12;
    const inner = Math.min(...known);
    // A square-root scale when the orbits span much more than a factor of 30.
    const sq = outer / inner > 30;
    const R = 88, sc = (x) => (sq ? Math.sqrt(x / outer) : x / outer) * R;
    const rings = (r, cls) => `<circle cx="100" cy="100" r="${sc(r).toFixed(1)}" class="${cls}"/>`;
    let svg = `<svg class="system" viewBox="0 0 200 200" role="img" aria-label="${tr("Banene i systemet sett ovenfra", "The orbits in the system seen from above")}">`;
    if (hz) svg += `<circle cx="100" cy="100" r="${((sc(hz[0]) + sc(Math.min(hz[1], outer))) / 2).toFixed(1)}" class="hz" stroke-width="${Math.max(1, sc(Math.min(hz[1], outer)) - sc(hz[0])).toFixed(1)}"/>`;
    if (outer > 1 && inner < 1 * 8) svg += rings(1, "earth");
    svg += `<circle cx="100" cy="100" r="3" class="star" style="fill:${Y.teff[k] ? `rgb(${starColor(1.5 - (Y.teff[k] - 3000) / 3000).map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)).join(",")})` : "#fff1d6"}"/>`;
    pl.forEach((i, j) => {
      if (a[j] == null) return;
      const ang = j * 2.39996, r = sc(a[j]);
      const size = P.r[i] != null ? Math.max(2, Math.min(6, 1.6 + Math.log2(1 + P.r[i]))) : 2.6;
      svg += rings(a[j], "orbit") + `<circle cx="${(100 + r * Math.cos(ang)).toFixed(1)}" cy="${(100 + r * Math.sin(ang)).toFixed(1)}" r="${size.toFixed(1)}" style="fill:${METHOD_COLORS[P.metode[i]]}"/>`;
    });
    svg += `</svg>`;
    return `<figure class="system-fig">${svg}<figcaption>${EN ? `Seen from above${sq ? ", square-root scale" : ""}. Green: habitable zone. Dashed: Earth&#39;s orbit. Where the planets are on their orbits is not known.` : `Sett ovenfra${sq ? ", kvadratrotskala" : ""}. Grønt: beboelig sone. Stiplet: jordas bane. Hvor planetene er i banene sine, er ikke kjent.`}</figcaption></figure>`;
  }

  function dossierLive() {
    const live = $("#live"), sel = state.sel;
    if (!live || !sel || sel.kind === "sun") return;
    const cells = [];
    if (sel.kind === "star") {
      const i = sel.k, p = starAt(i, [0, 0, 0]), d = Math.hypot(...p);
      const app = mg[i] + 5 * Math.log10(d) - 5;
      const v = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
      cells.push([tr("Avstand", "Distance"), lyText(d)], [app < 6 ? tr("Synlig for øyet", "Visible to the eye") : tr("Sett herfra", "Seen from here"), `${tr("størrelse", "magnitude")} ${nf1.format(app)}`],
        [tr("Fart", "Speed"), flags[i] & F.rv ? `${nf1.format(v)} km/s` : `≥ ${nf1.format(v)} km/s`]);
    } else {
      const k = sel.k;
      cells.push([tr("Avstand", "Distance"), Y.d[k] != null ? lyText(Y.d[k]) : tr("ukjent", "unknown")], [tr("Første funn", "First found"), String(Y.aar[k])],
        [tr("Stjernen", "The star"), Y.teff[k] ? `${nf.format(Math.round(Y.teff[k]))} K` : "–"]);
    }
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  // ---------- side panels ----------
  function side() {
    if (state.sel || sky) return;
    if (state.radio && radio) return radioPanel();
    panel.hidden = false;
    if (state.mode === "stjerner") {
      const near = [];
      for (let i = 0; i < n && near.length < 12; i++) near.push(i);
      panel.innerHTML = `<div class="kicker">${tr("Nabolaget", "The neighbourhood")}</div><h2>${nf.format(meta.i_utvalget)} ${tr("stjerner innenfor 326 lysår", "stars within 326 light years")}</h2>
        <p class="muted">${tr("Hver prikk er en ekte stjerne, målt av romteleskopet Gaia. Fargen er stjernens egen. Spol tiden for å se dem bevege seg.", "Every dot is a real star, measured by the Gaia space telescope. The colour is the star&#39;s own. Run time to watch them move.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("De nærmeste", "The nearest")}</div>
        <ul class="list">${near.map((i) => `<li><button type="button" data-pick="star:${i}"><span>${esc(starName(i) || (ids ? idText(i) : "…"))}</span><small>${lyText(S.d[i])}</small></button></li>`).join("")}</ul>`;
      if (!ids) loadIds().then(() => !state.sel && state.mode === "stjerner" && side());
    } else {
      const order = Array.from({ length: nsys }, (_, k) => k).filter((k) => Y.d[k] != null).sort((a, b) => Y.d[a] - Y.d[b]).slice(0, 12);
      panel.innerHTML = `<div class="kicker">${tr("Eksoplanetene", "The exoplanets")}</div><h2>${nf.format(P.n)} ${tr("kjente planeter rundt andre stjerner", "known planets round other stars")}</h2>
        <p class="muted">${tr("Hvert punkt er en stjerne med planeter, farget etter metoden den første ble funnet med. Spill av funnene fra 1989 til i dag.", "Every point is a star with planets, coloured by the method the first was found with. Play the discoveries from 1989 to today.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("De nærmeste systemene", "The nearest systems")}</div>
        <ul class="list">${order.map((k) => `<li><button type="button" data-pick="sys:${k}"><span>${esc(Y.iau[k] || Y.navn[k])}</span><small>${lyText(Y.d[k])} · ${planetsOf[k].length} ${planetsOf[k].length === 1 ? "planet" : PLW}</small></button></li>`).join("")}</ul>`;
    }
  }
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) actions[act.dataset.act]?.(act);
  });
  const actions = {
    follow: () => toggleFollow(),
    release: () => select(null),
    system: (b) => goTo({ kind: "sys", k: Number(b.dataset.k) }),
    star: (b) => goTo({ kind: "star", k: Number(b.dataset.k) }),
    bhpage: () => W.warpTo(5, 3, "#select=Sgr%20A*"),
    sky: () => enterSky(state.sel),
    skyexit: () => exitSky(),
    lines: (b) => {
      sky.lines = !sky.lines;
      scene.showSkyLines(sky.lines);
      b.setAttribute("aria-pressed", String(sky.lines));
    },
  };
  function setBh(on) {
    state.bh = on;
    scene.holeMarks.visible = on;
    $("#toggle-bh").setAttribute("aria-pressed", String(on));
    if (!on && state.sel?.kind === "bh") select(null);
  }
  $("#toggle-bh").addEventListener("click", () => setBh(!state.bh));

  // ---------- pointer ----------
  const canvas = $("#gl"), tip = $("#tip");
  function pickAt(x, y, radius) {
    if (state.bh && !sky) {
      const h = scene.nearest(x, y, NB, (k, out) => ((out[0] = BH[k].p[0]), (out[1] = BH[k].p[1]), (out[2] = BH[k].p[2]), true), radius + 4);
      if (h.k >= 0) return { kind: "bh", k: h.k };
    }
    const sun = sky?.vp.i === -1 ? { k: -1 } : scene.nearest(x, y, 1, (k, out) => ((out[0] = out[1] = out[2] = 0), true), radius + 2);
    if (state.mode === "planeter") {
      const s = scene.nearest(x, y, nsys, (k, out) => {
        if (!sysVis[k] || Y.x[k] == null) return false;
        out[0] = Y.x[k]; out[1] = Y.y[k]; out[2] = Y.z[k];
        return true;
      }, radius + 2);
      if (s.k >= 0 && (sun.k < 0 || s.d2 < sun.d2)) return { kind: "sys", k: s.k };
      return sun.k >= 0 ? { kind: "sun" } : null;
    }
    const c = starCache();
    const s = scene.nearest(x, y, n, (i, out) => {
      if (!vis[i] || (sky ? here(i) : skyOnlyMask[i])) return false;
      out[0] = c[i * 3]; out[1] = c[i * 3 + 1]; out[2] = c[i * 3 + 2];
      return true;
    }, radius);
    if (sun.k >= 0 && (s.k < 0 || sun.d2 <= s.d2)) return { kind: "sun" };
    return s.k >= 0 ? { kind: "star", k: s.k } : null;
  }
  let down = null, hoverXY = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (sky || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 8);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 6);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    const from = sky && sky.vp.at([0, 0, 0]), far = (p) => lyText(Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]));
    const what = sky && sel.kind === "sun" ? `${tr("Vår egen stjerne", "Our own star")} · ${far([0, 0, 0])}`
      : sky ? `${TYPE_ONE[S.type[sel.k]]} · ${far(starAt(sel.k, tmp))}`
      : sel.kind === "sun" ? tr("Vår egen stjerne", "Our own star") : sel.kind === "bh" ? `${BH_KIND[BH[sel.k].slag]} · ${lyText(BH[sel.k].d)}` : sel.kind === "sys"
      ? `${planetsOf[sel.k].length} ${planetsOf[sel.k].length === 1 ? "planet" : PLW} · ${Y.d[sel.k] != null ? lyText(Y.d[sel.k]) : ""}`
      : `${TYPE_ONE[S.type[sel.k]]} · ${lyText(Math.hypot(...starAt(sel.k, tmp)))}`;
    tip.innerHTML = `<b>${esc(sel.kind === "star" && !starName(sel.k) ? tr("Stjerne uten navn", "Unnamed star") : nameOf(sel))}</b><span>${esc(what)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const entries = [{ sel: { kind: "sun" }, text: "sola solen sun", label: tr("Sola", "Sun"), sub: tr("Vår egen stjerne", "Our own star") }];
  for (const [i, name, short] of named) entries.push({ sel: { kind: "star", k: i }, text: `${name} ${short}`.toLowerCase(), label: name, sub: `${short} · ${lyText(S.d[i])}` });
  for (let k = 0; k < nsys; k++) entries.push({ sel: { kind: "sys", k }, text: `${Y.navn[k]} ${Y.iau[k] || ""}`.toLowerCase(), label: sysName(k), sub: `${tr("Planetsystem", "Planetary system")} · ${planetsOf[k].length} ${planetsOf[k].length === 1 ? "planet" : PLW}${Y.d[k] != null ? ` · ${lyText(Y.d[k])}` : ""}` });
  BH.forEach((b, k) => entries.push({ sel: { kind: "bh", k }, text: `${b.navn} ${b.katalog || ""} svart hull black hole`.toLowerCase(), label: b.navn, sub: `${BH_KIND[b.slag]} · ${lyText(b.d)}` }));
  const planetEntries = P.navn.map((name, i) => ({ sel: { kind: "sys", k: P.sys[i] }, text: name.toLowerCase(), label: name, sub: `Planet · ${tr("funnet", "found")} ${P.aar[i]}` }));
  let hits = [], cursor = 0;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  const closeSearch = () => (search.hidden = true);
  function find(q) {
    q = q.trim().toLowerCase();
    if (q) {
      const starts = (e) => e.text.split(/\s+/).some((w) => w.startsWith(q)) || e.text.startsWith(q);
      const found = [...entries, ...planetEntries].filter((e) => e.text.includes(q));
      found.sort((a, b) => starts(b) - starts(a) || a.label.length - b.label.length);
      hits = found.slice(0, 10);
    } else {
      hits = ["Proxima Centauri", "Sirius", "Betelgeuse", "Polaris", "Vega"].map((nm) => entries.find((e) => e.label === nm)).filter(Boolean)
        .concat(["TRAPPIST-1", "51 Peg"].map((h) => entries.find((e) => e.sel.kind === "sys" && Y.navn[e.sel.k] === h)).filter(Boolean));
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits.map((e, k) => `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(e.label)}</span><small>${esc(e.sub)}</small></button></li>`).join("")
      : tr(`<li class="muted empty">Ingen treff blant de ${nf.format(named.length)} navngitte stjernene og ${nf.format(P.n)} planetene.</li>`, `<li class="muted empty">No match among the ${nf.format(named.length)} named stars and ${nf.format(P.n)} planets.</li>`);
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) => b.setAttribute("aria-selected", String(k === cursor)));
    } else if (e.key === "Enter" && hits[cursor]) {
      goTo(hits[cursor].sel);
    }
  });
  results.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) goTo(hits[Number(b.dataset.k)].sel);
  });
  search.addEventListener("click", (e) => e.target === search && closeSearch());
  function goTo(sel) {
    closeSearch();
    if (sel.kind === "bh") {
      setBh(true);
      return select(sel, true);
    }
    const mode = sel.kind === "sys" ? "planeter" : sel.kind === "star" ? "stjerner" : state.mode;
    if (mode !== state.mode) {
      state.sel = null;
      setMode(mode, false);
    }
    if (sel.kind === "star" && !vis[sel.k]) {
      clearFilters(FILTERS.stjerner);
      apply();
    }
    if (sel.kind === "sys" && !sysVis[sel.k]) {
      clearFilters(FILTERS.planeter);
      state.hidden.clear();
      setTime(clocks.planeter.max, clocks.planeter);
      apply();
    }
    select(sel, true);
  }

  // ---------- time controls, timeline and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.now != null) backToNow();
    else setWarp(Number(b.dataset.w));
  });
  const year = $("#year");
  let dragging = false;
  year.addEventListener("input", () => {
    dragging = true;
    setTime(Number(year.value));
  });
  year.addEventListener("change", () => (dragging = false));
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      search.hidden ? openSearch() : closeSearch();
      return;
    }
    if (e.target.closest("input[type=search], textarea")) {
      if (e.key === "Escape") closeSearch();
      return;
    }
    const w = WARPS[state.mode];
    if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clk().warp === 0 ? clk().before || w[1][0] : 0);
    } else if (["1", "2", "3", "4"].includes(e.key) && w[Number(e.key) - 1]) {
      setWarp(w[Number(e.key) - 1][0]);
    } else if (e.key.toLowerCase() === "f" && state.sel && !sky) {
      toggleFollow();
    } else if (e.key.toLowerCase() === "n") {
      backToNow();
    } else if (e.key.toLowerCase() === "b") {
      setBh(!state.bh);
    } else if (e.key.toLowerCase() === "r") {
      setRadioOn(!state.radio);
    } else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
      else if (sky) exitSky();
      else if (state.sel) select(null);
      else scene.flyTo([0, 0, 0], MODE_VIEW[state.mode]);
    }
  });
  $("#open-search").addEventListener("click", openSearch);
  $("#open-about").addEventListener("click", () => ($("#about").hidden = false));
  $("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
  $("#toggle-analysis").addEventListener("click", () => {
    const open = document.body.classList.toggle("no-analysis");
    $("#toggle-analysis").setAttribute("aria-pressed", String(!open));
    setTimeout(() => charts?.resize(), 50);
  });

  // ---------- about ----------
  $("#data-date").textContent = new Date(meta.hentet).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });
  for (const [id, v] of [["about-stars", meta.i_utvalget], ["about-hip", meta.fra_hipparcos], ["about-far", meta.utenfor], ["about-named", meta.navngitte],
    ["about-visible", meta.synlige_fjerne || 0], ["about-rv", meta.med_rv], ["about-planets", meta.planeter], ["about-systems", meta.systemer]]) $(`#${id}`).textContent = nf.format(v);

  // ---------- charts ----------
  charts = new StarCharts($("#analysis"), (key, value) => {
    if (key === "type" || key === "method") state[key] = state[key] === value ? null : value;
    else state[key] = value;
    applySoon();
  });
  setMode(["planeter"].includes(params.get("modus")) ? "planeter" : "stjerner", false);
  scene.camera.position.set(0, 140, 230);
  scene.setPivot({ minDistance: 0.002 });
  // Arriving from the solar system: start at its edge, close to the Sun, and pull out. From the
  // galaxies: start at the edge of this level and fly in.
  const arrived = W.arrival(3);
  if (arrived && !STILL) scene.camera.position.setLength(arrived.dir === "out" ? 0.0045 : scene.controls.maxDistance * 0.9);
  W.setupNav(3);
  const viewD = () => scene.camera.position.distanceTo(scene.controls.target);
  W.edges({ scene, level: 3, unit: 3.0856775814913673e16,
    out: { to: 4, at: () => !sky && viewD() >= scene.controls.maxDistance * 0.95 },
    inn: { to: 2, at: () => !sky && scene.camera.position.length() <= 0.006 } });

  // ---------- the frame ----------
  const clockEl = $("#clock"), statusEl = $("#status"), reticle = $("#reticle"), yearLabel = $("#year-label");
  let tick = 0, lastLive = 0, lastRadio = 0;
  document.body.classList.add("loaded");
  function frame(now) {
    const c = clk(), v = valueOf(c);
    if (v >= c.max && c.warp > 0) setWarp(0);
    if (v <= c.min && c.warp < 0) setWarp(0);
    scene.setTime(starYear() - EPOCH);
    if (state.mode === "planeter" && Math.floor(planetYear()) !== lastPlanetYear) apply();
    const selP = state.sel ? posOf(state.sel, [0, 0, 0]) : null;
    if (shownStar >= 0) scene.setMarker(1, selP);
    if (selP && state.following) scene.track(selP);
    if (sky) {
      scene.track(sky.vp.at(sky.p));
      skyLines();
    }
    if (state.radio && radio) radioFrame();
    scene.frame(now);
    if (state.radio && !state.sel && !sky && now - lastRadio > 1000) {
      radioLive();
      lastRadio = now;
    }
    if (sky) {
      reticle.hidden = true;
      if (now - lastLive > 1000) {
        skyLive();
        lastLive = now;
      }
    } else if (state.sel) {
      const s = selP && scene.screen(selP);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (now - lastLive > 250) {
        dossierLive();
        lastLive = now;
      }
    }
    if (tick % 2 === 0) drawLabels();
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      const sy = starYear();
      if (state.mode === "stjerner") {
        clockEl.textContent = yearText(sy);
        yearLabel.textContent = Math.abs(sy - NOW) < 1 ? tr("i dag", "today") : inYears(sy - NOW);
        statusEl.textContent = c.warp === 0 ? (Math.abs(sy - NOW) < 1 ? tr("I DAG", "TODAY") : "PAUSE") : tr("SIMULERT", "SIMULATED");
        statusEl.dataset.state = c.warp === 0 ? (Math.abs(sy - NOW) < 1 ? "live" : "pause") : "sim";
      } else {
        const py = Math.floor(planetYear());
        clockEl.textContent = `${tr("funnet til og med", "found up to")} ${py}`;
        yearLabel.textContent = String(py);
        statusEl.textContent = c.warp === 0 ? (py >= YEAR_NOW ? tr("I DAG", "TODAY") : "PAUSE") : tr("SPILLER", "PLAYING");
        statusEl.dataset.state = c.warp === 0 ? (py >= YEAR_NOW ? "live" : "pause") : "sim";
      }
      if (!dragging) year.value = v;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Links: #modus=planeter, #velg=Sirius | sys:TRAPPIST-1 | Sola.
  if (!STILL && !params.get("velg")) scene.flyTo([0, 0, 0], MODE_VIEW[state.mode], arrived ? 4200 : 2400);
  W.warpReady();
  T.setupTour(3, {
    home() {
      if (state.sel) select(null);
      if (state.mode !== "stjerner") setMode("stjerner", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.stjerner, 4200);
    },
    proxima: () => goTo(fromKey("Proxima Centauri")),
    trappist: () => goTo(fromKey("sys:TRAPPIST-1")),
  });
  const want = fromKey(params.get("velg"));
  if (params.get("svarte") === "1") setBh(true);
  if (params.get("radio") === "1") setRadioOn(true);
  const skyWant = fromKey(params.get("himmel"));
  if (skyWant) enterSky(skyWant);
  else if (want) goTo(want);
  window.__stj = { scene, state, S, Y, P, select, setMode, setWarp, setTime, clocks, named, apply, starAt, enterSky, exitSky, sky: () => sky };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

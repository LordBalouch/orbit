/* ORBIT, level 2: the solar system. Wires the data, the clock, the scene, the labels, the side
   panel and the charts. Same controls and look as level 1. */

import { SolScene, lin } from "./scene.js";
import { SolCharts } from "./charts.js";
import * as K from "./kepler.js";
import * as W from "../warp.js";
import * as T from "../tur.js";

const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat("nb-NO");
const nf1 = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 3 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const GROUP_COLORS = ["#fb7185", "#cbd5e1", "#f59e0b", "#a78bfa", "#22d3ee", "#fde047", "#64748b"];
const GROUP_ONE = ["Jordnært objekt", "Asteroide i hovedbeltet", "Jupiter-trojaner", "Kentaur", "Objekt i Kuiperbeltet", "Komet", "Småplanet"];
const GROUP_SIZE = [2.2, 1.9, 2.1, 2.6, 2.2, 2.6, 1.9];
const PLANET_COLORS = { Merkur: "#c8c3bc", Venus: "#f2d49b", Jorda: "#5aa9ff", Mars: "#ff7a4f", Jupiter: "#e8c39e", Saturn: "#f4e2a1", Uranus: "#9fe3f0", Neptun: "#6d8bff" };
const PLANET_SIZE = { Merkur: 7, Venus: 9, Jorda: 9, Mars: 8, Jupiter: 13, Saturn: 12, Uranus: 10, Neptun: 10 };
const CRAFT_COLOR = "#fbbf24";
const AU_KM = 149597870.7;
const LIGHT_S_PER_AU = 499.004784;
// The data is valid from the first satellite to 2050 (the planet table ends there).
const T_MIN = K.msOf(2436115.5), T_MAX = K.msOf(2469807.5);
const WARPS = [0, 1, 86400, 864000, 8640000];
const MODE_VIEW = { smaa: 7.5, planeter: 62, sonder: 230, naer: 3.2 };
// Near Earth: the three lists and their colours (same order as the side panel's tabs).
const NEAR_LISTS = [["risiko", "Størst risiko", "#fb7185"], ["naermest", "Kommer nærmest", "#f59e0b"], ["neste", "De neste", "#22d3ee"]];
const MOON_COLORS = { Månen: "#c8c3bc", Io: "#e8d27a", Europa: "#e3d6bd", Titan: "#d9a441", Triton: "#cfd8dc", Charon: "#b9aa9a" };
const LD_AU = 384400 / 149597870.7; // the Moon's mean distance, in AU
const TORINO = ["0: ingen fare som er verdt å nevne", "1: normalt, et treff er svært usannsynlig", "2: verdt å følge med på, et treff er svært usannsynlig",
  "3: verdt å følge med på", "4: verdt å følge med på", "5: truende", "6: truende", "7: truende", "8: sikkert treff", "9: sikkert treff", "10: sikkert treff"];

const dateNo = (ms, opts = { day: "numeric", month: "long", year: "numeric" }) => new Date(ms).toLocaleDateString("nb-NO", { ...opts, timeZone: "UTC" });
const isoDate = (s) => (s ? dateNo(Date.parse(s + "T00:00:00Z")) : "–");
const years = (y) => (y < 2 ? `${nf.format(Math.round(y * 365.25))} dager` : `${nf1.format(y)} år`);
const signal = (s) => (s < 120 ? `${nf.format(Math.round(s))} s` : s < 7200 ? `${nf1.format(s / 60)} min` : `${nf1.format(s / 3600)} t`);
const hex = (h) => lin(h);

async function load(name) {
  const r = await fetch(`data/sol/${name}.json`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, planets, S, craft, moons, near] = await Promise.all(["meta", "planeter", "smaa", "sonder", "maaner", "naer"].map(load));
  const NM = moons.length, NO = near.objekter.length;
  const n = S.navn.length;
  const D = { ...S, n };
  // Read the link before anything rewrites the address.
  const params = new URLSearchParams(location.hash.slice(1));

  // ---------- scene ----------
  const scene = new SolScene($("#gl"), { still: STILL });
  const el = new Float32Array(n * 6), ep = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    el.set([S.a[i], S.e[i], S.i[i], S.om[i], S.w[i], S.ma[i]], i * 6);
    ep[i] = S.ep[i];
  }
  const colors = new Float32Array(n * 3), sizes = new Float32Array(n);
  scene.setSmallBodies(n, el, ep, colors, sizes);
  const COMET_G = meta.grupper.indexOf("Kometer");
  scene.setCometFlags(Float32Array.from(D.gruppe, (g) => (g === COMET_G ? 1 : 0)));
  scene.enableFlare();

  // Markers: 0-7 the planets, 8.. the spacecraft.
  const NP = planets.length, NC = craft.length;
  // Last slot: the selected small body. The graphics card computes the small bodies in single
  // precision, which up close is off by a fraction of the view; the selected one is drawn from
  // JavaScript instead, exactly where the reticle is, and its own point is hidden.
  const SEL_SLOT = NP + NC;
  // Then the moons (shown only when their planet is close), then the objects near Earth.
  const MOON0 = SEL_SLOT + 1, NEAR0 = MOON0 + NM, NMARK = NEAR0 + NO;
  const mColors = new Float32Array(NMARK * 3), mSizes = new Float32Array(NMARK);
  planets.forEach((p, k) => {
    mColors.set(hex(PLANET_COLORS[p.navn]), k * 3);
    mSizes[k] = PLANET_SIZE[p.navn];
  });
  craft.forEach((c, k) => mColors.set(hex(CRAFT_COLOR), (NP + k) * 3));
  moons.forEach((m, j) => mColors.set(hex(MOON_COLORS[m.navn] || "#bdb6ab"), (MOON0 + j) * 3));
  // Each object near Earth in the colour of the first list it is on.
  const nearList = new Array(NO).fill(-1);
  NEAR_LISTS.forEach(([key], li) => near.lister[key].forEach(({ k }) => nearList[k] < 0 && (nearList[k] = li)));
  for (let k = 0; k < NO; k++) mColors.set(hex(NEAR_LISTS[Math.max(0, nearList[k])][2]), (NEAR0 + k) * 3);
  scene.setMarkers(mColors, mSizes);
  // True-size globes: 0-7 the planets, 8 the Sun. Saturn's rings lie in its equator.
  const AU_M = 1.495978707e11, SUN_R = 6.957e8 / AU_M;
  const radiusAU = planets.map((p) => (p.radius || 6e6) / AU_M);
  const eq2ecl = (ra, dec) => {
    const e = (23.4392911 * Math.PI) / 180, a = (ra * Math.PI) / 180, d = (dec * Math.PI) / 180;
    const x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
    return [x, y * Math.cos(e) + z * Math.sin(e), -y * Math.sin(e) + z * Math.cos(e)];
  };
  // North poles (RA, Dec, J2000) from the IAU WGCCRE report 2015; the gas giants get faint bands.
  const POLE = { Merkur: [281.01, 61.45], Venus: [272.76, 67.16], Jorda: [0, 90], Mars: [317.681, 52.887],
    Jupiter: [268.057, 64.495], Saturn: [40.589, 83.537], Uranus: [257.311, -15.175], Neptun: [299.36, 43.46] };
  const BANDS = { Jupiter: 0.35, Saturn: 0.18 };
  scene.setBodies([
    ...planets.map((p, k) => ({ r: radiusAU[k], color: PLANET_COLORS[p.navn], pole: eq2ecl(...POLE[p.navn]), bands: BANDS[p.navn] || 0,
      ...(p.navn === "Saturn" ? { ring: [74500e3 / AU_M, 140220e3 / AU_M] } : {}) })),
    { r: SUN_R, sun: true },
    // The moons, then Pluto (a small body in the data, but a globe like the others up close).
    ...moons.map((m) => ({ r: (m.r || 100) * 1000 / AU_M, color: MOON_COLORS[m.navn] || "#bdb6ab" })),
    { r: 1188.3e3 / AU_M, color: "#d6b89a" },
  ]);
  scene.setBody(NP, [0, 0, 0]);
  const MOON_B = NP + 1, PLUTO_B = MOON_B + NM, PLUTO_R = 1188.3e3 / AU_M;
  const plutoK = S.navn.indexOf("134340 Pluto");
  const bodyR = (sel) => (sel?.kind === "planet" ? radiusAU[sel.k] : sel?.kind === "sun" ? SUN_R : sel?.kind === "moon" ? (moons[sel.k].r || 100) * 1000 / AU_M
    : sel?.kind === "small" && sel.k === plutoK ? PLUTO_R : 0);
  const bodyOf = (sel) => (sel?.kind === "planet" ? sel.k : sel?.kind === "sun" ? NP : sel?.kind === "moon" ? MOON_B + sel.k : sel?.kind === "small" && sel.k === plutoK ? PLUTO_B : -1);
  scene.setLocalLines(NM, 0x8aa4c0);
  scene.setTrajectories(craft.map((c) => ({ ...c, p: c.p })), CRAFT_COLOR);

  // Planet orbits, from today's elements (they change by a fraction of a degree per century).
  const jdToday = K.jdOf(Date.now());
  scene.setOrbits(planets.map((p) => {
    const e = K.planetElements(p.el, jdToday), pts = new Float32Array(360 * 3), q = [0, 0, 0];
    for (let k = 0; k < 360; k++) pts.set(K.position(e.a, e.e, e.i, e.node, e.peri, k, q), k * 3);
    return pts;
  }), 0x3b6b9a);

  // ---------- clock ----------
  const clock = { base: Date.now(), perf: performance.now(), warp: STILL ? 0 : 86400, before: 86400 };
  const simNow = () => Math.min(T_MAX, Math.max(T_MIN, clock.base + (performance.now() - clock.perf) * clock.warp));
  function setTime(ms) {
    clock.base = Math.min(T_MAX, Math.max(T_MIN, ms));
    clock.perf = performance.now();
  }
  function setWarp(w) {
    setTime(simNow());
    if (w === 0 && clock.warp !== 0) clock.before = clock.warp;
    clock.warp = w;
    $$("#warp button[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)));
  }
  const backToNow = () => {
    setTime(Date.now());
    setWarp(clock.warp === 0 ? 0 : clock.warp);
  };

  // ---------- positions ----------
  const tmp = [0, 0, 0];
  // The planet table gives the Earth-Moon barycentre; the Earth itself is 1/82.3 of the way to
  // the Moon from it, on the other side.
  const geo = [0, 0, 0];
  function planetAt(k, jd, out = [0, 0, 0]) {
    K.planetPosition(planets[k].el, jd, out);
    if (k === earthK) {
      K.lunarPosition(jd, geo);
      for (let c = 0; c < 3; c++) out[c] -= geo[c] / 82.30057;
    }
    return out;
  }
  const craftAt = (k, jd, out = [0, 0, 0]) => K.craftPosition(craft[k], jd, out);
  const smallAt = (i, jd, out = [0, 0, 0]) => K.smallBodyPosition(S.a[i], S.e[i], S.i[i], S.om[i], S.w[i], S.ma[i], S.ep[i], jd, out);
  const earthK = planets.findIndex((p) => p.navn === "Jorda");
  const parentK = moons.map((m) => planets.findIndex((p) => p.navn === m.forelder));
  const rel = [0, 0, 0];
  function moonAt(j, jd, out = [0, 0, 0]) {
    if (parentK[j] >= 0) planetAt(parentK[j], jd, out);
    else smallAt(plutoK, jd, out);
    K.moonPosition(moons[j], jd, rel);
    out[0] += rel[0]; out[1] += rel[1]; out[2] += rel[2];
    return out;
  }
  const nearAt = (k, jd, out = [0, 0, 0]) => {
    const e = near.objekter[k].el;
    return K.smallBodyPosition(e[0], e[1], e[2], e[3], e[4], e[5], e[6], jd, out);
  };
  // A moon's path round its planet over one revolution, centred on jd (it changes slowly).
  const moonPeriod = moons.map((m) => (m.kode === 301 ? 27.32166 : (360 * m.dt) / (m.l[1] - m.l[0])));
  const moonPathAt = new Float64Array(NM).fill(-1e9);
  function moonPath(j, jd) {
    const P = moonPeriod[j], pts = new Float32Array(97 * 3), q = [0, 0, 0];
    for (let s = 0; s <= 96; s++) pts.set(K.moonPosition(moons[j], jd + (P * (s - 48)) / 96, q), s * 3);
    scene.setLocalLine(j, pts);
    moonPathAt[j] = jd;
  }
  function posOf(sel, jd, out = [0, 0, 0]) {
    if (!sel) return null;
    if (sel.kind === "sun") return ((out[0] = out[1] = out[2] = 0), out);
    if (sel.kind === "planet") return planetAt(sel.k, jd, out);
    if (sel.kind === "craft") return craftAt(sel.k, jd, out);
    if (sel.kind === "moon") return moonAt(sel.k, jd, out);
    if (sel.kind === "near") return nearAt(sel.k, jd, out);
    return smallAt(sel.k, jd, out);
  }
  // All small bodies on the CPU, for pointing and clicking: refreshed at most a few times a second.
  const cache = new Float32Array(n * 3);
  let cacheAt = -1, cacheJd = 0;
  function smallCache(jd) {
    if (performance.now() - cacheAt < 250 && Math.abs(jd - cacheJd) < 2) return cache;
    for (let i = 0; i < n; i++) {
      if (!vis[i]) continue;
      smallAt(i, jd, tmp);
      cache[i * 3] = tmp[0]; cache[i * 3 + 1] = tmp[1]; cache[i * 3 + 2] = tmp[2];
    }
    cacheAt = performance.now();
    cacheJd = jd;
    return cache;
  }

  // ---------- filters ----------
  const state = { mode: "smaa", hidden: new Set(), group: null, a: null, d: null, box: null, sel: null, following: false };
  function pass(i, except) {
    const g = D.gruppe[i];
    if (except !== "group" && state.hidden.has(g)) return false;
    if (except !== "group" && state.group != null && g !== state.group) return false;
    if (except !== "a" && state.a && (D.a[i] < state.a[0] || D.a[i] >= state.a[1])) return false;
    if (except !== "d" && state.d && !(D.d[i] >= state.d[0] && D.d[i] < state.d[1])) return false;
    if (except !== "box" && state.box) {
      const b = state.box;
      if (D.a[i] < b.a[0] || D.a[i] > b.a[1] || D.i[i] < b.i[0] || D.i[i] > b.i[1]) return false;
    }
    return true;
  }
  const series = meta.grupper.map((name, k) => ({ name, color: GROUP_COLORS[k] }));

  function paint() {
    for (let i = 0; i < n; i++) {
      const c = hex(GROUP_COLORS[D.gruppe[i]]);
      colors.set(c, i * 3);
      sizes[i] = D.dverg[i] ? 7 : GROUP_SIZE[D.gruppe[i]];
    }
    if (state.sel?.kind === "small") sizes[state.sel.k] = 0;
    scene.setSmallColors(colors);
    scene.setSmallSizes(sizes);
  }

  const vis = new Float32Array(n);
  let charts = null;
  function apply() {
    let shown = 0;
    for (let i = 0; i < n; i++) {
      vis[i] = pass(i, null) ? 1 : 0;
      shown += vis[i];
    }
    cacheAt = -1;
    scene.setSmallVisible(vis);
    const total = state.mode === "smaa" ? `<b>${nf.format(shown)}</b> av ${nf.format(n)} småplaneter`
      : state.mode === "planeter" ? `<b>8</b> planeter, <b>${NM}</b> måner og <b>5</b> dvergplaneter`
      : state.mode === "naer" ? `<b>${NO}</b> objekter nær jorda` : `<b>${NC}</b> romsonder`;
    $("#shown").innerHTML = total;
    legend();
    chips();
    const r = charts?.update({ series, pass, group: state.group, gaps: kirkwood });
    if (r) $("#size-note").textContent = `km, bare de ${nf.format(r.measured)} med målt diameter`;
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(apply, 30);
  };

  function legend() {
    const box = $("#legend");
    if (state.mode === "smaa") {
      box.innerHTML = series.map((s, k) => `<button type="button" class="lg" data-group="${k}" aria-pressed="${!state.hidden.has(k)}"><i style="background:${s.color}"></i>${esc(s.name)}<span>${nf.format(meta.per_gruppe[k])}</span></button>`).join("");
    } else if (state.mode === "planeter") {
      box.innerHTML = planets.map((p, k) => `<button type="button" class="lg" data-pick="planet:${k}"><i style="background:${PLANET_COLORS[p.navn]}"></i>${esc(p.navn)}<span>${nf1.format(p.el[0])} AU</span></button>`).join("");
    } else if (state.mode === "naer") {
      box.innerHTML = NEAR_LISTS.map(([key, name, color]) => `<div class="lg"><i style="background:${color}"></i>${name}<span>${near.lister[key].length}</span></div>`).join("");
    } else {
      box.innerHTML = `<div class="lg"><i style="background:${CRAFT_COLOR}"></i>Fløyet bane<span>sterk</span></div><div class="lg"><i style="background:${CRAFT_COLOR};opacity:.35"></i>JPLs prognose<span>svak</span></div>`;
    }
  }
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.group) {
      const k = Number(b.dataset.group);
      state.hidden.has(k) ? state.hidden.delete(k) : state.hidden.add(k);
      apply();
    } else if (b.dataset.pick) {
      const [kind, k] = b.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
  });

  function chips() {
    const c = [];
    if (state.a) c.push(["a", `Avstand ${nf2.format(state.a[0])}–${nf2.format(state.a[1])} AU`]);
    if (state.box) c.push(["box", `${nf2.format(state.box.a[0])}–${nf2.format(state.box.a[1])} AU, helning ${Math.round(state.box.i[0])}–${Math.round(state.box.i[1])}°`]);
    if (state.group != null) c.push(["group", `Gruppe: ${meta.grupper[state.group]}`]);
    if (state.d) c.push(["d", `Diameter ${nf3.format(state.d[0])}–${nf3.format(state.d[1])} km`]);
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="Fjern filteret">${esc(t)} <span aria-hidden="true">×</span></button>`).join("") +
      (c.length > 1 ? `<button type="button" class="chip ghost" data-clear="all">Nullstill</button>` : "");
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (!b) return;
    for (const k of b.dataset.clear === "all" ? ["a", "box", "group", "d"] : [b.dataset.clear]) {
      state[k] = null;
      charts?.clearBrush(k);
    }
    apply();
  });

  // ---------- modes ----------
  function setMode(mode, fly = true) {
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    mode === "smaa" ? h.delete("modus") : h.set("modus", mode);
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    scene.setSmallDim(mode === "smaa" ? 1 : mode === "naer" ? 0.16 : 0.32);
    for (let k = 0; k < NO; k++) mSizes[NEAR0 + k] = mode === "naer" ? 6 : 0;
    craft.forEach((c, k) => scene.setTrajectoryStyle(k, { dim: mode === "sonder" ? 1 : 0 }));
    for (let k = 0; k < NC; k++) mSizes[NP + k] = mode === "sonder" ? 7 : 4;
    scene.setMarkerSizes(mSizes);
    if (fly && !state.sel) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b) setMode(b.dataset.mode);
  });

  // ---------- names and labels ----------
  const nameOf = (sel) => sel.kind === "sun" ? "Sola" : sel.kind === "planet" ? planets[sel.k].navn : sel.kind === "craft" ? craft[sel.k].navn
    : sel.kind === "moon" ? moons[sel.k].navn : sel.kind === "near" ? near.objekter[sel.k].navn : D.navn[sel.k];
  // A moon shows (marker, label, orbit) when its orbit is big enough on screen to tell it apart.
  const moonShown = new Uint8Array(NM);
  const dwarfs = [];
  for (let i = 0; i < n; i++) if (D.dverg[i]) dwarfs.push(i);
  const labelBox = $("#labels");
  const labels = [
    { sel: { kind: "sun" }, cls: "sun", show: () => true },
    ...planets.map((p, k) => ({ sel: { kind: "planet", k }, cls: "planet", show: () => true })),
    ...dwarfs.map((i) => ({ sel: { kind: "small", k: i }, cls: "dwarf", show: () => state.mode !== "sonder" })),
    ...craft.map((c, k) => ({ sel: { kind: "craft", k }, cls: "craft", show: () => state.mode === "sonder" })),
    ...moons.map((m, j) => ({ sel: { kind: "moon", k: j }, cls: "moon", show: () => moonShown[j] === 1 })),
    ...near.lister.risiko.slice(0, 8).map(({ k }) => ({ sel: { kind: "near", k }, cls: "craft", show: () => state.mode === "naer" })),
  ];
  for (const l of labels) {
    l.el = document.createElement("span");
    l.el.className = `label ${l.cls}`;
    l.el.textContent = nameOf(l.sel).replace(/^\d+ /, "");
    labelBox.appendChild(l.el);
  }
  // Labels in order of importance (the locked target, the Sun, planets, dwarf planets,
  // spacecraft); one that would overlap a label already placed is left out. So is one whose
  // point is almost on top of a point already named: far out, Mercury and Venus sit on the Sun,
  // and their names would only crowd round it.
  function drawLabels(jd) {
    const placed = [], points = [];
    const order = state.sel ? [...labels].sort((a, b) => same(b.sel, state.sel) - same(a.sel, state.sel)) : labels;
    for (const l of order) {
      const p = l.show() || same(l.sel, state.sel) ? posOf(l.sel, jd, tmp) : null;
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) {
        l.el.hidden = true;
        continue;
      }
      if (!same(l.sel, state.sel) && points.some((q) => (q.x - s.x) ** 2 + (q.y - s.y) ** 2 < 28 * 28)) {
        l.el.hidden = true;
        continue;
      }
      // Right of the point, then below it, then to the left; hidden if all three overlap.
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      // Up close a globe is bigger than the marker: the label moves out to its edge.
      const bi = bodyOf(l.sel), r = bi >= 0 ? Math.min(400, scene.bodyPixels(bi)) : 0;
      const box = [[9 + r, -8], [9 + r * 0.7, 8 + r * 0.7], [-w - 9 - r, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find(free);
      if (!box) {
        l.el.hidden = true;
        continue;
      }
      placed.push(box);
      points.push(s);
      l.el.hidden = false;
      l.el.style.transform = `translate(${box.x}px, ${box.y}px)`;
    }
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;
  const keyOf = (sel) => (sel.kind === "small" ? String(D.spk[sel.k]) : sel.kind === "craft" ? String(craft[sel.k].id)
    : sel.kind === "near" ? `naer:${near.objekter[sel.k].des}` : nameOf(sel));
  function fromKey(key) {
    if (!key) return null;
    if (key === "Sola") return { kind: "sun" };
    if (key.startsWith("naer:")) {
      const k = near.objekter.findIndex((o) => o.des === key.slice(5));
      return k >= 0 ? { kind: "near", k } : null;
    }
    const m = moons.findIndex((x) => x.navn.toLowerCase() === key.toLowerCase());
    if (m >= 0) return { kind: "moon", k: m };
    const p = planets.findIndex((x) => x.navn.toLowerCase() === key.toLowerCase());
    if (p >= 0) return { kind: "planet", k: p };
    const c = craft.findIndex((x) => String(x.id) === key);
    if (c >= 0) return { kind: "craft", k: c };
    const s = D.spk.indexOf(Number(key));
    return s >= 0 ? { kind: "small", k: s } : null;
  }

  function select(sel, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    scene.highlightOrbit(sel?.kind === "planet" ? sel.k : -1);
    craft.forEach((c, k) => scene.setTrajectoryStyle(k, { dim: sel?.kind === "craft" && sel.k === k ? 2.2 : state.mode === "sonder" ? 1 : 0, color: sel?.kind === "craft" && sel.k === k ? "#fde68a" : CRAFT_COLOR }));
    paint();
    mSizes[SEL_SLOT] = sel?.kind === "small" ? 8 : 0;
    if (sel?.kind === "small") mColors.set(hex(GROUP_COLORS[D.gruppe[sel.k]]), SEL_SLOT * 3);
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
    if (sel?.kind === "small" || sel?.kind === "near") {
      const el = sel.kind === "near" ? near.objekter[sel.k].el : [D.a[sel.k], D.e[sel.k], D.i[sel.k], D.om[sel.k], D.w[sel.k]];
      const pts = new Float32Array(361 * 3), q = [0, 0, 0];
      for (let k = 0; k <= 360; k++) pts.set(K.position(el[0], el[1], el[2], el[3], el[4], k, q), k * 3);
      scene.setSelectedOrbit(pts);
    } else {
      scene.setSelectedOrbit(null);
    }
    if (!sel) return side();
    dossier(sel);
    const jd = K.jdOf(simNow());
    const p = posOf(sel, jd);
    if (fly && p) {
      scene.flyTo(p, viewDistance(sel, p));
      toggleFollow(true);
    }
  }
  // How close to come: a globe some 40 px across, or for points a view of their neighbourhood.
  function viewDistance(sel, p) {
    const r = bodyR(sel);
    if (sel.kind === "near") return 0.06;
    return r ? r * (sel.kind === "sun" ? 30 : sel.kind === "moon" ? 40 : 22) : Math.max(0.03, Math.hypot(...p) * 0.08);
  }

  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? "Kamera låst" : "Lås kamera";
    });
    // Following: the camera turns around the target and zooms towards it, down to just above
    // its surface. Free: it zooms towards the cursor, so any part of the system can be reached.
    const r = bodyR(state.sel);
    scene.setPivot(state.following ? { minDistance: r ? r * 1.25 : 2e-4, follow: true } : {});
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
  async function story(sel, tries, none) {
    const box = $("#wiki");
    for (const [lang, title, note] of tries) {
      if (!title) continue;
      const s = await wiki(lang, title);
      if (!same(state.sel, sel) && !(state.sel?.kind === "sun" && sel.kind === "sun")) return;
      if (s && s.extract && s.type !== "disambiguation") {
        const img = s.thumbnail?.source;
        box.innerHTML = `<div class="kicker">Historien${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
          <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
          <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">Les hele artikkelen ↗</a>
          <div class="note">Tekst fra Wikipedia, CC BY-SA 4.0.</div>`;
        return;
      }
    }
    box.innerHTML = `<div class="kicker">Historien</div><p class="muted">${esc(none)}</p>`;
  }

  const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>`;
  const buttons = `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}" title="Kameraet følger målet (F)">${state.following ? "Kamera låst" : "Lås kamera"}</button><button type="button" class="btn" data-act="flyhere">Fly hit</button><button type="button" class="btn ghost" data-act="release">Slipp <kbd>Esc</kbd></button></div>`;
  const liveBox = (cells) => `<div class="live" id="live">${cells.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;

  function dossier(sel) {
    panel.hidden = false;
    if (sel.kind === "sun") {
      const s = meta.sola;
      panel.innerHTML = `<div class="kicker">Mål låst · Stjerne</div><h2>Sola</h2>${liveBox(["Fra jorda", "Lyset bruker"])}${buttons}
        ${facts([["Masse", `${nf.format(Math.round(s.masse / 5.97237e24))} × jorda`], ["Radius", `${nf.format(Math.round(s.radius / 1000))} km`], ["Kilde", "Wikidata"]])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", s.no], ["en", s.en, "fra engelsk Wikipedia"]], "Fant ingen artikkel.");
    } else if (sel.kind === "planet") {
      const p = planets[sel.k], e = K.planetElements(p.el, K.jdOf(simNow()));
      const earth = planets[earthK];
      panel.innerHTML = `<div class="kicker">Mål låst · Planet</div><h2>${esc(p.navn)}</h2>
        ${liveBox(["Fra sola", sel.k === earthK ? "Fart" : "Fra jorda", sel.k === earthK ? "Lyset fra sola" : "Signal fra jorda"])}${buttons}
        ${facts([
          ["Avstand fra sola", `${nf2.format(e.a * (1 - e.e))}–${nf2.format(e.a * (1 + e.e))} AU`],
          ["Omløpstid", years(K.periodYears(e.a))],
          ["Banehelning", `${nf2.format(e.i)}°`],
          ["Eksentrisitet", nf3.format(e.e)],
          p.masse ? ["Masse", p.navn === "Jorda" ? "5,97 × 10²⁴ kg" : `${nf2.format(p.masse / earth.masse)} × jorda`] : null,
          p.radius ? ["Radius ved ekvator", `${nf.format(Math.round(p.radius / 1000))} km`] : null,
          ["Banedata", "JPL, tabell 1 (1800–2050)"],
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", p.no], ["en", p.en, "fra engelsk Wikipedia"]], "Fant ingen artikkel.");
    } else if (sel.kind === "craft") {
      const c = craft[sel.k];
      const off = c.start && Math.abs(Date.parse(c.start) - Date.parse(c.start_jpl)) > 5 * 864e5;
      const launch = off ? `${isoDate(c.start_jpl)}<br><span class="muted">JPLs bane begynner da. Wikidata sier ${esc(isoDate(c.start))}.</span>` : isoDate(c.start || c.start_jpl);
      panel.innerHTML = `<div class="kicker">Mål låst · Romsonde · <span class="mono">${esc(c.cospar)}</span></div><h2>${esc(c.nb || c.navn)}</h2>
        ${liveBox(["Fra sola", "Fart", "Signal fra jorda"])}${buttons}
        ${facts([
          ["Skutt opp", launch, true],
          c.op ? ["Operatør", c.op] : null,
          ["Bane fra JPL", `${dateNo(K.msOf(K.J2000 + c.t0), { month: "short", year: "numeric" })} – ${dateNo(K.msOf(K.J2000 + c.t1), { month: "short", year: "numeric" })}`],
          K.msOf(K.J2000 + c.t1) > Date.now() ? ["Etter i dag", "JPLs prognose"] : ["JPL-banen slutter", dateNo(K.msOf(K.J2000 + c.t1))],
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", c.no], ["en", c.en, "fra engelsk Wikipedia"]], "Fant ingen artikkel.");
    } else if (sel.kind === "moon") {
      const m = moons[sel.k];
      panel.innerHTML = `<div class="kicker">Mål låst · Måne · rundt ${esc(m.forelder)}</div><h2>${esc(m.navn)}</h2>
        ${liveBox(["Fra " + (m.forelder === "Jorda" ? "jorda" : m.forelder), "Fra jorda", "Fart rundt"])}${buttons}
        ${facts([
          ["Omløpstid", moonPeriod[sel.k] < 2 ? `${nf1.format(moonPeriod[sel.k] * 24)} timer` : `${nf2.format(moonPeriod[sel.k])} dager`],
          ["Avstand", `omtrent ${nf.format(Math.round(m.a[0] / 100) * 100)} km`],
          m.r ? ["Radius", `${nf.format(Math.round(m.r))} km`] : null,
          ["Banedata", m.kode === 301 ? "Astronomical Almanac (månens bane)" : "JPL Horizons, fem ganger i året"],
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", m.no], ["en", m.en, "fra engelsk Wikipedia"]], "Fant ingen artikkel.");
    } else if (sel.kind === "near") {
      const o = near.objekter[sel.k], r = o.risiko;
      const size = o.d ? (o.d < 1 ? `${nf.format(Math.round(o.d * 1000))} m` : `${nf1.format(o.d)} km`) + ` <span class="muted">(målt eller anslått av NASA)</span>`
        : o.d_omr ? `omtrent ${nf.format(Math.round(o.d_omr[0] * 1000))}–${nf.format(Math.round(o.d_omr[1] * 1000))} m <span class="muted">(fra lysstyrken: lys eller mørk overflate)</span>` : "ukjent";
      const odds = r ? `1 av ${nf.format(Math.round(1 / r.ip))}` : null;
      const passes = o.pass.map((a, j) => `<tr title="${nf1.format(a.v)} km/s i forhold til jorda"><td>${esc(dateNo(K.msOf(a.jd), { day: "numeric", month: "short", year: "numeric" }))}</td><td>${nf1.format(a.d / LD_AU)} × månen</td><td>${nf.format(Math.round(a.d * 149597870.7))} km</td>
        <td>${K.msOf(a.jd) < T_MAX && K.msOf(a.jd) > T_MIN ? `<button type="button" class="btn small" data-act="passage" data-j="${j}">Se den</button>` : ""}</td></tr>`).join("");
      panel.innerHTML = `<div class="kicker">Mål låst · Nær jorda${o.pha ? " · potensielt farlig" : ""}</div><h2>${esc(o.navn)}</h2>
        ${liveBox(["Fra jorda", "Fra sola", "Fart"])}${buttons}
        ${r ? `<div class="risk"><div class="kicker">Sjansen for treff, ifølge NASA</div>
          <p><b>${odds}</b> til sammen, fordelt på ${nf.format(r.n)} mulige treff ${esc(r.aar)}.</p>
          ${facts([["Torino-skalaen", esc(TORINO[r.ts] || r.ts), true], ["Palermo-skalaen", `${nf2.format(r.ps)} <span class="muted">(under −2: ingen grunn til bekymring; 0: like stor fare som bakgrunnen av ukjente objekter)</span>`, true],
            r.v ? ["Fart ved treff", `${nf1.format(r.v)} km/s`] : null, ["Sist sett", esc(r.sist_sett)]])}
          <p class="note">Tallene kommer fra NASAs overvåking (Sentry). De bygger på observasjonene så langt, og nesten alltid faller sjansen til null når banen blir bedre kjent.</p></div>` : ""}
        ${o.pass.length ? `<div class="kicker" style="margin-top:12px">Nærpasseringer</div><table class="planets"><tbody>${passes}</tbody></table>
          <p class="note">Avstander og datoer er NASAs (CAD). Siden tegner banen enklere, uten jordas dragning, så selve passeringen i bildet er omtrentlig.</p>` : ""}
        ${facts([["Størrelse", size, true], o.H != null ? ["Absolutt størrelse", nf1.format(o.H)] : null,
          ["Avstand fra sola", `${nf2.format(o.el[0] * (1 - o.el[1]))}–${nf2.format(o.el[0] * (1 + o.el[1]))} AU`], ["Omløpstid", years(K.periodYears(o.el[0]))]])}
        <div id="wiki" class="wiki"></div>`;
      const named = /^\d+ [A-Za-z]/.test(o.navn);
      story(sel, named ? [["no", o.navn], ["no", o.navn.replace(/^\d+ /, "")], ["en", o.navn.replace(" ", "_"), "fra engelsk Wikipedia"]] : [],
        named ? "Ingen artikkel om denne." : "Den har ikke noe navn ennå, bare en betegnelse, og ingen artikkel.");
    } else {
      const i = sel.k, a = D.a[i], e = D.e[i];
      const kind = meta.klasser[D.klasse[i]] || D.klasse[i];
      const epoch = K.msOf(K.J2000 + D.ep[i]);
      panel.innerHTML = `<div class="kicker">Mål låst · ${D.dverg[i] ? "Dvergplanet" : esc(GROUP_ONE[D.gruppe[i]])}</div><h2>${esc(D.navn[i])}</h2>
        ${liveBox(["Fra sola", "Fra jorda", "Fart"])}${buttons}
        ${facts([
          ["Type", kind],
          ["Avstand fra sola", `${nf2.format(a * (1 - e))}–${nf2.format(a * (1 + e))} AU`],
          ["Omløpstid", years(K.periodYears(a))],
          ["Banehelning", `${nf2.format(D.i[i])}°`],
          ["Eksentrisitet", nf3.format(e)],
          D.d[i] != null ? ["Diameter", `${nf1.format(D.d[i])} km`] : null,
          D.alb[i] != null ? ["Albedo", `${nf2.format(D.alb[i])} <span class="muted">(andel lys den kaster tilbake)</span>`, true] : null,
          D.H[i] != null ? ["Absolutt størrelse", `${nf1.format(D.H[i])} <span class="muted">(lavere er større og lysere)</span>`, true] : null,
          D.pha[i] ? ["Potensielt farlig", `Ja <span class="muted">(kan komme nærmere jordbanen enn 7,5 mill. km og er stor nok til å gjøre skade; det betyr ikke at den er på vei hit)</span>`, true] : null,
          ["Banen gjelder fra", `${dateNo(epoch)}<br><span class="muted">Lenger fra denne datoen er posisjonen mer omtrentlig.</span>`, true],
        ])}
        <div id="wiki" class="wiki"></div>`;
      const t = D.wiki[i];
      story(sel, t ? [["no", t.replace("_", " ")], ["en", t, "fra engelsk Wikipedia"]] : [],
        t ? "Ingen artikkel om denne." : "Den har ikke noe navn ennå, bare en betegnelse, og ingen artikkel.");
    }
  }

  function dossierLive(jd) {
    const live = $("#live");
    const sel = state.sel;
    if (!live || !sel) return;
    const p = posOf(sel, jd, [0, 0, 0]);
    if (!p) {
      live.innerHTML = `<div class="wide"><span>Ingen banedata</span><b>${jd < K.J2000 + (craft[sel.k]?.t0 ?? 0) ? "før oppskytingen" : "etter at JPL-banen slutter"}</b></div>`;
      return;
    }
    const e = planetAt(earthK, jd);
    const fromSun = Math.hypot(...p), fromEarth = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]);
    const a = posOf(sel, jd - 0.5), b = posOf(sel, jd + 0.5);
    const speed = a && b ? (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / 86400 : null;
    const cells = [];
    if (sel.kind === "sun") cells.push(["Fra jorda", `${nf3.format(fromEarth)} AU`], ["Lyset bruker", signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "planet" && sel.k === earthK) cells.push(["Fra sola", `${nf3.format(fromSun)} AU`], ["Fart", `${nf1.format(speed)} km/s`], ["Lyset fra sola", signal(fromSun * LIGHT_S_PER_AU)]);
    else if (sel.kind === "planet") cells.push(["Fra sola", `${nf2.format(fromSun)} AU`], ["Fra jorda", `${nf2.format(fromEarth)} AU`], ["Signal fra jorda", signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "craft") cells.push(["Fra sola", `${nf2.format(fromSun)} AU`], ["Fart", speed != null ? `${nf1.format(speed)} km/s` : "–"], ["Signal fra jorda", signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "moon") {
      const pp = moonAt(sel.k, jd, [0, 0, 0]);
      const par = [0, 0, 0];
      if (parentK[sel.k] >= 0) planetAt(parentK[sel.k], jd, par); else smallAt(plutoK, jd, par);
      const fromParent = Math.hypot(pp[0] - par[0], pp[1] - par[1], pp[2] - par[2]) * AU_KM;
      const a2 = K.moonPosition(moons[sel.k], jd - 0.01), b2 = K.moonPosition(moons[sel.k], jd + 0.01);
      const vrel = (Math.hypot(b2[0] - a2[0], b2[1] - a2[1], b2[2] - a2[2]) * AU_KM) / 1728;
      cells.push([moons[sel.k].forelder === "Jorda" ? "Fra jorda" : `Fra ${moons[sel.k].forelder}`, `${nf.format(Math.round(fromParent))} km`],
        ["Fra jorda", moons[sel.k].forelder === "Jorda" ? `${nf1.format(fromParent / 299792.458)} lyssekunder` : `${nf2.format(fromEarth)} AU`], ["Fart rundt", `${nf2.format(vrel)} km/s`]);
    } else if (sel.kind === "near") cells.push(["Fra jorda", fromEarth < 0.05 ? `${nf1.format(fromEarth / LD_AU)} × månen` : `${nf2.format(fromEarth)} AU`], ["Fra sola", `${nf2.format(fromSun)} AU`], ["Fart", `${nf1.format(speed)} km/s`]);
    else cells.push(["Fra sola", `${nf2.format(fromSun)} AU`], ["Fra jorda", `${nf2.format(fromEarth)} AU`], ["Fart", `${nf1.format(speed)} km/s`]);
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  // ---------- side panels for the modes ----------
  function side() {
    if (state.sel) return;
    const jd = K.jdOf(simNow());
    if (state.mode === "planeter") {
      panel.hidden = false;
      const dw = dwarfs.map((i) => [i, Math.hypot(...smallAt(i, jd))]);
      panel.innerHTML = `<div class="kicker">Planetene</div><h2>Åtte planeter og fem dvergplaneter</h2>
        <p class="muted">Avstandene er ekte. Planetene er tegnet som lysende punkter, for i riktig størrelse ville de vært usynlige herfra.</p>
        <ul class="list">${planets.map((p, k) => `<li><button type="button" data-pick="planet:${k}"><span>${esc(p.navn)}</span><small>${nf2.format(Math.hypot(...planetAt(k, jd)))} AU fra sola nå</small></button></li>`).join("")}</ul>
        <div class="kicker" style="margin-top:16px">Dvergplaneter</div>
        <ul class="list">${dw.map(([i, r]) => `<li><button type="button" data-pick="small:${i}"><span>${esc(D.navn[i].replace(/^\d+ /, ""))}</span><small>${nf1.format(r)} AU fra sola nå</small></button></li>`).join("")}</ul>`;
    } else if (state.mode === "sonder") {
      panel.hidden = false;
      const order = craft.map((c, k) => k).sort((a, b) => craft[a].t0 - craft[b].t0);
      panel.innerHTML = `<div class="kicker">Romsondene</div><h2>16 romsonder og banene de faktisk fløy</h2>
        <p class="muted">Sterk linje er banen så langt, svak er resten: JPLs prognose eller banen før datoen du ser på. Dra i tidslinjen for å se dem skytes opp.</p>
        <ul class="list">${order.map((k) => {
          const c = craft[k], p = craftAt(k, jd);
          const where = p ? `${nf1.format(Math.hypot(...p))} AU fra sola` : jd < K.J2000 + c.t0 ? "ikke skutt opp ennå" : `JPL-banen slutter ${new Date(K.msOf(K.J2000 + c.t1)).getUTCFullYear()}`;
          return `<li><button type="button" data-pick="craft:${k}"><span>${esc(c.nb || c.navn)}</span><small>${new Date(K.msOf(K.J2000 + c.t0)).getUTCFullYear()} · ${where}</small></button></li>`;
        }).join("")}</ul>`;
    } else if (state.mode === "naer") {
      panel.hidden = false;
      const tab = state.nearTab || "risiko";
      const row = ({ k, p: pj }) => {
        const o = near.objekter[k], r = o.risiko, a = pj != null ? o.pass[pj] : null;
        const sub = tab === "risiko" ? `1 av ${nf.format(Math.round(1 / r.ip))} · ${esc(r.aar)}` : `${esc(a.cd.slice(0, 11))} · ${nf1.format(a.d / LD_AU)} × månens avstand`;
        return `<li><button type="button" data-pick="near:${k}"><span>${esc(o.navn)}</span><small>${sub}</small></button></li>`;
      };
      const intro = { risiko: "NASAs liste over kjente objekter som ikke kan utelukkes å treffe jorda de neste hundre årene. Sjansene er små, og de fleste forsvinner fra lista med flere observasjoner.",
        naermest: "De nærmeste passeringene de neste hundre årene, av objekter på omtrent 50 meter eller mer.",
        neste: "De neste passeringene innenfor 19 ganger månens avstand, uansett størrelse. Mange er bare noen meter og ble funnet nylig." }[tab];
      panel.innerHTML = `<div class="kicker">Nær jorda · NASA JPL</div><h2>Asteroider og kometer som kommer nær</h2>
        <div class="seg tabs" role="tablist">${NEAR_LISTS.map(([key, name]) => `<button type="button" data-tab="${key}" aria-pressed="${key === tab}">${name}</button>`).join("")}</div>
        <p class="muted">${intro}</p>
        <ul class="list">${near.lister[tab].map(row).join("")}</ul>
        <p class="note">Oppdatert ${dateNo(Date.parse(near.hentet))}. Klikk for å fly dit og følge den.</p>`;
    } else {
      panel.hidden = true;
    }
  }
  setInterval(() => (state.mode !== "smaa" && !state.sel ? side() : null), 2000);
  panel.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) {
      state.nearTab = tab.dataset.tab;
      return side();
    }
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) actions[act.dataset.act]?.(act);
  });
  const actions = {
    // Jump to three days before a close approach and play it at a day per second.
    passage: (b) => {
      const a = near.objekter[state.sel.k].pass[Number(b.dataset.j)];
      setTime(K.msOf(a.jd - 3));
      setWarp(86400);
      toggleFollow(true);
    },
    follow: () => toggleFollow(),
    release: () => select(null),
    flyhere: () => {
      const p = posOf(state.sel, K.jdOf(simNow()));
      if (p) {
        scene.flyTo(p, viewDistance(state.sel, p));
        toggleFollow(true);
      }
    },
  };

  // ---------- pointer ----------
  const canvas = $("#gl"), tip = $("#tip");
  function pickAt(x, y, radius) {
    const jd = K.jdOf(simNow());
    // Up close a planet or the Sun is a globe: anywhere on it picks it.
    for (const [g, sel] of [...planets.map((p, k) => [k, { kind: "planet", k }]), [NP, { kind: "sun" }]]) {
      const px = scene.bodyPixels(g);
      if (px < 4) continue;
      const c = posOf(sel, jd, [0, 0, 0]), s = scene.screen(c);
      if (s && Math.hypot(s.x - x, s.y - y) <= px + 4) return sel;
    }
    // Bright things first: the Sun, planets and spacecraft, then the small bodies.
    const big = [{ kind: "sun" }, ...planets.map((p, k) => ({ kind: "planet", k })),
      ...craft.map((c, k) => ({ kind: "craft", k })).filter(() => state.mode === "sonder"),
      ...moons.map((m, k) => ({ kind: "moon", k })).filter((s) => moonShown[s.k]),
      ...near.objekter.map((o, k) => ({ kind: "near", k })).filter(() => state.mode === "naer")];
    // Up close a moon is a globe too.
    for (let j = 0; j < NM; j++) {
      const px = scene.bodyPixels(MOON_B + j);
      if (px < 4) continue;
      const c = moonAt(j, jd, [0, 0, 0]), sc = scene.screen(c);
      if (sc && Math.hypot(sc.x - x, sc.y - y) <= px + 4) return { kind: "moon", k: j };
    }
    const b = scene.nearest(x, y, big.length, (k, out) => !!posOf(big[k], jd, out), radius + 4);
    if (b.k >= 0) return big[b.k];
    const pos = smallCache(jd);
    const s = scene.nearest(x, y, n, (i, out) => {
      if (!vis[i]) return false;
      out[0] = pos[i * 3]; out[1] = pos[i * 3 + 1]; out[2] = pos[i * 3 + 2];
      return true;
    }, radius);
    return s.k >= 0 ? { kind: "small", k: s.k } : null;
  }
  let down = null, hoverXY = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 9);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 7);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    const what = sel.kind === "sun" ? "Stjerne" : sel.kind === "planet" ? "Planet" : sel.kind === "moon" ? `Måne rundt ${moons[sel.k].forelder}`
      : sel.kind === "near" ? (near.objekter[sel.k].risiko ? `På NASAs risikoliste · 1 av ${nf.format(Math.round(1 / near.objekter[sel.k].risiko.ip))}` : "Kommer nær jorda") : sel.kind === "craft" ? `Romsonde, skutt opp ${new Date(K.msOf(K.J2000 + craft[sel.k].t0)).getUTCFullYear()}` : `${D.dverg[sel.k] ? "Dvergplanet" : meta.grupper[D.gruppe[sel.k]]} · ${nf2.format(D.a[sel.k])} AU${D.d[sel.k] != null ? ` · ${nf1.format(D.d[sel.k])} km` : ""}`;
    tip.innerHTML = `<b>${esc(nameOf(sel))}</b><span>${esc(what)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const everything = [{ kind: "sun" }, ...planets.map((p, k) => ({ kind: "planet", k })), ...moons.map((m, k) => ({ kind: "moon", k })),
    ...craft.map((c, k) => ({ kind: "craft", k })), ...near.objekter.map((o, k) => ({ kind: "near", k }))];
  const bigLabels = everything.map((s) => `${nameOf(s)} ${s.kind === "craft" ? craft[s.k].nb || "" : ""}`.toLowerCase());
  const smallLabels = D.navn.map((s) => s.toLowerCase());
  const number = D.nr.map((d) => (/^\d+[PI]?(-[A-Z]+)?$/.test(d) ? parseInt(d, 10) : Infinity));
  let hits = [], cursor = 0;
  const describe = (s) => s.kind === "sun" ? "Stjerne" : s.kind === "planet" ? "Planet" : s.kind === "moon" ? `Måne rundt ${moons[s.k].forelder}`
    : s.kind === "near" ? "Nær jorda" : s.kind === "craft" ? `Romsonde · ${craft[s.k].cospar}` : `${D.dverg[s.k] ? "Dvergplanet" : meta.grupper[D.gruppe[s.k]]} · ${nf2.format(D.a[s.k])} AU`;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  const closeSearch = () => (search.hidden = true);
  function find(q) {
    q = q.trim().toLowerCase();
    hits = [];
    if (q) {
      everything.forEach((s, k) => bigLabels[k].includes(q) && hits.push(s));
      const word = new RegExp(`(^|[\\s/(])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
      const small = [];
      for (let i = 0; i < n && small.length < 300; i++) if (smallLabels[i].includes(q)) small.push(i);
      // Whole-word matches first, then dwarf planets, then lower numbers (numbered earlier,
      // usually better known: 1P/Halley before the asteroid 2688 Halley).
      small.sort((a, b) => (word.test(smallLabels[b]) - word.test(smallLabels[a])) || (D.dverg[b] - D.dverg[a]) || (number[a] - number[b]));
      hits.push(...small.map((i) => ({ kind: "small", k: i })));
      hits = hits.slice(0, 10);
    } else {
      hits = [planets.findIndex((p) => p.navn === "Jupiter")].map((k) => ({ kind: "planet", k }))
        .concat([-31, -98].map((id) => ({ kind: "craft", k: craft.findIndex((c) => c.id === id) })))
        .concat(["1 Ceres", "1P/Halley", "134340 Pluto"].map((s) => ({ kind: "small", k: D.navn.indexOf(s) })).filter((s) => s.k >= 0));
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits.map((s, k) => `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(nameOf(s))}</span><small>${esc(describe(s))}</small></button></li>`).join("")
      : `<li class="muted empty">Ingen treff blant de ${nf.format(n)} småplanetene, planetene og sondene.</li>`;
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) => b.setAttribute("aria-selected", String(k === cursor)));
    } else if (e.key === "Enter" && hits[cursor]) {
      goTo(hits[cursor]);
    }
  });
  results.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) goTo(hits[Number(b.dataset.k)]);
  });
  search.addEventListener("click", (e) => e.target === search && closeSearch());
  function goTo(sel) {
    closeSearch();
    if (sel.kind === "craft" && state.mode !== "sonder") setMode("sonder", false);
    if (sel.kind === "near" && state.mode !== "naer") setMode("naer", false);
    if (sel.kind === "small" && !vis[sel.k]) {
      for (const k of ["a", "box", "group", "d"]) {
        state[k] = null;
        charts?.clearBrush(k);
      }
      state.hidden.clear();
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
  const yearOf = (ms) => 1970 + ms / (365.2425 * 864e5);
  year.addEventListener("input", () => {
    dragging = true;
    setTime((Number(year.value) - 1970) * 365.2425 * 864e5);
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
    if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clock.warp === 0 ? clock.before || 86400 : 0);
    } else if (["1", "2", "3", "4"].includes(e.key)) {
      setWarp(WARPS[Number(e.key)]);
    } else if (e.key.toLowerCase() === "f" && state.sel) {
      toggleFollow();
    } else if (e.key.toLowerCase() === "n") {
      backToNow();
    } else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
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
  $("#data-date").textContent = new Date(meta.hentet).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });
  $("#about-count").textContent = nf.format(n);
  $("#about-known").textContent = nf.format(meta.kjente);

  // ---------- charts ----------
  const aJ = planets.find((p) => p.navn === "Jupiter").el[0];
  // Kirkwood gaps: where a body would go round 3, 5/2, 7/3 or 2 times per Jupiter orbit.
  const kirkwood = [1 / 3, 2 / 5, 3 / 7, 1 / 2].map((r) => aJ * Math.pow(r, 2 / 3));
  charts = new SolCharts($("#analysis"), D, (key, value) => {
    if (key === "group") state.group = state.group === value ? null : value;
    else state[key] = value;
    applySoon();
  });
  paint();
  setMode("smaa", false);
  scene.camera.position.set(0, 5.2, 5.6);
  // Arriving from the Earth: start at the Earth and pull out to the Sun. From the stars: start
  // at the edge of this level and fly in.
  const arrived = W.arrival(2);
  if (arrived && !STILL && arrived.dir === "out") {
    const e = planetAt(earthK, K.jdOf(simNow()), [0, 0, 0]);
    scene.controls.target.set(e[0], e[2], -e[1]);
    scene.camera.position.copy(scene.controls.target).add(scene.camera.position.clone().normalize().multiplyScalar(0.0008));
  } else if (arrived && !STILL) scene.camera.position.setLength(scene.controls.maxDistance * 0.9);
  W.setupNav(2);
  const viewD = () => scene.camera.position.distanceTo(scene.controls.target);
  W.edges({ scene, level: 2, unit: 1.495978707e11,
    out: { to: 3, at: () => viewD() >= scene.controls.maxDistance * 0.95 },
    // Into the Earth, once it is locked and fills much of the screen.
    inn: { to: 1, at: () => state.sel?.kind === "planet" && state.sel.k === earthK && viewD() <= 0.0006 } });

  // ---------- the frame ----------
  const clockEl = $("#clock"), statusEl = $("#status"), reticle = $("#reticle"), yearLabel = $("#year-label");
  let tick = 0, lastLive = 0;
  document.body.classList.add("loaded");
  function frame(now) {
    const ms = simNow();
    if (ms >= T_MAX && clock.warp > 0) setWarp(0);
    const jd = K.jdOf(ms);
    scene.setTime(jd - K.J2000);
    planets.forEach((p, k) => {
      planetAt(k, jd, tmp);
      scene.setMarker(k, tmp);
      scene.setBody(k, tmp);
      // The glowing marker gives way to the globe once the globe is a few pixels across.
      const px = scene.bodyPixels(k);
      scene.markerSize.array[k] = mSizes[k] * Math.max(0, Math.min(1, 1 - (px - 2) / 6));
    });
    // Moons: globe, marker and orbit, once their planet is close enough to tell them apart.
    for (let j = 0; j < NM; j++) {
      const pk = parentK[j];
      if (pk >= 0) planetAt(pk, jd, tmp); else smallAt(plutoK, jd, tmp);
      const orbitPx = scene.pixels(tmp, moons[j].a[0] / AU_KM);
      moonShown[j] = orbitPx > 14 ? 1 : 0;
      if (moonShown[j] && Math.abs(jd - moonPathAt[j]) > moonPeriod[j] / 6) moonPath(j, jd);
      scene.placeLocalLine(j, tmp, moonShown[j]);
      moonAt(j, jd, tmp);
      scene.setBody(MOON_B + j, tmp);
      scene.setMarker(MOON0 + j, tmp);
      const px = scene.bodyPixels(MOON_B + j);
      scene.markerSize.array[MOON0 + j] = moonShown[j] ? 6 * Math.max(0, Math.min(1, 1 - (px - 2) / 6)) : 0;
    }
    if (plutoK >= 0) scene.setBody(PLUTO_B, smallAt(plutoK, jd, tmp));
    if (state.mode === "naer") for (let k = 0; k < NO; k++) scene.setMarker(NEAR0 + k, nearAt(k, jd, tmp));
    scene.markerSize.needsUpdate = true;
    craft.forEach((c, k) => scene.setMarker(NP + k, craftAt(k, jd, tmp)));
    scene.setMarker(SEL_SLOT, state.sel?.kind === "small" ? posOf(state.sel, jd, tmp) : null);
    const selP = state.sel ? posOf(state.sel, jd, [0, 0, 0]) : null;
    if (selP && state.following) scene.track(selP);
    scene.frame(now);
    // The reticle is placed after the camera has moved this frame, so it sits on the target
    // instead of trailing it by a frame.
    if (state.sel) {
      const s = selP && scene.screen(selP);
      const b = bodyOf(state.sel), big = b >= 0 ? scene.bodyPixels(b) : 0;
      reticle.hidden = !s || big > 10;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (now - lastLive > 250) {
        dossierLive(jd);
        lastLive = now;
      }
    }
    drawLabels(jd);
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      clockEl.textContent = new Date(ms).toISOString().slice(0, 10);
      if (!dragging) year.value = yearOf(ms).toFixed(2);
      yearLabel.textContent = dateNo(ms, { day: "numeric", month: "short", year: "numeric" });
      const live = clock.warp === 1 && Math.abs(ms - Date.now()) < 5000;
      statusEl.textContent = clock.warp === 0 ? "PAUSE" : live ? "LIVE" : clock.warp === 1 ? "SANNTID" : "SIMULERT";
      statusEl.dataset.state = clock.warp === 0 ? "pause" : live ? "live" : "sim";
    }
    requestAnimationFrame(frame);
  }
  setWarp(clock.warp);
  requestAnimationFrame(frame);

  // Links: #modus=planeter|sonder, #velg=Jupiter | -31 (spacecraft) | 20000001 (SPK-ID).
  if (["planeter", "sonder", "naer"].includes(params.get("modus"))) setMode(params.get("modus"), !params.get("velg"));
  else if (!STILL) scene.flyTo([0, 0, 0], MODE_VIEW.smaa, arrived ? 3800 : 2400);
  W.ready();
  T.setup(2, {
    home() {
      if (state.sel) select(null);
      if (state.mode !== "smaa") setMode("smaa", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.smaa, 3000);
    },
    saturn: () => goTo(fromKey("Saturn")),
    apophis() {
      const k = D.navn.findIndex((x) => x.endsWith(" Apophis"));
      if (k >= 0) goTo({ kind: "small", k });
    },
    voyager: () => goTo(fromKey("-31")),
  });
  const want = fromKey(params.get("velg"));
  if (want) goTo(want);
  window.__sol = { scene, state, D, select, setMode, setWarp, setTime, K, craft, planets };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>Kunne ikke laste dataene: ${esc(err.message)}</p>`;
});

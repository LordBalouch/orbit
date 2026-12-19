/* ORBIT, level 4: the galaxies. Two views: the nearby galaxies, each at its measured distance,
   and the large-scale map from the 2MASS Redshift Survey. The clock is the light's journey:
   how far light has come in the time chosen, and what was happening on Earth when the light we
   see from a galaxy set out. */

import { GalaxyScene } from "./scene.js";
import { lin } from "../sol/scene.js";
import { GalaxyCharts } from "./charts.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import * as K from "./kollisjon.js";
import { tr, EN, LOCALE } from "../shared/language.ts";

const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const MLY = 3.261563777; // million light years per Mpc
const C_KMS = 299792.458;
const H0 = 70, OM = 0.3;
const GROUP_COLORS = ["#22d3ee", "#f59e0b", "#fb7185", "#a78bfa", "#64748b"];
const LYW = tr("lysår", "light years"), MLYW = tr("millioner lysår", "million light years"), BLYW = tr("milliarder lysår", "billion light years");
const MY = tr("millioner år", "million years");
const THOU = tr(" 000", ",000");
const LOCKED = tr("Mål låst", "Target locked");
// Names in the data are Norwegian and are the keys in links; these are only for display.
const CLUSTER_EN = { Virgohopen: "Virgo Cluster", Kentaurhopen: "Centaurus Cluster", "Normahopen, i Den store attraktoren": "Norma Cluster, in the Great Attractor",
  Perseushopen: "Perseus Cluster", Hydrahopen: "Hydra Cluster", "Perseus–Fiskene-kjeden": "Perseus–Pisces chain", Comahopen: "Coma Cluster", Herkuleshopen: "Hercules Cluster" };
const NAMES_EN = { ...CLUSTER_EN };
const gName = (s) => (EN && NAMES_EN[s]) || s;
const GROUP_ONE = EN ? ["Spiral galaxy", "Elliptical galaxy", "Lenticular or spheroidal galaxy", "Irregular galaxy", "Galaxy"] : ["Spiralgalakse", "Elliptisk galakse", "Linseformet eller sfæroidal galakse", "Irregulær galakse", "Galakse"];
const MODE_VIEW = { nabo: 9, store: 1400 };
const RINGS_MLY = [1, 5, 10, 30, 80, 300, 1000, 2000];
// The clock is log10 of the light's travel time in Myr: from ten thousand years to the edge.
const U_MIN = -2;
const WARPS = EN ? [[0, "❚❚", "Pause (space)"], [0.2, "▶ The light&#39;s journey", "Play the light&#39;s journey (2)"], [0.6, "▶▶", "Faster (3)"]]
  : [[0, "❚❚", "Pause (mellomrom)"], [0.2, "▶ Lysets reise", "Spill av lysets reise (2)"], [0.6, "▶▶", "Raskere (3)"]];
// What was happening on Earth when light set out (Myr ago).
const EVENTS = EN ? [[0.011, "farming began"], [0.3, "the first modern humans lived"], [2.5, "the genus Homo appeared"],
  [66, "the dinosaurs died out"], [233, "the first dinosaurs lived"], [252, "the largest mass extinction in Earth's history happened"],
  [470, "the first plants grew on land"], [539, "animal life took off in the Cambrian explosion"], [1000, "life on Earth was mostly single-celled"]]
  : [[0.011, "jordbruket begynte"], [0.3, "de første moderne menneskene levde"], [2.5, "slekten Homo oppsto"],
  [66, "dinosaurene døde ut"], [233, "de første dinosaurene levde"], [252, "den største masseutryddelsen i jordas historie skjedde"],
  [470, "de første plantene vokste på land"], [539, "dyrelivet tok fart i den kambriske eksplosjonen"], [1000, "livet på jorda stort sett var encellet"]];
const CLUSTER_WIKI = { Virgohopen: "Virgo Cluster", Comahopen: "Coma Cluster", Perseushopen: "Perseus Cluster", Hydrahopen: "Hydra Cluster",
  Kentaurhopen: "Centaurus Cluster", "Normahopen, i Den store attraktoren": "Norma Cluster", "Perseus–Fiskene-kjeden": "Perseus–Pisces Supercluster", Herkuleshopen: "Hercules Cluster" };

const SOLM = tr("solmasser", "solar masses"), GALW = tr("galakser", "galaxies");
const hex = (h) => lin(h);
const mly = (mpc) => mpc * MLY;
const lyText = (myr) => (myr < 0.1 ? `${nf.format(Math.round(myr * 1e6 / 100) * 100)} ${tr("år", "years")}` : myr < 10 ? `${nf1.format(myr)} ${MY}`
  : myr < 1000 ? `${nf.format(Math.round(myr))} ${MY}` : `${nf1.format(myr / 1000)} ${tr("milliarder år", "billion years")}`);
const distText = (mpc) => (mpc * MLY < 1 ? `${nf.format(Math.round(mpc * MLY * 1000))}${THOU} ${LYW}` : mpc * MLY < 10 ? `${nf1.format(mpc * MLY)} ${MLYW}`
  : mpc * MLY < 1000 ? `${nf.format(Math.round(mpc * MLY))} ${MLYW}` : `${nf1.format(mpc * MLY / 1000)} ${BLYW}`);

// Distance (Mpc) and light travel time (Myr) against redshift, flat universe (as in the build).
const COSMO = (() => {
  const E = (z) => Math.sqrt(OM * (1 + z) ** 3 + 1 - OM);
  const rows = [[0, 0]];
  let d = 0, t = 0;
  const dz = 0.0005, hubbleTime = 977.79222 / H0 * 1000; // Myr
  for (let z = 0; z < 0.4; z += dz) {
    const m = z + dz / 2;
    d += (C_KMS / H0) * dz / E(m);
    t += hubbleTime * dz / ((1 + m) * E(m));
    rows.push([d, t]);
  }
  return rows;
})();
// Light travel time (Myr) for a distance (Mpc).
function travelOf(d) {
  let k = 1;
  while (k < COSMO.length - 1 && COSMO[k][0] < d) k++;
  const [d0, t0] = COSMO[k - 1], [d1, t1] = COSMO[k];
  return t0 + (t1 - t0) * Math.max(0, Math.min(1, (d - d0) / (d1 - d0)));
}
// Radius (Mpc) light reaches in t Myr.
function radiusOf(t) {
  let k = 1;
  while (k < COSMO.length - 1 && COSMO[k][1] < t) k++;
  const [d0, t0] = COSMO[k - 1], [d1, t1] = COSMO[k];
  return d0 + (d1 - d0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
}

async function main() {
  if (STILL) document.body.classList.add("still");
  const get = async (name) => {
    const r = await fetch(`data/galakser/${name}.json`);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r.json();
  };
  const [meta, N, B, clusters] = await Promise.all(["meta", "nabo", "store", "hoper"].map(get));
  const params = new URLSearchParams(location.hash.slice(1));
  // Black holes with measured masses in other galaxies (the black-hole button), and Sagittarius A*.
  const [bhFar, bhCentre] = await Promise.all(["galakser", "sentrum"].map((f) => fetch(`data/svarte_hull/${f}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  const BH = (bhCentre ? [{ navn: "Sagittarius A*", galakse: "Melkeveien", wiki: "Sagittarius A*", d: bhCentre.sgr.R0 / 1e6, logM: Math.log10(bhCentre.sgr.masse),
    grense: false, metode: "stars", p: bhCentre.sgr.p.map((x) => x / 1e6) }] : []).concat((bhFar || []).map((b) => ({ ...b, galakse: b.navn })));
  const NBH = BH.length, SGR_LOGM = BH[0]?.logM ?? 6.63;
  for (const g of N) if (g.navn !== g.en && !/^(M|NGC|IC|UGC)\s?\d/.test(g.navn)) NAMES_EN[g.navn] = g.en;
  const groups = (EN ? ["Spirals", "Ellipticals", "Lenticulars and spheroidals", "Irregulars", "Unknown type"] : meta.grupper).map((name, k) => ({ name, color: GROUP_COLORS[k] }));
  const U_MAX = Math.log10(Math.max(...B.t) * 1.02);

  // ---------- data ----------
  const nN = N.length, mwK = N.findIndex((g) => g.kat === "Milky Way");
  const nB = B.x.length;
  const F = { n: nB, l: new Float32Array(nB), b: new Float32Array(nB), t: B.t, M: new Array(nB), gruppe: B.gruppe, d: new Float32Array(nB) };
  for (let i = 0; i < nB; i++) {
    const x = B.x[i], y = B.y[i], z = B.z[i], r = Math.hypot(x, y, z);
    F.d[i] = r;
    F.l[i] = (Math.atan2(y, x) * 180) / Math.PI;
    F.b[i] = (Math.asin(z / r) * 180) / Math.PI;
    // Absolute brightness from the apparent one and the luminosity distance (no K-correction).
    F.M[i] = B.K[i] == null ? null : B.K[i] - 25 - 5 * Math.log10(r * (1 + B.cz[i] / C_KMS));
  }

  // ---------- scene ----------
  const scene = new GalaxyScene($("#gl"), { still: STILL });
  scene.setGrid(RINGS_MLY.map((v) => v / MLY));
  {
    const pos = new Float32Array(nN * 3), rad = new Float32Array(nN), col = new Float32Array(nN * 3), min = new Float32Array(nN), age = new Float32Array(nN);
    N.forEach((g, i) => {
      pos.set([g.x, g.y, g.z], i * 3);
      rad[i] = i === mwK ? 0 : (g.D || 0) / 2000;
      col.set(hex(GROUP_COLORS[g.gruppe]), i * 3);
      min[i] = i === mwK ? 0 : Math.max(1.6, Math.min(7, 1.6 + (12 - (g.K ?? 14)) * 0.45));
      age[i] = mly(g.d);
    });
    scene.setGalaxies("nabo", nN, pos, rad, col, min, age);
  }
  {
    const pos = new Float32Array(nB * 3), col = new Float32Array(nB * 3), min = new Float32Array(nB), age = new Float32Array(nB);
    for (let i = 0; i < nB; i++) {
      pos.set([B.x[i], B.y[i], B.z[i]], i * 3);
      col.set(hex(GROUP_COLORS[B.gruppe[i]]), i * 3);
      min[i] = F.M[i] == null ? 1.1 : Math.max(1.1, Math.min(4.5, 1.1 + (-22 - F.M[i]) * 0.8));
      age[i] = B.t[i];
    }
    scene.setGalaxies("store", nB, pos, new Float32Array(nB), col, min, age);
  }
  // The Milky Way: a sketch of the right size round its centre (8.2 kpc from the Sun).
  scene.setMilkyWay([0.0082, 0, 0], 0.016);
  // Markers: 0 the selected galaxy, then the clusters.
  const NC = clusters.length, mColors = new Float32Array((1 + NC) * 3), mSizes = new Float32Array(1 + NC);
  clusters.forEach((c, k) => mColors.set(hex("#fde68a"), (1 + k) * 3));
  scene.setMarkers(mColors, mSizes);
  clusters.forEach((c, k) => scene.setMarker(1 + k, [c.x, c.y, c.z]));
  scene.setHoleMarkers(Math.max(1, NBH), 16);
  BH.forEach((b, k) => scene.setHoleMarker(k, b.p));
  scene.holeMarks.visible = false;

  // ---------- the light's journey ----------
  const clock = { u: U_MAX, warp: 0, before: 0.2, perf: performance.now() };
  const uNow = () => Math.min(U_MAX, clock.u + ((performance.now() - clock.perf) / 1000) * clock.warp);
  const travel = () => Math.pow(10, uNow()); // Myr
  function setU(u) {
    clock.u = Math.min(U_MAX, Math.max(U_MIN, u));
    clock.perf = performance.now();
  }
  function setWarp(w) {
    setU(uNow());
    if (w === 0 && clock.warp !== 0) clock.before = clock.warp;
    if (w > 0 && uNow() >= U_MAX - 0.01) setU(U_MIN);
    clock.warp = w;
    $$("#warp button[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)));
  }
  $("#warp").innerHTML = WARPS.map(([w, label, title]) => `<button type="button" data-w="${w}" title="${title}">${label}</button>`).join("") +
    `<button type="button" data-all title="${tr("Vis alt lys som har nådd oss (A)", "Show all the light that has reached us (A)")}">${tr("ALT", "ALL")}</button>`;
  const year = $("#year");
  year.min = U_MIN;
  year.max = U_MAX;
  year.step = 0.001;

  // ---------- filters ----------
  const state = { mode: "nabo", sel: null, following: false, ntype: null, ndist: null, size: null, hubble: null,
    ftype: null, fdist: null, lum: null, sky: null, bh: false };
  // The collision with Andromeda (kollisjon.js): on or off, Andromeda's sideways speed (km/s),
  // the centres and the stars, the time (Gyr from now), and whether the camera zooms by itself.
  const col = { on: false, vt: 76, sims: {}, sim: null, st: null, t: 0, run: false, acc: 0, last: 0, auto: true };
  function passNear(i, except) {
    const g = N[i];
    if (except !== "ntype" && state.ntype != null && g.gruppe !== state.ntype) return false;
    if (except !== "ndist" && state.ndist && !(mly(g.d) >= state.ndist[0] && mly(g.d) < state.ndist[1])) return false;
    if (except !== "size" && state.size && !(g.D * MLY >= state.size[0] && g.D * MLY < state.size[1])) return false;
    if (except !== "hubble" && state.hubble) {
      const h = state.hubble;
      if (g.v == null || mly(g.d) < h.d[0] || mly(g.d) > h.d[1] || g.v < h.v[0] || g.v > h.v[1]) return false;
    }
    return true;
  }
  function passFar(i, except) {
    if (except !== "ftype" && state.ftype != null && F.gruppe[i] !== state.ftype) return false;
    if (except !== "fdist" && state.fdist && !(F.t[i] >= state.fdist[0] && F.t[i] < state.fdist[1])) return false;
    if (except !== "lum" && state.lum && !(F.M[i] >= state.lum[0] && F.M[i] < state.lum[1])) return false;
    if (except !== "sky" && state.sky) {
      const s = state.sky;
      if (F.l[i] < Math.min(...s.l) || F.l[i] > Math.max(...s.l) || F.b[i] < Math.min(...s.b) || F.b[i] > Math.max(...s.b)) return false;
    }
    return true;
  }
  const visN = new Float32Array(nN), visB = new Float32Array(nB);
  let charts = null;
  function apply() {
    if (state.mode === "nabo") {
      let shown = 0;
      for (let i = 0; i < nN; i++) shown += visN[i] = passNear(i, null) ? 1 : 0;
      scene.setGalaxyVisible("nabo", visN);
      $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(nN)} ${tr("nabogalakser", "nearby galaxies")}`;
      const r = charts?.updateNear({ N, pass: passNear, groups, type: state.ntype });
      if (r) $("#size-note").textContent = tr(`tusen lysår, bare de ${nf.format(r.known)} med målt størrelse`, `thousand light years, only the ${nf.format(r.known)} with a measured size`);
    } else {
      let shown = 0;
      for (let i = 0; i < nB; i++) shown += visB[i] = passFar(i, null) ? 1 : 0;
      scene.setGalaxyVisible("store", visB);
      $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(nB)} ${GALW}`;
      charts?.updateFar({ F, pass: passFar, groups, type: state.ftype });
    }
    legend();
    chips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(apply, 30);
  };
  function legend() {
    const key = state.mode === "nabo" ? "ntype" : "ftype", per = state.mode === "nabo" ? meta.per_gruppe_nabo : meta.per_gruppe_store;
    $("#legend").innerHTML = groups.map((g, k) => per[k] ? `<button type="button" class="lg" data-type="${k}" aria-pressed="${state[key] == null || state[key] === k}"><i style="background:${g.color}"></i>${esc(g.name)}<span>${nf.format(per[k])}</span></button>` : "").join("");
  }
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-type]");
    if (!b) return;
    const key = state.mode === "nabo" ? "ntype" : "ftype", k = Number(b.dataset.type);
    state[key] = state[key] === k ? null : k;
    apply();
  });
  const FILTERS = { nabo: ["ndist", "size", "hubble", "ntype"], store: ["fdist", "lum", "sky", "ftype"] };
  function chips() {
    const c = [], r = (a) => `${nf.format(Math.round(a[0]))}–${nf.format(Math.round(a[1]))}`;
    if (state.mode === "nabo") {
      if (state.hubble) c.push(["hubble", `${tr("Avstand", "Distance")} ${r(state.hubble.d)} ${MLYW}, ${tr("fart", "speed")} ${r([Math.min(...state.hubble.v), Math.max(...state.hubble.v)])} km/s`]);
      if (state.ndist) c.push(["ndist", `${tr("Avstand", "Distance")} ${r(state.ndist)} ${MLYW}`]);
      if (state.ntype != null) c.push(["ntype", groups[state.ntype].name]);
      if (state.size) c.push(["size", `Diameter ${nfs.format(state.size[0])}–${nfs.format(state.size[1])} ${tr("tusen lysår", "thousand light years")}`]);
    } else {
      if (state.sky) c.push(["sky", `Himmelutsnitt`]);
      if (state.fdist) c.push(["fdist", `${tr("Lyset brukte", "Light took")} ${r(state.fdist)} ${MY}`]);
      if (state.ftype != null) c.push(["ftype", groups[state.ftype].name]);
      if (state.lum) c.push(["lum", `Lysstyrke ${nf1.format(state.lum[0])} til ${nf1.format(state.lum[1])}`]);
    }
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`).join("") +
      (c.length > 1 ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>` : "");
  }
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
    mode === "nabo" ? h.delete("modus") : h.set("modus", mode);
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    scene.setGalaxyDim("nabo", mode === "nabo" ? 1 : 0);
    // Tens of thousands of galaxies overlap in projection: each is kept faint.
    scene.setGalaxyDim("store", mode === "store" ? 0.32 : 0);
    for (let k = 0; k < NC; k++) mSizes[1 + k] = mode === "store" ? 7 : 0;
    scene.setMarkerSizes(mSizes);
    if (fly && !state.sel) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b && b.dataset.mode !== state.mode) {
      if (state.sel) select(null);
      setMode(b.dataset.mode);
    }
  });

  // ---------- names and labels ----------
  const nameOf = (sel) => sel.kind === "bh" ? BH[sel.k].navn : sel.kind === "nabo" ? N[sel.k].navn : sel.kind === "hop" ? clusters[sel.k].navn : B.navn[sel.k] || tr("Galakse uten navn", "Unnamed galaxy");
  function posOf(sel, out = [0, 0, 0]) {
    if (!sel) return null;
    if (sel.kind === "bh") return ((out[0] = BH[sel.k].p[0]), (out[1] = BH[sel.k].p[1]), (out[2] = BH[sel.k].p[2]), out);
    if (sel.kind === "nabo") {
      const g = N[sel.k];
      if (sel.k === mwK) return ((out[0] = 0.0082), (out[1] = 0), (out[2] = 0), out);
      out[0] = g.x; out[1] = g.y; out[2] = g.z;
    } else if (sel.kind === "hop") {
      const c = clusters[sel.k];
      out[0] = c.x; out[1] = c.y; out[2] = c.z;
    } else {
      out[0] = B.x[sel.k]; out[1] = B.y[sel.k]; out[2] = B.z[sel.k];
    }
    return out;
  }
  const labelBox = $("#labels");
  const mk = (text, cls) => {
    const el = document.createElement("span");
    el.className = `label ${cls}`;
    el.textContent = text;
    labelBox.appendChild(el);
    return el;
  };
  // Nearby: the familiar ones first, then by brightness. Far: the clusters, then bright named ones.
  const nearOrder = N.map((g, i) => i).filter((i) => i !== mwK).sort((a, b) => (N[b].en !== N[b].navn) - (N[a].en !== N[a].navn) || (N[a].K ?? 99) - (N[b].K ?? 99));
  const nearLabels = [{ sel: { kind: "nabo", k: mwK }, el: mk(gName("Melkeveien"), "sun") }, ...nearOrder.slice(0, 120).map((i) => ({ sel: { kind: "nabo", k: i }, el: mk(gName(N[i].navn), "planet") }))];
  const farNamed = [];
  for (let i = 0; i < nB; i++) if (B.navn[i] && F.M[i] != null) farNamed.push(i);
  farNamed.sort((a, b) => (B.K[a] ?? 99) - (B.K[b] ?? 99));
  const farLabels = [...clusters.map((c, k) => ({ sel: { kind: "hop", k }, el: mk(gName(c.navn), "sun") })),
    ...farNamed.slice(0, 150).map((i) => ({ sel: { kind: "store", k: i }, el: mk(B.navn[i], "planet") }))];
  const ringLabels = RINGS_MLY.map((v) => ({ p: [0, -v / MLY, 0], el: mk(v < 1000 ? `${nf.format(v)} ${MLYW}` : `${nf.format(v / 1000)} ${BLYW}`, "dwarf") }));
  const selLabel = { el: mk("", "planet") };
  const bhOrder = BH.map((b, k) => k).filter((k) => !BH[k].grense).sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : BH[b].logM - BH[a].logM));
  const bhLabels = bhOrder.slice(0, 40).map((k) => ({ sel: { kind: "bh", k }, el: mk(gName(BH[k].navn), "bh") }));
  const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;
  function drawLabels() {
    for (const l of [...nearLabels, ...farLabels, ...ringLabels, selLabel, ...bhLabels, ...colLabels]) l.el.hidden = true;
    const placed = [];
    const viewD = scene.camera.position.distanceTo(scene.controls.target);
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
    if (col.on) return collideLabels(put);
    if (state.sel) {
      selLabel.el.textContent = gName(nameOf(state.sel));
      put(selLabel, posOf(state.sel), true);
    }
    if (state.bh) {
      let n = 0;
      for (const l of bhLabels) if (!same(l.sel, state.sel) && n < 18 && put(l, BH[l.sel.k].p, l.sel.k === 0)) n++;
    }
    const list = state.mode === "nabo" ? nearLabels : farLabels;
    let shown = 0;
    for (const l of list) {
      if (shown > 34) break;
      if (same(l.sel, state.sel)) continue;
      if (l.sel.kind === "nabo" && !visN[l.sel.k] && l.sel.k !== mwK) continue;
      if (l.sel.kind === "store" && !visB[l.sel.k]) continue;
      if (put(l, posOf(l.sel))) shown++;
    }
    for (const r of ringLabels) if (-r.p[1] > viewD * 0.04 && -r.p[1] < viewD * 1.6) put(r, r.p);
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const keyOf = (sel) => (sel.kind === "hop" ? `hop:${clusters[sel.k].navn}` : sel.kind === "bh" ? `bh:${BH[sel.k].navn}` : nameOf(sel));
  function fromKey(key) {
    if (!key) return null;
    if (key.startsWith("bh:")) {
      const k = BH.findIndex((b) => b.navn === key.slice(3));
      return k >= 0 ? { kind: "bh", k } : null;
    }
    if (key.startsWith("hop:")) {
      const k = clusters.findIndex((c) => c.navn === key.slice(4));
      return k >= 0 ? { kind: "hop", k } : null;
    }
    const k = N.findIndex((g) => g.navn.toLowerCase() === key.toLowerCase());
    if (k >= 0) return { kind: "nabo", k };
    const j = B.navn.findIndex((s) => s && s.toLowerCase() === key.toLowerCase());
    return j >= 0 ? { kind: "store", k: j } : null;
  }
  function select(sel, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    const own = sel && sel.kind !== "hop" && sel.kind !== "bh";
    mSizes[0] = own ? 6 : 0;
    if (own) mColors.set(hex(GROUP_COLORS[sel.kind === "nabo" ? N[sel.k].gruppe : B.gruppe[sel.k]]), 0);
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
    scene.setMarker(0, own ? posOf(sel) : null);
    if (!sel) return side();
    dossier(sel);
    const p = posOf(sel);
    if (fly && p) {
      scene.flyTo(p, viewDistance(sel, p));
      toggleFollow(true);
    }
  }
  // Near enough to see its neighbours: a galaxy some five diameters away at least.
  function viewDistance(sel, p) {
    if (sel.kind === "nabo") return sel.k === mwK ? 0.09 : Math.max(0.08, ((N[sel.k].D || 5) / 1000) * 6, Math.hypot(...p) * 0.05);
    if (sel.kind === "hop") return 25;
    if (sel.kind === "bh") return sel.k === 0 ? 0.09 : Math.max(0.3, Math.hypot(...p) * 0.05);
    return Math.max(4, Math.hypot(...p) * 0.04);
  }
  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
    });
    scene.setPivot(state.following ? { minDistance: 1e-4, follow: true } : { minDistance: 1e-4 });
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
  const ABOUT = /galakse|galaxy|galaxies|hop|cluster|supercluster|stjerne|dwarf/i;
  async function story(sel, tries, none) {
    const box = $("#wiki");
    if (EN) tries = tries.filter((t) => t[0] === "en").map(([l, t]) => [l, t]);
    for (const [lang, title, note] of tries) {
      if (!title) continue;
      const s = await wiki(lang, title);
      if (!same(state.sel, sel)) return;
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
  const short = (v) => String(v).replace(" millioner", " mill.").replace(" milliarder", " mrd.");
  const cells = (rows) => `<div class="live">${rows.map(([k, v]) => `<div><span>${k}</span><b>${short(v)}</b></div>`).join("")}</div>`;
  // The nearest event in time (on a log scale), and how it relates: "omtrent da", or so long
  // before or after it.
  const eventAt = (myr) => {
    if (myr < 0.005) return null;
    const [t, what] = EVENTS.reduce((a, b) => (Math.abs(Math.log(b[0] / myr)) < Math.abs(Math.log(a[0] / myr)) ? b : a));
    if (Math.abs(myr - t) <= 0.15 * Math.max(myr, t)) return `${tr("omtrent da", "about when")} ${what}`;
    return myr > t ? `${lyText(myr - t)} ${tr("før", "before")} ${what}` : `${lyText(t - myr)} ${tr("etter at", "after")} ${what}`;
  };
  const lightNote = (myr) => {
    const e = eventAt(myr);
    return tr(`Lyset vi ser fra den nå, dro for ${lyText(myr)} siden${e ? `, ${e}` : ""}.`, `The light we see from it now set out ${lyText(myr)} ago${e ? `, ${e}` : ""}.`);
  };

  const METHOD = EN ? { star: "the motion of stars", stars: "the motion of stars", gas: "the motion of gas", maser: "masers, microwave light from gas near the hole",
    reverb: "echoes in the light from the gas round the hole", CO: "molecular gas (CO)" } : { star: "stjernenes bevegelse", stars: "stjernenes bevegelse", gas: "gassens bevegelse", maser: "masere, mikrobølgelys fra gass nær hullet",
    reverb: "ekko i lyset fra gassen rundt hullet", CO: "molekylgass (CO)" };
  const massText = (m) => (m >= 1e9 ? `${nf1.format(m / 1e9)} ${tr("milliarder", "billion")}` : m >= 1e6 ? `${nf1.format(m / 1e6)} ${tr("millioner", "million")}` : nf.format(Math.round(m / 1000) * 1000));
  function dossier(sel) {
    panel.hidden = false;
    if (sel.kind === "bh") {
      const b = BH[sel.k], m = Math.pow(10, b.logM), times = Math.pow(10, b.logM - SGR_LOGM);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Supermassivt svart hull", "Supermassive black hole")}</div><h2>${esc(sel.k === 0 ? "Sagittarius A*" : `${tr("Hullet i", "The hole in")} ${gName(b.navn)}`)}</h2>
        ${buttons(`<button type="button" class="btn bh" data-act="bhpage">${sel.k === 0 ? tr("Åpne svarte hull", "Open black holes") : tr("Svarte hull", "Black holes")}</button>`)}
        ${facts([
          [tr("Masse", "Mass"), `${b.grense ? tr("under ", "below ") : ""}${massText(m)} ${SOLM}`],
          sel.k ? [tr("Mot Sagittarius A*", "Against Sagittarius A*"), times >= 1 ? tr(`${nf.format(Math.round(times))} ganger tyngre`, `${nf.format(Math.round(times))} times heavier`) : tr(`${nf.format(Math.round(1 / times))} ganger lettere`, `${nf.format(Math.round(1 / times))} times lighter`)] : null,
          [tr("Avstand", "Distance"), sel.k === 0 ? tr("27 000 lysår, i sentrum av Melkeveien", "27,000 light years, at the centre of the Milky Way") : distText(b.d)],
          [tr("Målt fra", "Measured from"), METHOD[b.metode] || b.metode],
          [tr("Kilde", "Source"), sel.k === 0 ? tr("Gillessen mfl. 2017", "Gillessen et al. 2017") : "van den Bosch 2016"],
        ])}
        ${b.grense ? `<p class="muted">${tr("Bare en øvre grense: hullet er ikke tyngre enn dette, men kan være mye lettere, eller ikke finnes.", "Only an upper limit: the hole is no heavier than this, but may be much lighter, or not exist.")}</p>` : ""}
        <div id="wiki" class="wiki"></div>`;
      story(sel, b.wiki ? [["no", b.wiki], ["en", b.wiki, "fra engelsk Wikipedia"]] : [], tr("Ingen egen artikkel om denne galaksen.", "No article of its own about this galaxy."));
      return;
    }
    if (sel.kind === "nabo") {
      const g = N[sel.k], t = mly(g.d);
      if (sel.k === mwK) {
        panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Vår galakse", "Our galaxy")}</div><h2>${tr("Melkeveien", "The Milky Way")}</h2>${buttons()}
          ${facts([["Type", tr("Stavspiral", "Barred spiral")], ["Diameter", tr("omtrent 100 000 lysår", "about 100,000 light years")], [tr("Sola", "The Sun"), tr("26 000 lysår fra sentrum", "26,000 light years from the centre")], [tr("Tegningen", "The drawing"), `<span class="muted">${tr("En skisse, ikke data: vi kan ikke se Melkeveien utenfra.", "A sketch, not data: we cannot see the Milky Way from outside.")}</span>`, true]])}
          <div id="wiki" class="wiki"></div>`;
        story(sel, [["no", "Melkeveien"], ["en", "Milky Way", "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
        return;
      }
      const hubble = g.d * H0, own = g.v != null ? g.v - hubble : null;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${esc(GROUP_ONE[g.gruppe])}</div><h2>${esc(gName(g.navn))}</h2>
        ${gName(g.navn) !== g.kat ? `<div class="sub mono">${esc(g.kat)}</div>` : ""}
        ${cells([[tr("Avstand", "Distance"), distText(g.d)], [tr("Lyset bruker", "Light takes"), lyText(t)], [tr("Fart", "Speed"), g.v == null ? "–" : `${g.v > 0 ? "+" : ""}${nf.format(g.v)} km/s`]])}${buttons(sel.k === andK ? `<button type="button" class="btn" data-act="collide" title="${tr("Hva skjer når den kommer? (K)", "What happens when it arrives? (K)")}">${tr("Kollisjonen", "The collision")}</button>` : "")}
        <p class="muted">${esc(lightNote(t))}</p>
        ${facts([
          ["Type", `${groups[g.gruppe].name}${g.T != null ? ` <span class="muted">(T = ${nf.format(g.T)})</span>` : ""}`, true],
          g.D ? ["Diameter", `${nf.format(Math.round(g.D * MLY))}${THOU} ${LYW}`] : null,
          g.v != null ? [tr("Fart", "Speed"), EN ? `${g.v >= 0 ? "moving away" : "approaching"} at ${nf.format(Math.abs(g.v))} km/s <span class="muted">(relative to the Local Group)</span>` : `${g.v >= 0 ? "fjerner seg" : "nærmer seg"} med ${nf.format(Math.abs(g.v))} km/s <span class="muted">(i forhold til Den lokale gruppen)</span>`, true] : null,
          own != null ? [tr("Egen fart", "Own speed"), `${own >= 0 ? "+" : ""}${nf.format(Math.round(own))} km/s <span class="muted">${tr("utover Hubbles lov (som gir", "beyond Hubble&#39;s law (which gives")} ${nf.format(Math.round(hubble))} ${tr("km/s på denne avstanden)", "km/s at this distance)")}</span>`, true] : null,
          g.HI != null ? [tr("Hydrogengass", "Hydrogen gas"), `${nfs.format(Math.pow(10, g.HI) / 1e6)} ${tr("millioner", "million")} ${SOLM}`] : null,
          g.tid != null ? [tr("Naboer", "Neighbours"), g.tid > 0 ? `${tr("Påvirkes av en nabo", "Pulled by a neighbour")} <span class="muted">(${tr("tidevannsindeks", "tidal index")} ${nf1.format(g.tid)})</span>` : `${tr("Ganske alene", "Fairly alone")} <span class="muted">(${tr("tidevannsindeks", "tidal index")} ${nf1.format(g.tid)})</span>`, true] : null,
          [tr("Kilde", "Source"), "Updated Nearby Galaxy Catalog (2013)"],
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", g.navn], ["en", g.en, "fra engelsk Wikipedia"]], tr("Ingen artikkel om denne.", "No article about this one."));
      return;
    }
    if (sel.kind === "hop") {
      const c = clusters[sel.k];
      let members = 0;
      for (let i = 0; i < nB; i++) if (Math.hypot(B.x[i] - c.x, B.y[i] - c.y, B.z[i] - c.z) < 5) members++;
      const t = travelOf(c.d);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Galaksehop", "Galaxy cluster")}</div><h2>${esc(gName(c.navn))}</h2>
        ${cells([[tr("Avstand", "Distance"), distText(c.d)], [tr("Rødforskyvning", "Redshift"), `${nf.format(c.cz)} km/s`], [tr("Innen 16 mill. lysår", "Within 16 million light years"), `${nf.format(members)} ${GALW}`]])}${buttons()}
        ${t ? `<p class="muted">${esc(lightNote(t))}</p>` : ""}
        ${facts([[tr("Sentralgalakse", "Central galaxy"), c.galakse], [tr("Galaksene rundt", "The galaxies round it"), tr("Telt i 2MRS innen 5 megaparsec. Hopene er strukket ut mot oss, fordi galaksene i dem farer rundt med opptil tusen km/s, og den farten legges til rødforskyvningen.", "Counted in 2MRS within 5 megaparsecs. The clusters are stretched out towards us, because their galaxies rush about at up to a thousand km/s, and that speed adds to the redshift.")]])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["en", CLUSTER_WIKI[c.navn], "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
      return;
    }
    const i = sel.k, t = B.t[i];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${esc(GROUP_ONE[B.gruppe[i]])}</div><h2>${esc(B.navn[i] || tr("Galakse uten navn", "Unnamed galaxy"))}</h2>
      ${cells([[tr("Avstand", "Distance"), distText(F.d[i])], [tr("Lyset bruker", "Light takes"), lyText(t)], [tr("Rødforskyvning", "Redshift"), `${nf.format(B.cz[i])} km/s`]])}${buttons()}
      <p class="muted">${esc(lightNote(t))}</p>
      ${facts([
        ["Type", groups[B.gruppe[i]].name],
        F.M[i] != null ? [tr("Lysstyrke", "Luminosity"), `${nf1.format(F.M[i])} <span class="muted">${tr("(absolutt, i infrarødt K-bånd; Melkeveien er omtrent −24)", "(absolute, in the infrared K band; the Milky Way is about −24)")}</span>`, true] : null,
        [tr("Avstanden", "The distance"), `<span class="muted">${tr("Fra rødforskyvningen. Galaksens egen fart kan flytte den noen titalls millioner lysår.", "From the redshift. The galaxy&#39;s own speed can move it by a few tens of millions of light years.")}</span>`, true],
        [tr("Kilde", "Source"), "2MASS Redshift Survey (2012)"],
      ])}
      <div id="wiki" class="wiki"></div>`;
    const name = B.navn[i], m = name && /^M(\d+)/.exec(name);
    story(sel, name ? [["en", m ? `Messier ${m[1]}` : name, "fra engelsk Wikipedia"]] : [], name ? tr("Ingen artikkel om denne.", "No article about this one.") : tr("Den har ikke noe navn, bare et katalognummer.", "It has no name, only a catalogue number."));
  }

  // ---------- side panels ----------
  function side() {
    if (col.on) return collidePanel();
    if (state.sel) return;
    panel.hidden = false;
    if (state.mode === "nabo") {
      const near = N.map((g, i) => i).filter((i) => i !== mwK && N[i].D > 2).slice(0, 12);
      panel.innerHTML = `<div class="kicker">${tr("Nabolaget", "The neighbourhood")}</div><h2>${nf.format(nN)} ${tr("galakser innenfor 85 millioner lysår", "galaxies within 85 million light years")}</h2>
        <p class="muted">${tr("Hver av dem med sin egen målte avstand. Dra i tidslinjen og se hvor langt lyset kommer, og hva som skjedde på jorda da lyset dro.", "Each with its own measured distance. Drag the timeline to see how far the light gets, and what was happening on Earth when the light set out.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("De nærmeste store", "The nearest big ones")}</div>
        <ul class="list">${[mwK, ...near].map((i) => `<li><button type="button" data-pick="nabo:${i}"><span>${esc(gName(i === mwK ? "Melkeveien" : N[i].navn))}</span><small>${i === mwK ? tr("her", "here") : distText(N[i].d)}</small></button></li>`).join("")}</ul>
        <div class="row" style="margin-top:12px"><button type="button" class="btn" data-act="collide" title="${tr("Hva skjer når Andromeda kommer? (K)", "What happens when Andromeda arrives? (K)")}">${tr("Kollisjonen med Andromeda", "The collision with Andromeda")}</button></div>`;
    } else {
      panel.innerHTML = `<div class="kicker">${tr("Det store bildet", "The big picture")}</div><h2>${nf.format(nB)} ${tr("galakser ut til", "galaxies out to")} ${nf1.format(Math.max(...B.t) / 1000)} ${BLYW}</h2>
        <p class="muted">${tr("Galaksene ligger ikke jevnt fordelt, men i hoper, vegger og tråder med tomrom imellom. Båndet uten galakser er Melkeveiens eget støv, som skjuler det som ligger bak.", "The galaxies are not spread evenly, but lie in clusters, walls and filaments with voids between. The band without galaxies is the Milky Way&#39;s own dust, which hides what lies behind.")}</p>
        <div class="kicker" style="margin-top:12px">Hopene</div>
        <ul class="list">${clusters.map((c, k) => `<li><button type="button" data-pick="hop:${k}"><span>${esc(gName(c.navn))}</span><small>${distText(c.d)}</small></button></li>`).join("")}</ul>`;
    }
  }
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) ({ follow: () => toggleFollow(), release: () => select(null), bhpage: () => W.warpTo(5, 4, state.sel?.kind === "bh" && state.sel.k === 0 ? "#velg=Sgr%20A*" : ""),
      collide: () => setCollide(true), play: () => collidePlay(!col.run), restart: () => collideReset(true), exit: () => setCollide(false),
      auto: () => ((col.auto = true), collidePanel()), vt: () => setCollide(true, Number(act.dataset.vt)) })[act.dataset.act]?.();
  });
  function setBh(on) {
    state.bh = on;
    scene.holeMarks.visible = on;
    $("#toggle-bh").setAttribute("aria-pressed", String(on));
    if (!on && state.sel?.kind === "bh") select(null);
  }
  $("#toggle-bh").addEventListener("click", () => setBh(!state.bh));

  // ---------- the collision with Andromeda ----------
  const andK = N.findIndex((g) => g.navn === "Andromedagalaksen");
  const M31_AT = [N[andK].x * 1000, N[andK].y * 1000, N[andK].z * 1000]; // kpc
  const STEP = 0.002, SPEED = 0.3, END = 10; // Gyr per step, Gyr per second, Gyr in all
  const VTS = [[76, "Gaia 2025"], [17, "Hubble 2012"]];
  const COM = [0, 1, 2].map((k) => (K.MW.c[k] * K.MW.m + M31_AT[k] * K.M31.m) / (K.MW.m + K.M31.m) / 1000); // Mpc
  const gyr = (t) => `${nf1.format(t)} ${tr("milliarder år", "billion years")}`;
  const kpcText = (d) => distText(d / 1000);
  // Short, for the live cells: "27 000 lysår", "2,5 mill. lysår".
  const kpcShort = (d) => (d < 300 ? tr(`${nf.format(Math.round(d * 3.26156))} 000 lysår`, `${nf.format(Math.round(d * 3.26156))},000 ly`)
    : tr(`${nf1.format(d * 3.26156e-3)} mill. lysår`, `${nf1.format(d * 3.26156e-3)}M ly`));
  // A centre (kpc) at time t, between the steps it was computed at.
  function centreAt(arr, t, out = [0, 0, 0]) {
    const f = t / col.sim.dt, i = Math.min(col.sim.n - 2, Math.floor(f)), u = f - i;
    for (let k = 0; k < 3; k++) out[k] = arr[i * 3 + k] * (1 - u) + arr[i * 3 + 3 + k] * u;
    return out;
  }
  const cA = [0, 0, 0], cB = [0, 0, 0], cM = [0, 0, 0];
  function collideNow() {
    centreAt(col.sim.mw, col.t, cA);
    centreAt(col.sim.m31, col.t, cB);
    const sep = Math.hypot(cA[0] - cB[0], cA[1] - cB[1], cA[2] - cB[2]);
    const merged = col.sim.merged != null && col.t >= col.sim.merged;
    for (let k = 0; k < 3; k++) cM[k] = (cA[k] * K.MW.m + cB[k] * K.M31.m) / (K.MW.m + K.M31.m);
    const home = merged ? cM : cA, p = col.st.pos;
    return { sep, merged, sun: Math.hypot(p[0] - home[0], p[1] - home[1], p[2] - home[2]) };
  }
  function collideReset(play = false) {
    col.sim = col.sims[col.vt] ??= K.centres(M31_AT, col.vt, END);
    col.st = K.discs(col.sim, 6000, 8000);
    if (!scene.collision) scene.setCollision(col.st.n, col.st.who);
    scene.updateCollision(col.st.pos);
    col.t = 0;
    col.acc = 0;
    col.auto = true;
    collidePlay(play || col.run);
  }
  function collidePlay(on) {
    if (on && col.t >= END - 1e-6) collideReset();
    col.run = on;
    col.last = performance.now();
    collidePanel();
  }
  function setCollide(on, vt = col.vt) {
    if (on && state.sel) select(null);
    const was = col.on, changed = vt !== col.vt;
    col.on = on;
    col.vt = vt;
    const h = new URLSearchParams(location.hash.slice(1));
    on ? h.set("kollisjon", String(vt)) : h.delete("kollisjon");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    document.body.classList.toggle("collide", on);
    if (!on) {
      col.run = false;
      scene.showCollision(false);
      scene.holeMarks.visible = state.bh;
      setMode(state.mode, false);
      scene.flyTo([0, 0, 0], MODE_VIEW[state.mode]);
      return;
    }
    scene.setGalaxyDim("nabo", 0);
    scene.setGalaxyDim("store", 0);
    scene.setMarkerSizes(new Float32Array(mSizes.length));
    scene.holeMarks.visible = false;
    tip.hidden = true;
    if (!was || changed) collideReset(true);
    scene.showCollision(true);
    if (!was) scene.flyTo(COM, 1.7, 2400);
    side();
  }
  function collidePanel() {
    if (!col.on) return;
    const sim = col.sim, f = sim.first, sky = (t) => tr(`om ${gyr(t)}`, `in ${gyr(t)}`);
    const meet = sim.touch != null && sim.touch <= f.t ? tr(`Skivene møtes ${sky(sim.touch)}.`, `The discs meet ${sky(sim.touch)}.`)
      : tr(`De passerer hverandre første gang ${sky(f.t)}, ${kpcText(f.d)} fra hverandre.`, `They first pass each other ${sky(f.t)}, ${kpcText(f.d)} apart.`);
    const end = sim.merged != null ? tr(`De smelter sammen til én galakse ${sky(sim.merged)}.`, `They merge into one galaxy ${sky(sim.merged)}.`)
      : tr("De smelter ikke sammen innen ti milliarder år i denne enkle modellen.", "They do not merge within ten billion years in this simple model.");
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Simulering · fremtiden", "Simulation · the future")}</div><h2>${tr("Melkeveien møter Andromeda", "The Milky Way meets Andromeda")}</h2>
      <div class="live" id="col-live"></div>
      <div class="row"><button type="button" class="btn primary" data-act="play" aria-pressed="${col.run}">${col.run ? tr("Pause", "Pause") : col.t > 0 && col.t < END ? tr("Fortsett", "Resume") : tr("Spill av", "Play")}</button>
        <button type="button" class="btn" data-act="restart">${tr("Fra start", "Restart")}</button>
        <button type="button" class="btn ghost" data-act="exit">${tr("Avslutt", "Close")} <kbd>Esc</kbd></button></div>
      ${col.auto ? "" : `<div class="row"><button type="button" class="btn ghost" data-act="auto">${tr("La kameraet følge med", "Let the camera follow")}</button></div>`}
      <div class="kicker" style="margin-top:12px">${tr("Andromedas fart sidelengs", "Andromeda&#39;s sideways speed")}</div>
      <div class="seg" role="group">${VTS.map(([v, who]) => `<button type="button" data-act="vt" data-vt="${v}" aria-pressed="${v === col.vt}">${who}: ${v} km/s</button>`).join("")}</div>
      <p>${esc(meet)} ${esc(end)}</p>
      ${facts([
        [tr("Usikkert", "Uncertain"), tr("Andromeda kommer mot oss med 109 km/s, men hvor fort den beveger seg sidelengs, er vanskelig å måle. Med de nyeste målingene finner Sawala mfl. (2025) omtrent 50 % sjanse for at galaksene smelter sammen innen ti milliarder år. Retningen sidelengs er heller ikke godt kjent; her ligger den i Melkeveiens plan.",
          "Andromeda is coming towards us at 109 km/s, but how fast it moves sideways is hard to measure. With the newest measurements, Sawala et al. (2025) find about a 50 % chance that the galaxies merge within ten billion years. The sideways direction is not well known either; here it lies in the plane of the Milky Way.")],
        [tr("Modellen", "The model"), tr("To galakser med haloer av mørk materie, og 14 000 stjerner som føler begge, men ikke hverandre. Når haloene overlapper, bremser de hverandre (dynamisk friksjon). Triangelgalaksen (M33) og Den store magellanske sky er ikke med; de endrer oddsene.",
          "Two galaxies with haloes of dark matter, and 14,000 stars that feel both but not each other. When the haloes overlap they slow each other down (dynamical friction). The Triangulum Galaxy (M33) and the Large Magellanic Cloud are left out; they change the odds.")],
        [tr("Stjernene", "The stars"), tr("Nesten ingen stjerner kolliderer: avstanden mellom dem er for stor. Men banene blir rotet om, og Sola (den gule prikken) kan havne langt fra sentrum.",
          "Almost no stars collide: they are too far apart. But their orbits are stirred up, and the Sun (the yellow dot) may end up far from the centre.")],
        [tr("Jorda", "The Earth"), tr("Om omtrent en milliard år lyser Sola så sterkt at jorda blir for varm for liv, lenge før Andromeda kommer.", "In about a billion years the Sun shines so brightly that the Earth becomes too hot for life, long before Andromeda arrives.")],
        [tr("Kilder", "Sources"), tr("Sawala mfl. 2025 (Nature Astronomy), van der Marel mfl. 2012, Toomre og Toomre 1972", "Sawala et al. 2025 (Nature Astronomy), van der Marel et al. 2012, Toomre and Toomre 1972")],
      ])}`;
    collideLive();
  }
  function collideLive() {
    const box = $("#col-live");
    if (!box) return;
    const n = collideNow();
    box.innerHTML = [[tr("Tid", "Time"), col.t < 0.005 ? tr("i dag", "today") : tr(`om ${nf1.format(col.t)} mrd. år`, `in ${nf1.format(col.t)} bn yr`)],
      [tr("Avstand", "Apart"), n.merged ? tr("én galakse", "one galaxy") : kpcShort(n.sep)],
      [tr("Sola–sentrum", "Sun–centre"), kpcShort(n.sun)]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }
  function collideFrame(now) {
    const real = Math.min(0.1, (now - col.last) / 1000);
    col.last = now;
    if (col.run) {
      col.acc += real * SPEED;
      let k = 0;
      while (col.acc >= STEP && k < 6 && col.t < END) {
        centreAt(col.sim.mw, col.t + STEP / 2, cA);
        centreAt(col.sim.m31, col.t + STEP / 2, cB);
        K.stepStars(col.st, cA, cB, STEP);
        col.t += STEP;
        col.acc -= STEP;
        k++;
      }
      // When the machine cannot keep up, the simulation runs slower rather than in jumps.
      if (k === 6) col.acc = 0;
      if (k) scene.updateCollision(col.st.pos);
      if (col.t >= END - 1e-6) collidePlay(false);
    }
    // The camera keeps both galaxies in view, closing in as they come together.
    if (col.auto && !scene.fly) collideZoom(Math.min(1, real * 2));
  }
  function collideZoom(k) {
    const { sep } = collideNow();
    const want = Math.max(0.16, (2 * sep + 60) / 1000), cam = scene.camera.position, tg = scene.controls.target;
    const d = cam.distanceTo(tg), next = d * Math.pow(want / d, k);
    cam.sub(tg).multiplyScalar(next / d).add(tg);
  }
  const colLabels = [mk(gName("Melkeveien"), "sun"), mk(tr("Andromeda", "Andromeda"), "sun"), mk(tr("Sola", "The Sun"), "planet")].map((el) => ({ el }));
  function collideLabels(put) {
    const { merged } = collideNow(), p = col.st.pos, mpc = (c) => c.map((x) => x / 1000);
    colLabels[0].el.textContent = merged ? "Milkomeda" : gName("Melkeveien");
    put(colLabels[0], mpc(merged ? cM : cA), true);
    if (!merged) put(colLabels[1], mpc(cB), true);
    put(colLabels[2], [p[0] / 1000, p[1] / 1000, p[2] / 1000]);
  }

  // ---------- pointer ----------
  const canvas = $("#gl"), tip = $("#tip");
  function pickAt(x, y, radius) {
    if (state.bh) {
      const h = scene.nearest(x, y, NBH, (k, out) => ((out[0] = BH[k].p[0]), (out[1] = BH[k].p[1]), (out[2] = BH[k].p[2]), true), radius + 4);
      if (h.k >= 0) return { kind: "bh", k: h.k };
    }
    if (state.mode === "store") {
      const c = scene.nearest(x, y, NC, (k, out) => posOf({ kind: "hop", k }, out) && true, radius + 2);
      if (c.k >= 0) return { kind: "hop", k: c.k };
      const s = scene.nearest(x, y, nB, (i, out) => (visB[i] ? (posOf({ kind: "store", k: i }, out), true) : false), radius);
      return s.k >= 0 ? { kind: "store", k: s.k } : null;
    }
    const s = scene.nearest(x, y, nN, (i, out) => (visN[i] ? (posOf({ kind: "nabo", k: i }, out), true) : false), radius + 2);
    return s.k >= 0 ? { kind: "nabo", k: s.k } : null;
  }
  let down = null, hoverXY = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  // Zooming yourself during the collision: the camera stops zooming by itself.
  canvas.addEventListener("wheel", () => col.on && col.auto && ((col.auto = false), collidePanel()), { passive: true });
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || col.on || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 8);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  function hover() {
    if (!hoverXY || col.on) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 6);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    const what = sel.kind === "bh" ? `${tr("Svart hull", "Black hole")}, ${BH[sel.k].grense ? tr("under ", "below ") : ""}${massText(Math.pow(10, BH[sel.k].logM))} ${SOLM}` : sel.kind === "hop" ? `${tr("Galaksehop", "Galaxy cluster")} · ${distText(clusters[sel.k].d)}` : sel.kind === "nabo" ? `${GROUP_ONE[N[sel.k].gruppe]} · ${distText(N[sel.k].d)}`
      : `${GROUP_ONE[B.gruppe[sel.k]]} · ${distText(F.d[sel.k])}`;
    tip.innerHTML = `<b>${esc(gName(nameOf(sel)))}</b><span>${esc(what)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const entries = [
    ...N.map((g, i) => ({ sel: { kind: "nabo", k: i }, text: `${g.navn} ${g.kat} ${g.en}`.toLowerCase(), label: gName(g.navn), sub: `${GROUP_ONE[g.gruppe]} · ${i === mwK ? tr("her", "here") : distText(g.d)}` })),
    ...clusters.map((c, k) => ({ sel: { kind: "hop", k }, text: `${c.navn} ${c.galakse} ${CLUSTER_WIKI[c.navn] || ""}`.toLowerCase(), label: gName(c.navn), sub: `${tr("Galaksehop", "Galaxy cluster")} · ${distText(c.d)}` })),
  ];
  BH.forEach((b, k) => entries.push({ sel: { kind: "bh", k }, text: `svart hull black hole ${b.navn} ${b.wiki || ""}`.toLowerCase(), label: k ? `${tr("Hullet i", "The hole in")} ${gName(b.navn)}` : b.navn,
    sub: `${tr("Svart hull", "Black hole")} · ${b.grense ? tr("under ", "below ") : ""}${massText(Math.pow(10, b.logM))} ${SOLM}` }));
  for (let i = 0; i < nB; i++) if (B.navn[i]) entries.push({ sel: { kind: "store", k: i }, text: B.navn[i].toLowerCase(), label: B.navn[i], sub: `${GROUP_ONE[B.gruppe[i]]} · ${distText(F.d[i])}` });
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
      const starts = (e) => e.text.split(/\s+/).some((w) => w.startsWith(q));
      hits = entries.filter((e) => e.text.includes(q)).sort((a, b) => starts(b) - starts(a) || (a.sel.kind === "nabo" ? 0 : 1) - (b.sel.kind === "nabo" ? 0 : 1) || a.label.length - b.label.length).slice(0, 10);
    } else {
      hits = ["Andromedagalaksen", "Den store magellanske sky", "Triangelgalaksen", "Centaurus A", "Malstrømgalaksen"].map((nm) => entries.find((e) => e.label === gName(nm))).filter(Boolean)
        .concat(["Virgohopen", "Comahopen"].map((nm) => entries.find((e) => e.label === gName(nm))).filter(Boolean));
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits.map((e, k) => `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(e.label)}</span><small>${esc(e.sub)}</small></button></li>`).join("")
      : `<li class="muted empty">${tr("Ingen treff.", "No match.")}</li>`;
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
    const mode = sel.kind === "nabo" ? "nabo" : "store";
    if (mode !== state.mode) {
      state.sel = null;
      setMode(mode, false);
    }
    clearFilters(FILTERS[mode]);
    if (mode === "nabo") state.ntype = null;
    else state.ftype = null;
    apply();
    select(sel, true);
  }

  // ---------- time controls and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.all != null) {
      setWarp(0);
      setU(U_MAX);
    } else setWarp(Number(b.dataset.w));
  });
  let dragging = false;
  year.addEventListener("input", () => {
    dragging = true;
    setU(Number(year.value));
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
    } else if (e.key === " " && col.on) {
      e.preventDefault();
      collidePlay(!col.run);
    } else if (e.key === "Escape" && col.on) {
      if (!$("#about").hidden) $("#about").hidden = true;
      else setCollide(false);
    } else if (e.key.toLowerCase() === "k") {
      setCollide(!col.on);
    } else if (col.on) {
      return;
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clock.warp === 0 ? clock.before || 0.2 : 0);
    } else if (["1", "2", "3"].includes(e.key)) {
      setWarp(WARPS[Number(e.key) - 1][0]);
    } else if (e.key.toLowerCase() === "a") {
      setWarp(0);
      setU(U_MAX);
    } else if (e.key.toLowerCase() === "b") {
      setBh(!state.bh);
    } else if (e.key.toLowerCase() === "f" && state.sel) {
      toggleFollow();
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
  for (const [id, v] of [["about-near", nN], ["about-far", nB]]) $(`#${id}`).textContent = nf.format(v);

  // ---------- charts ----------
  charts = new GalaxyCharts($("#analysis"), (key, value) => {
    if (key === "ntype" || key === "ftype") state[key] = state[key] === value ? null : value;
    else state[key] = value;
    applySoon();
  });
  setMode(params.get("modus") === "store" ? "store" : "nabo", false);
  scene.camera.position.set(0, 4, 7);
  scene.setPivot({ minDistance: 1e-4 });
  // Arriving from the stars: start just outside the Milky Way and pull out. From the black
  // holes: start far out and fly in.
  const arrived = W.arrival(4);
  if (arrived && !STILL) scene.camera.position.setLength(arrived.dir === "out" ? 0.05 : 3000);
  W.setupNav(4);
  W.edges({ scene, level: 4, unit: 3.0856775814913673e22,
    out: { to: 6, at: () => scene.camera.position.distanceTo(scene.controls.target) >= scene.controls.maxDistance * 0.95 },
    inn: { to: 3, at: () => scene.camera.position.length() <= 0.0004 } });

  // ---------- the frame ----------
  const clockEl = $("#clock"), statusEl = $("#status"), reticle = $("#reticle"), yearLabel = $("#year-label");
  let tick = 0;
  document.body.classList.add("loaded");
  function frame(now) {
    const u = uNow();
    if (u >= U_MAX && clock.warp > 0) setWarp(0);
    const t = Math.pow(10, u), all = u >= U_MAX - 1e-3;
    scene.setAge(all ? 1e9 : t);
    scene.setLightSphere(all || col.on ? 0 : radiusOf(t));
    // The Milky Way sketch: fainter in the large-scale view, and dimmed close up, where its glow
    // would fill the screen.
    const cam = scene.camera.position, toMw = Math.hypot(cam.x - 0.0082, cam.y, cam.z);
    scene.setMilkyWayAlpha(col.on ? 0 : (state.mode === "nabo" ? 1 : 0.6) * Math.min(1, Math.max(0.12, (toMw - 0.01) / 0.1)));
    if (col.on) collideFrame(now);
    const selP = state.sel ? posOf(state.sel) : null;
    if (selP && state.following) scene.track(selP);
    scene.frame(now);
    if (state.sel) {
      const s = selP && scene.screen(selP);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (tick % 2 === 0) drawLabels();
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0 && col.on) {
      clockEl.textContent = col.t < 0.005 ? tr("i dag", "today") : tr(`om ${gyr(col.t)}`, `in ${gyr(col.t)}`);
      statusEl.textContent = col.run ? tr("SIMULERING", "SIMULATION") : col.t >= END - 1e-6 ? tr("FERDIG", "DONE") : "PAUSE";
      statusEl.dataset.state = col.run ? "sim" : "pause";
      collideLive();
    } else if (tick % 6 === 0) {
      if (all) {
        clockEl.textContent = tr("alt lys som har nådd oss", "all the light that has reached us");
        yearLabel.textContent = tr("i dag", "today");
      } else {
        const e = eventAt(t);
        clockEl.textContent = `${tr("lys som har reist i", "light that has travelled for")} ${lyText(t)}`;
        yearLabel.textContent = e || lyText(t);
      }
      statusEl.textContent = clock.warp > 0 ? tr("LYSET REISER", "LIGHT TRAVELLING") : all ? tr("I DAG", "TODAY") : "PAUSE";
      statusEl.dataset.state = clock.warp > 0 ? "sim" : all ? "live" : "pause";
      if (!dragging) year.value = u;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (!params.get("velg")) scene.flyTo([0, 0, 0], MODE_VIEW[state.mode], arrived ? 4200 : 2400);
  W.warpReady();
  T.setupTour(4, {
    home() {
      if (state.sel) select(null);
      if (state.mode !== "nabo") setMode("nabo", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.nabo, 4200);
    },
    andromeda: () => goTo(fromKey("Andromedagalaksen")),
    store() {
      if (state.sel) select(null);
      setMode("store", true);
    },
  });
  const want = fromKey(params.get("velg"));
  if (params.get("svarte") === "1") setBh(true);
  if (want) goTo(want);
  const vtWant = Number(params.get("kollisjon"));
  if (params.has("kollisjon")) setCollide(true, VTS.some(([v]) => v === vtWant) ? vtWant : col.vt);
  // For tests: run the collision forward by `gyr` at once.
  const collideRun = (gyr) => {
    while (col.on && gyr > 1e-9 && col.t < END) {
      centreAt(col.sim.mw, col.t + STEP / 2, cA);
      centreAt(col.sim.m31, col.t + STEP / 2, cB);
      K.stepStars(col.st, cA, cB, STEP);
      col.t += STEP;
      gyr -= STEP;
    }
    if (col.on) {
      scene.updateCollision(col.st.pos);
      if (col.auto) collideZoom(1);
    }
  };
  window.__gal = { scene, state, N, B, F, clusters, select, setMode, setU, setWarp, apply, col, setCollide, collidePlay, collideRun };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

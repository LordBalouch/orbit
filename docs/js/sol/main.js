/* ORBIT, level 2: the solar system. Wires the data, the clock, the scene, the labels, the side
   panel and the charts. Same controls and look as level 1. */

import { SolScene, lin } from "./scene.js";
import { SolCharts } from "./charts.js";
import * as K from "./kepler.js";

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
const MODE_VIEW = { smaa: 7.5, planeter: 62, sonder: 230 };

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
  const [meta, planets, S, craft] = await Promise.all(["meta", "planeter", "smaa", "sonder"].map(load));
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

  // Markers: 0-7 the planets, 8.. the spacecraft.
  const NP = planets.length, NC = craft.length;
  // Last slot: the selected small body. The graphics card computes the small bodies in single
  // precision, which up close is off by a fraction of the view; the selected one is drawn from
  // JavaScript instead, exactly where the reticle is, and its own point is hidden.
  const SEL_SLOT = NP + NC;
  const mColors = new Float32Array((NP + NC + 1) * 3), mSizes = new Float32Array(NP + NC + 1);
  planets.forEach((p, k) => {
    mColors.set(hex(PLANET_COLORS[p.navn]), k * 3);
    mSizes[k] = PLANET_SIZE[p.navn];
  });
  craft.forEach((c, k) => mColors.set(hex(CRAFT_COLOR), (NP + k) * 3));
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
  ]);
  scene.setBody(NP, [0, 0, 0]);
  const bodyR = (sel) => (sel?.kind === "planet" ? radiusAU[sel.k] : sel?.kind === "sun" ? SUN_R : 0);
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
  const planetAt = (k, jd, out = [0, 0, 0]) => K.planetPosition(planets[k].el, jd, out);
  const craftAt = (k, jd, out = [0, 0, 0]) => K.craftPosition(craft[k], jd, out);
  const smallAt = (i, jd, out = [0, 0, 0]) => K.smallBodyPosition(S.a[i], S.e[i], S.i[i], S.om[i], S.w[i], S.ma[i], S.ep[i], jd, out);
  const earthK = planets.findIndex((p) => p.navn === "Jorda");
  function posOf(sel, jd, out = [0, 0, 0]) {
    if (!sel) return null;
    if (sel.kind === "sun") return ((out[0] = out[1] = out[2] = 0), out);
    if (sel.kind === "planet") return planetAt(sel.k, jd, out);
    if (sel.kind === "craft") return craftAt(sel.k, jd, out);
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
      : state.mode === "planeter" ? `<b>8</b> planeter og <b>5</b> dvergplaneter` : `<b>${NC}</b> romsonder`;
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
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    scene.setSmallDim(mode === "smaa" ? 1 : 0.32);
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
  const nameOf = (sel) => sel.kind === "sun" ? "Sola" : sel.kind === "planet" ? planets[sel.k].navn : sel.kind === "craft" ? craft[sel.k].navn : D.navn[sel.k];
  const dwarfs = [];
  for (let i = 0; i < n; i++) if (D.dverg[i]) dwarfs.push(i);
  const labelBox = $("#labels");
  const labels = [
    { sel: { kind: "sun" }, cls: "sun", show: () => true },
    ...planets.map((p, k) => ({ sel: { kind: "planet", k }, cls: "planet", show: () => true })),
    ...dwarfs.map((i) => ({ sel: { kind: "small", k: i }, cls: "dwarf", show: () => state.mode !== "sonder" })),
    ...craft.map((c, k) => ({ sel: { kind: "craft", k }, cls: "craft", show: () => state.mode === "sonder" })),
  ];
  for (const l of labels) {
    l.el = document.createElement("span");
    l.el.className = `label ${l.cls}`;
    l.el.textContent = nameOf(l.sel).replace(/^\d+ /, "");
    labelBox.appendChild(l.el);
  }
  // Labels in order of importance (the locked target, the Sun, planets, dwarf planets,
  // spacecraft); one that would overlap a label already placed is left out.
  function drawLabels(jd) {
    const placed = [];
    const order = state.sel ? [...labels].sort((a, b) => same(b.sel, state.sel) - same(a.sel, state.sel)) : labels;
    for (const l of order) {
      const p = l.show() || same(l.sel, state.sel) ? posOf(l.sel, jd, tmp) : null;
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) {
        l.el.hidden = true;
        continue;
      }
      // Right of the point, then below it, then to the left; hidden if all three overlap.
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      // Up close a globe is bigger than the marker: the label moves out to its edge.
      const r = l.sel.kind === "planet" ? Math.min(400, scene.bodyPixels(l.sel.k)) : l.sel.kind === "sun" ? Math.min(400, scene.bodyPixels(NP)) : 0;
      const box = [[9 + r, -8], [9 + r * 0.7, 8 + r * 0.7], [-w - 9 - r, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find(free);
      if (!box) {
        l.el.hidden = true;
        continue;
      }
      placed.push(box);
      l.el.hidden = false;
      l.el.style.transform = `translate(${box.x}px, ${box.y}px)`;
    }
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;
  const keyOf = (sel) => (sel.kind === "small" ? String(D.spk[sel.k]) : sel.kind === "craft" ? String(craft[sel.k].id) : nameOf(sel));
  function fromKey(key) {
    if (!key) return null;
    if (key === "Sola") return { kind: "sun" };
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
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname);
    $("#reticle").hidden = !sel;
    scene.highlightOrbit(sel?.kind === "planet" ? sel.k : -1);
    craft.forEach((c, k) => scene.setTrajectoryStyle(k, { dim: sel?.kind === "craft" && sel.k === k ? 2.2 : state.mode === "sonder" ? 1 : 0, color: sel?.kind === "craft" && sel.k === k ? "#fde68a" : CRAFT_COLOR }));
    paint();
    mSizes[SEL_SLOT] = sel?.kind === "small" ? 8 : 0;
    if (sel?.kind === "small") mColors.set(hex(GROUP_COLORS[D.gruppe[sel.k]]), SEL_SLOT * 3);
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
    if (sel?.kind === "small") {
      const i = sel.k, pts = new Float32Array(361 * 3), q = [0, 0, 0];
      for (let k = 0; k <= 360; k++) pts.set(K.position(D.a[i], D.e[i], D.i[i], D.om[i], D.w[i], k, q), k * 3);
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
    return r ? r * (sel.kind === "sun" ? 30 : 22) : Math.max(0.03, Math.hypot(...p) * 0.08);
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
    } else {
      panel.hidden = true;
    }
  }
  setInterval(() => (state.mode !== "smaa" && !state.sel ? side() : null), 2000);
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) actions[act.dataset.act]?.();
  });
  const actions = {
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
      ...craft.map((c, k) => ({ kind: "craft", k })).filter(() => state.mode === "sonder")];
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
    const what = sel.kind === "sun" ? "Stjerne" : sel.kind === "planet" ? "Planet" : sel.kind === "craft" ? `Romsonde, skutt opp ${new Date(K.msOf(K.J2000 + craft[sel.k].t0)).getUTCFullYear()}` : `${D.dverg[sel.k] ? "Dvergplanet" : meta.grupper[D.gruppe[sel.k]]} · ${nf2.format(D.a[sel.k])} AU${D.d[sel.k] != null ? ` · ${nf1.format(D.d[sel.k])} km` : ""}`;
    tip.innerHTML = `<b>${esc(nameOf(sel))}</b><span>${esc(what)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const everything = [{ kind: "sun" }, ...planets.map((p, k) => ({ kind: "planet", k })), ...craft.map((c, k) => ({ kind: "craft", k }))];
  const bigLabels = everything.map((s) => `${nameOf(s)} ${s.kind === "craft" ? craft[s.k].nb || "" : ""}`.toLowerCase());
  const smallLabels = D.navn.map((s) => s.toLowerCase());
  const number = D.nr.map((d) => (/^\d+[PI]?(-[A-Z]+)?$/.test(d) ? parseInt(d, 10) : Infinity));
  let hits = [], cursor = 0;
  const describe = (s) => s.kind === "sun" ? "Stjerne" : s.kind === "planet" ? "Planet" : s.kind === "craft" ? `Romsonde · ${craft[s.k].cospar}` : `${D.dverg[s.k] ? "Dvergplanet" : meta.grupper[D.gruppe[s.k]]} · ${nf2.format(D.a[s.k])} AU`;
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
      const big = state.sel.kind === "planet" ? scene.bodyPixels(state.sel.k) : state.sel.kind === "sun" ? scene.bodyPixels(NP) : 0;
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
  if (["planeter", "sonder"].includes(params.get("modus"))) setMode(params.get("modus"), !params.get("velg"));
  else if (!STILL) scene.flyTo([0, 0, 0], MODE_VIEW.smaa, 2400);
  const want = fromKey(params.get("velg"));
  if (want) goTo(want);
  window.__sol = { scene, state, D, select, setMode, setWarp, setTime, K, craft, planets };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>Kunne ikke laste dataene: ${esc(err.message)}</p>`;
});

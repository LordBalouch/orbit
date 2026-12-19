/* ORBIT, level 2: the solar system. Wires the data, the clock, the scene, the labels, the side
   panel and the charts. Same controls and look as level 1. */

import { SolScene, lin } from "./scene.js";
import { SolCharts } from "./charts.js";
import * as K from "./kepler.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { tr, EN, LOCALE } from "../shared/language.ts";
import { openImpact } from "./nedslag-vis.js";
import * as St from "./historier.js";
import { LANDINGS, local } from "./landinger.js";
import * as Dsn from "./dsn.js";
import { MOON_FACTS, KNOWN_MOONS } from "./maanefakta.js";

const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const GROUP_COLORS = ["#fb7185", "#cbd5e1", "#f59e0b", "#a78bfa", "#22d3ee", "#fde047", "#64748b"];
const GROUP_ONE = EN ? ["Near-Earth object", "Main-belt asteroid", "Jupiter trojan", "Centaur", "Kuiper belt object", "Comet", "Minor planet"]
  : ["Jordnært objekt", "Asteroide i hovedbeltet", "Jupiter-trojaner", "Kentaur", "Objekt i Kuiperbeltet", "Komet", "Småplanet"];
const GROUPS_EN = ["Near Earth", "Main belt", "Jupiter trojans", "Centaurs", "Kuiper belt", "Comets", "Other"];
const CLASSES_EN = { APO: "Apollo (crosses Earth's orbit from outside)", ATE: "Aten (crosses Earth's orbit from inside)", AMO: "Amor (comes close to Earth's orbit)",
  IEO: "Atira (entirely inside Earth's orbit)", MBA: "Main belt", IMB: "Inner main belt", OMB: "Outer main belt", MCA: "Mars-crosser", TJN: "Jupiter trojans",
  CEN: "Centaur", TNO: "Beyond Neptune", PAA: "Parabolic orbit", HYA: "Hyperbolic orbit", AST: "Asteroid", JFc: "Jupiter-family comet", JFC: "Jupiter-family comet",
  HTC: "Halley-type comet", ETc: "Encke-type comet", CTc: "Chiron-type comet", COM: "Comet", PAR: "Comet on a parabolic orbit", HYP: "Comet on a hyperbolic orbit" };
// Planet and moon names are keys in the data (Norwegian); these are only for display.
const NAME_EN = { Merkur: "Mercury", Jorda: "Earth", Neptun: "Neptune", Månen: "Moon", Ganymedes: "Ganymede", Kallisto: "Callisto" };
const pName = (s) => (EN && NAME_EN[s]) || s;
const LOCKED = tr("Mål låst", "Target locked");
const GROUP_SIZE = [2.2, 1.9, 2.1, 2.6, 2.2, 2.6, 1.9];
const PLANET_COLORS = { Merkur: "#c8c3bc", Venus: "#f2d49b", Jorda: "#5aa9ff", Mars: "#ff7a4f", Jupiter: "#e8c39e", Saturn: "#f4e2a1", Uranus: "#9fe3f0", Neptun: "#6d8bff" };
const PLANET_SIZE = { Merkur: 7, Venus: 9, Jorda: 9, Mars: 8, Jupiter: 13, Saturn: 12, Uranus: 10, Neptun: 10 };
const CRAFT_COLOR = "#fbbf24";
const AU_KM = 149597870.7;
const LIGHT_S_PER_AU = 499.004784;
// The data is valid from the first satellite to 2050 (the planet table ends there).
const T_MIN = K.msOf(2436115.5), T_MAX = K.msOf(2469807.5);
const WARPS = [0, 1, 1800, 86400, 864000, 8640000];
// Up close a globe turns at this pace or slower: the Earth once in 48 seconds.
const GLOBE_WARP = 1800;
const MODE_VIEW = { smaa: 7.5, planeter: 62, sonder: 230, naer: 3.2 };
// Near Earth: the three lists and their colours (same order as the side panel's tabs).
const NEAR_LISTS = [["risiko", tr("Størst risiko", "Highest risk"), "#fb7185"], ["naermest", tr("Kommer nærmest", "Closest"), "#f59e0b"], ["neste", tr("De neste", "Coming up"), "#22d3ee"]];
const MOON_COLORS = { Månen: "#c8c3bc", Io: "#e8d27a", Europa: "#e3d6bd", Titan: "#d9a441", Triton: "#cfd8dc", Charon: "#b9aa9a" };
const LD_AU = 384400 / 149597870.7; // the Moon's mean distance, in AU
const TORINO = EN ? ["0: no hazard", "1: normal, a collision is extremely unlikely", "2: meriting attention, a collision is very unlikely",
  "3: meriting attention", "4: meriting attention", "5: threatening", "6: threatening", "7: threatening", "8: certain collision", "9: certain collision", "10: certain collision"]
  : ["0: ingen fare som er verdt å nevne", "1: normalt, et treff er svært usannsynlig", "2: verdt å følge med på, et treff er svært usannsynlig",
  "3: verdt å følge med på", "4: verdt å følge med på", "5: truende", "6: truende", "7: truende", "8: sikkert treff", "9: sikkert treff", "10: sikkert treff"];

const dateNo = (ms, opts = { day: "numeric", month: "long", year: "numeric" }) => new Date(ms).toLocaleDateString(LOCALE, { ...opts, timeZone: "UTC" });
const isoDate = (s) => (s ? dateNo(Date.parse(s + "T00:00:00Z")) : "–");
const years = (y) => (y < 2 ? `${nf.format(Math.round(y * 365.25))} ${tr("dager", "days")}` : `${nf1.format(y)} ${tr("år", "years")}`);
const signal = (s) => (s < 120 ? `${nf.format(Math.round(s))} s` : s < 7200 ? `${nf1.format(s / 60)} min` : `${nf1.format(s / 3600)} ${tr("t", "h")}`);
const hex = (h) => lin(h);
const cName = (c) => (EN ? c.navn : c.nb || c.navn);
const FROM_SUN_NOW = tr("AU fra sola nå", "AU from the Sun now");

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
  const GROUPS = EN ? GROUPS_EN : meta.grupper;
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
  /* Pictures of the surfaces (docs/img/kloder, see the README for sources): file, longitude in
     the middle of the picture, colour for a grey picture, brightness, and whether black means
     never photographed. The planets are coloured maps; most moons are grey mosaics from the
     spacecraft, given their own faint colour. */
  const MAP = {
    Merkur: { f: "merkur" }, Venus: { f: "venus", atmo: ["#f3d9a4", 0.5, 0.03] }, Jorda: { f: "../jorda/dag", night: "../jorda/natt", atmo: ["#7cb8ff", 0.9, 0.025] },
    Mars: { f: "mars", atmo: ["#f0b48a", 0.35] }, Jupiter: { f: "jupiter", atmo: ["#e8d9c0", 0.3] }, Saturn: { f: "saturn", ring: "saturn-ring.png", atmo: ["#efe0bc", 0.3] },
    Uranus: { f: "uranus", atmo: ["#bdf1f6", 0.45] }, Neptun: { f: "neptun", atmo: ["#8fb5ff", 0.45] },
    Månen: { f: "maanen", hi: "maanen-4k" }, Phobos: { f: "phobos", tint: "#c9b8a6", exp: 0.8 }, Deimos: { f: "deimos", tint: "#d0c2b0", exp: 0.8 },
    Io: { f: "io", exp: 1.1 }, Europa: { f: "europa", lon0: 180, tint: "#f2e6d2", exp: 1.15 }, Ganymedes: { f: "ganymedes", lon0: 180, exp: 1.2 },
    Kallisto: { f: "kallisto", lon0: 180, tint: "#d8cbb8", exp: 2.4, gaps: true },
    Mimas: { f: "mimas", exp: 1.25 }, Enceladus: { f: "enceladus", exp: 1.75 }, Tethys: { f: "tethys", exp: 1.5 }, Dione: { f: "dione", exp: 1.3 },
    Rhea: { f: "rhea", exp: 1.3 }, Iapetus: { f: "iapetus", tint: "#e8dccb", exp: 1.2 },
    // Titan in visible light is an orange haze: the surface (seen by Cassini in near infrared) only shows through faintly.
    Titan: { f: "titan", lon0: 180, tint: "#e0a450", haze: 0.14, atmo: ["#d99a3c", 0.9, 0.08] },
    Miranda: { f: "miranda", gaps: true }, Ariel: { f: "ariel", gaps: true }, Umbriel: { f: "umbriel", gaps: true, exp: 0.8 },
    Titania: { f: "titania", gaps: true }, Oberon: { f: "oberon", gaps: true },
    Triton: { f: "triton", gaps: true, exp: 1.2 }, Charon: { f: "charon", exp: 1.1 }, Pluto: { f: "pluto", lon0: 180, gaps: true, tint: "#e6c9a8" },
  };
  // Which parts were never photographed, for the panel.
  const UNSEEN = {
    Uranus: tr("Voyager 2 fløy forbi i 1986, da sørpolene til Uranus-månene vendte mot sola. Nordhalvkulene lå i mørke og er aldri fotografert; de er grå på kloden.",
      "Voyager 2 flew past in 1986, when the south poles of Uranus's moons faced the Sun. The northern hemispheres lay in darkness and have never been photographed; they are grey on the globe."),
    Triton: tr("Voyager 2 så bare den sørlige halvkula i 1989. Resten er grå på kloden.", "Voyager 2 only saw the southern hemisphere in 1989. The rest is grey on the globe."),
    Pluto: tr("New Horizons fløy forbi i 2015, mens sørpolen lå i vintermørke. Den er grå på kloden.", "New Horizons flew past in 2015, while the south pole lay in winter darkness. It is grey on the globe."),
  };
  const AND = tr("og", "and");
  const MAP_SOURCE = {
    Merkur: "Solar System Scope (MESSENGER), CC BY 4.0", Venus: tr("Solar System Scope, skyene", "Solar System Scope, the clouds") + ", CC BY 4.0", Jorda: "NASA Blue Marble / Black Marble",
    Mars: "Solar System Scope (Viking/MGS), CC BY 4.0", Jupiter: "Solar System Scope (Cassini), CC BY 4.0", Saturn: "Solar System Scope (Cassini), CC BY 4.0",
    Uranus: "Solar System Scope, CC BY 4.0", Neptun: "Solar System Scope (Voyager 2), CC BY 4.0", Månen: "Solar System Scope (LRO), CC BY 4.0",
    Phobos: "NASA/USGS (Viking)", Deimos: "NASA/USGS (Viking)", Io: `USGS (Galileo ${AND} Voyager)`, Europa: `USGS (Galileo ${AND} Voyager)`, Ganymedes: `USGS (Galileo ${AND} Voyager)`,
    Kallisto: `USGS (Galileo ${AND} Voyager)`, Mimas: "DLR / NASA (Cassini)", Enceladus: "USGS (Cassini)", Tethys: "USGS (Cassini)", Dione: `USGS (Cassini ${AND} Voyager)`,
    Rhea: `USGS (Cassini ${AND} Voyager)`, Iapetus: `USGS (Cassini ${AND} Voyager)`, Titan: tr("USGS (Cassini, nær infrarødt)", "USGS (Cassini, near infrared)"),
    Miranda: "NASA/USGS (Voyager 2)", Ariel: "NASA/USGS (Voyager 2)", Umbriel: "NASA/USGS (Voyager 2)", Titania: "NASA/USGS (Voyager 2)", Oberon: "NASA/USGS (Voyager 2)",
    Triton: "USGS (Voyager 2)", Charon: "NASA/USGS (New Horizons)", Pluto: "USGS (New Horizons)",
  };
  const spec = (name) => {
    const m = MAP[name];
    if (!m) return {};
    return { map: `img/kloder/${m.f}.jpg`, mapHi: m.hi && `img/kloder/${m.hi}.jpg`, night: m.night && `img/kloder/${m.night}.jpg`, mapLon0: m.lon0 || 0, tint: m.tint, exposure: m.exp,
      gaps: m.gaps, haze: m.haze, atmo: m.atmo, ringMap: m.ring && `img/kloder/${m.ring}` };
  };
  scene.setBodies([
    ...planets.map((p, k) => ({ r: radiusAU[k], color: PLANET_COLORS[p.navn], pole: eq2ecl(...POLE[p.navn]), bands: BANDS[p.navn] || 0, ...spec(p.navn),
      ...(p.navn === "Saturn" ? { ring: [74500e3 / AU_M, 140220e3 / AU_M] } : {}) })),
    { r: SUN_R, sun: true },
    // The moons, then Pluto (a small body in the data, but a globe like the others up close).
    ...moons.map((m) => ({ r: (m.r || 100) * 1000 / AU_M, color: MOON_COLORS[m.navn] || "#bdb6ab", ...spec(m.navn) })),
    { r: 1188.3e3 / AU_M, color: "#d6b89a", ...spec("Pluto") },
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
  const earthK = planets.findIndex((p) => p.navn === "Jorda"), marsK = planets.findIndex((p) => p.navn === "Mars");
  const parentK = moons.map((m) => planets.findIndex((p) => p.navn === m.forelder));
  const rel = [0, 0, 0];
  function moonAt(j, jd, out = [0, 0, 0]) {
    if (parentK[j] >= 0) planetAt(parentK[j], jd, out);
    else smallAt(plutoK, jd, out);
    K.moonPosition(moons[j], jd, rel);
    out[0] += rel[0]; out[1] += rel[1]; out[2] += rel[2];
    return out;
  }
  /* How the globes are turned. Planets: the IAU rotation models (WGCCRE 2015), W the angle of
     longitude 0 from the node of the equator, in degrees at d days from J2000. Venus is shown
     with its clouds, which go round in about four days. */
  const SPIN = { Merkur: [329.5988, 6.1385108], Venus: [160.2, -90], Jorda: [190.147, 360.9856235], Mars: [176.049863, 350.891982443],
    Jupiter: [284.95, 870.536], Saturn: [38.9, 810.7939024], Uranus: [203.81, -501.1600928], Neptun: [249.978, 541.1397757] };
  const DEG = Math.PI / 180;
  function planetAxes(k, jd) {
    const [ra, dec] = POLE[planets[k].navn], [w0, w1] = SPIN[planets[k].navn];
    const a = ra * DEG, d = dec * DEG, W = (w0 + w1 * (jd - K.J2000)) * DEG;
    const P = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], Q = [-Math.sin(a), Math.cos(a), 0];
    const PQ = [P[1] * Q[2] - P[2] * Q[1], P[2] * Q[0] - P[0] * Q[2], P[0] * Q[1] - P[1] * Q[0]];
    const X = [0, 1, 2].map((c) => Math.cos(W) * Q[c] + Math.sin(W) * PQ[c]);
    scene.setBodyAxes(k, eqVec(X), eqVec(P));
  }
  const eqVec = (v) => {
    const e = 23.4392911 * DEG;
    return [v[0], v[1] * Math.cos(e) + v[2] * Math.sin(e), -v[1] * Math.sin(e) + v[2] * Math.cos(e)];
  };
  /* A moon that always turns the same side to its planet (all of these do): longitude 0 faces
     the planet and the pole is the orbit's. North is the pole on the north side of the
     ecliptic, except at Pluto, whose maps count north by the way it spins. */
  const ra0 = [0, 0, 0], ra1 = [0, 0, 0];
  function moonAxes(j, jd, body, toward = 1) {
    K.moonPosition(moons[j], jd - 0.01, ra0);
    K.moonPosition(moons[j], jd + 0.01, ra1);
    const r = [(ra0[0] + ra1[0]) / 2, (ra0[1] + ra1[1]) / 2, (ra0[2] + ra1[2]) / 2], v = [ra1[0] - ra0[0], ra1[1] - ra0[1], ra1[2] - ra0[2]];
    let P = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]];
    if (P[2] < 0 && moons[j].forelder !== "Pluto") P = P.map((c) => -c);
    scene.setBodyAxes(body, r.map((c) => -c * toward), P);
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
  const state = { mode: "smaa", hidden: new Set(), group: null, a: null, d: null, box: null, sel: null, following: false, site: -1, spot: -1 };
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
  const series = GROUPS.map((name, k) => ({ name, color: GROUP_COLORS[k] }));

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
    const total = state.mode === "smaa" ? tr(`<b>${nf.format(shown)}</b> av ${nf.format(n)} småplaneter`, `<b>${nf.format(shown)}</b> of ${nf.format(n)} minor planets`)
      : state.mode === "planeter" ? tr(`<b>8</b> planeter, <b>${NM}</b> måner og <b>5</b> dvergplaneter`, `<b>8</b> planets, <b>${NM}</b> moons and <b>5</b> dwarf planets`)
      : state.mode === "naer" ? tr(`<b>${NO}</b> objekter nær jorda`, `<b>${NO}</b> near-Earth objects`) : tr(`<b>${NC}</b> romsonder`, `<b>${NC}</b> spacecraft`);
    $("#shown").innerHTML = total;
    legend();
    chips();
    const r = charts?.update({ series, pass, group: state.group, gaps: kirkwood });
    if (r) $("#size-note").textContent = tr(`km, bare de ${nf.format(r.measured)} med målt diameter`, `km, only the ${nf.format(r.measured)} with a measured diameter`);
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
      box.innerHTML = planets.map((p, k) => `<button type="button" class="lg" data-pick="planet:${k}"><i style="background:${PLANET_COLORS[p.navn]}"></i>${esc(pName(p.navn))}<span>${nf1.format(p.el[0])} AU</span></button>`).join("");
    } else if (state.mode === "naer") {
      box.innerHTML = NEAR_LISTS.map(([key, name, color]) => `<div class="lg"><i style="background:${color}"></i>${name}<span>${near.lister[key].length}</span></div>`).join("");
    } else {
      box.innerHTML = `<div class="lg"><i style="background:${CRAFT_COLOR}"></i>${tr("Fløyet bane", "Flown path")}<span>${tr("sterk", "bright")}</span></div><div class="lg"><i style="background:${CRAFT_COLOR};opacity:.35"></i>${tr("JPLs prognose", "JPL’s forecast")}<span>${tr("svak", "faint")}</span></div>`;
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
    if (state.a) c.push(["a", `${tr("Avstand", "Distance")} ${nf2.format(state.a[0])}–${nf2.format(state.a[1])} AU`]);
    if (state.box) c.push(["box", `${nf2.format(state.box.a[0])}–${nf2.format(state.box.a[1])} AU, ${tr("helning", "inclination")} ${Math.round(state.box.i[0])}–${Math.round(state.box.i[1])}°`]);
    if (state.group != null) c.push(["group", `${tr("Gruppe", "Group")}: ${GROUPS[state.group]}`]);
    if (state.d) c.push(["d", `Diameter ${nf3.format(state.d[0])}–${nf3.format(state.d[1])} km`]);
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`).join("") +
      (c.length > 1 ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>` : "");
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
  const nameOf = (sel) => sel.kind === "sun" ? tr("Sola", "Sun") : sel.kind === "planet" ? pName(planets[sel.k].navn) : sel.kind === "craft" ? craft[sel.k].navn
    : sel.kind === "moon" ? pName(moons[sel.k].navn) : sel.kind === "near" ? near.objekter[sel.k].navn : D.navn[sel.k];
  // A moon shows (marker, label, orbit) when its orbit is big enough on screen to tell it apart.
  const moonShown = new Uint8Array(NM);
  // The moon picked in the panel's list (state.spot) or under the pointer there, and the one drawn bright now.
  let spotHover = -1, spotShown = -1;
  const dwarfs = [];
  for (let i = 0; i < n; i++) if (D.dverg[i]) dwarfs.push(i);
  const labelBox = $("#labels");
  const labels = [
    { sel: { kind: "sun" }, cls: "sun", show: () => true },
    ...planets.map((p, k) => ({ sel: { kind: "planet", k }, cls: "planet", show: () => true })),
    ...dwarfs.map((i) => ({ sel: { kind: "small", k: i }, cls: "dwarf", show: () => state.mode !== "sonder" })),
    ...craft.map((c, k) => ({ sel: { kind: "craft", k }, cls: "craft", show: () => state.mode === "sonder" })),
    ...moons.map((m, j) => ({ sel: { kind: "moon", k: j }, cls: "moon", show: () => moonShown[j] === 1 && spotShown !== j })),
    ...near.lister.risiko.slice(0, 8).map(({ k }) => ({ sel: { kind: "near", k }, cls: "craft", show: () => state.mode === "naer" })),
  ];
  for (const l of labels) {
    l.el = document.createElement("span");
    l.el.className = `label ${l.cls}`;
    l.el.textContent = nameOf(l.sel).replace(/^\d+ /, "");
    labelBox.appendChild(l.el);
  }
  // ---------- the landing sites on the Moon ----------
  const moonK = moons.findIndex((m) => m.kode === 301), MOON_G = moonK >= 0 ? MOON_B + moonK : -1;
  const siteVec = LANDINGS.map((l) => local(l.lat, l.lon));
  const sites = LANDINGS.map((l, j) => {
    const el = document.createElement("span");
    el.className = `label site ${l.kind}`;
    el.innerHTML = `<i></i><b>${esc(l.name)}</b>`;
    el.hidden = true;
    labelBox.appendChild(el);
    return { el, j, x: 0, y: 0, on: false, w: l.name.length * 6.6 + 8 };
  });
  const siteP = [0, 0, 0];
  // Shown once the Moon is big on screen, only on the side facing us; a name that would overlap
  // one already placed is left out, but its ring stays.
  function drawSites() {
    const px = MOON_G >= 0 ? scene.bodyPixels(MOON_G) : 0;
    const placed = [];
    const order = state.site >= 0 ? [sites[state.site], ...sites.filter((s) => s.j !== state.site)] : sites;
    for (const st of order) {
      const c = px > 110 ? scene.bodySurface(MOON_G, siteVec[st.j], siteP) : -1;
      const s = c > 0.1 && scene.screen(siteP);
      st.on = !!s && s.x > -20 && s.x < scene.width + 20 && s.y > -20 && s.y < scene.height + 20;
      st.el.hidden = !st.on;
      if (!st.on) continue;
      st.x = s.x;
      st.y = s.y;
      const box = { x: s.x + 8, y: s.y - 8, w: st.w, h: 14 };
      const free = !placed.some((o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h);
      if (free) placed.push(box);
      st.el.classList.toggle("bare", !free);
      st.el.classList.toggle("on", st.j === state.site);
      st.el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
  }
  function siteAt(x, y) {
    let best = -1, bd = 12 * 12;
    for (const st of sites) {
      if (!st.on) continue;
      const d = (st.x - x) ** 2 + (st.y - y) ** 2;
      if (d < bd) [best, bd] = [st.j, d];
    }
    return best;
  }
  // Where a site is now (ecliptic), its upward direction, and how high the Sun stands there.
  function siteNow(j, jd) {
    moonAt(moonK, jd, tmp);
    scene.setBody(MOON_G, tmp);
    moonAxes(moonK, jd, MOON_G);
    scene.bodySurface(MOON_G, siteVec[j], siteP);
    const r = bodyR({ kind: "moon", k: moonK }), up = [0, 1, 2].map((i) => (siteP[i] - tmp[i]) / r);
    const L = Math.hypot(...tmp), sunAlt = Math.asin(Math.max(-1, Math.min(1, -(up[0] * tmp[0] + up[1] * tmp[1] + up[2] * tmp[2]) / L))) / DEG;
    return { centre: [...tmp], up, sunAlt };
  }
  const yearOfSite = (l) => l.date.slice(0, 4);
  function siteCard() {
    const box = $("#site");
    if (!box) return;
    $$("[data-act=\"site\"]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.j) === state.site)));
    if (state.site < 0) return (box.innerHTML = "");
    const l = LANDINGS[state.site], L = EN ? 1 : 0;
    const ns = l.lat >= 0 ? "N" : "S", ew = l.lon >= 0 ? tr("Ø", "E") : tr("V", "W");
    box.innerHTML = `<div class="site-card"><div class="kicker">${l.kind === "crew" ? tr("Med mennesker", "Crewed") : tr("Robot", "Robotic")} · ${yearOfSite(l)}</div><h3>${esc(l.name)}</h3>
      <p>${esc(l.text[L])}</p>
      ${facts([[tr("Landet", "Landed"), dateNo(Date.parse(`${l.date}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric" })], [tr("Hvem", "Who"), l.who[L]], [tr("Hvor", "Where"), l.place[L]],
        [tr("Koordinater", "Coordinates"), `${nf2.format(Math.abs(l.lat))}° ${ns}, ${nf2.format(Math.abs(l.lon))}° ${ew}`], [tr("Sola der nå", "The Sun there now"), "<span id=\"site-sun\">–</span>", true]])}
      <div class="row"><button type="button" class="btn" data-act="sitefly">${tr("Fly hit", "Fly here")}</button><a class="btn ghost" href="https://en.wikipedia.org/wiki/${l.wiki}" target="_blank" rel="noopener">Wikipedia ↗</a></div></div>`;
    siteLive(K.jdOf(simNow()));
  }
  function siteLive(jd) {
    const el = $("#site-sun");
    if (!el || state.site < 0) return;
    const a = siteNow(state.site, jd).sunAlt;
    el.textContent = a > 0 ? tr(`dag, ${nf.format(Math.round(a))}° over horisonten`, `day, ${nf.format(Math.round(a))}° above the horizon`)
      : tr(`natt, ${nf.format(Math.round(-a))}° under horisonten`, `night, ${nf.format(Math.round(-a))}° below the horizon`);
  }
  // Pick a site: lock on the Moon if it is not already, show the site, and fly over it.
  function openSite(j, fly = true) {
    if (!(state.sel?.kind === "moon" && state.sel.k === moonK)) select({ kind: "moon", k: moonK }, false);
    state.site = j;
    const h = new URLSearchParams(location.hash.slice(1));
    h.set("landing", LANDINGS[j].id);
    window.history.replaceState(null, "", `#${h}`);
    siteCard();
    if (fly) flySite(j);
  }
  // Straight above the site, with the Moon filling the picture; the clock slows to real time so
  // the site does not turn away (the Moon turns 13° a day).
  function flySite(j) {
    const s = siteNow(j, K.jdOf(simNow()));
    if (Math.abs(clock.warp) > 3600) setWarp(1);
    scene.flyTo(s.centre, bodyR({ kind: "moon", k: moonK }) * 2.6, undefined, s.up);
    toggleFollow(true);
  }

  // Labels in order of importance (the locked target, the Sun, planets, dwarf planets,
  // spacecraft); one that would overlap a label already placed is left out. So is one whose
  // point is almost on top of a point already named: far out, Mercury and Venus sit on the Sun,
  // and their names would only crowd round it.
  function drawLabels(jd) {
    const placed = [], points = [];
    // Up close the locked globe hides the names of what lies behind it.
    const gi = bodyOf(state.sel), gpx = gi >= 0 ? scene.bodyPixels(gi) : 0;
    const gp = gpx > 30 && posOf(state.sel, jd, [0, 0, 0]), gs = gp && scene.screen(gp), gd = gs && scene.cameraDistance(gp);
    const order = state.sel ? [...labels].sort((a, b) => same(b.sel, state.sel) - same(a.sel, state.sel)) : labels;
    for (const l of order) {
      const p = l.show() || same(l.sel, state.sel) ? posOf(l.sel, jd, tmp) : null;
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) {
        l.el.hidden = true;
        continue;
      }
      if (gs && !same(l.sel, state.sel) && (s.x - gs.x) ** 2 + (s.y - gs.y) ** 2 < gpx * gpx && scene.cameraDistance(p) > gd) {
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
    state.site = -1;
    state.spot = -1;
    spotHover = -1;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    h.delete("landing");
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
    moonBar(sel);
    if (!sel) return side();
    dossier(sel);
    const jd = K.jdOf(simNow());
    const p = posOf(sel, jd);
    if (fly && p) {
      scene.flyTo(p, viewDistance(sel, p), undefined, viewDirection(sel, p));
      toggleFollow(true);
      slowForGlobe(sel);
    }
  }
  // A planet or a moon seen up close spins too fast at a day per second: slow the clock.
  function slowForGlobe(sel) {
    if ((sel.kind === "planet" || sel.kind === "moon" || (sel.kind === "small" && sel.k === plutoK)) && Math.abs(clock.warp) > GLOBE_WARP) setWarp(GLOBE_WARP);
  }
  // How close to come: a globe that fills much of the picture, or for points a view of their neighbourhood.
  function viewDistance(sel, p) {
    const r = bodyR(sel);
    if (sel.kind === "near") return 0.06;
    const ringed = sel.kind === "planet" && planets[sel.k].navn === "Saturn";
    return r ? r * (sel.kind === "sun" ? 9 : ringed ? 7 : 4.2) : Math.max(0.03, Math.hypot(...p) * 0.08);
  }
  /* Where to look from at a globe: with the Sun behind and to one side, so the day side shows
     with a little of the night; at a moon, also with its planet behind it. */
  function viewDirection(sel, p) {
    if (!bodyR(sel) || sel.kind === "sun") return null;
    const L = Math.hypot(...p), sun = p.map((c) => -c / L);
    // Sideways in the ecliptic, then a little from above.
    const side = [-sun[1], sun[0], 0], sl = Math.hypot(...side) || 1;
    let d = sun.map((c, i) => c + 0.75 * (side[i] / sl) + (i === 2 ? 0.35 : 0));
    if (sel.kind === "moon") {
      /* The planet beside the moon, about 28° off the middle of the picture, on the side away
         from the Sun so the moon is mostly lit. */
      const pk = parentK[sel.k], q = pk >= 0 ? planetAt(pk, K.jdOf(simNow()), [0, 0, 0]) : smallAt(plutoK, K.jdOf(simNow()), [0, 0, 0]);
      const u = q.map((c, i) => c - p[i]), ul = Math.hypot(...u);
      for (let i = 0; i < 3; i++) u[i] /= ul;
      const dot = -(sun[0] * u[0] + sun[1] * u[1] + sun[2] * u[2]);
      let w = sun.map((c, i) => -c - dot * u[i]);
      if (Math.hypot(...w) < 1e-3) w = [-u[1], u[0], 0];
      const wl = Math.hypot(...w), a = 28 * DEG;
      const d1 = u.map((c, i) => -(c * Math.cos(a) + (w[i] / wl) * Math.sin(a)));
      // Only if the moon is then lit more than half; else from the Sun's side as for a planet.
      if (d1[0] * sun[0] + d1[1] * sun[1] + d1[2] * sun[2] > Math.cos(65 * DEG)) d = d1;
    }
    const n = Math.hypot(...d);
    return d.map((c) => c / n);
  }

  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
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
    if (EN) tries = tries.filter((t) => t[0] === "en").map(([l, t]) => [l, t]);
    for (const [lang, title, note] of tries) {
      if (!title) continue;
      const s = await wiki(lang, title);
      if (!same(state.sel, sel) && !(state.sel?.kind === "sun" && sel.kind === "sun")) return;
      if (s && s.extract && s.type !== "disambiguation") {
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
  const buttons = `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}" title="${tr("Kameraet følger målet (F)", "The camera follows the target (F)")}">${state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera")}</button><button type="button" class="btn" data-act="flyhere">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Release")} <kbd>Esc</kbd></button></div>`;
  const liveBox = (cells) => `<div class="live" id="live">${cells.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;

  function dossier(sel) {
    panel.hidden = false;
    if (sel.kind === "sun") {
      const s = meta.sola;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Stjerne", "Star")}</div><h2>${tr("Sola", "The Sun")}</h2>${liveBox([tr("Fra jorda", "From Earth"), tr("Lyset bruker", "Light takes")])}${buttons}
        ${facts([[tr("Masse", "Mass"), `${nf.format(Math.round(s.masse / 5.97237e24))} × ${tr("jorda", "Earth")}`], ["Radius", `${nf.format(Math.round(s.radius / 1000))} km`], [tr("Kilde", "Source"), "Wikidata"]])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", s.no], ["en", s.en, "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
    } else if (sel.kind === "planet") {
      const p = planets[sel.k], e = K.planetElements(p.el, K.jdOf(simNow()));
      const earth = planets[earthK];
      panel.innerHTML = `<div class="kicker">${LOCKED} · Planet</div><h2>${esc(pName(p.navn))}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), sel.k === earthK ? tr("Fart", "Speed") : tr("Fra jorda", "From Earth"), sel.k === earthK ? tr("Lyset fra sola", "Sunlight takes") : tr("Signal fra jorda", "Signal from Earth")])}${buttons}
        ${moonList(p.navn)}
        ${facts([
          [tr("Avstand fra sola", "Distance from the Sun"), `${nf2.format(e.a * (1 - e.e))}–${nf2.format(e.a * (1 + e.e))} AU`],
          [tr("Omløpstid", "Orbital period"), years(K.periodYears(e.a))],
          [tr("Banehelning", "Inclination"), `${nf2.format(e.i)}°`],
          [tr("Eksentrisitet", "Eccentricity"), nf3.format(e.e)],
          p.masse ? [tr("Masse", "Mass"), p.navn === "Jorda" ? tr("5,97 × 10²⁴ kg", "5.97 × 10²⁴ kg") : `${nf2.format(p.masse / earth.masse)} × ${tr("jorda", "Earth")}`] : null,
          p.radius ? [tr("Radius ved ekvator", "Equatorial radius"), `${nf.format(Math.round(p.radius / 1000))} km`] : null,
          [tr("Banedata", "Orbit data"), tr("JPL, tabell 1 (1800–2050)", "JPL, table 1 (1800–2050)")],
          MAP_SOURCE[p.navn] ? [tr("Overflaten", "Surface"), MAP_SOURCE[p.navn]] : null,
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", p.no], ["en", p.en, "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
    } else if (sel.kind === "craft") {
      const c = craft[sel.k];
      const off = c.start && Math.abs(Date.parse(c.start) - Date.parse(c.start_jpl)) > 5 * 864e5;
      const launch = off ? `${isoDate(c.start_jpl)}<br><span class="muted">${tr("JPLs bane begynner da. Wikidata sier", "JPL&#39;s orbit starts then. Wikidata says")} ${esc(isoDate(c.start))}.</span>` : isoDate(c.start || c.start_jpl);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Romsonde", "Spacecraft")} · <span class="mono">${esc(c.cospar)}</span></div><h2>${esc(cName(c))}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), tr("Fart", "Speed"), tr("Signal fra jorda", "Signal from Earth")])}${buttons}
        ${facts([
          [tr("Skutt opp", "Launched"), launch, true],
          c.op ? [tr("Operatør", "Operator"), c.op] : null,
          [tr("Bane fra JPL", "Orbit from JPL"), `${dateNo(K.msOf(K.J2000 + c.t0), { month: "short", year: "numeric" })} – ${dateNo(K.msOf(K.J2000 + c.t1), { month: "short", year: "numeric" })}`],
          K.msOf(K.J2000 + c.t1) > Date.now() ? [tr("Etter i dag", "After today"), tr("JPLs prognose", "JPL's forecast")] : [tr("JPL-banen slutter", "JPL orbit ends"), dateNo(K.msOf(K.J2000 + c.t1))],
        ])}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", c.no], ["en", c.en, "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
    } else if (sel.kind === "moon") {
      const m = moons[sel.k];
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Måne · rundt", "Moon · around")} ${esc(pName(m.forelder))}</div><h2>${esc(pName(m.navn))}</h2>
        ${liveBox([m.forelder === "Jorda" ? tr("Fra jorda", "From Earth") : `${tr("Fra", "From")} ${pName(m.forelder)}`, tr("Fra jorda", "From Earth"), tr("Fart rundt", "Orbital speed")])}${buttons}
        ${moonFact(m.navn) ? `<p class="moon-fact">${esc(moonFact(m.navn))}</p>` : ""}
        ${facts([
          [tr("Omløpstid", "Orbital period"), periodText(sel.k, nf2)],
          [tr("Avstand", "Distance"), `${tr("omtrent", "about")} ${nf.format(Math.round(m.a[0] / 100) * 100)} km`],
          m.r ? ["Radius", `${nf.format(Math.round(m.r))} km`] : null,
          [tr("Banedata", "Orbit data"), m.kode === 301 ? tr("Astronomical Almanac (månens bane)", "Astronomical Almanac (the Moon's orbit)") : tr("JPL Horizons, fem ganger i året", "JPL Horizons, five times a year")],
          MAP_SOURCE[m.navn] ? [tr("Overflaten", "Surface"), MAP_SOURCE[m.navn]] : null,
        ])}${(UNSEEN[m.forelder === "Uranus" ? "Uranus" : m.navn]) ? `<p class="note">${UNSEEN[m.forelder === "Uranus" ? "Uranus" : m.navn]}</p>` : ""}
        ${sel.k === moonK ? sitesList() : ""}
        ${moonList(m.forelder, sel.k)}
        <div id="wiki" class="wiki"></div>`;
      story(sel, [["no", m.no], ["en", m.en, "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
    } else if (sel.kind === "near") {
      const o = near.objekter[sel.k], r = o.risiko;
      const size = o.d ? (o.d < 1 ? `${nf.format(Math.round(o.d * 1000))} m` : `${nf1.format(o.d)} km`) + ` <span class="muted">${tr("(målt eller anslått av NASA)", "(measured or estimated by NASA)")}</span>`
        : o.d_omr ? `${tr("omtrent", "about")} ${nf.format(Math.round(o.d_omr[0] * 1000))}–${nf.format(Math.round(o.d_omr[1] * 1000))} m <span class="muted">${tr("(fra lysstyrken: lys eller mørk overflate)", "(from its brightness: light or dark surface)")}</span>` : tr("ukjent", "unknown");
      const odds = r ? `1 ${tr("av", "in")} ${nf.format(Math.round(1 / r.ip))}` : null;
      const passes = o.pass.map((a, j) => `<tr title="${nf1.format(a.v)} km/s ${tr("i forhold til jorda", "relative to Earth")}"><td>${esc(dateNo(K.msOf(a.jd), { day: "numeric", month: "short", year: "numeric" }))}</td><td>${nf1.format(a.d / LD_AU)} × ${tr("månen", "the Moon")}</td><td>${nf.format(Math.round(a.d * 149597870.7))} km</td>
        <td>${K.msOf(a.jd) < T_MAX && K.msOf(a.jd) > T_MIN ? `<button type="button" class="btn small" data-act="passage" data-j="${j}">${tr("Se den", "Watch it")}</button>` : ""}</td></tr>`).join("");
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Nær jorda", "Near Earth")}${o.pha ? tr(" · potensielt farlig", " · potentially hazardous") : ""}</div><h2>${esc(o.navn)}</h2>
        ${liveBox([tr("Fra jorda", "From Earth"), tr("Fra sola", "From the Sun"), tr("Fart", "Speed")])}${buttons}
        <div class="row"><button type="button" class="btn primary" data-act="impact">${tr("Hva om den traff? ▸", "What if it hit? ▸")}</button></div>
        ${r ? `<div class="risk"><div class="kicker">${tr("Sjansen for treff, ifølge NASA", "Chance of impact, according to NASA")}</div>
          <p>${tr(`<b>${odds}</b> til sammen, fordelt på ${nf.format(r.n)} mulige treff ${esc(r.aar)}.`, `<b>${odds}</b> in total, spread over ${nf.format(r.n)} possible impacts ${esc(r.aar)}.`)}</p>
          ${facts([[tr("Torino-skalaen", "Torino scale"), esc(TORINO[r.ts] || r.ts), true], [tr("Palermo-skalaen", "Palermo scale"), `${nf2.format(r.ps)} <span class="muted">${tr("(under −2: ingen grunn til bekymring; 0: like stor fare som bakgrunnen av ukjente objekter)", "(below −2: no cause for concern; 0: as hazardous as the background of unknown objects)")}</span>`, true],
            r.v ? [tr("Fart mot jorda", "Speed towards Earth"), `${nf1.format(r.v)} km/s <span class="muted">${tr("(før jordas tyngdekraft trekker den inn)", "(before Earth&#39;s gravity pulls it in)")}</span>`, true] : null, [tr("Sist sett", "Last seen"), esc(r.sist_sett)]])}
          <p class="note">${tr("Tallene kommer fra NASAs overvåking (Sentry). De bygger på observasjonene så langt, og nesten alltid faller sjansen til null når banen blir bedre kjent.", "The numbers come from NASA&#39;s monitoring (Sentry). They rest on the observations so far, and almost always the chance drops to zero once the orbit is better known.")}</p></div>` : ""}
        ${o.pass.length ? `<div class="kicker" style="margin-top:12px">${tr("Nærpasseringer", "Close approaches")}</div><table class="planets"><tbody>${passes}</tbody></table>
          <p class="note">${tr("Avstander og datoer er NASAs (CAD). Siden tegner banen enklere, uten jordas dragning, så selve passeringen i bildet er omtrentlig.", "Distances and dates are NASA&#39;s (CAD). The page draws the orbit more simply, without Earth&#39;s pull, so the approach in the picture is approximate.")}</p>` : ""}
        ${facts([[tr("Størrelse", "Size"), size, true], o.H != null ? [tr("Absolutt størrelse", "Absolute magnitude"), nf1.format(o.H)] : null,
          [tr("Avstand fra sola", "Distance from the Sun"), `${nf2.format(o.el[0] * (1 - o.el[1]))}–${nf2.format(o.el[0] * (1 + o.el[1]))} AU`], [tr("Omløpstid", "Orbital period"), years(K.periodYears(o.el[0]))]])}
        <div id="wiki" class="wiki"></div>`;
      const named = /^\d+ [A-Za-z]/.test(o.navn);
      story(sel, named ? [["no", o.navn], ["no", o.navn.replace(/^\d+ /, "")], ["en", o.navn.replace(" ", "_"), "fra engelsk Wikipedia"]] : [],
        named ? tr("Ingen artikkel om denne.", "No article about this one.") : tr("Den har ikke noe navn ennå, bare en betegnelse, og ingen artikkel.", "It has no name yet, only a designation, and no article."));
    } else {
      const i = sel.k, a = D.a[i], e = D.e[i];
      const kind = (EN ? CLASSES_EN : meta.klasser)[D.klasse[i]] || D.klasse[i];
      const epoch = K.msOf(K.J2000 + D.ep[i]);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${D.dverg[i] ? tr("Dvergplanet", "Dwarf planet") : esc(GROUP_ONE[D.gruppe[i]])}</div><h2>${esc(D.navn[i])}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), tr("Fra jorda", "From Earth"), tr("Fart", "Speed")])}${buttons}
        ${facts([
          ["Type", kind],
          [tr("Avstand fra sola", "Distance from the Sun"), `${nf2.format(a * (1 - e))}–${nf2.format(a * (1 + e))} AU`],
          [tr("Omløpstid", "Orbital period"), years(K.periodYears(a))],
          [tr("Banehelning", "Inclination"), `${nf2.format(D.i[i])}°`],
          [tr("Eksentrisitet", "Eccentricity"), nf3.format(e)],
          D.d[i] != null ? ["Diameter", `${nf1.format(D.d[i])} km`] : null,
          D.alb[i] != null ? ["Albedo", `${nf2.format(D.alb[i])} <span class="muted">${tr("(andel lys den kaster tilbake)", "(share of light it reflects)")}</span>`, true] : null,
          D.H[i] != null ? [tr("Absolutt størrelse", "Absolute magnitude"), `${nf1.format(D.H[i])} <span class="muted">${tr("(lavere er større og lysere)", "(lower is bigger and brighter)")}</span>`, true] : null,
          D.pha[i] ? [tr("Potensielt farlig", "Potentially hazardous"), tr(`Ja <span class="muted">(kan komme nærmere jordbanen enn 7,5 mill. km og er stor nok til å gjøre skade; det betyr ikke at den er på vei hit)</span>`, `Yes <span class="muted">(can come closer to Earth&#39;s orbit than 7.5 million km and is big enough to do damage; it does not mean it is heading here)</span>`), true] : null,
          [tr("Banen gjelder fra", "Orbit valid from"), `${dateNo(epoch)}<br><span class="muted">${tr("Lenger fra denne datoen er posisjonen mer omtrentlig.", "Further from this date the position is more approximate.")}</span>`, true],
        ])}
        ${i === plutoK ? moonList("Pluto") : ""}
        <div id="wiki" class="wiki"></div>`;
      const t = D.wiki[i];
      story(sel, t ? [["no", t.replace("_", " ")], ["en", t, "fra engelsk Wikipedia"]] : [],
        t ? tr("Ingen artikkel om denne.", "No article about this one.") : tr("Den har ikke noe navn ennå, bare en betegnelse, og ingen artikkel.", "It has no name yet, only a designation, and no article."));
    }
  }

  // ---------- the moons of the locked planet ----------
  const periodText = (j, f = nf1) => (moonPeriod[j] < 2 ? `${nf1.format(moonPeriod[j] * 24)} ${tr("timer", "hours")}` : `${f.format(moonPeriod[j])} ${tr("dager", "days")}`);
  const moonFact = (name) => MOON_FACTS[name]?.[EN ? 1 : 0] || "";
  const parentSel = (j) => (parentK[j] >= 0 ? { kind: "planet", k: parentK[j] } : { kind: "small", k: plutoK });
  /* The moons of `parent` as a list: tap one to mark it on the screen and read about it; at a
     moon (`here`), its brothers and sisters and the way back to the planet. */
  function moonList(parent, here = -1) {
    const list = moons.map((m, j) => j).filter((j) => moons[j].forelder === parent);
    const known = KNOWN_MOONS[parent] ?? list.length;
    const kicker = (t) => `<div class="kicker" style="margin-top:14px">${t}</div>`;
    if (!list.length) return known === 0 ? `${kicker(tr("Måner", "Moons"))}<p class="muted small">${tr(`${pName(parent)} har ingen måner.`, `${pName(parent)} has no moons.`)}</p>` : "";
    const back = here >= 0 ? `<div class="row"><button type="button" class="btn ghost" data-pick="${parentSel(here).kind}:${parentSel(here).k}">← ${esc(pName(parent))}</button></div>` : "";
    if (here >= 0 && list.length === 1) return back;
    const head = known > list.length ? tr(`Månene · ${list.length} av ${known} kjente`, `The moons · ${list.length} of ${known} known`) : tr("Månene", "The moons");
    const note = here >= 0 ? tr("Trykk på en annen måne for å se hvor den er nå.", "Tap another moon to see where it is now.")
      : tr("Trykk på en måne for å se hvor den er og lese om den. Kameraet trekker seg litt ut, så du ser den sammen med planeten.", "Tap a moon to see where it is and read about it. The camera pulls back a little, so you see it together with the planet.");
    const rest = known > list.length ? `<p class="muted small">${tr(`De andre ${known - list.length} er små, de fleste bare noen få kilometer, og vises ikke her.`, `The other ${known - list.length} are small, most only a few kilometres across, and are not shown here.`)}</p>` : "";
    const row = (j) => {
      const m = moons[j], me = j === here;
      return `<li><button type="button"${me ? ' aria-current="true"' : ` data-act="spot" data-j="${j}" aria-pressed="false"`}><span><i class="dot" style="background:${MOON_COLORS[m.navn] || "#bdb6ab"}"></i>${esc(pName(m.navn))}${me ? ` <em>${tr("du er her", "you are here")}</em>` : ""}</span><small>⌀ ${nf.format(Math.round(m.r * 2))} km · ${periodText(j)}</small></button><div class="moon-card" data-card="${j}" hidden></div></li>`;
    };
    return `${kicker(head)}<p class="muted small">${note}</p><ul class="list moons">${list.map(row).join("")}</ul>${rest}${back}`;
  }
  function moonCard(j) {
    const m = moons[j], pk = parentK[j];
    const pr = pk >= 0 ? planets[pk].radius / 1000 : PLUTO_R * AU_M / 1000;
    return `${moonFact(m.navn) ? `<p>${esc(moonFact(m.navn))}</p>` : ""}${facts([
      [`${tr("Avstand fra", "Distance from")} ${m.forelder === "Jorda" ? tr("jorda", "Earth") : pName(m.forelder)}`, `${nf.format(Math.round(m.a[0] / 100) * 100)} km <span class="muted">(${nf1.format(m.a[0] / pr)} × ${tr("planetens radius", "the planet's radius")})</span>`, true],
      ["Diameter", `${nf.format(Math.round(m.r * 2))} km`],
      [tr("Omløpstid", "Orbital period"), periodText(j, nf2)],
    ])}<div class="row"><button type="button" class="btn primary" data-act="moonfly" data-j="${j}">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn ghost" data-act="spot" data-j="${j}">${tr("Lukk", "Close")}</button></div>`;
  }
  // Mark a moon (or unmark it), open its card, and pull back so it is in the picture with its planet.
  function spot(j) {
    state.spot = state.spot === j ? -1 : j;
    $$('[data-act="spot"][aria-pressed]').forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.j) === state.spot)));
    $$("[data-card]", panel).forEach((c) => {
      const on = Number(c.dataset.card) === state.spot;
      c.hidden = !on;
      c.innerHTML = on ? moonCard(state.spot) : "";
      if (on) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    if (state.spot < 0 || !same(state.sel, parentSel(state.spot))) return;
    const p = posOf(state.sel, K.jdOf(simNow()));
    // Far enough out that the orbit fits in the free part of the screen, between the panels.
    const box = freeBox(), cx = scene.width / 2, cy = scene.height / 2;
    const half = Math.min(cx - box.l, box.r - cx, cy - box.t, box.b - cy);
    const need = ((moons[state.spot].a[0] * 1.1) / AU_KM) * Math.min(6, Math.max(2.6, (scene.height / 2 / Math.tan((scene.camera.fov * Math.PI) / 360)) / Math.max(80, half)));
    if (p && viewD() < need * 0.9) {
      if (!state.following) toggleFollow(true);
      scene.flyTo(p, need, 1600);
    }
  }

  /* The moons as a row of buttons at the bottom of the picture, there as soon as a planet (or
     Pluto) is picked; at a moon, its brothers and sisters and the way back. */
  const moonBarEl = $("#moonbar");
  let spotBox = null; // the free part of the screen for the ring and arrow, measured in the frame
  function moonBar(sel) {
    const parent = sel?.kind === "planet" ? planets[sel.k].navn : sel?.kind === "small" && sel.k === plutoK ? "Pluto" : sel?.kind === "moon" ? moons[sel.k].forelder : null;
    const list = parent ? moons.map((m, j) => j).filter((j) => moons[j].forelder === parent) : [];
    moonBarEl.hidden = !list.length;
    spotBox = null;
    if (!list.length) return (moonBarEl.innerHTML = "");
    const here = sel.kind === "moon" ? sel.k : -1;
    const of = parent === "Jorda" ? tr("Jordas måne", "Earth's moon") : list.length === 1 ? tr(`Månen til ${pName(parent)}`, `${pName(parent)}'s moon`) : tr(`Månene til ${pName(parent)}`, `${pName(parent)}'s moons`);
    const chip = (j) => {
      const dot = `<i class="dot" style="background:${MOON_COLORS[moons[j].navn] || "#bdb6ab"}"></i>`;
      return j === here ? `<button type="button" class="chip" aria-current="true">${dot}${esc(pName(moons[j].navn))}</button>`
        : `<button type="button" class="chip" data-act="spot" data-j="${j}" aria-pressed="false" title="${tr("Vis hvor den er, og les om den", "Show where it is and read about it")}">${dot}${esc(pName(moons[j].navn))}</button>`;
    };
    const back = here >= 0 ? `<button type="button" class="chip back" data-pick="${parentSel(here).kind}:${parentSel(here).k}">← ${esc(pName(parent))}</button>` : "";
    moonBarEl.innerHTML = `${back}<span class="mb-title">${of}</span>${list.map(chip).join("")}`;
  }

  function sitesList() {
    const crew = LANDINGS.filter((l) => l.kind === "crew").length;
    return `<div class="kicker" style="margin-top:14px">${tr("Landingsstedene", "The landing sites")}</div>
      <p class="muted small">${tr(`${LANDINGS.length} landinger som har virket. ${crew} hadde mennesker om bord: tolv astronauter gikk på Månen fra 1969 til 1972. Trykk på et sted i lista eller på ringene på kloden.`,
        `${LANDINGS.length} landings that worked. ${crew} carried people: twelve astronauts walked on the Moon from 1969 to 1972. Tap a site in the list or a ring on the globe.`)}</p>
      <div id="site"></div>
      <ul class="list sites">${LANDINGS.map((l, j) => `<li><button type="button" data-act="site" data-j="${j}" aria-pressed="false"><span><i class="dot ${l.kind}"></i>${esc(l.name)}</span><small>${yearOfSite(l)} · ${esc(l.who[EN ? 1 : 0].split(" · ")[0])}</small></button></li>`).join("")}</ul>`;
  }

  function dossierLive(jd) {
    const live = $("#live");
    const sel = state.sel;
    if (!live || !sel) return;
    const p = posOf(sel, jd, [0, 0, 0]);
    if (!p) {
      live.innerHTML = `<div class="wide"><span>${tr("Ingen banedata", "No orbit data")}</span><b>${jd < K.J2000 + (craft[sel.k]?.t0 ?? 0) ? tr("før oppskytingen", "before launch") : tr("etter at JPL-banen slutter", "after the JPL orbit ends")}</b></div>`;
      return;
    }
    const e = planetAt(earthK, jd);
    const fromSun = Math.hypot(...p), fromEarth = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]);
    const a = posOf(sel, jd - 0.5), b = posOf(sel, jd + 0.5);
    const speed = a && b ? (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / 86400 : null;
    const cells = [];
    if (sel.kind === "sun") cells.push([tr("Fra jorda", "From Earth"), `${nf3.format(fromEarth)} AU`], [tr("Lyset bruker", "Light takes"), signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "planet" && sel.k === earthK) cells.push([tr("Fra sola", "From the Sun"), `${nf3.format(fromSun)} AU`], [tr("Fart", "Speed"), `${nf1.format(speed)} km/s`], [tr("Lyset fra sola", "Sunlight takes"), signal(fromSun * LIGHT_S_PER_AU)]);
    else if (sel.kind === "planet") cells.push([tr("Fra sola", "From the Sun"), `${nf2.format(fromSun)} AU`], [tr("Fra jorda", "From Earth"), `${nf2.format(fromEarth)} AU`], [tr("Signal fra jorda", "Signal from Earth"), signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "craft") cells.push([tr("Fra sola", "From the Sun"), `${nf2.format(fromSun)} AU`], [tr("Fart", "Speed"), speed != null ? `${nf1.format(speed)} km/s` : "–"], [tr("Signal fra jorda", "Signal from Earth"), signal(fromEarth * LIGHT_S_PER_AU)]);
    else if (sel.kind === "moon") {
      const pp = moonAt(sel.k, jd, [0, 0, 0]);
      const par = [0, 0, 0];
      if (parentK[sel.k] >= 0) planetAt(parentK[sel.k], jd, par); else smallAt(plutoK, jd, par);
      const fromParent = Math.hypot(pp[0] - par[0], pp[1] - par[1], pp[2] - par[2]) * AU_KM;
      const a2 = K.moonPosition(moons[sel.k], jd - 0.01), b2 = K.moonPosition(moons[sel.k], jd + 0.01);
      const vrel = (Math.hypot(b2[0] - a2[0], b2[1] - a2[1], b2[2] - a2[2]) * AU_KM) / 1728;
      cells.push([moons[sel.k].forelder === "Jorda" ? tr("Fra jorda", "From Earth") : `${tr("Fra", "From")} ${pName(moons[sel.k].forelder)}`, `${nf.format(Math.round(fromParent))} km`],
        [tr("Fra jorda", "From Earth"), moons[sel.k].forelder === "Jorda" ? `${nf1.format(fromParent / 299792.458)} ${tr("lyssekunder", "light seconds")}` : `${nf2.format(fromEarth)} AU`], [tr("Fart rundt", "Orbital speed"), `${nf2.format(vrel)} km/s`]);
    } else if (sel.kind === "near") cells.push([tr("Fra jorda", "From Earth"), fromEarth < 0.05 ? `${nf1.format(fromEarth / LD_AU)} × ${tr("månen", "the Moon")}` : `${nf2.format(fromEarth)} AU`], [tr("Fra sola", "From the Sun"), `${nf2.format(fromSun)} AU`], [tr("Fart", "Speed"), `${nf1.format(speed)} km/s`]);
    else cells.push([tr("Fra sola", "From the Sun"), `${nf2.format(fromSun)} AU`], [tr("Fra jorda", "From Earth"), `${nf2.format(fromEarth)} AU`], [tr("Fart", "Speed"), `${nf1.format(speed)} km/s`]);
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
    if (sel.kind === "craft" && dsn.links && dsnLive()) {
      const ls = dsn.links.filter((l) => l.id === craft[sel.k].id);
      if (ls.length) live.insertAdjacentHTML("beforeend", `<div class="wide"><span>${tr("Snakker med jorda nå", "Talking to Earth now")}</span><b>${esc(dishes(ls))} · ${esc(flow(ls))}</b></div>`);
    }
    siteLive(jd);
  }

  // ---------- the Deep Space Network, right now ----------
  const dsn = { links: null, names: {}, at: 0, failed: false };
  const craftById = new Map(craft.map((c, k) => [c.id, k]));
  const dsnLive = () => Math.abs(simNow() - Date.now()) < 2 * 86400000;
  // Where a link ends: one of our spacecraft, Mars or the Moon; null for the ones close to Earth.
  function dsnTarget(l) {
    if (craftById.has(l.id)) return { kind: "craft", k: craftById.get(l.id) };
    const pl = Dsn.PLACES[l.id]?.[0];
    return pl === "mars" ? { kind: "planet", k: marsK } : pl === "moon" && moonK >= 0 ? { kind: "moon", k: moonK } : null;
  }
  const dsnName = (l) => (craftById.has(l.id) ? cName(craft[craftById.get(l.id)]) : Dsn.PLACES[l.id]?.[1] || dsn.names[l.sc.toLowerCase()] || l.sc);
  // One row per spacecraft: the dishes it is on, and what flows.
  function dsnGroups() {
    const by = new Map();
    for (const l of dsn.links || []) {
      const g = by.get(l.id) || { id: l.id, name: dsnName(l), target: dsnTarget(l), where: Dsn.PLACES[l.id]?.[0], links: [] };
      g.links.push(l);
      by.set(l.id, g);
    }
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  const flow = (ls) => {
    const up = ls.some((l) => l.up), down = ls.some((l) => l.down), rate = Math.max(...ls.map((l) => l.rate));
    return [down ? `${tr("ned", "down")} ${Dsn.rateText(rate, EN)}` : "", up ? tr("opp", "up") : ""].filter(Boolean).join(" · ");
  };
  const dishes = (ls) => [...new Set(ls.map((l) => `${l.siteName} ${l.size} m`))].join(", ");
  function renderDsn() {
    const box = $("#dsn-box");
    if (!box) return;
    const WHERE = { mars: tr("ved Mars", "at Mars"), moon: tr("ved Månen", "at the Moon"), earth: tr("nær jorda", "near Earth") };
    const groups = dsnGroups();
    const rows = groups.map((g) => {
      const sub = `${esc(dishes(g.links))} · ${esc(flow(g.links))}${g.where && !craftById.has(g.id) ? ` · ${WHERE[g.where]}` : ""}`;
      return g.target ? `<li><button type="button" data-pick="${g.target.kind}:${g.target.k}"><span>${esc(g.name)}</span><small>${sub}</small></button></li>`
        : `<li><div class="dsn-row"><span>${esc(g.name)}</span><small>${sub}</small></div></li>`;
    }).join("");
    const age = dsn.at ? Math.round((Date.now() - dsn.at) / 1000) : null;
    box.innerHTML = `<div class="kicker" style="margin-top:14px"><span class="dsn-dot${dsn.failed ? " off" : ""}"></span>${tr("Deep Space Network akkurat nå", "Deep Space Network right now")}</div>
      <p class="muted small">${tr("NASAs antenner i Goldstone, Madrid og Canberra står spredt rundt jorda, så en av dem alltid ser en romsonde. Linjene viser hvem de snakker med nå; strekene går den veien dataene går.",
        "NASA's dishes at Goldstone, Madrid and Canberra are spread round the Earth, so one of them can always see a spacecraft. The lines show who they are talking to now; the dashes run the way the data goes.")}</p>
      ${dsn.links === null ? `<p class="note">${dsn.failed ? tr("Fikk ikke kontakt med NASA akkurat nå.", "Could not reach NASA just now.") : tr("Henter …", "Fetching …")}</p>`
        : rows ? `<ul class="list">${rows}</ul>` : `<p class="note">${tr("Ingen forbindelser akkurat nå.", "No links right now.")}</p>`}
      ${dsn.links && !dsnLive() ? `<p class="note warn">${tr("Linjene vises bare når klokka står på i dag.", "The lines only show when the clock is at today.")}</p>` : ""}
      <p class="note">${tr("Kilde: NASA DSN Now", "Source: NASA DSN Now")}${age != null && !dsn.failed ? ` · ${tr("oppdatert", "updated")} ${new Date(dsn.at).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}</p>`;
  }
  // The lines from the Earth, each frame.
  const dsnA = [0, 0, 0];
  function dsnFrame(jd) {
    if (!dsn.links || !dsnLive() || state.mode !== "sonder") return scene.updateLinks([]);
    planetAt(earthK, jd, dsnA);
    const out = [];
    for (const g of dsnGroups()) {
      if (!g.target) continue;
      const b = posOf(g.target, jd, [0, 0, 0]);
      if (b) out.push({ a: [...dsnA], b, down: g.links.some((l) => l.down) });
    }
    scene.updateLinks(out);
  }
  scene.setLinks();
  Dsn.poll(() => state.mode === "sonder" || state.sel?.kind === "craft", (links, names, at) => {
    dsn.names = names;
    dsn.failed = !links;
    if (links) {
      dsn.links = links;
      dsn.at = at;
    }
    renderDsn();
  });

  // ---------- what the James Webb telescope is looking at ----------
  // The week's schedule from STScI (orbit/jwst.py); the visit going on now is picked here.
  const jw = { data: null, asked: false };
  const KAT = { Galaxy: "Galakse", Star: "Stjerne", "Stellar Cluster": "Stjernehop", Calibration: "Kalibrering", "Clusters of Galaxies": "Galaksehop",
    "Solar System": "Solsystemet", Exoplanets: "Eksoplaneter", Exoplanet: "Eksoplanet", "Stellar Population": "Stjernebefolkning", ISM: "Gass og støv mellom stjernene" };
  const hm = (ms) => new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const left = (sec) => (sec >= 3600 ? tr(`${nf1.format(sec / 3600)} timer igjen`, `${nf1.format(sec / 3600)} hours left`) : tr(`${Math.max(1, Math.round(sec / 60))} min igjen`, `${Math.max(1, Math.round(sec / 60))} min left`));
  function renderJwst() {
    const box = $("#jwst-box");
    if (!box) return;
    if (!jw.asked) {
      jw.asked = true;
      fetch("data/jwst.json").then((r) => (r.ok ? r.json() : null)).then((d) => ((jw.data = d), renderJwst())).catch(() => renderJwst());
    }
    const v = jw.data?.besok || [], now = Date.now(), at = (x) => Date.parse(x.s);
    const cur = v.find((x) => at(x) <= now && now < at(x) + x.d * 1000);
    const next = [];
    for (const x of v) if (at(x) > now && !next.some((y) => y.mal === x.mal) && x.mal !== cur?.mal && next.length < 3) next.push(x);
    const kat = (x) => esc(EN ? x.kat : KAT[x.kat] || x.kat);
    const head = `<div class="kicker" style="margin-top:14px">${tr("James Webb akkurat nå", "James Webb right now")}</div>`;
    if (!jw.data) return (box.innerHTML = jw.asked ? `${head}<p class="note">${tr("Henter planen …", "Fetching the schedule …")}</p>` : "");
    const body = cur ? `<div class="jw-now"><b>${esc(cur.mal)}</b><span>${cur.kat ? `${kat(cur)} · ` : ""}${esc(cur.inst)}</span>
        ${cur.ord ? `<small lang="en">${esc(cur.ord)}</small>` : ""}<small>${tr("Startet", "Started")} ${hm(at(cur))} UTC · ${left((at(cur) + cur.d * 1000 - now) / 1000)}</small></div>`
      : v.length && now > at(v[v.length - 1]) ? `<p class="note">${tr("Planen for de neste dagene er ikke publisert ennå.", "The schedule for the next days is not published yet.")}</p>`
      : `<p class="note">${tr("Mellom to mål: teleskopet snur seg, eller holder posisjonen.", "Between two targets: the telescope is turning, or keeping station.")}</p>`;
    box.innerHTML = `${head}${body}
      ${next.length ? `<div class="jw-next">${tr("Så", "Next")}: ${next.map((x) => `<span>${esc(x.mal)}${x.kat ? ` <small>(${kat(x).toLowerCase()})</small>` : ""} · ${hm(at(x))}</span>`).join("")}</div>` : ""}
      <p class="note">${tr("Fra STScIs ukeplan. Webb står 1,5 millioner km fra jorda, i L2.", "From STScI's weekly schedule. Webb is 1.5 million km from Earth, at L2.")}</p>`;
  }
  setInterval(() => state.mode === "sonder" && !state.sel && renderJwst(), 30000);

  // ---------- side panels for the modes ----------
  function side() {
    if (state.sel) return;
    const jd = K.jdOf(simNow());
    if (state.mode === "planeter") {
      panel.hidden = false;
      const dw = dwarfs.map((i) => [i, Math.hypot(...smallAt(i, jd))]);
      panel.innerHTML = `<div class="kicker">${tr("Planetene", "The planets")}</div><h2>${tr("Åtte planeter og fem dvergplaneter", "Eight planets and five dwarf planets")}</h2>
        <p class="muted">${tr("Avstandene er ekte. Planetene er tegnet som lysende punkter, for i riktig størrelse ville de vært usynlige herfra.", "The distances are real. The planets are drawn as glowing points, because at true size they would be invisible from here.")}</p>
        <ul class="list">${planets.map((p, k) => `<li><button type="button" data-pick="planet:${k}"><span>${esc(pName(p.navn))}</span><small>${nf2.format(Math.hypot(...planetAt(k, jd)))} ${FROM_SUN_NOW}</small></button></li>`).join("")}</ul>
        <div class="kicker" style="margin-top:16px">${tr("Dvergplaneter", "Dwarf planets")}</div>
        <ul class="list">${dw.map(([i, r]) => `<li><button type="button" data-pick="small:${i}"><span>${esc(D.navn[i].replace(/^\d+ /, ""))}</span><small>${nf1.format(r)} ${FROM_SUN_NOW}</small></button></li>`).join("")}</ul>`;
    } else if (state.mode === "sonder") {
      panel.hidden = false;
      const order = craft.map((c, k) => k).sort((a, b) => craft[a].t0 - craft[b].t0);
      panel.innerHTML = `<div class="kicker">${tr("Romsondene", "The spacecraft")}</div><h2>${tr("16 romsonder og banene de faktisk fløy", "16 spacecraft and the paths they actually flew")}</h2>
        <p class="muted">${tr("Sterk linje er banen så langt, svak er resten: JPLs prognose eller banen før datoen du ser på. Dra i tidslinjen for å se dem skytes opp.", "The bright line is the path so far, the faint one the rest: JPL&#39;s forecast, or the path before the date you are looking at. Drag the timeline to watch them launch.")}</p>
        <div id="dsn-box"></div><div id="jwst-box"></div>
        <div class="kicker" style="margin-top:14px">${tr("Alle sondene", "All the spacecraft")}</div>
        <ul class="list">${order.map((k) => {
          const c = craft[k], p = craftAt(k, jd);
          const where = p ? `${nf1.format(Math.hypot(...p))} ${tr("AU fra sola", "AU from the Sun")}` : jd < K.J2000 + c.t0 ? tr("ikke skutt opp ennå", "not launched yet") : `${tr("JPL-banen slutter", "JPL orbit ends")} ${new Date(K.msOf(K.J2000 + c.t1)).getUTCFullYear()}`;
          return `<li><button type="button" data-pick="craft:${k}"><span>${esc(cName(c))}</span><small>${new Date(K.msOf(K.J2000 + c.t0)).getUTCFullYear()} · ${where}</small></button></li>`;
        }).join("")}</ul>${St.listHtml()}`;
      renderDsn();
      renderJwst();
    } else if (state.mode === "naer") {
      panel.hidden = false;
      const tab = state.nearTab || "risiko";
      const row = ({ k, p: pj }) => {
        const o = near.objekter[k], r = o.risiko, a = pj != null ? o.pass[pj] : null;
        const sub = tab === "risiko" ? `1 ${tr("av", "in")} ${nf.format(Math.round(1 / r.ip))} · ${esc(r.aar)}` : `${esc(a.cd.slice(0, 11))} · ${nf1.format(a.d / LD_AU)} × ${tr("månens avstand", "the Moon&#39;s distance")}`;
        return `<li><button type="button" data-pick="near:${k}"><span>${esc(o.navn)}</span><small>${sub}</small></button></li>`;
      };
      const intro = EN ? { risiko: "NASA's list of known objects that cannot be ruled out to hit Earth over the next hundred years. The chances are small, and most drop off the list with more observations.",
        naermest: "The closest approaches over the next hundred years, by objects of about 50 metres or more.",
        neste: "The next approaches within 19 times the Moon's distance, whatever the size. Many are only a few metres and were found recently." }[tab] : { risiko: "NASAs liste over kjente objekter som ikke kan utelukkes å treffe jorda de neste hundre årene. Sjansene er små, og de fleste forsvinner fra lista med flere observasjoner.",
        naermest: "De nærmeste passeringene de neste hundre årene, av objekter på omtrent 50 meter eller mer.",
        neste: "De neste passeringene innenfor 19 ganger månens avstand, uansett størrelse. Mange er bare noen meter og ble funnet nylig." }[tab];
      panel.innerHTML = `<div class="kicker">${tr("Nær jorda", "Near Earth")} · NASA JPL</div><h2>${tr("Asteroider og kometer som kommer nær", "Asteroids and comets that come close")}</h2>
        <div class="seg tabs" role="tablist">${NEAR_LISTS.map(([key, name]) => `<button type="button" data-tab="${key}" aria-pressed="${key === tab}">${name}</button>`).join("")}</div>
        <p class="muted">${intro}</p>
        <ul class="list">${near.lister[tab].map(row).join("")}</ul>
        <p class="note">${tr("Oppdatert", "Updated")} ${dateNo(Date.parse(near.hentet))}. ${tr("Klikk for å fly dit og følge den.", "Click to fly there and follow it.")}</p>
        <button type="button" class="event" data-act="impact"><span class="ev-head"><i style="background:#fb7185"></i>${tr("Hva om en traff?", "What if one hit?")}</span><span class="ev-text">${tr("Regn ut et nedslag: energien, om den sprekker i lufta eller lager krater, og hvor langt skadene når, tegnet rundt Oslo.", "Work out an impact: the energy, whether it bursts in the air or makes a crater, and how far the damage reaches, drawn round Oslo.")}</span></button>`;
    } else {
      panel.hidden = true;
    }
  }
  setInterval(() => (state.mode !== "smaa" && !state.sel ? side() : null), 2000);
  panel.addEventListener("click", (e) => {
    const story = e.target.closest("[data-story]");
    if (story) return St.start(story.dataset.story);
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
  // The row of moons at the bottom works like the list in the panel.
  moonBarEl.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      return select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) actions[act.dataset.act]?.(act);
  });
  for (const el of [panel, moonBarEl]) {
    el.addEventListener("pointerover", (e) => {
      const b = e.target.closest('[data-act="spot"][aria-pressed]');
      spotHover = b ? Number(b.dataset.j) : -1;
    });
    el.addEventListener("pointerleave", () => (spotHover = -1));
  }
  const actions = {
    spot: (b) => spot(Number(b.dataset.j)),
    moonfly: (b) => select({ kind: "moon", k: Number(b.dataset.j) }, true),
    // «Hva om?»: the impact window, for the locked object or a free one.
    impact: () => {
      const o = state.sel?.kind === "near" ? near.objekter[state.sel.k] : null;
      if (!o) return openImpact();
      const d = o.d ? o.d * 1000 : o.d_omr ? ((o.d_omr[0] + o.d_omr[1]) / 2) * 1000 : null;
      openImpact({ name: o.navn, d, vinf: o.risiko?.v || o.pass[0]?.v,
        odds: o.risiko ? tr(`NASAs sjanse for treff: 1 av ${nf.format(Math.round(1 / o.risiko.ip))} (${esc(o.risiko.aar)}). Dette viser hva som ville skjedd, ikke at det skjer.`, `NASA's chance of impact: 1 in ${nf.format(Math.round(1 / o.risiko.ip))} (${esc(o.risiko.aar)}). This shows what would happen, not that it will.`) : tr("Den er ikke på NASAs risikoliste. Dette viser hva som ville skjedd, ikke at det skjer.", "It is not on NASA's risk list. This shows what would happen, not that it will.") });
    },
    // Jump to three days before a close approach and play it at a day per second.
    passage: (b) => {
      const a = near.objekter[state.sel.k].pass[Number(b.dataset.j)];
      setTime(K.msOf(a.jd - 3));
      setWarp(86400);
      toggleFollow(true);
    },
    follow: () => toggleFollow(),
    site: (b) => openSite(Number(b.dataset.j)),
    sitefly: () => state.site >= 0 && flySite(state.site),
    release: () => select(null),
    flyhere: () => {
      const p = posOf(state.sel, K.jdOf(simNow()));
      if (p) {
        scene.flyTo(p, viewDistance(state.sel, p), undefined, viewDirection(state.sel, p));
        toggleFollow(true);
        slowForGlobe(state.sel);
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
    const sj = siteAt(e.clientX - r.left, e.clientY - r.top);
    if (sj >= 0) return openSite(sj);
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 9);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sj = siteAt(hoverXY.x - r.left, hoverXY.y - r.top);
    if (sj >= 0) {
      const l = LANDINGS[sj];
      canvas.style.cursor = "pointer";
      tip.hidden = false;
      tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
      tip.innerHTML = `<b>${esc(l.name)}</b><span>${yearOfSite(l)} · ${esc(l.place[EN ? 1 : 0])}</span>`;
      return;
    }
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 7);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    const what = sel.kind === "sun" ? tr("Stjerne", "Star") : sel.kind === "planet" ? "Planet" : sel.kind === "moon" ? `${tr("Måne rundt", "Moon around")} ${pName(moons[sel.k].forelder)}`
      : sel.kind === "near" ? (near.objekter[sel.k].risiko ? `${tr("På NASAs risikoliste · 1 av", "On NASA's risk list · 1 in")} ${nf.format(Math.round(1 / near.objekter[sel.k].risiko.ip))}` : tr("Kommer nær jorda", "Comes close to Earth")) : sel.kind === "craft" ? `${tr("Romsonde, skutt opp", "Spacecraft, launched")} ${new Date(K.msOf(K.J2000 + craft[sel.k].t0)).getUTCFullYear()}` : `${D.dverg[sel.k] ? tr("Dvergplanet", "Dwarf planet") : GROUPS[D.gruppe[sel.k]]} · ${nf2.format(D.a[sel.k])} AU${D.d[sel.k] != null ? ` · ${nf1.format(D.d[sel.k])} km` : ""}`;
    tip.innerHTML = `<b>${esc(nameOf(sel))}</b><span>${esc(what)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const everything = [{ kind: "sun" }, ...planets.map((p, k) => ({ kind: "planet", k })), ...moons.map((m, k) => ({ kind: "moon", k })),
    ...craft.map((c, k) => ({ kind: "craft", k })), ...near.objekter.map((o, k) => ({ kind: "near", k }))];
  const bigLabels = everything.map((s) => `${nameOf(s)} ${s.kind === "craft" ? craft[s.k].nb || "" : ""} ${s.kind === "planet" || s.kind === "moon" ? (s.kind === "planet" ? planets : moons)[s.k].navn : ""}`.toLowerCase());
  const smallLabels = D.navn.map((s) => s.toLowerCase());
  const number = D.nr.map((d) => (/^\d+[PI]?(-[A-Z]+)?$/.test(d) ? parseInt(d, 10) : Infinity));
  let hits = [], cursor = 0;
  const describe = (s) => s.kind === "sun" ? tr("Stjerne", "Star") : s.kind === "planet" ? "Planet" : s.kind === "moon" ? `${tr("Måne rundt", "Moon around")} ${pName(moons[s.k].forelder)}`
    : s.kind === "near" ? tr("Nær jorda", "Near Earth") : s.kind === "craft" ? `${tr("Romsonde", "Spacecraft")} · ${craft[s.k].cospar}` : `${D.dverg[s.k] ? tr("Dvergplanet", "Dwarf planet") : GROUPS[D.gruppe[s.k]]} · ${nf2.format(D.a[s.k])} AU`;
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
      : tr(`<li class="muted empty">Ingen treff blant de ${nf.format(n)} småplanetene, planetene og sondene.</li>`, `<li class="muted empty">No match among the ${nf.format(n)} minor planets, the planets and the spacecraft.</li>`);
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
    } else if (["1", "2", "3", "4", "5"].includes(e.key)) {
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
  $("#data-date").textContent = new Date(meta.hentet).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });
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
  // The ring round the moon picked in the list, or an arrow at the edge pointing to it.
  const spotEl = $("#spot"), spotRing = $("#spot i"), spotArrow = $("#spot s"), spotName = $("#spot b");
  let spotR = 0;
  function freeBox() {
    const m = 34, side = $("#side"), ana = $("#analysis");
    const sr = !side.hidden && side.getBoundingClientRect(), ar = !document.body.classList.contains("no-analysis") && ana.getBoundingClientRect();
    const box = { l: (sr && sr.width ? sr.right : 0) + m, r: (ar && ar.width ? ar.left : scene.width) - m, t: 110 + m, b: (moonBarEl.hidden ? scene.height - 60 : moonBarEl.getBoundingClientRect().top) - m };
    return box.r - box.l < 120 ? { l: m, r: scene.width - m, t: m, b: scene.height - m } : box;
  }
  function drawSpot(j, jd) {
    const on = j >= 0 && j < NM;
    spotEl.hidden = !on;
    if (!on) return;
    // The free part of the screen, between the side panels, measured now and then.
    if (!spotBox || tick % 30 === 0) spotBox = freeBox();
    const at = scene.markOnScreen(moonAt(j, jd, [0, 0, 0]), spotBox);
    const r = Math.round(Math.max(12, Math.min(240, scene.bodyPixels(MOON_B + j) + 8)));
    if (spotName.textContent !== pName(moons[j].navn)) spotName.textContent = pName(moons[j].navn);
    spotEl.classList.toggle("out", !at.inside);
    spotEl.style.transform = `translate(${at.x}px, ${at.y}px)`;
    if (at.inside) {
      if (r !== spotR) {
        spotR = r;
        Object.assign(spotRing.style, { width: `${2 * r}px`, height: `${2 * r}px`, left: `${-r}px`, top: `${-r}px` });
      }
      spotName.style.transform = `translate(${r + 7}px, -50%)`;
    } else {
      spotArrow.style.transform = `rotate(${at.angle}rad)`;
      spotName.style.transform = `translate(${-Math.cos(at.angle) * 30}px, ${-Math.sin(at.angle) * 30}px) translate(-50%, -50%)`;
    }
  }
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
      if (scene.bodyPixels(k) > 1) planetAxes(k, jd);
      // The glowing marker gives way to the globe once the globe is a few pixels across.
      const px = scene.bodyPixels(k);
      scene.markerSize.array[k] = mSizes[k] * Math.max(0, Math.min(1, 1 - (px - 2) / 6));
    });
    // Moons: globe, marker and orbit, once their planet is close enough to tell them apart.
    const sj = spotHover >= 0 ? spotHover : state.spot;
    if (sj !== spotShown) {
      if (spotShown >= 0) scene.styleLocalLine(spotShown, false);
      if (sj >= 0) scene.styleLocalLine(sj, true);
      spotShown = sj;
    }
    for (let j = 0; j < NM; j++) {
      const pk = parentK[j];
      if (pk >= 0) planetAt(pk, jd, tmp); else smallAt(plutoK, jd, tmp);
      const orbitPx = scene.pixels(tmp, moons[j].a[0] / AU_KM);
      moonShown[j] = orbitPx > 14 ? 1 : 0;
      const lit = moonShown[j] || j === sj;
      if (lit && Math.abs(jd - moonPathAt[j]) > moonPeriod[j] / 6) moonPath(j, jd);
      scene.placeLocalLine(j, tmp, lit);
      moonAt(j, jd, tmp);
      scene.setBody(MOON_B + j, tmp);
      scene.setMarker(MOON0 + j, tmp);
      const px = scene.bodyPixels(MOON_B + j);
      if (px > 1) moonAxes(j, jd, MOON_B + j);
      // Pluto turns the same side to Charon as Charon to Pluto.
      if (moons[j].forelder === "Pluto" && scene.bodyPixels(PLUTO_B) > 1) moonAxes(j, jd, PLUTO_B, -1);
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
    drawSpot(sj, jd);
    drawLabels(jd);
    drawSites();
    dsnFrame(jd);
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      clockEl.textContent = new Date(ms).toISOString().slice(0, 10);
      if (!dragging) year.value = yearOf(ms).toFixed(2);
      yearLabel.textContent = dateNo(ms, { day: "numeric", month: "short", year: "numeric" });
      const live = clock.warp === 1 && Math.abs(ms - Date.now()) < 5000;
      statusEl.textContent = clock.warp === 0 ? "PAUSE" : live ? "LIVE" : clock.warp === 1 ? tr("SANNTID", "REAL TIME") : tr("SIMULERT", "SIMULATED");
      statusEl.dataset.state = clock.warp === 0 ? "pause" : live ? "live" : "sim";
    }
    requestAnimationFrame(frame);
  }
  setWarp(clock.warp);
  requestAnimationFrame(frame);

  // Links: #modus=planeter|sonder, #velg=Jupiter | -31 (spacecraft) | 20000001 (SPK-ID).
  if (["planeter", "sonder", "naer"].includes(params.get("modus"))) setMode(params.get("modus"), !params.get("velg"));
  else if (!STILL) scene.flyTo([0, 0, 0], MODE_VIEW.smaa, arrived ? 3800 : 2400);
  W.warpReady();
  T.setupTour(2, {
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
  // The stories of the spacecraft: the clock jumps, the camera locks on and the time runs.
  St.setup({
    show(id, ms, dist, warp) {
      const sel = fromKey(String(id));
      if (!sel) return;
      // JPL's trajectory starts some hours after launch: begin half a day into it.
      const c = craft[sel.k];
      setTime(Math.min(K.msOf(K.J2000 + c.t1), Math.max(ms ?? Date.now(), K.msOf(K.J2000 + c.t0 + 0.5))));
      setWarp(warp || 1);
      goTo(sel);
      const p = posOf(sel, K.jdOf(simNow()));
      if (p) scene.flyTo(p, dist, 2200);
    },
    stop() {},
  });
  const want = fromKey(params.get("velg"));
  if (params.get("historie")) St.start(params.get("historie"), Math.max(0, (Number(params.get("kapittel")) || 1) - 1));
  else if (want) goTo(want);
  // #velg=Månen&landing=apollo-11: a landing site on the Moon.
  const landing = LANDINGS.findIndex((l) => l.id === params.get("landing"));
  if (landing >= 0 && moonK >= 0 && !params.get("historie")) openSite(landing);
  window.__sol = { scene, state, D, select, setMode, setWarp, setTime, K, craft, planets, openSite, LANDINGS, dsn };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

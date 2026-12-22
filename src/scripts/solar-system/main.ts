/* ORBIT, level 2: the solar system. Wires the data, the clock, the scene, the labels, the side
   panel and the charts. Same controls and look as level 1.

   Links: #mode=planets|spacecraft|near, #select=Jupiter | Moon | -31 (a spacecraft) |
   20000001 (SPK-ID) | near:99942, #select=Moon&landing=apollo-11, #story=voyager1&chapter=2.
   The old Norwegian keys (#modus=planeter, #velg=Jorda, #historie=…) still work. */

import {
  type Selection,
  buttons,
  element as $,
  elements as $$,
  escapeHtml as esc,
  facts,
  getJson,
  sameSelection as same,
  story,
  writeHash,
} from "../shared/explorer.ts";
import { EN, LOCALE, tr } from "../shared/language.ts";
import { setupCards } from "../shared/panels.ts";
import type { Group } from "../shared/linked-charts.ts";
import { PlayClock } from "../shared/play-clock.ts";
import { setupTour } from "../shared/tour.ts";
import { arrival, edges, setupNav, warpReady } from "../shared/warp.ts";
import { type Box, type Filter, type FilterValue, SolarCharts } from "./charts.ts";
import type {
  CometsFile,
  JwstFile,
  JwstVisit,
  Moon,
  NearEarth,
  Planet,
  SmallBodies,
  SolarMeta,
  Spacecraft,
} from "./data.ts";
import * as Dsn from "./dsn.ts";
import {
  BANDS,
  POLES,
  eclipticDirection,
  mapSource,
  pictureOf,
  planetAxes,
  unseen,
} from "./globes.ts";
import { openImpact } from "./impact-window.ts";
import * as K from "./kepler.ts";
import { LANDINGS, MARS_LANDINGS, SITES, type Landing, local, onMars } from "./landings.ts";
import { MarsNow } from "./mars.ts";
import { SpaceWeather, cmeDirection, cmeDistance, windPitch } from "./space-weather.ts";
import { lagrangePoints, massRatio, weighHtml, wireWeigh } from "./gravity.ts";
import { type Clock, clockHtml, dayOf, solarDay, wireClock } from "./seasons.ts";
import { type Loop, loops, retroHtml, sightLines, skyPath } from "./retrograde.ts";
import { hohmann, leadAngle, nextWindow, transferPath, tripHtml } from "./transfer.ts";
import { angularSize, standPose, viewNote } from "./stand.ts";
import { interiorHtml } from "./interior.ts";
import { cometAt, cometPath, cometsHtml } from "./comets.ts";
import { type Transit, shadowTransits, shadowsHtml } from "./shadows.ts";
import { EDGES, outerHtml, ring } from "./outer.ts";
import {
  type Meeting,
  type Parade,
  meetingId,
  meetings,
  meetingsHtml,
  parades,
  sightPairs,
} from "./meetings.ts";
import { soundsHtml } from "./sounds.ts";
import {
  type Flight,
  MU_SUN,
  endingWords,
  fly as flyStone,
  kms as toKms,
  stoneAt,
  throwHtml,
} from "./throw.ts";
import { setupFolds } from "./folds.ts";
import { groupOf, groupTabs } from "./groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { STEPS as FORM_STEPS, formationHtml } from "./formation.ts";
import {
  futureHtml,
  futureOut,
  radiusAU as sunRadiusAU,
  sliderYears,
  sunAt,
  waterZone,
} from "./future.ts";
import { orbitFrom, orbitPoints, whatifHtml, whatifOut } from "./whatif.ts";
import { ICE, rocheHtml, rocheLimit, wireRoche } from "./roche.ts";
import { AU_LIGHT_S, type Beam, lightHtml } from "./light.ts";
import { lawsHtml, onePeriod, periodOf, spokes } from "./laws.ts";
import { type SunTransit, transitHtml, transits } from "./transits.ts";
import { scopeInner, skyView, telescopeHtml } from "./telescope.ts";
import { orbitSpan, rulerHtml, rulerOut } from "./ruler.ts";
import { daysFor, dragHtml, shiftWords, turn } from "./drag.ts";
import { crowdedBy, myPlanetHtml, myPlanetOut, sliderAU, sliderMass } from "./myplanet.ts";
import { flyby, sliderRj, slingHtml, slingOut, slingSvg } from "./sling.ts";
import { NOTES, crossed, musicHtml, strike } from "./music.ts";
import { shrinkHtml } from "./shrink.ts";
import { beltHead, companionHtml, inEarthFrame, records, recordsHtml, spinHtml } from "./belt.ts";
import { type Opposition, oppositionHtml, oppositions } from "./opposition.ts";
import { PLAY, findsHtml, known as knownIn } from "./discoveries.ts";
import {
  type Model,
  aroundEarth,
  circleMiss,
  emptyFocus,
  modelsHtml,
  orbitLine,
} from "./models.ts";
import { MASS_RATIO, baryPath, sunOffset, wobbleHtml, wobbleNow, wobbleSvg } from "./wobble.ts";
import {
  apophisNote,
  calendarHtml,
  diveHtml,
  orbitersHtml,
  perihelia,
  whereHtml,
} from "./missions.ts";
import { Gallery } from "./gallery.ts";
import {
  VISITORS,
  showerNote,
  showersHtml,
  visitorAt,
  visitorPath,
  visitorsHtml,
} from "./visitors.ts";
import { type ScreenBox, SolScene, lin } from "./scene.ts";
import { STORIES, setupStories, startStory, storyList } from "./stories.ts";
import {
  COMETS,
  CRAFT_COLOR,
  GROUPS,
  GROUP_COLORS,
  GROUP_ONE,
  GROUP_SIZE,
  KNOWN_MOONS,
  NEAR_LISTS,
  type NearList,
  PLANET_COLORS,
  PLANET_SIZE,
  TORINO,
  bodyName,
  className,
  englishName,
  jwstCategory,
  moonColor,
  moonFact,
} from "./words.ts";

type Vector = K.Vector;
type Kind = "sun" | "planet" | "craft" | "moon" | "near" | "small";
type Sel = Selection<Kind>;
type Mode = "small" | "planets" | "spacecraft" | "near";

const STILL =
  navigator.webdriver ||
  /HeadlessChrome/.test(navigator.userAgent) ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });

const LOCKED = tr("Mål låst", "Target locked");
const AU_KM = 149597870.7;
const AU_M = 1.495978707e11;
const LIGHT_S_PER_AU = 499.004784;
/** The Moon's mean distance, in AU. */
const LD_AU = 384400 / AU_KM;
const SUN_R = 6.957e8 / AU_M;
const PLUTO_R = 1188.3e3 / AU_M;
/** «Jupiters trojanere» in GROUPS. */
const TROJAN_GROUP = 2;
const DEG = Math.PI / 180;
// The data is valid from the first satellite to 2050 (the planet table ends there).
const T_MIN = K.msOf(2436115.5);
const T_MAX = K.msOf(2469807.5);
const WARPS = [0, 1, 1800, 86400, 864000, 8640000];
/** Up close a globe turns at this pace or slower: the Earth once in 48 seconds. */
const GLOBE_WARP = 1800;
const MODES: readonly Mode[] = ["small", "planets", "spacecraft", "near"];
const MODE_VIEW: Record<Mode, number> = { small: 7.5, planets: 62, spacecraft: 230, near: 3.2 };
/** The old Norwegian names of the modes, in links. */
const OLD_MODES: Record<string, Mode> = {
  smaa: "small",
  planeter: "planets",
  sonder: "spacecraft",
  naer: "near",
};
const FROM_SUN_NOW = tr("AU fra sola nå", "AU from the Sun now");
const NOT_FOUND = tr("Fant ingen artikkel.", "No article found.");
const NO_ARTICLE = tr("Ingen artikkel om denne.", "No article about this one.");
const NO_NAME = tr(
  "Den har ikke noe navn ennå, bare en betegnelse, og ingen artikkel.",
  "It has no name yet, only a designation, and no article.",
);
const FROM_ENGLISH = "fra engelsk Wikipedia";
/** Any article will do: these titles are exact. */
const ANY = /(?:)/;

const dateNo = (
  ms: number,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
) => new Date(ms).toLocaleDateString(LOCALE, { ...options, timeZone: "UTC" });
const isoDate = (s?: string) => (s ? dateNo(Date.parse(`${s}T00:00:00Z`)) : "–");
const years = (y: number) =>
  y < 2
    ? `${nf.format(Math.round(y * 365.25))} ${tr("dager", "days")}`
    : `${nf1.format(y)} ${tr("år", "years")}`;
const signal = (s: number) =>
  s < 120
    ? `${nf.format(Math.round(s))} s`
    : s < 7200
      ? `${nf1.format(s / 60)} min`
      : `${nf1.format(s / 3600)} ${tr("t", "h")}`;
const craftName = (c: Spacecraft) => (EN ? c.name : c.nameNo || c.name);
const yearOfSite = (l: Landing) => l.date.slice(0, 4);
const hm = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const timeLeft = (sec: number) =>
  sec >= 3600
    ? tr(`${nf1.format(sec / 3600)} timer igjen`, `${nf1.format(sec / 3600)} hours left`)
    : tr(
        `${Math.max(1, Math.round(sec / 60))} min igjen`,
        `${Math.max(1, Math.round(sec / 60))} min left`,
      );
const hypot = (v: readonly number[]) => Math.hypot(v[0], v[1], v[2]);
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const liveBox = (cells: readonly string[]) =>
  `<div class="live" id="live">${cells.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;
const kicker = (t: string) => `<div class="kicker" style="margin-top:14px">${t}</div>`;
const parsePick = (value: string): Sel => {
  const [kind, k] = value.split(":");
  return { kind: kind as Kind, k: Number(k) };
};

const titles = (no?: string, en?: string | null): ["no" | "en", string | undefined, string?][] => [
  ["no", no],
  ["en", en ?? undefined, FROM_ENGLISH],
];
const flow = (ls: readonly Dsn.Link[]) => {
  const up = ls.some((l) => l.up);
  const down = ls.some((l) => l.down);
  const rate = Math.max(...ls.map((l) => l.rate));
  return [down ? `${tr("ned", "down")} ${Dsn.rateText(rate, EN)}` : "", up ? tr("opp", "up") : ""]
    .filter(Boolean)
    .join(" · ");
};
const dishes = (ls: readonly Dsn.Link[]) =>
  [...new Set(ls.map((l) => `${l.siteName} ${l.size} m`))].join(", ");
const fade = (px: number) => Math.max(0, Math.min(1, 1 - (px - 2) / 6));
function sitesList(mars = false) {
  const crew = LANDINGS.filter((l) => l.kind === "crew").length;
  const n = mars ? MARS_LANDINGS.length : LANDINGS.length;
  const intro = mars
    ? tr(
        `${n} landinger som har virket, fra Mars 3 i 1971 til Zhurong i 2021. Curiosity og Perseverance kjører fortsatt. Trykk på et sted i lista eller på ringene på kloden.`,
        `${n} landings that worked, from Mars 3 in 1971 to Zhurong in 2021. Curiosity and Perseverance are still driving. Tap a site in the list or a ring on the globe.`,
      )
    : tr(
        `${n} landinger som har virket. ${crew} hadde mennesker om bord: tolv astronauter gikk på Månen fra 1969 til 1972. Trykk på et sted i lista eller på ringene på kloden.`,
        `${n} landings that worked. ${crew} carried people: twelve astronauts walked on the Moon from 1969 to 1972. Tap a site in the list or a ring on the globe.`,
      );
  const items = SITES.map((l, j) => [l, j] as const).filter(([, j]) => onMars(j) === mars);
  return `${kicker(mars ? tr("Landingsstedene på Mars", "The landing sites on Mars") : tr("Landingsstedene", "The landing sites"))}
    <p class="muted small">${intro}</p>
    <div id="site"></div>
    <ul class="list sites">${items.map(([l, j]) => `<li><button type="button" data-act="site" data-j="${j}" aria-pressed="false"><span><i class="dot ${l.kind}"></i>${esc(l.name)}</span><small>${yearOfSite(l)} · ${esc(l.who[EN ? 1 : 0].split(" · ")[0])}</small></button></li>`).join("")}</ul>`;
}
const startOf = (x: JwstVisit) => Date.parse(x.start);
const category = (x: JwstVisit) => esc(jwstCategory(x.category));

/** Days shown on either side of a backward spell. */
const loopPad = (loop: Loop) => Math.round((loop.end - loop.start) * 1.1);

/** Where the pictures of a world go in its panel (gallery.ts fills it). */
const galleryBox = (world: string) => `<div id="gallery" data-world="${esc(world)}"></div>`;

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, planets, D, craft, moons, near] = await Promise.all([
    getJson<SolarMeta>("solar-system/meta"),
    getJson<Planet[]>("solar-system/planets"),
    getJson<SmallBodies>("solar-system/small-bodies"),
    getJson<Spacecraft[]>("solar-system/spacecraft"),
    getJson<Moon[]>("solar-system/moons"),
    getJson<NearEarth>("solar-system/near-earth"),
  ]);
  const NM = moons.length;
  const NO = near.objects.length;
  const NP = planets.length;
  const NC = craft.length;
  const n = D.name.length;
  const groupNames = GROUPS.map((g) => tr(...g));
  // Read the link before anything rewrites the address.
  const params = new URLSearchParams(location.hash.slice(1));

  // ---------- scene ----------
  const scene = new SolScene($("#gl"), { still: STILL });
  const elements = new Float32Array(n * 6);
  for (let i = 0; i < n; i++)
    elements.set([D.a[i], D.e[i], D.i[i], D.om[i], D.w[i], D.ma[i]], i * 6);
  const colors = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  scene.setSmallBodies(n, elements, Float32Array.from(D.epoch), colors, sizes);
  scene.setCometFlags(Float32Array.from(D.group, (g) => (g === COMETS ? 1 : 0)));
  scene.enableFlare();

  // Markers: the planets, then the spacecraft. Then one slot for the selected small body: the
  // graphics card computes the small bodies in single precision, which up close is off by a
  // fraction of the view; the selected one is drawn from JavaScript instead, exactly where the
  // reticle is, and its own point is hidden. Then the moons (shown only when their planet is
  // close), then the objects near Earth.
  const SEL_SLOT = NP + NC;
  const MOON0 = SEL_SLOT + 1;
  const NEAR0 = MOON0 + NM;
  const markerColors = new Float32Array((NEAR0 + NO) * 3);
  const markerSizes = new Float32Array(NEAR0 + NO);
  planets.forEach((p, k) => {
    markerColors.set(lin(PLANET_COLORS[p.name]), k * 3);
    markerSizes[k] = PLANET_SIZE[p.name];
  });
  craft.forEach((_, k) => markerColors.set(lin(CRAFT_COLOR), (NP + k) * 3));
  moons.forEach((m, j) => markerColors.set(lin(moonColor(m.name)), (MOON0 + j) * 3));
  // Each object near Earth in the colour of the first list it is on.
  const nearList = Array.from({ length: NO }, () => -1);
  NEAR_LISTS.forEach(([key], li) => {
    for (const { index } of near.lists[key]) if (nearList[index] < 0) nearList[index] = li;
  });
  for (let k = 0; k < NO; k++)
    markerColors.set(lin(NEAR_LISTS[Math.max(0, nearList[k])][2]), (NEAR0 + k) * 3);
  scene.setMarkers(markerColors, markerSizes);

  // True-size globes: the planets, the Sun, the moons, then Pluto (a small body in the data, but
  // a globe like the others up close). Saturn's rings lie in its equator.
  const radiusAU = planets.map((p) => (p.radius ?? 6e6) / AU_M);
  const moonRadius = (m: Moon) => ((m.radius ?? 100) * 1000) / AU_M;
  scene.setBodies([
    ...planets.map((p, k) => ({
      r: radiusAU[k],
      color: PLANET_COLORS[p.name],
      pole: eclipticDirection(...POLES[p.name]),
      bands: BANDS[p.name] ?? 0,
      ...pictureOf(p.name),
      ...(p.name === "Saturn"
        ? { ring: [74500e3 / AU_M, 140220e3 / AU_M] as [number, number] }
        : {}),
    })),
    { r: SUN_R, sun: true },
    ...moons.map((m) => ({ r: moonRadius(m), color: moonColor(m.name), ...pictureOf(m.name) })),
    { r: PLUTO_R, color: "#d6b89a", ...pictureOf("Pluto") },
  ]);
  scene.setBody(NP, [0, 0, 0]);
  const MOON_B = NP + 1;
  const PLUTO_B = MOON_B + NM;
  const plutoK = D.name.indexOf("134340 Pluto");
  const earthK = planets.findIndex((p) => p.name === "Earth");
  const marsK = planets.findIndex((p) => p.name === "Mars");
  const moonK = moons.findIndex((m) => m.code === 301);
  const MOON_G = moonK >= 0 ? MOON_B + moonK : -1;
  const parentK = moons.map((m) => planets.findIndex((p) => p.name === m.parent));
  // Eclipses on the globes: each planet (and Pluto) can be shaded by its four biggest moons, and
  // each moon by its planet.
  {
    const bodyOfParent = (j: number) => (parentK[j] >= 0 ? parentK[j] : PLUTO_B);
    const byParent = new Map<number, number[]>();
    moons.forEach((m, j) => {
      const pb = bodyOfParent(j);
      byParent.set(pb, [...(byParent.get(pb) ?? []), j]);
      scene.setCasters(MOON_B + j, [pb]);
    });
    for (const [pb, js] of byParent)
      scene.setCasters(
        pb,
        js.sort((a, b) => (moons[b].radius ?? 0) - (moons[a].radius ?? 0)).map((j) => MOON_B + j),
      );
  }
  const isPluto = (sel: Sel | null) => sel?.kind === "small" && sel.k === plutoK;
  const bodyR = (sel: Sel | null): number => {
    if (sel?.kind === "planet") return radiusAU[sel.k];
    if (sel?.kind === "sun") return SUN_R;
    if (sel?.kind === "moon") return moonRadius(moons[sel.k]);
    return isPluto(sel) ? PLUTO_R : 0;
  };
  const bodyOf = (sel: Sel | null): number => {
    if (sel?.kind === "planet") return sel.k;
    if (sel?.kind === "sun") return NP;
    if (sel?.kind === "moon") return MOON_B + sel.k;
    return isPluto(sel) ? PLUTO_B : -1;
  };
  scene.setLocalLines(NM, 0x8aa4c0);
  scene.setTrajectories(craft, CRAFT_COLOR);

  // Planet orbits, from today's elements (they change by a fraction of a degree per century).
  const jdToday = K.jdOf(Date.now());
  scene.setOrbits(
    planets.map((p) => {
      const e = K.planetElements(p.elements, jdToday);
      const pts = new Float32Array(360 * 3);
      const q: Vector = [0, 0, 0];
      for (let k = 0; k < 360; k++) pts.set(K.position(e.a, e.e, e.i, e.node, e.peri, k, q), k * 3);
      return pts;
    }),
    0x3b6b9a,
  );

  // ---------- clock ----------
  // Milliseconds of simulated time; the warp is seconds a second.
  const clock = new PlayClock({
    min: T_MIN,
    max: T_MAX,
    now: Date.now(),
    speed: STILL ? 0 : 86400 * 1000,
    speedBefore: 86400 * 1000,
  });
  const simNow = () => clock.value();
  const warp = () => clock.speed / 1000;
  const setTime = (ms: number) => clock.set(ms);
  function setWarp(w: number) {
    clock.setSpeed(w * 1000);
    $$("#warp button[data-w]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)),
    );
  }
  const backToNow = () => {
    setTime(Date.now());
    setWarp(warp());
  };

  // ---------- positions ----------
  const tmp: Vector = [0, 0, 0];
  // The planet table gives the Earth-Moon barycentre; the Earth itself is 1/82.3 of the way to
  // the Moon from it, on the other side.
  const geo: Vector = [0, 0, 0];
  function planetAt(k: number, jd: number, out: Vector = [0, 0, 0]): Vector {
    K.planetPosition(planets[k].elements, jd, out);
    if (k === earthK) {
      K.lunarPosition(jd, geo);
      for (let c = 0; c < 3; c++) out[c] -= geo[c] / 82.30057;
    }
    return out;
  }
  const craftAt = (k: number, jd: number, out: Vector = [0, 0, 0]) =>
    K.craftPosition(craft[k], jd, out);
  const smallAt = (i: number, jd: number, out: Vector = [0, 0, 0]) =>
    K.smallBodyPosition(D.a[i], D.e[i], D.i[i], D.om[i], D.w[i], D.ma[i], D.epoch[i], jd, out);
  /** The planet (or Pluto) a moon goes round. */
  const parentAt = (j: number, jd: number, out: Vector = [0, 0, 0]) =>
    parentK[j] >= 0 ? planetAt(parentK[j], jd, out) : smallAt(plutoK, jd, out);
  const rel: Vector = [0, 0, 0];
  function moonAt(j: number, jd: number, out: Vector = [0, 0, 0]): Vector {
    parentAt(j, jd, out);
    K.moonPosition(moons[j], jd, rel);
    for (let c = 0; c < 3; c++) out[c] += rel[c];
    return out;
  }
  /* A moon that always turns the same side to its planet (all of these do): longitude 0 faces
     the planet and the pole is the orbit's. North is the pole on the north side of the
     ecliptic, except at Pluto, whose maps count north by the way it spins. */
  const ra0: Vector = [0, 0, 0];
  const ra1: Vector = [0, 0, 0];
  function moonAxes(j: number, jd: number, body: number, toward = 1) {
    K.moonPosition(moons[j], jd - 0.01, ra0);
    K.moonPosition(moons[j], jd + 0.01, ra1);
    const r = [0, 1, 2].map((c) => (ra0[c] + ra1[c]) / 2);
    const v = [0, 1, 2].map((c) => ra1[c] - ra0[c]);
    let P = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]];
    if (P[2] < 0 && moons[j].parent !== "Pluto") P = P.map((c) => -c);
    scene.setBodyAxes(
      body,
      r.map((c) => -c * toward),
      P,
    );
  }
  const nearAt = (k: number, jd: number, out: Vector = [0, 0, 0]) => {
    const e = near.objects[k].elements;
    return K.smallBodyPosition(e[0], e[1], e[2], e[3], e[4], e[5], e[6], jd, out);
  };
  // A moon's path round its planet over one revolution, centred on jd (it changes slowly).
  const moonPeriod = moons.map((m) =>
    m.code === 301 ? 27.32166 : (360 * m.dt) / (m.l[1] - m.l[0]),
  );
  const moonPathAt = new Float64Array(NM).fill(-1e9);
  function moonPath(j: number, jd: number) {
    const P = moonPeriod[j];
    const pts = new Float32Array(97 * 3);
    const q: Vector = [0, 0, 0];
    for (let s = 0; s <= 96; s++)
      pts.set(K.moonPosition(moons[j], jd + (P * (s - 48)) / 96, q), s * 3);
    scene.setLocalLine(j, pts);
    moonPathAt[j] = jd;
  }
  function posOf(sel: Sel | null, jd: number, out: Vector = [0, 0, 0]): Vector | null {
    if (!sel) return null;
    switch (sel.kind) {
      case "sun":
        out.fill(0);
        return out;
      case "planet":
        return planetAt(sel.k, jd, out);
      case "craft":
        return craftAt(sel.k, jd, out);
      case "moon":
        return moonAt(sel.k, jd, out);
      case "near":
        return nearAt(sel.k, jd, out);
      default:
        return smallAt(sel.k, jd, out);
    }
  }
  // All small bodies on the CPU, for pointing and clicking: refreshed at most a few times a second.
  const cache = new Float32Array(n * 3);
  let cacheAt = -1;
  let cacheJd = 0;
  function smallCache(jd: number) {
    if (performance.now() - cacheAt < 250 && Math.abs(jd - cacheJd) < 2) return cache;
    for (let i = 0; i < n; i++) {
      if (!vis[i]) continue;
      cache.set(smallAt(i, jd, tmp), i * 3);
    }
    cacheAt = performance.now();
    cacheJd = jd;
    return cache;
  }

  // ---------- filters ----------
  const state = {
    mode: "small" as Mode,
    hidden: new Set<number>(),
    group: null as number | null,
    a: null as [number, number] | null,
    d: null as [number, number] | null,
    box: null as Box | null,
    selection: null as Sel | null,
    following: false,
    site: -1,
    spot: -1,
    nearTab: "risk" as NearList,
  };
  function pass(i: number, except: string | null) {
    const g = D.group[i];
    if (except !== "group" && state.hidden.has(g)) return false;
    if (except !== "group" && state.group !== null && g !== state.group) return false;
    if (except !== "a" && state.a && (D.a[i] < state.a[0] || D.a[i] >= state.a[1])) return false;
    const diameter = D.diameter[i];
    if (
      except !== "d" &&
      state.d &&
      !(diameter !== null && diameter >= state.d[0] && diameter < state.d[1])
    )
      return false;
    if (except !== "box" && state.box) {
      const b = state.box;
      if (D.a[i] < b.a[0] || D.a[i] > b.a[1] || D.i[i] < b.i[0] || D.i[i] > b.i[1]) return false;
    }
    return true;
  }
  const series: Group[] = groupNames.map((name, k) => ({ name, color: GROUP_COLORS[k] }));

  function paint() {
    for (let i = 0; i < n; i++) {
      colors.set(lin(GROUP_COLORS[D.group[i]]), i * 3);
      sizes[i] = D.dwarf[i] ? 7 : GROUP_SIZE[D.group[i]];
    }
    if (state.selection?.kind === "small") sizes[state.selection.k] = 0;
    scene.setSmallColors(colors);
    scene.setSmallSizes(sizes);
  }

  const vis = new Float32Array(n);
  let charts: SolarCharts | null = null;
  function apply() {
    let shown = 0;
    for (let i = 0; i < n; i++) {
      vis[i] = pass(i, null) ? 1 : 0;
      shown += vis[i];
    }
    cacheAt = -1;
    scene.setSmallVisible(vis);
    const totals: Record<Mode, string> = {
      small: tr(
        `<b>${nf.format(shown)}</b> av ${nf.format(n)} småplaneter`,
        `<b>${nf.format(shown)}</b> of ${nf.format(n)} minor planets`,
      ),
      planets: tr(
        `<b>8</b> planeter, <b>${NM}</b> måner og <b>5</b> dvergplaneter`,
        `<b>8</b> planets, <b>${NM}</b> moons and <b>5</b> dwarf planets`,
      ),
      near: tr(`<b>${NO}</b> objekter nær jorda`, `<b>${NO}</b> near-Earth objects`),
      spacecraft: tr(`<b>${NC}</b> romsonder`, `<b>${NC}</b> spacecraft`),
    };
    $("#shown").innerHTML = totals[state.mode];
    legend();
    chips();
    const measured = charts?.update(series, pass, state.group, kirkwood);
    if (measured !== undefined)
      $("#size-note").textContent = tr(
        `km, bare de ${nf.format(measured)} med målt diameter`,
        `km, only the ${nf.format(measured)} with a measured diameter`,
      );
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };

  function legend() {
    const box = $("#legend");
    if (state.mode === "small") {
      box.innerHTML = series
        .map(
          (s, k) =>
            `<button type="button" class="lg" data-group="${k}" aria-pressed="${!state.hidden.has(k)}"><i style="background:${s.color}"></i>${esc(s.name)}<span>${nf.format(meta.perGroup[k])}</span></button>`,
        )
        .join("");
    } else if (state.mode === "planets") {
      box.innerHTML = planets
        .map(
          (p, k) =>
            `<button type="button" class="lg" data-pick="planet:${k}"><i style="background:${PLANET_COLORS[p.name]}"></i>${esc(bodyName(p.name))}<span>${nf1.format(p.elements[0])} AU</span></button>`,
        )
        .join("");
    } else if (state.mode === "near") {
      box.innerHTML = NEAR_LISTS.map(
        ([key, name, color]) =>
          `<div class="lg"><i style="background:${color}"></i>${name}<span>${near.lists[key].length}</span></div>`,
      ).join("");
    } else {
      box.innerHTML = `<div class="lg"><i style="background:${CRAFT_COLOR}"></i>${tr("Fløyet bane", "Flown path")}<span>${tr("sterk", "bright")}</span></div><div class="lg"><i style="background:${CRAFT_COLOR};opacity:.35"></i>${tr("JPLs prognose", "JPL’s forecast")}<span>${tr("svak", "faint")}</span></div>`;
    }
  }
  $("#legend").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.group) {
      const k = Number(b.dataset.group);
      if (state.hidden.has(k)) state.hidden.delete(k);
      else state.hidden.add(k);
      apply();
    } else if (b.dataset.pick) select(parsePick(b.dataset.pick), true);
  });

  function chips() {
    const c: [Filter | "all", string][] = [];
    if (state.a)
      c.push([
        "a",
        `${tr("Avstand", "Distance")} ${nf2.format(state.a[0])}–${nf2.format(state.a[1])} AU`,
      ]);
    if (state.box)
      c.push([
        "box",
        `${nf2.format(state.box.a[0])}–${nf2.format(state.box.a[1])} AU, ${tr("helning", "inclination")} ${Math.round(state.box.i[0])}–${Math.round(state.box.i[1])}°`,
      ]);
    if (state.group !== null)
      c.push(["group", `${tr("Gruppe", "Group")}: ${groupNames[state.group]}`]);
    if (state.d) c.push(["d", `Diameter ${nf3.format(state.d[0])}–${nf3.format(state.d[1])} km`]);
    $("#chips").innerHTML =
      c
        .map(
          ([k, t]) =>
            `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`,
        )
        .join("") +
      (c.length > 1
        ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>`
        : "");
  }
  const CHART_FILTERS: readonly Filter[] = ["a", "box", "group", "d"];
  const clearFilter = (k: Filter) => {
    state[k] = null;
    if (k === "a") charts?.clearBrush("distance");
    else if (k === "d") charts?.clearBrush("size");
    else if (k === "box") charts?.clearBrush("scatter");
  };
  $("#chips").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-clear]");
    if (!b) return;
    for (const k of b.dataset.clear === "all" ? CHART_FILTERS : [b.dataset.clear as Filter])
      clearFilter(k);
    apply();
  });

  // ---------- modes ----------
  function setMode(mode: Mode, fly = true) {
    state.mode = mode;
    const hash = new URLSearchParams(location.hash.slice(1));
    if (mode === "small") hash.delete("mode");
    else hash.set("mode", mode);
    writeHash(hash);
    $$("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    scene.setSmallDim(mode === "small" ? 1 : mode === "near" ? 0.16 : 0.32);
    for (let k = 0; k < NO; k++) markerSizes[NEAR0 + k] = mode === "near" ? 6 : 0;
    craft.forEach((_, k) => scene.setTrajectoryStyle(k, { dim: mode === "spacecraft" ? 1 : 0 }));
    for (let k = 0; k < NC; k++) markerSizes[NP + k] = mode === "spacecraft" ? 7 : 4;
    scene.setMarkerSizes(markerSizes);
    if (fly && !state.selection) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button[data-mode]");
    if (!b) return;
    // A tab is a way back out: let go of the target, so the camera pulls back to the whole
    // view at once (Esc would take two presses).
    if (state.selection) select(null);
    setMode(b.dataset.mode as Mode);
  });

  // ---------- names and labels ----------
  const nameOf = (sel: Sel): string => {
    switch (sel.kind) {
      case "sun":
        return tr("Sola", "Sun");
      case "planet":
        return bodyName(planets[sel.k].name);
      case "craft":
        return craft[sel.k].name;
      case "moon":
        return bodyName(moons[sel.k].name);
      case "near":
        return near.objects[sel.k].name;
      default:
        return D.name[sel.k];
    }
  };
  // A moon shows (marker, label, orbit) when its orbit is big enough on screen to tell it apart.
  const moonShown = new Uint8Array(NM);
  // The moon picked in the panel's list (state.spot) or under the pointer there, and the one
  // drawn bright now.
  let spotHover = -1;
  let spotShown = -1;
  const dwarfs: number[] = [];
  for (let i = 0; i < n; i++) if (D.dwarf[i]) dwarfs.push(i);
  /* «Oppdaget i rekkefølge»: while it plays, findYear is the year shown, and only what was
     known then is drawn. */
  let findYear: number | null = null;
  let findStart = 0;
  let findShown = Number.NaN;
  const isKnown = (name: string) => findYear === null || knownIn(name, findYear);
  const selKnown = (sel: Sel): boolean =>
    sel.kind === "planet"
      ? isKnown(planets[sel.k].name)
      : sel.kind === "moon"
        ? isKnown(moons[sel.k].name)
        : sel.kind === "small"
          ? isKnown(D.name[sel.k].replace(/^\d+ /, ""))
          : true;
  const labelBox = $("#labels");
  interface Label {
    sel: Sel;
    cls: string;
    show: () => boolean;
    el: HTMLElement;
  }
  const labels: Label[] = [
    { sel: { kind: "sun", k: 0 } as Sel, cls: "sun", show: () => true },
    ...planets.map((_, k) => ({
      sel: { kind: "planet", k } as Sel,
      cls: "planet",
      show: () => true,
    })),
    ...dwarfs.map((i) => ({
      sel: { kind: "small", k: i } as Sel,
      cls: "dwarf",
      show: () => state.mode !== "spacecraft",
    })),
    ...craft.map((_, k) => ({
      sel: { kind: "craft", k } as Sel,
      cls: "craft",
      show: () => state.mode === "spacecraft",
    })),
    ...moons.map((_, j) => ({
      sel: { kind: "moon", k: j } as Sel,
      cls: "moon",
      show: () => moonShown[j] === 1 && spotShown !== j,
    })),
    ...near.lists.risk.slice(0, 8).map(({ index }) => ({
      sel: { kind: "near", k: index } as Sel,
      cls: "craft",
      show: () => state.mode === "near",
    })),
  ].map((l) => {
    const el = document.createElement("span");
    el.className = `label ${l.cls}`;
    el.textContent = nameOf(l.sel).replace(/^\d+ /, "");
    labelBox.appendChild(el);
    const show = l.show;
    return Object.assign(l, { el, show: () => show() && selKnown(l.sel) });
  });

  // ---------- the landing sites on the Moon and Mars ----------
  const siteVec = SITES.map((l) => local(l.lat, l.lon));
  const siteGlobe = (j: number) => (onMars(j) ? marsK : MOON_G);
  const sites = SITES.map((l, j) => {
    const el = document.createElement("span");
    el.className = `label site ${l.kind}`;
    el.innerHTML = `<i></i><b>${esc(l.name)}</b>`;
    el.hidden = true;
    labelBox.appendChild(el);
    return { el, j, x: 0, y: 0, on: false, w: l.name.length * 6.6 + 8 };
  });
  const siteP: Vector = [0, 0, 0];

  // ---------- the Lagrange points of the locked planet ----------
  let lagOn = false;
  const lagEls = ["L1", "L2", "L3", "L4", "L5"].map((name) => {
    const el = document.createElement("span");
    el.className = "label site lag";
    el.innerHTML = `<i></i><b>${name}</b>`;
    el.hidden = true;
    labelBox.appendChild(el);
    return el;
  });
  const lagV: Vector = [0, 0, 0];

  // ---------- the visitors from other stars ----------
  let visOn = false;
  const visEls = VISITORS.map((v) => {
    const el = document.createElement("span");
    el.className = "label site visitor";
    el.innerHTML = `<i></i><b>${esc(v.name)}</b>`;
    el.hidden = true;
    labelBox.appendChild(el);
    return el;
  });
  // The comets near the Sun now (comets.json, from the daily data job): one shown at a time,
  // with its path and a label that follows it.
  let cometsFile: CometsFile | null = null;
  let cometOn = -1;
  const cometEl = document.createElement("span");
  cometEl.className = "label site visitor";
  cometEl.hidden = true;
  labelBox.appendChild(cometEl);
  getJson<CometsFile>("comets")
    .then((f) => {
      cometsFile = f;
      if (!state.selection && state.mode === "planets") side();
    })
    .catch(() => {});
  function drawComet(jd: number) {
    const c = cometOn >= 0 ? cometsFile?.comets[cometOn] : undefined;
    const s = c ? scene.screen(cometAt(c, jd)) : null;
    cometEl.hidden =
      !s || s.x < -20 || s.y < -20 || s.x > scene.width + 20 || s.y > scene.height + 20;
    if (s && !cometEl.hidden) cometEl.style.transform = `translate(${s.x}px, ${s.y}px)`;
  }
  /* «Kast en stein»: while on, a drag in space throws a stone; the camera does not turn. */
  let throwOn = false;
  let throwResult = "";
  let aimFrom: Vector | null = null;
  let flight: Flight | null = null;
  let aimAt = 0;
  const THROW_YEARS = 30;
  const stoneEl = document.createElement("span");
  stoneEl.className = "label site visitor";
  stoneEl.innerHTML = `<i></i><b>${esc(tr("Steinen", "The stone"))}</b>`;
  stoneEl.hidden = true;
  labelBox.appendChild(stoneEl);
  function drawStone(jd: number) {
    const p = flight && stoneAt(flight, jd);
    const s = p ? scene.screen(p) : null;
    stoneEl.hidden = !s;
    if (s) stoneEl.style.transform = `translate(${s.x}px, ${s.y}px)`;
  }
  // «Ytterst ute»: rings for the Kuiper belt, the termination shock and the heliopause.
  let outerOn = false;
  const outerEls = EDGES.map((e) => {
    const el = document.createElement("span");
    el.className = "label site visitor";
    el.innerHTML = `<i></i><b>${esc(tr(e.no, e.en))} · ${e.r} AU</b>`;
    el.hidden = true;
    labelBox.appendChild(el);
    return el;
  });
  function drawOuter() {
    EDGES.forEach((e, j) => {
      const a = (215 + 12 * j) * (Math.PI / 180);
      const s = outerOn ? scene.screen([e.r * Math.cos(a), e.r * Math.sin(a), 0]) : null;
      const el = outerEls[j];
      el.hidden = !s || s.x < -20 || s.y < -20 || s.x > scene.width + 20 || s.y > scene.height + 20;
      if (s && !el.hidden) el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  function voyagerAU(id: number, jd: number): number | null {
    const k = craft.findIndex((c) => c.id === id);
    const p = k >= 0 ? craftAt(k, jd) : null;
    return p ? hypot(p) : null;
  }
  function drawVisitors(jd: number) {
    VISITORS.forEach((v, j) => {
      const el = visEls[j];
      const p = visOn ? visitorAt(v, jd) : null;
      const s = p && hypot(p) < 40 ? scene.screen(p) : null;
      el.hidden = !s || s.x < -20 || s.y < -20 || s.x > scene.width + 20 || s.y > scene.height + 20;
      if (s && !el.hidden) el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  function drawLagrange(jd: number) {
    const sel = state.selection;
    const on = lagOn && sel?.kind === "planet";
    if (!on) {
      for (const el of lagEls) el.hidden = true;
      return;
    }
    const p = planetAt(sel.k, jd, [0, 0, 0]);
    planetAt(sel.k, jd + 1, lagV);
    const v = lagV.map((c, i) => c - p[i]);
    lagrangePoints(p, v, massRatio(planets[sel.k].name)).forEach((q, j) => {
      const s = scene.screen(q);
      const el = lagEls[j];
      el.hidden = !s || s.x < -20 || s.y < -20 || s.x > scene.width + 20 || s.y > scene.height + 20;
      if (s && !el.hidden) el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  interface Placed {
    x: number;
    y: number;
    w: number;
    h: number;
  }
  const overlaps = (b: Placed, placed: readonly Placed[]) =>
    placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
  // Shown once the Moon is big on screen, only on the side facing us; a name that would overlap
  // one already placed is left out, but its ring stays.
  function drawSites() {
    const moonPx = MOON_G >= 0 ? scene.bodyPixels(MOON_G) : 0;
    const marsPx = marsK >= 0 ? scene.bodyPixels(marsK) : 0;
    const placed: Placed[] = [];
    const order =
      state.site >= 0 ? [sites[state.site], ...sites.filter((s) => s.j !== state.site)] : sites;
    for (const st of order) {
      const px = onMars(st.j) ? marsPx : moonPx;
      const c = px > 110 ? scene.bodySurface(siteGlobe(st.j), siteVec[st.j], siteP) : -1;
      const s = c > 0.1 ? scene.screen(siteP) : null;
      st.on =
        Boolean(s) &&
        s!.x > -20 &&
        s!.x < scene.width + 20 &&
        s!.y > -20 &&
        s!.y < scene.height + 20;
      st.el.hidden = !st.on;
      if (!s || !st.on) continue;
      st.x = s.x;
      st.y = s.y;
      const box = { x: s.x + 8, y: s.y - 8, w: st.w, h: 14 };
      const free = !overlaps(box, placed);
      if (free) placed.push(box);
      st.el.classList.toggle("bare", !free);
      st.el.classList.toggle("on", st.j === state.site);
      st.el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
  }
  function siteAt(x: number, y: number) {
    let best = -1;
    let bd = 12 * 12;
    for (const st of sites) {
      if (!st.on) continue;
      const d = (st.x - x) ** 2 + (st.y - y) ** 2;
      if (d < bd) [best, bd] = [st.j, d];
    }
    return best;
  }
  // Where a site is now (ecliptic), its upward direction, and how high the Sun stands there.
  function siteNow(j: number, jd: number) {
    const g = siteGlobe(j);
    if (onMars(j)) {
      planetAt(marsK, jd, tmp);
      scene.setBody(g, tmp);
      const [x, pole] = planetAxes("Mars", jd);
      scene.setBodyAxes(g, x, pole);
    } else {
      moonAt(moonK, jd, tmp);
      scene.setBody(g, tmp);
      moonAxes(moonK, jd, g);
    }
    scene.bodySurface(g, siteVec[j], siteP);
    const r = siteRadius(j);
    const up: Vector = [0, 1, 2].map((i) => (siteP[i] - tmp[i]) / r) as Vector;
    const L = hypot(tmp);
    const sunAlt =
      Math.asin(
        Math.max(-1, Math.min(1, -(up[0] * tmp[0] + up[1] * tmp[1] + up[2] * tmp[2]) / L)),
      ) / DEG;
    return { centre: [...tmp] as Vector, up, sunAlt };
  }
  const siteRadius = (j: number) => (onMars(j) ? radiusAU[marsK] : moonRadius(moons[moonK]));
  const mars = new MarsNow(() => mars.fill());
  function siteCard() {
    const box = document.querySelector("#site");
    if (!box) return;
    $$('[data-act="site"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.j) === state.site)),
    );
    if (state.site < 0) {
      box.innerHTML = "";
      return;
    }
    const l = SITES[state.site];
    const L = EN ? 1 : 0;
    const ns = l.lat >= 0 ? "N" : "S";
    const ew = l.lon >= 0 ? tr("Ø", "E") : tr("V", "W");
    box.innerHTML = `<div class="site-card"><div class="kicker">${l.kind === "crew" ? tr("Med mennesker", "Crewed") : onMars(state.site) ? `Mars · ${tr("robot", "robotic")}` : tr("Robot", "Robotic")} · ${yearOfSite(l)}</div><h3>${esc(l.name)}</h3>
      <p>${esc(l.text[L])}</p>
      ${facts([
        [tr("Landet", "Landed"), dateNo(Date.parse(`${l.date}T12:00:00Z`))],
        [tr("Hvem", "Who"), l.who[L]],
        [tr("Hvor", "Where"), l.place[L]],
        [
          tr("Koordinater", "Coordinates"),
          `${nf2.format(Math.abs(l.lat))}° ${ns}, ${nf2.format(Math.abs(l.lon))}° ${ew}`,
        ],
        [tr("Sola der nå", "The Sun there now"), '<span id="site-sun">–</span>', true],
      ])}
      <div class="row"><button type="button" class="btn" data-act="sitefly">${tr("Fly hit", "Fly here")}</button><a class="btn ghost" href="https://en.wikipedia.org/wiki/${l.wiki}" target="_blank" rel="noopener">Wikipedia ↗</a></div>
      ${l.rover ? `<div id="mars-route" data-rover="${l.rover}"></div>` : ""}</div>`;
    siteLive(K.jdOf(simNow()));
    mars.fill();
  }
  function siteLive(jd: number) {
    const el = document.querySelector("#site-sun");
    if (!el || state.site < 0) return;
    const a = siteNow(state.site, jd).sunAlt;
    el.textContent =
      a > 0
        ? tr(
            `dag, ${nf.format(Math.round(a))}° over horisonten`,
            `day, ${nf.format(Math.round(a))}° above the horizon`,
          )
        : tr(
            `natt, ${nf.format(Math.round(-a))}° under horisonten`,
            `night, ${nf.format(Math.round(-a))}° below the horizon`,
          );
  }
  // Pick a site: lock on the Moon if it is not already, show the site, and fly over it.
  function openSite(j: number, fly = true) {
    const world: Sel = onMars(j) ? { kind: "planet", k: marsK } : { kind: "moon", k: moonK };
    if (!same(state.selection, world)) select(world, false);
    state.site = j;
    const hash = new URLSearchParams(location.hash.slice(1));
    hash.set("landing", SITES[j].id);
    writeHash(hash);
    siteCard();
    if (fly) flySite(j);
  }
  // Straight above the site, with the globe filling the picture; the clock slows to real time so
  // the site does not turn away (the Moon turns 13° a day, Mars once in 24 h 37 min).
  function flySite(j: number) {
    const s = siteNow(j, K.jdOf(simNow()));
    if (Math.abs(warp()) > 3600 || (onMars(j) && Math.abs(warp()) > 60)) setWarp(1);
    scene.flyTo(s.centre, siteRadius(j) * 2.6, undefined, s.up);
    toggleFollow(true);
  }

  // Labels in order of importance (the locked target, the Sun, planets, dwarf planets,
  // spacecraft); one that would overlap a label already placed is left out. So is one whose
  // point is almost on top of a point already named: far out, Mercury and Venus sit on the Sun,
  // and their names would only crowd round it.
  function drawLabels(jd: number) {
    const placed: Placed[] = [];
    const points: { x: number; y: number }[] = [];
    const sel = state.selection;
    // Up close the locked globe hides the names of what lies behind it.
    const gi = bodyOf(sel);
    const gpx = gi >= 0 ? scene.bodyPixels(gi) : 0;
    const gp = gpx > 30 ? posOf(sel, jd) : null;
    const gs = gp && scene.screen(gp);
    const gd = gp ? scene.cameraDistance(gp) : 0;
    const order = sel
      ? [...labels].sort((a, b) => Number(same(b.sel, sel)) - Number(same(a.sel, sel)))
      : labels;
    for (const l of order) {
      const mine = same(l.sel, sel);
      const p = l.show() || mine ? posOf(l.sel, jd, tmp) : null;
      const s = p && scene.screen(p);
      if (!p || !s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) {
        l.el.hidden = true;
        continue;
      }
      if (
        gs &&
        !mine &&
        (s.x - gs.x) ** 2 + (s.y - gs.y) ** 2 < gpx * gpx &&
        scene.cameraDistance(p) > gd
      ) {
        l.el.hidden = true;
        continue;
      }
      if (!mine && points.some((q) => (q.x - s.x) ** 2 + (q.y - s.y) ** 2 < 28 * 28)) {
        l.el.hidden = true;
        continue;
      }
      // Right of the point, then below it, then to the left; hidden if all three overlap.
      const w = (l.el.textContent ?? "").length * 6.6 + 6;
      // Up close a globe is bigger than the marker: the label moves out to its edge.
      const bi = bodyOf(l.sel);
      const r = bi >= 0 ? Math.min(400, scene.bodyPixels(bi)) : 0;
      const box = [
        [9 + r, -8],
        [9 + r * 0.7, 8 + r * 0.7],
        [-w - 9 - r, -8],
      ]
        .map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 }))
        .find((b) => !overlaps(b, placed));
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

  // ---------- the Sun now: sunspots, the solar wind and the ejections ----------
  const earthAt = (iso: string) => planetAt(earthK, K.jdOf(Date.parse(iso)), [0, 0, 0]);
  const sw = new SpaceWeather(() => {
    spaceReady();
    fillSun();
  });
  let spaceSet = false;
  function spaceReady() {
    const d = sw.data;
    if (!d || spaceSet) return;
    spaceSet = true;
    scene.setCmes(
      d.cmes.map((c) => {
        const e = earthAt(c.start);
        return { dir: cmeDirection(c, Math.atan2(e[1], e[0])), half: c.half * DEG };
      }),
    );
    // The Sun's north pole, IAU: RA 286.13°, Dec 63.87°.
    if (d.hmi)
      scene.setSunSpots(
        `img/sun/hmi.jpg?${encodeURIComponent(d.hmi)}`,
        earthAt(d.hmi),
        eclipticDirection(286.13, 63.87),
      );
  }
  function fillSun() {
    const box = document.querySelector("#sun-space");
    if (box) box.innerHTML = sw.html();
  }
  panel.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-sunimg]");
    if (!b) return;
    sw.sun.picture = b.dataset.sunimg as "spots" | "corona";
    fillSun();
  });
  sw.load();
  wireWeigh(panel, bodyName);
  wireRoche(panel);
  setupFolds(panel);
  setPartGroups({ tabs: groupTabs(), of: groupOf });
  wireClock(panel, () => (state.selection ? clockOf(state.selection) : null), bodyName);
  const gallery = new Gallery(() => gallery.fill());
  const keyOf = (sel: Sel): string => {
    switch (sel.kind) {
      case "small":
        return String(D.spk[sel.k]);
      case "craft":
        return String(craft[sel.k].id);
      case "near":
        return `near:${near.objects[sel.k].designation}`;
      case "sun":
        return "Sun";
      case "planet":
        return planets[sel.k].name;
      default:
        return moons[sel.k].name;
    }
  };
  function fromKey(key: string | null): Sel | null {
    if (!key) return null;
    const nearKey = /^(near|naer):(.+)$/.exec(key);
    if (nearKey) {
      const k = near.objects.findIndex((o) => o.designation === nearKey[2]);
      return k >= 0 ? { kind: "near", k } : null;
    }
    const name = englishName(key).toLowerCase();
    if (name === "sun") return { kind: "sun", k: 0 };
    const m = moons.findIndex((x) => x.name.toLowerCase() === name);
    if (m >= 0) return { kind: "moon", k: m };
    const p = planets.findIndex((x) => x.name.toLowerCase() === name);
    if (p >= 0) return { kind: "planet", k: p };
    const c = craft.findIndex((x) => String(x.id) === key);
    if (c >= 0) return { kind: "craft", k: c };
    const s = D.spk.indexOf(Number(key));
    return s >= 0 ? { kind: "small", k: s } : null;
  }

  function select(sel: Sel | null, fly = false) {
    stopStand();
    if (state.following && !sel) toggleFollow(false);
    state.selection = sel;
    showRetro(null);
    if (wobbleOn) showWobble(false);
    scene.setSketch("opp", null);
    scene.setSketch("transit", null);
    rocheOn = -1;
    scene.setSketch("roche", null);
    scene.setSketch("whatif", null);
    for (const key of FUTURE_KEYS) scene.setSketch(key, null);
    futureFlown = false;
    scene.setSketch("trip", null);
    state.site = -1;
    state.spot = -1;
    spotHover = -1;
    const hash = new URLSearchParams(location.hash.slice(1));
    if (sel) hash.set("select", keyOf(sel));
    else hash.delete("select");
    hash.delete("landing");
    writeHash(hash);
    $("#reticle").hidden = !sel;
    scene.highlightOrbit(sel?.kind === "planet" ? sel.k : -1);
    craft.forEach((_, k) => {
      const mine = sel?.kind === "craft" && sel.k === k;
      scene.setTrajectoryStyle(k, {
        dim: mine ? 2.2 : state.mode === "spacecraft" ? 1 : 0,
        color: mine ? "#fde68a" : CRAFT_COLOR,
      });
    });
    paint();
    markerSizes[SEL_SLOT] = sel?.kind === "small" ? 8 : 0;
    if (sel?.kind === "small") markerColors.set(lin(GROUP_COLORS[D.group[sel.k]]), SEL_SLOT * 3);
    scene.setMarkerColors(markerColors);
    scene.setMarkerSizes(markerSizes);
    if (sel?.kind === "small" || sel?.kind === "near") {
      const el =
        sel.kind === "near"
          ? near.objects[sel.k].elements
          : [D.a[sel.k], D.e[sel.k], D.i[sel.k], D.om[sel.k], D.w[sel.k]];
      const pts = new Float32Array(361 * 3);
      const q: Vector = [0, 0, 0];
      for (let k = 0; k <= 360; k++)
        pts.set(K.position(el[0], el[1], el[2], el[3], el[4], k, q), k * 3);
      scene.setSelectedOrbit(pts);
    } else scene.setSelectedOrbit(null);
    moonBar(sel);
    if (!sel) {
      side();
      return;
    }
    dossier(sel);
    const p = posOf(sel, K.jdOf(simNow()));
    if (fly && p) lockOn(sel, p);
  }
  /* Picking something locks the camera on it: the camera turns to it and follows it, but stays
     as far away as it was (or backs off to the usual view if it is closer). «Fly hit» then goes
     in close. */
  function lockOn(sel: Sel, p: Vector) {
    scene.flyTo(p, Math.max(scene.cameraDistance(p), viewDistance(sel, p)), 900);
    toggleFollow(true);
  }
  function flyHere(sel: Sel, p: Vector) {
    scene.flyTo(p, viewDistance(sel, p), undefined, viewDirection(sel, p));
    toggleFollow(true);
    // A planet or a moon seen up close spins too fast at a day per second: slow the clock.
    if (
      (sel.kind === "planet" || sel.kind === "moon" || isPluto(sel)) &&
      Math.abs(warp()) > GLOBE_WARP
    )
      setWarp(GLOBE_WARP);
  }
  // How close to come: a globe that fills much of the picture, or for points a view of their
  // neighbourhood.
  function viewDistance(sel: Sel, p: Vector) {
    const r = bodyR(sel);
    if (sel.kind === "near") return 0.06;
    const ringed = sel.kind === "planet" && planets[sel.k].name === "Saturn";
    return r ? r * (sel.kind === "sun" ? 9 : ringed ? 7 : 4.2) : Math.max(0.03, hypot(p) * 0.08);
  }
  /* Where to look from at a globe: with the Sun behind and to one side, so the day side shows
     with a little of the night; at a moon, also with its planet behind it. */
  function viewDirection(sel: Sel, p: Vector): Vector | null {
    if (!bodyR(sel) || sel.kind === "sun") return null;
    const L = hypot(p);
    const sun = p.map((c) => -c / L);
    // Sideways in the ecliptic, then a little from above.
    const sideways = [-sun[1], sun[0], 0];
    const sl = hypot(sideways) || 1;
    let d = sun.map((c, i) => c + 0.75 * (sideways[i] / sl) + (i === 2 ? 0.35 : 0));
    if (sel.kind === "moon") {
      /* The planet beside the moon, about 28° off the middle of the picture, on the side away
         from the Sun so the moon is mostly lit. */
      const q = parentAt(sel.k, K.jdOf(simNow()));
      const u = q.map((c, i) => c - p[i]);
      const ul = hypot(u);
      for (let i = 0; i < 3; i++) u[i] /= ul;
      const dot = -(sun[0] * u[0] + sun[1] * u[1] + sun[2] * u[2]);
      let w = sun.map((c, i) => -c - dot * u[i]);
      if (hypot(w) < 1e-3) w = [-u[1], u[0], 0];
      const wl = hypot(w);
      const a = 28 * DEG;
      const d1 = u.map((c, i) => -(c * Math.cos(a) + (w[i] / wl) * Math.sin(a)));
      // Only if the moon is then lit more than half; else from the Sun's side as for a planet.
      if (d1[0] * sun[0] + d1[1] * sun[1] + d1[2] * sun[2] > Math.cos(65 * DEG)) d = d1;
    }
    const norm = hypot(d);
    return d.map((c) => c / norm) as Vector;
  }

  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection);
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following
        ? tr("Kamera låst", "Camera locked")
        : tr("Lås kamera", "Lock camera");
    });
    // Following: the camera turns around the target and zooms towards it, down to just above
    // its surface. Free: it zooms towards the cursor, so any part of the system can be reached.
    const r = bodyR(state.selection);
    scene.setPivot(state.following ? { minDistance: r ? r * 1.25 : 2e-4, follow: true } : {});
  }

  const tell = (sel: Sel, tries: ["no" | "en", string | undefined, string?][], none: string) =>
    story(
      tries.filter((t): t is ["no" | "en", string, string?] => Boolean(t[1])),
      none,
      () => same(state.selection, sel),
      ANY,
    );
  const panelButtons = () =>
    buttons(
      state.following,
      `<button type="button" class="btn" data-act="flyhere">${tr("Fly hit", "Fly here")}</button>`,
    );

  function dossier(sel: Sel) {
    panel.hidden = false;
    if (sel.kind === "sun") {
      const s = meta.sun;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Stjerne", "Star")}</div><h2>${tr("Sola", "The Sun")}</h2>${liveBox([tr("Fra jorda", "From Earth"), tr("Lyset bruker", "Light takes")])}${panelButtons()}
        ${facts([
          [
            tr("Masse", "Mass"),
            `${nf.format(Math.round((s.mass ?? 0) / 5.97237e24))} × ${tr("jorda", "Earth")}`,
          ],
          ["Radius", `${nf.format(Math.round((s.radius ?? 0) / 1000))} km`],
          [tr("Kilde", "Source"), "Wikidata"],
        ])}
        ${weighHtml("Sun", bodyName)}
        ${interiorHtml("Sun")}
        ${wobbleBox()}
        ${futureHtml()}
        <div id="sun-space"></div>
        ${galleryBox("Sun")}
        <div id="wiki" class="wiki"></div>`;
      void tell(sel, titles(s.wikiNo, s.wikiEn), NOT_FOUND);
      fillSun();
      gallery.fill();
      void sw.sun.load().then(fillSun);
    } else if (sel.kind === "planet") {
      const p = planets[sel.k];
      const e = K.planetElements(p.elements, K.jdOf(simNow()));
      const earth = planets[earthK];
      const isEarth = sel.k === earthK;
      panel.innerHTML = `<div class="kicker">${LOCKED} · Planet</div><h2>${esc(bodyName(p.name))}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), isEarth ? tr("Fart", "Speed") : tr("Fra jorda", "From Earth"), isEarth ? tr("Lyset fra sola", "Sunlight takes") : tr("Signal fra jorda", "Signal from Earth")])}${panelButtons()}
        ${moonList(p.name)}
        ${facts([
          [
            tr("Avstand fra sola", "Distance from the Sun"),
            `${nf2.format(e.a * (1 - e.e))}–${nf2.format(e.a * (1 + e.e))} AU`,
          ],
          [tr("Omløpstid", "Orbital period"), years(K.periodYears(e.a))],
          [tr("Banehelning", "Inclination"), `${nf2.format(e.i)}°`],
          [tr("Eksentrisitet", "Eccentricity"), nf3.format(e.e)],
          p.mass
            ? [
                tr("Masse", "Mass"),
                isEarth
                  ? tr("5,97 × 10²⁴ kg", "5.97 × 10²⁴ kg")
                  : `${nf2.format(p.mass / (earth.mass ?? 1))} × ${tr("jorda", "Earth")}`,
              ]
            : null,
          p.radius
            ? [
                tr("Radius ved ekvator", "Equatorial radius"),
                `${nf.format(Math.round(p.radius / 1000))} km`,
              ]
            : null,
          [
            tr("Banedata", "Orbit data"),
            tr("JPL, tabell 1 (1800–2050)", "JPL, table 1 (1800–2050)"),
          ],
          mapSource(p.name) ? [tr("Overflaten", "Surface"), mapSource(p.name)] : null,
        ])}
        ${weighHtml(p.name, bodyName)}
        ${clockBox(sel)}
        ${interiorHtml(p.name)}
        ${rocheHtml(p.name, bodyName(p.name), radiusAU[sel.k] * (AU_M / 1000))}
        ${p.name === "Jupiter" ? slingHtml(slingV, slingBehind) : ""}
        ${isEarth ? "" : shadowBox(sel.k)}
        ${isEarth ? "" : retroBox(sel.k)}
        ${sel.k > earthK ? oppBox(sel.k) : ""}
        ${sel.k < earthK ? transitBox(sel.k) : ""}
        ${isEarth ? "" : scopeBox(sel.k)}
        ${rulerBox(sel.k)}
        ${isEarth ? whatifBox() : ""}
        ${isEarth ? "" : tripBox(sel.k)}
        ${standBox(sel)}
        ${lagrangeHtml(sel.k)}
        ${orbitersHtml(p.name, bodyName)}
        ${sel.k === marsK ? `<div id="mars-weather"></div>${sitesList(true)}` : ""}
        ${soundsHtml(p.name)}
        ${galleryBox(p.name)}
        <div id="wiki" class="wiki"></div>`;
      void tell(sel, titles(p.wikiNo, p.wikiEn), NOT_FOUND);
      if (sel.k === marsK) mars.fill();
      gallery.fill();
    } else if (sel.kind === "craft") {
      const c = craft[sel.k];
      const off = c.launch && Math.abs(Date.parse(c.launch) - Date.parse(c.jplStart)) > 5 * 864e5;
      const launch = off
        ? `${isoDate(c.jplStart)}<br><span class="muted">${tr("JPLs bane begynner da. Wikidata sier", "JPL&#39;s orbit starts then. Wikidata says")} ${esc(isoDate(c.launch))}.</span>`
        : isoDate(c.launch || c.jplStart);
      const start = K.msOf(K.J2000 + c.t0);
      const end = K.msOf(K.J2000 + c.t1);
      const monthYear: Intl.DateTimeFormatOptions = { month: "short", year: "numeric" };
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Romsonde", "Spacecraft")} · <span class="mono">${esc(c.cospar)}</span></div><h2>${esc(craftName(c))}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), tr("Fart", "Speed"), tr("Signal fra jorda", "Signal from Earth")])}${panelButtons()}
        ${facts([
          [tr("Skutt opp", "Launched"), launch, true],
          c.operator ? [tr("Operatør", "Operator"), c.operator] : null,
          [
            tr("Bane fra JPL", "Orbit from JPL"),
            `${dateNo(start, monthYear)} – ${dateNo(end, monthYear)}`,
          ],
          end > Date.now()
            ? [tr("Etter i dag", "After today"), tr("JPLs prognose", "JPL's forecast")]
            : [tr("JPL-banen slutter", "JPL orbit ends"), dateNo(end)],
        ])}
        ${diveBox(sel.k)}
        ${soundsHtml(String(c.id))}
        <div id="wiki" class="wiki"></div>`;
      void tell(sel, titles(c.wikiNo, c.wikiEn), NOT_FOUND);
    } else if (sel.kind === "moon") {
      const m = moons[sel.k];
      const note = unseen(m.name, m.parent);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Måne · rundt", "Moon · around")} ${esc(bodyName(m.parent))}</div><h2>${esc(bodyName(m.name))}</h2>
        ${liveBox([m.parent === "Earth" ? tr("Fra jorda", "From Earth") : `${tr("Fra", "From")} ${bodyName(m.parent)}`, tr("Fra jorda", "From Earth"), tr("Fart rundt", "Orbital speed")])}${panelButtons()}
        ${moonFact(m.name) ? `<p class="moon-fact">${esc(moonFact(m.name))}</p>` : ""}
        ${facts([
          [tr("Omløpstid", "Orbital period"), periodText(sel.k, nf2)],
          [
            tr("Avstand", "Distance"),
            `${tr("omtrent", "about")} ${nf.format(Math.round(m.a[0] / 100) * 100)} km`,
          ],
          m.radius ? ["Radius", `${nf.format(Math.round(m.radius))} km`] : null,
          [
            tr("Banedata", "Orbit data"),
            m.code === 301
              ? tr("Astronomical Almanac (månens bane)", "Astronomical Almanac (the Moon's orbit)")
              : tr("JPL Horizons, fem ganger i året", "JPL Horizons, five times a year"),
          ],
          mapSource(m.name) ? [tr("Overflaten", "Surface"), mapSource(m.name)] : null,
        ])}${note ? `<p class="note">${note}</p>` : ""}
        ${weighHtml(m.name, bodyName)}
        ${clockBox(sel)}
        ${interiorHtml(m.name)}
        ${standBox(sel)}
        ${sel.k === moonK ? orbitersHtml("Moon", bodyName) : ""}
        ${sel.k === moonK ? sitesList() : ""}
        ${moonList(m.parent, sel.k)}
        ${soundsHtml(m.name)}
        ${galleryBox(m.name)}
        <div id="wiki" class="wiki"></div>`;
      gallery.fill();
      void tell(sel, titles(m.wikiNo, m.wikiEn), NOT_FOUND);
    } else if (sel.kind === "near") nearDossier(sel);
    else smallDossier(sel);
  }

  /* «Tiden der»: age, day and season on the locked world. The orbit is the barycentre's for
     the Earth (the Moon's tug would shake the season), and the planet's for a moon. */
  function clockOf(sel: Sel): Clock | null {
    const jd = K.jdOf(simNow());
    if (sel.kind === "planet") {
      const p = planets[sel.k];
      const yearDays = K.periodYears(K.planetElements(p.elements, jd).a) * 365.25;
      const at = (t: number) => K.planetPosition(p.elements, t);
      return { name: p.name, yearDays, dayHours: dayOf(p.name, yearDays), at, jd };
    }
    if (sel.kind === "moon") {
      const m = moons[sel.k];
      const pk = parentK[sel.k];
      const a = pk >= 0 ? K.planetElements(planets[pk].elements, jd).a : D.a[plutoK];
      const yearDays = K.periodYears(a) * 365.25;
      const at = (t: number) =>
        pk >= 0 ? K.planetPosition(planets[pk].elements, t) : smallAt(plutoK, t);
      const dayHours = solarDay(moonPeriod[sel.k] * 24, yearDays);
      return { name: m.name, parent: m.parent, yearDays, dayHours, at, jd };
    }
    if (sel.kind === "small" && D.dwarf[sel.k]) {
      const name = D.name[sel.k].replace(/^\d+ /, "");
      const yearDays = K.periodYears(D.a[sel.k]) * 365.25;
      const at = (t: number) => smallAt(sel.k, t);
      return { name, yearDays, dayHours: dayOf(name, yearDays), at, jd };
    }
    return null;
  }
  /* «Sola vugger»: the Sun round the barycentre. The path for 25 years either side of the
     clock's year, worked out once a year of the clock; in space the barycentre's path round
     the Sun, and a cross where it is now. */
  const pullers = planets.map((p) => ({
    name: p.name,
    at: (t: number) => K.planetPosition(p.elements, t),
  }));
  const wobbleCache: { year: number; path: Float32Array; years: [number, number] } = {
    year: Number.NaN,
    path: new Float32Array(),
    years: [0, 0] as [number, number],
  };
  let wobbleOn = false;
  function wobblePath(jd: number) {
    const year = new Date(K.msOf(jd)).getUTCFullYear();
    if (wobbleCache.year !== year) {
      const from = K.jdOf(Date.UTC(year - 25, 0, 1));
      wobbleCache.year = year;
      wobbleCache.path = baryPath(pullers, from, from + 50 * 365.25, 10);
      wobbleCache.years = [year - 25, year + 25];
    }
    return wobbleCache;
  }
  function wobbleBox(): string {
    const jd = K.jdOf(simNow());
    const w = wobblePath(jd);
    const o = sunOffset(pullers, jd);
    return wobbleHtml(
      wobbleNow(pullers, jd),
      wobbleSvg(w.path, [-o[0], -o[1], -o[2]], w.years),
      wobbleOn,
    );
  }
  function showWobble(on: boolean) {
    wobbleOn = on;
    scene.setSketch("wobble", on ? wobblePath(K.jdOf(simNow())).path : null, 0x67e8f9, {
      opacity: 0.9,
      onTop: true,
    });
    if (!on) scene.setSketch("wobbleBary", null);
  }
  // The cross at the barycentre, moved as the clock runs.
  function drawWobble(jd: number) {
    if (!wobbleOn) return;
    const o = sunOffset(pullers, jd);
    const c = 0.0016;
    const [x, y, z] = [-o[0], -o[1], -o[2]];
    scene.setSketch("wobbleBary", [x - c, y, z, x + c, y, z, x, y - c, z, x, y + c, z], 0xfbbf24, {
      pairs: true,
      opacity: 1,
      onTop: true,
    });
  }
  /* «Slik trodde de det så ut»: Ptolemy's paths round the Earth, Copernicus' circles and
     Kepler's ellipse, drawn as sketches "model0", "model1" … */
  let modelOn: Model | null = null;
  let modelKeys = 0;
  let marsMissDeg = Number.NaN;
  function marsMiss(): number {
    if (Number.isNaN(marsMissDeg) && marsK >= 0) {
      const t = K.jdOf(Date.now());
      marsMissDeg = circleMiss(
        planets[marsK].elements,
        planets[earthK].elements,
        t,
        t + 32 * 365.25,
      );
    }
    return marsMissDeg;
  }
  const OLD_WORLD: readonly [string, number][] = [
    ["Mercury", 0xcbd5e1],
    ["Venus", 0xfcd34d],
    ["Earth", 0x60a5fa],
    ["Mars", 0xf87171],
    ["Jupiter", 0xfdba74],
    ["Saturn", 0xfef3c7],
  ];
  function showModel(m: Model | null) {
    modelOn = m;
    for (let k = 0; k < modelKeys; k++) scene.setSketch(`model${k}`, null);
    modelKeys = 0;
    const draw = (pts: ArrayLike<number>, color: number, opts = {}) =>
      scene.setSketch(`model${modelKeys++}`, pts, color, { opacity: 0.85, ...opts });
    const jd = K.jdOf(simNow());
    const known = OLD_WORLD.map(([name, color]) => [
      planets.findIndex((p) => p.name === name),
      color,
    ]).filter(([k]) => k >= 0);
    if (m === "ptolemy") {
      const span = 8 * 365.25;
      draw(
        aroundEarth(() => [0, 0, 0], earthNow, jd, jd + 366, jd, 2),
        0xfde68a,
      );
      for (const [k, color] of known)
        if (k !== earthK) draw(aroundEarth(planetNow(k), earthNow, jd, jd + span, jd, 2), color);
      scene.flyTo(earthNow(jd), 30, 1800, [0.05, -0.3, 1]);
    } else if (m === "copernicus") {
      for (const [k, color] of known) draw(orbitLine(planets[k].elements, jd, true), color);
      scene.flyTo([0, 0, 0], 26, 1800, [0.05, -0.3, 1]);
    } else if (m === "kepler" && marsK >= 0) {
      const el = planets[marsK].elements;
      draw(orbitLine(el, jd, true), 0x67e8f9, { opacity: 0.55 });
      draw(orbitLine(el, jd, false), 0xf87171, { opacity: 1 });
      const f = emptyFocus(el, jd);
      const c = 0.04;
      draw(
        [f[0] - c, f[1], f[2], f[0] + c, f[1], f[2], f[0], f[1] - c, f[2], f[0], f[1] + c, f[2]],
        0xf87171,
        { pairs: true, opacity: 1 },
      );
      scene.flyTo([0, 0, 0], 5.8, 1800, [0, -0.15, 1]);
    }
  }
  /* «Keplers tre lover»: the table from the planets' elements, and the spokes on Halley. */
  const halleyI = D.name.indexOf("1P/Halley");
  const HALLEY_SPOKES = 24;
  let lawsOn = false;
  const halleyYears = halleyI >= 0 ? D.a[halleyI] ** 1.5 : 0;
  function lawsBox(): string {
    const rows = planets.map((p) => ({
      name: bodyName(p.name),
      a: p.elements[0],
      years: periodOf(p.elements[9]),
    }));
    const comet =
      halleyI >= 0
        ? {
            name: tr("Halleys komet", "Halley's comet"),
            e: D.e[halleyI],
            years: halleyYears,
            spokes: HALLEY_SPOKES,
          }
        : null;
    return lawsHtml(rows, comet, lawsOn);
  }
  /* «Følg en lysstråle»: a ring of light from the Sun, at light speed or a thousand times
     faster, on its own clock (not the page's). */
  let beam: (Beam & { start: number }) | null = null;
  const BEAM_END_AU = 32;
  function lightBox(): string {
    const jd = K.jdOf(simNow());
    const rows = planets.map((p, k) => ({ name: bodyName(p.name), r: hypot(planetAt(k, jd)) }));
    return lightHtml(rows, beam);
  }
  function stopBeam() {
    beam = null;
    scene.setSketch("beam", null);
    const box = document.getElementById("light-box");
    if (box) box.innerHTML = lightBox();
  }
  function drawBeam(now: number) {
    if (!beam) return;
    beam.t = ((now - beam.start) / 1000) * beam.speed;
    const r = beam.t / AU_LIGHT_S;
    if (r > BEAM_END_AU) {
      stopBeam();
      return;
    }
    if (tick % 2 === 0)
      scene.setSketch("beam", ring(Math.max(r, 1e-4), 192), 0xfde68a, { opacity: 0.9 });
    if (tick % 12 === 0) {
      const box = document.getElementById("light-box");
      if (box) box.innerHTML = lightBox();
    }
  }
  /* «Roche-grensen»: the limit for an icy moon drawn round the locked planet. */
  let rocheOn = -1;
  function drawRoche(jd: number) {
    if (rocheOn < 0) return;
    // In the planet's equator, where its rings and moons lie.
    const p = planetAt(rocheOn, jd);
    const r = rocheLimit(planets[rocheOn].name, ICE) * radiusAU[rocheOn];
    const [x, pole] = planetAxes(planets[rocheOn].name, jd);
    const y: Vector = [
      pole[1] * x[2] - pole[2] * x[1],
      pole[2] * x[0] - pole[0] * x[2],
      pole[0] * x[1] - pole[1] * x[0],
    ];
    const pts = new Float32Array(193 * 3);
    for (let i = 0; i <= 192; i++) {
      const a = (2 * Math.PI * i) / 192;
      const [c, sn] = [Math.cos(a) * r, Math.sin(a) * r];
      pts.set(
        [p[0] + c * x[0] + sn * y[0], p[1] + c * x[1] + sn * y[1], p[2] + c * x[2] + sn * y[2]],
        i * 3,
      );
    }
    scene.setSketch("roche", pts, 0xf472b6, { opacity: 0.9 });
  }
  /* «Hva om jorda gikk fortere?»: the Earth's place and velocity now, and the orbit a push or a
     brake there would give. */
  let whatifFlown = false;
  function earthState(): { r: Vector; v: Vector; kms: number } {
    const jd = K.jdOf(simNow());
    const r = earthNow(jd);
    const a = earthNow(jd - 0.5);
    const b = earthNow(jd + 0.5);
    const v: Vector = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return { r, v, kms: (hypot(v) * (AU_M / 1000)) / 86400 };
  }
  // The slider's value, kept so the overview can be written again while it is in use.
  let whatifF = 1;
  function whatifBox(): string {
    const { r, v, kms } = earthState();
    const f = whatifF;
    return whatifHtml(orbitFrom(r, [v[0] * f, v[1] * f, v[2] * f]), kms, f);
  }
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-whatif]")) return;
    const f = Number(input.value);
    whatifF = f;
    const { r, v, kms } = earthState();
    const o = orbitFrom(r, [v[0] * f, v[1] * f, v[2] * f]);
    const out = panel.querySelector("[data-whatif-out]");
    if (out) out.innerHTML = whatifOut(o, f, kms);
    scene.setSketch("whatif", orbitPoints(o, 60), 0xf472b6, { opacity: 0.95 });
    if (!whatifFlown) {
      whatifFlown = true;
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 9, 1500, [0.05, -0.3, 1]);
    }
  });
  /* «Solas framtid»: the Sun's size and the zone for liquid water as rings, from the slider. */
  let futureFlown = false;
  const FUTURE_KEYS = ["futSun", "futZone0", "futZone1"];
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-future]")) return;
    const t = sliderYears(Number(input.value));
    const out = panel.querySelector("[data-future-out]");
    if (out) out.innerHTML = futureOut(t);
    const sun = sunAt(t);
    const [z0, z1] = waterZone(sun.l);
    scene.setSketch("futSun", ring(sunRadiusAU(sun.r), 192), 0xfb923c, { opacity: 1, onTop: true });
    scene.setSketch("futZone0", ring(z0, 192), 0x4ade80, { opacity: 0.8 });
    scene.setSketch("futZone1", ring(z1, 192), 0x4ade80, { opacity: 0.8 });
    if (!futureFlown) {
      futureFlown = true;
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 6, 1500, [0.05, -0.4, 1]);
    }
  });
  /* «Hvordan solsystemet ble til»: the sketches of the step shown, as "form0", "form1" … */
  let formOn = -1;
  let formKeys = 0;
  function showForm(k: number) {
    formOn = k;
    for (let j = 0; j < formKeys; j++) scene.setSketch(`form${j}`, null);
    formKeys = 0;
    const step = FORM_STEPS[k];
    if (!step) return;
    for (const d of step.draw())
      scene.setSketch(`form${formKeys++}`, d.pts, d.color, { opacity: d.opacity });
    toggleFollow(false);
    if (step.view > 0) scene.flyTo([0, 0, 0], step.view, 1800, [0.05, -0.35, 1]);
    else scene.flyTo(earthNow(K.jdOf(simNow())), 0.012, 2200, [0.2, -0.3, 1]);
  }
  const glEl = scene.renderer.domElement;
  const throwPullers = planets.map((p, k) => ({
    mu: MU_SUN / (MASS_RATIO[p.name] ?? Infinity),
    r: radiusAU[k],
    at: (t: number) => K.planetPosition(p.elements, t),
  }));
  function setThrowOut(html: string) {
    throwResult = html;
    const out = panel.querySelector("[data-throw-out]");
    if (out) out.innerHTML = html;
  }
  function stopThrow() {
    throwOn = false;
    aimFrom = null;
    flight = null;
    scene.controls.enabled = true;
    document.body.classList.remove("throwing");
    for (const key of ["throwAim", "throwPath"]) scene.setSketch(key, null);
    stoneEl.hidden = true;
    setThrowOut("");
  }
  // The throw: aim from where the pointer went down to where it is; 4 AU of drag is the
  // Earth's speed, so a short drag gives a slow stone that the sun can hold. The path is previewed for three years and flown for thirty.
  const throwVelocity = (from: Vector, to: Vector): Vector => {
    const k = Math.sqrt(MU_SUN) / 4;
    return [(to[0] - from[0]) * k, (to[1] - from[1]) * k, 0];
  };
  const throwXY = (e: PointerEvent): Vector | null => {
    const r = glEl.getBoundingClientRect();
    const p = scene.eclipticAt(e.clientX - r.left, e.clientY - r.top);
    return p ? [p[0], p[1], p[2]] : null;
  };
  const throwNames = planets.map((p) => bodyName(p.name));
  glEl.addEventListener(
    "pointerdown",
    (e) => {
      if (!throwOn) return;
      e.stopImmediatePropagation();
      aimFrom = throwXY(e);
      if (aimFrom) glEl.setPointerCapture(e.pointerId);
    },
    { capture: true },
  );
  glEl.addEventListener(
    "pointermove",
    (e) => {
      if (!throwOn || !aimFrom) return;
      e.stopImmediatePropagation();
      const to = throwXY(e);
      if (!to || performance.now() - aimAt < 50) return;
      aimAt = performance.now();
      const v = throwVelocity(aimFrom, to);
      scene.setSketch("throwAim", [...aimFrom, ...to], 0xfbbf24, { opacity: 1 });
      const f = flyStone(aimFrom, v, K.jdOf(simNow()), 3 * 365.25, throwPullers, 600);
      scene.setSketch("throwPath", f.path, 0x67e8f9, { opacity: 0.7 });
      setThrowOut(`<b>${nf1.format(toKms(hypot(v)))} km/s</b>`);
    },
    { capture: true },
  );
  glEl.addEventListener(
    "pointerup",
    (e) => {
      if (!throwOn) return;
      e.stopImmediatePropagation();
      const from = aimFrom;
      const to = throwXY(e);
      aimFrom = null;
      scene.setSketch("throwAim", null);
      if (!from || !to || hypot([to[0] - from[0], to[1] - from[1], 0]) < 1e-3) return;
      const v = throwVelocity(from, to);
      flight = flyStone(from, v, K.jdOf(simNow()), THROW_YEARS * 365.25, throwPullers);
      scene.setSketch("throwPath", flight.path, 0x67e8f9, { opacity: 0.9 });
      setWarp(864000);
      setThrowOut(
        `<b>${nf1.format(toKms(hypot(v)))} km/s.</b> ${endingWords(flight, throwNames, THROW_YEARS)}`,
      );
    },
    { capture: true },
  );
  /* «Dra planetene»: grab a planet near the pointer and drag it round the Sun; the clock
     follows. Away from the planets the camera turns as usual. */
  let dragOn = false;
  let dragK = -1;
  let dragStart = 0;
  let dragOut = "";
  function setDragOut(html: string) {
    dragOut = html;
    const out = panel.querySelector("[data-drag-out]");
    if (out) out.innerHTML = html;
  }
  function dragPick(e: PointerEvent): number {
    const r = glEl.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const jd = K.jdOf(simNow());
    let best = -1;
    let bd = 36;
    planets.forEach((_, k) => {
      const s = scene.screen(planetAt(k, jd));
      const d = s ? Math.hypot(s.x - x, s.y - y) : Infinity;
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    return best;
  }
  // Listened for on the whole page, as a planet's label lies on top of the canvas.
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!dragOn) return;
      const t = e.target as Node;
      if (t !== glEl && !labelBox.contains(t)) return;
      const k = dragPick(e);
      if (k < 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      dragK = k;
      setWarp(0);
      glEl.setPointerCapture(e.pointerId);
      document.body.classList.add("grabbing");
    },
    { capture: true },
  );
  glEl.addEventListener(
    "pointermove",
    (e) => {
      if (!dragOn || dragK < 0) return;
      e.stopImmediatePropagation();
      const to = throwXY(e);
      if (!to) return;
      const want = Math.atan2(to[1], to[0]);
      const [a, ecc] = planets[dragK].elements;
      let jd = K.jdOf(simNow());
      // Kepler's second law, a few times over, as the rate changes along the way.
      for (let i = 0; i < 4; i++) {
        const p = planetAt(dragK, jd);
        jd += daysFor(turn(Math.atan2(p[1], p[0]), want), hypot(p), a, ecc);
      }
      setTime(K.msOf(jd));
      const now = K.jdOf(simNow());
      setDragOut(
        `<b>${esc(bodyName(planets[dragK].name))}: ${dateNo(simNow())}</b> · ${shiftWords(now - dragStart)}`,
      );
    },
    { capture: true },
  );
  glEl.addEventListener(
    "pointerup",
    (e) => {
      if (dragK < 0) return;
      e.stopImmediatePropagation();
      dragK = -1;
      document.body.classList.remove("grabbing");
    },
    { capture: true },
  );
  /* «Lag din egen planet»: two sliders; the orbit drawn as a ring and the planet going round
     at the pace Kepler's third law gives it. It starts as a second Earth at 1.25 AU. */
  let myVa = 34.5;
  let myVm = 34.5;
  let myOn = false;
  let myFlown = false;
  const myEl = document.createElement("span");
  myEl.className = "label site visitor";
  myEl.innerHTML = `<i></i><b>${esc(tr("Din planet", "Your planet"))}</b>`;
  myEl.hidden = true;
  labelBox.appendChild(myEl);
  function myOutHtml(): string {
    const a = sliderAU(myVa);
    const crowd = crowdedBy(
      a,
      sliderMass(myVm),
      planets.map((p) => ({ name: p.name, a: p.elements[0] })),
    );
    return myPlanetOut(a, sliderMass(myVm), crowd ? bodyName(crowd.name) : null);
  }
  function drawMy(jd: number) {
    if (!myOn) return;
    const a = sliderAU(myVa);
    const angle = (2 * Math.PI * (jd - K.J2000)) / (a ** 1.5 * 365.25);
    const s = scene.screen([a * Math.cos(angle), a * Math.sin(angle), 0]);
    myEl.hidden = !s;
    if (s) myEl.style.transform = `translate(${s.x}px, ${s.y}px)`;
  }
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    const which = input.dataset.my;
    if (!which) return;
    if (which === "a") myVa = Number(input.value);
    else myVm = Number(input.value);
    myOn = true;
    const out = panel.querySelector("[data-my-out]");
    if (out) out.innerHTML = myOutHtml();
    const a = sliderAU(myVa);
    scene.setSketch("my", ring(a, 192), 0xa78bfa, { opacity: 0.9 });
    if (!myFlown) {
      myFlown = true;
      toggleFollow(false);
      scene.flyTo([0, 0, 0], Math.max(5, a * 3.2), 1500, [0.05, -0.3, 1]);
    }
  });
  /* «Solsystemets musikk»: a line out from the Sun; a planet crossing it strikes its note,
     and a ♪ shows by it for a moment. */
  let musicOn = false;
  // «Krymp solsystemet»: which ball the Sun becomes.
  let shrinkN = 1;
  let musicCtx: AudioContext | null = null;
  let musicOut: GainNode | null = null;
  const musicPrev = planets.map(() => 0);
  const musicUntil = planets.map(() => 0);
  const musicEls = planets.map(() => {
    const el = document.createElement("span");
    el.className = "label site visitor music-note";
    el.innerHTML = "<i></i><b>♪</b>";
    el.hidden = true;
    labelBox.appendChild(el);
    return el;
  });
  function drawMusic(jd: number) {
    if (!musicOn || !musicCtx || !musicOut) return;
    const now = performance.now();
    planets.forEach((pl, k) => {
      const p = planetAt(k, jd);
      const angle = Math.atan2(p[1], p[0]);
      if (crossed(musicPrev[k], angle)) {
        strike(musicCtx!, musicOut!, NOTES[pl.name] ?? 440);
        musicUntil[k] = now + 700;
      }
      musicPrev[k] = angle;
      const s = now < musicUntil[k] ? scene.screen(p) : null;
      musicEls[k].hidden = !s;
      if (s) musicEls[k].style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
  }
  function startMusic() {
    if (!musicCtx) {
      const Context =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      musicCtx = new Context();
      musicOut = musicCtx.createGain();
      musicOut.gain.value = 0.7;
      musicOut.connect(musicCtx.destination);
    }
    void musicCtx.resume();
    const jd = K.jdOf(simNow());
    planets.forEach((_, k) => {
      const p = planetAt(k, jd);
      musicPrev[k] = Math.atan2(p[1], p[0]);
    });
    musicOn = true;
    scene.setSketch("musicLine", [0, 0, 0, 40, 0, 0], 0xfde68a, { opacity: 0.8 });
    setWarp(8640000);
    toggleFollow(false);
    scene.flyTo([0, 0, 0], 16, 1500, [0, -0.02, 1]);
  }
  function stopMusic() {
    musicOn = false;
    scene.setSketch("musicLine", null);
    for (const el of musicEls) el.hidden = true;
    void musicCtx?.suspend();
  }
  /* The small planets: the records, worked out once, and the view that turns with Jupiter. */
  let beltRecords: ReturnType<typeof records> | null = null;
  const jupiterK = planets.findIndex((p) => p.name === "Jupiter");
  let spinOn = false;
  let spinLast = 0;
  const jupiterLon = (jd: number) => {
    const p = planetAt(jupiterK, jd);
    return Math.atan2(p[1], p[0]);
  };
  // The Hildas, in the 3:2 resonance with Jupiter, painted green while the view turns.
  const isHilda = (i: number) => D.a[i] > 3.7 && D.a[i] < 4.2 && D.e[i] < 0.3 && D.i[i] < 20;
  function paintHildas() {
    const green = lin("#4ade80");
    for (let i = 0; i < n; i++)
      if (isHilda(i)) {
        colors.set(green, i * 3);
        sizes[i] = Math.max(sizes[i], 5);
      }
    scene.setSmallColors(colors);
    scene.setSmallSizes(sizes);
  }
  // «Jordas følgesvenn»: Cruithne's loop over the coming year, seen turning with the Earth.
  let companionOn = false;
  const cruithne = D.name.indexOf("3753 Cruithne");
  function showCompanion(on: boolean) {
    companionOn = on && cruithne >= 0;
    if (!companionOn) {
      scene.setSketch("companion", null);
      scene.setSketch("companionEarth", null);
      return;
    }
    if (spinOn) stopSpin();
    drawCompanion(K.jdOf(simNow()));
    // The Earth's own orbit, for scale.
    scene.setSketch("companionEarth", ring(1, 192), 0x60a5fa, { opacity: 0.6 });
    setWarp(0);
    toggleFollow(false);
    scene.flyTo([0, 0, 0], 4.2, 1500, [0, -0.02, 1]);
  }
  function drawCompanion(jd: number) {
    if (!companionOn) return;
    if (state.mode !== "small") return showCompanion(false);
    const loop = inEarthFrame(
      (t) => smallAt(cruithne, t),
      (t) => planetAt(earthK, t),
      jd,
      365.25,
      400,
    );
    scene.setSketch("companion", loop, 0xf472b6, { opacity: 1, onTop: true });
  }
  function startSpin() {
    if (companionOn) showCompanion(false);
    spinOn = true;
    paintHildas();
    const jd = K.jdOf(simNow());
    spinLast = jupiterLon(jd);
    toggleFollow(false);
    // From above, Jupiter at the top of the screen.
    const p = planetAt(jupiterK, jd);
    scene.flyTo([0, 0, 0], 24, 1500, [-p[0] * 0.004, -p[1] * 0.004, 1]);
    setWarp(8640000);
  }
  function stopSpin() {
    spinOn = false;
    paint();
    scene.setSketch("spinLine", null);
  }
  function drawSpin(jd: number) {
    if (!spinOn) return;
    if (state.mode !== "small") return stopSpin();
    const lon = jupiterLon(jd);
    scene.turnView(turn(spinLast, lon));
    spinLast = lon;
    const p = planetAt(jupiterK, jd);
    scene.setSketch("spinLine", [0, 0, 0, ...p], 0xe3b98a, { opacity: 0.5 });
  }
  /* «Planetmøter»: the next meetings of the five bright planets in our sky and the next
     parade, worked out once a day of the clock. The one drawn: its lines of sight. */
  const BRIGHT_K = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"]
    .map((name) => planets.findIndex((p) => p.name === name))
    .filter((k) => k >= 0);
  const meetCache = { day: Number.NaN, list: [] as Meeting[], parade: null as Parade | null };
  const meetById = new Map<string, Meeting>();
  let meetOn = "";
  function meetBox(jd: number): string {
    const day = Math.floor(jd);
    if (meetCache.day !== day) {
      const at = BRIGHT_K.map(planetNow);
      meetCache.day = day;
      meetCache.list = meetings(at, earthNow, day, day + 730).slice(0, 5);
      meetCache.parade = parades(at, earthNow, day, day + 1460)[0] ?? null;
      for (const m of meetCache.list) meetById.set(meetingId(m), m);
    }
    const names = BRIGHT_K.map((k) => bodyName(planets[k].name));
    return meetingsHtml(meetCache.list, meetCache.parade, names, jd, meetOn);
  }
  /* «Sett fra jorda»: the next time a planet walks backwards in our sky, and the lines of
     sight that show why. */
  const retroCache = new Map<number, { day: number; loop: Loop }>();
  const earthNow = (t: number) => planetAt(earthK, t);
  const planetNow = (k: number) => (t: number) => K.planetPosition(planets[k].elements, t);
  function nextLoop(k: number): Loop | undefined {
    const day = Math.floor(K.jdOf(simNow()));
    const hit = retroCache.get(k);
    if (hit && hit.day === day) return hit.loop;
    const loop = loops(planetNow(k), earthNow, day, day + 900)[0];
    if (loop) retroCache.set(k, { day, loop });
    return loop;
  }
  /* «Best å se»: the next opposition of an outer planet (for Mars the next five), worked out
     once a day of the clock. */
  const oppCache = new Map<number, { day: number; list: Opposition[] }>();
  function nextOppositions(k: number): Opposition[] {
    const day = Math.floor(K.jdOf(simNow()));
    const hit = oppCache.get(k);
    if (hit && hit.day === day) return hit.list;
    const isMars = planets[k].name === "Mars";
    const list = oppositions(planetNow(k), earthNow, day, day + (isMars ? 3700 : 800)).slice(
      0,
      isMars ? 5 : 1,
    );
    oppCache.set(k, { day, list });
    return list;
  }
  /* «Foran sola»: the transits of Mercury and Venus from 2000 to 2130, worked out once. */
  const transitCache = new Map<number, SunTransit[]>();
  const transitDate = new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  function transitsAround(k: number): { last: SunTransit | null; next: SunTransit | null } {
    let list = transitCache.get(k);
    if (!list) {
      list = transits(
        planetNow(k),
        earthNow,
        K.jdOf(Date.UTC(2000, 0, 1)),
        K.jdOf(Date.UTC(2130, 0, 1)),
      );
      transitCache.set(k, list);
    }
    const jd = K.jdOf(simNow());
    const next = list.find((t) => t.end >= jd) ?? null;
    const before = list.filter((t) => t.end < jd);
    return { next, last: before[before.length - 1] ?? null };
  }
  function transitBox(k: number) {
    const { last, next } = transitsAround(k);
    return transitHtml(
      bodyName(planets[k].name),
      next,
      last ? transitDate.format(K.msOf(last.middle)) : tr("før 2000", "before 2000"),
    );
  }
  // Through the eyepiece: the planet's true size, phase, rings and moons, at the clock's time.
  let scopeN = 2;
  // The gravity assist past Jupiter: how close (slider) and which side.
  let slingV = 30;
  let slingBehind = true;
  function slingDraw() {
    const out = panel.querySelector("[data-sling-out]");
    const rj = sliderRj(slingV);
    const f = flyby(rj, slingBehind);
    if (out) out.innerHTML = slingSvg(f, rj) + slingOut(f, rj);
  }
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-sling]")) return;
    slingV = Number(input.value);
    slingDraw();
  });
  function scopeSky(k: number, jd: number) {
    const name = planets[k].name;
    return skyView(
      planetAt(k, jd),
      planetAt(earthK, jd),
      radiusAU[k] * (AU_M / 1000),
      name === "Saturn" ? planetAxes(name, jd)[1] : null,
      moons
        .filter((_, j) => parentK[j] === k)
        .map((m) => ({
          name: bodyName(m.name),
          rel: K.moonPosition(m, jd),
          rKm: m.radius ?? 10,
        })),
    );
  }
  function scopeBox(k: number) {
    const name = planets[k].name;
    const jd = K.jdOf(simNow());
    return telescopeHtml(bodyName(name), scopeSky(k, jd), scopeN, PLANET_COLORS[name]);
  }
  function scopeLive(jd: number) {
    const sel = state.selection;
    const box = panel.querySelector<HTMLElement>("[data-scope]");
    if (!box || !sel || sel.kind !== "planet") return;
    const name = planets[sel.k].name;
    box.innerHTML = scopeInner(bodyName(name), scopeSky(sel.k, jd), scopeN, PLANET_COLORS[name]);
  }
  // The ruler: from the chosen planet to the Sun or another planet (−1 is the Sun).
  let rulerTo = -1;
  let rulerFrom = -1;
  const rulerEnd = (t: number, jd: number): Vector => (t < 0 ? [0, 0, 0] : planetAt(t, jd));
  const rulerName = (t: number) => (t < 0 ? tr("sola", "the Sun") : bodyName(planets[t].name));
  const rulerOrbit = (t: number) =>
    t < 0 ? { a: 0, e: 0 } : { a: planets[t].elements[0], e: planets[t].elements[1] };
  function rulerInner(k: number, to: number, jd: number) {
    const a = planetAt(k, jd);
    const b = rulerEnd(to, jd);
    const au = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return rulerOut(
      bodyName(planets[k].name),
      rulerName(to),
      au,
      orbitSpan(rulerOrbit(k), rulerOrbit(to)),
    );
  }
  function rulerBox(k: number) {
    if (rulerFrom !== k) rulerFrom = -1;
    const to = rulerFrom === k ? rulerTo : k === earthK ? -1 : earthK;
    const ends = [
      { k: -1, name: tr("Sola", "The Sun"), color: "#fde68a" },
      ...planets
        .map((p, j) => ({ k: j, name: bodyName(p.name), color: PLANET_COLORS[p.name] }))
        .filter((e) => e.k !== k),
    ];
    return rulerHtml(
      bodyName(planets[k].name),
      ends,
      to,
      rulerFrom === k,
      rulerInner(k, to, K.jdOf(simNow())),
    );
  }
  const rulerEl = document.createElement("span");
  rulerEl.className = "label site visitor";
  rulerEl.hidden = true;
  labelBox.appendChild(rulerEl);
  function drawRuler(jd: number) {
    const sel = state.selection;
    const on = rulerFrom >= 0 && sel?.kind === "planet" && sel.k === rulerFrom;
    if (!on) {
      if (!rulerEl.hidden) {
        rulerEl.hidden = true;
        scene.setSketch("ruler", null);
      }
      return;
    }
    const a = planetAt(rulerFrom, jd);
    const b = rulerEnd(rulerTo, jd);
    scene.setSketch("ruler", [...a, ...b], 0x67e8f9, { opacity: 1, onTop: true });
    const s = scene.screen([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    rulerEl.hidden = !s;
    if (s) {
      const au = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      rulerEl.innerHTML = `<i></i><b>${nf2.format(au)} AU</b>`;
      rulerEl.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    const box = panel.querySelector<HTMLElement>("[data-ruler]");
    if (box && tick % 15 === 0) box.innerHTML = rulerInner(rulerFrom, rulerTo, jd);
  }
  function oppBox(k: number) {
    return oppositionHtml(
      bodyName(planets[k].name),
      nextOppositions(k),
      radiusAU[k] * (AU_M / 1000),
      planets[k].name === "Mars",
    );
  }
  function retroBox(k: number) {
    const loop = nextLoop(k);
    if (!loop) return "";
    const path = skyPath(planetNow(k), earthNow, loop, loopPad(loop));
    return retroHtml(bodyName(planets[k].name), loop, path, k < earthK, K.jdOf(simNow()));
  }
  function showRetro(k: number | null) {
    const loop = k === null ? undefined : nextLoop(k);
    if (k === null || !loop) {
      for (const key of ["retro-lines", "retro-sky", "retro-planet", "retro-earth"])
        scene.setSketch(key, null);
      return;
    }
    const pad = loopPad(loop);
    const step = Math.max(2, Math.round((loop.end - loop.start + 2 * pad) / 26));
    const s = sightLines(planetNow(k), earthNow, loop, pad, step);
    scene.setSketch("retro-lines", s.pairs, 0x93c5fd, { pairs: true, opacity: 0.35 });
    scene.setSketch("retro-sky", s.ends, 0xf87171, { opacity: 0.95 });
    scene.setSketch("retro-planet", s.planet, 0xfbbf24, { opacity: 0.9 });
    scene.setSketch("retro-earth", s.earth, 0x60a5fa, { opacity: 0.9 });
  }
  /* «Reis dit»: the Hohmann transfer from the Earth and its next window. The Earth here is
     the barycentre, as the transfer starts from the Earth's orbit. */
  const tripCache = new Map<number, { day: number; launch: number }>();
  const baryNow = (t: number) => K.planetPosition(planets[earthK].elements, t);
  function tripOf(k: number) {
    const jd = K.jdOf(simNow());
    const el = K.planetElements(planets[k].elements, jd);
    const h = hohmann(K.planetElements(planets[earthK].elements, jd).a, el.a);
    const day = Math.floor(jd);
    let hit = tripCache.get(k);
    if (!hit || hit.day !== day) {
      const lead = leadAngle(h.days, K.periodYears(el.a) * 365.25);
      hit = { day, launch: nextWindow(planetNow(k), baryNow, lead, day, 4000) };
      tripCache.set(k, hit);
    }
    return Number.isNaN(hit.launch) ? null : { h, launch: hit.launch };
  }
  function tripBox(k: number) {
    const t = tripOf(k);
    const name = bodyName(planets[k].name);
    return t ? tripHtml(planets[k].name, name, t.h, t.launch) : "";
  }
  /* «Stå der»: the camera set down on the ground of the locked world, looking at the Sun, the
     planet it circles or the Earth, low over the horizon. Esc or a new target steps off. */
  type View = "sun" | "parent" | "earth";
  let standOn: { sel: Sel; view: View; radius: number } | null = null;
  function standRadius(sel: Sel): number {
    if (sel.kind === "planet") return (planets[sel.k].radius ?? 0) / 1000 / AU_KM;
    if (sel.kind === "moon") return (moons[sel.k].radius ?? 0) / AU_KM;
    if (sel.kind === "small") return (D.diameter[sel.k] ?? 0) / 2 / AU_KM;
    return 0;
  }
  function viewsOf(sel: Sel): View[] {
    const out: View[] = ["sun"];
    if (sel.kind === "moon") out.push("parent");
    const home = sel.kind === "planet" ? sel.k === earthK : sel.kind === "moon" && sel.k === moonK;
    if (!home) out.push("earth");
    return out;
  }
  function viewTarget(view: View, sel: Sel, jd: number): Vector {
    if (view === "sun") return [0, 0, 0];
    if (view === "parent" && sel.kind === "moon") return posOf(parentSel(sel.k), jd) ?? [0, 0, 0];
    return planetAt(earthK, jd);
  }
  function viewName(view: View, sel: Sel) {
    if (view === "sun") return tr("Se mot sola", "Face the Sun");
    if (view === "earth") return tr("Se mot jorda", "Face the Earth");
    return sel.kind === "moon"
      ? tr(`Se mot ${bodyName(moons[sel.k].parent)}`, `Face ${bodyName(moons[sel.k].parent)}`)
      : "";
  }
  function standBox(sel: Sel) {
    if (!(standRadius(sel) > 0)) return "";
    const giant =
      sel.kind === "planet" &&
      ["Jupiter", "Saturn", "Uranus", "Neptune"].includes(planets[sel.k].name);
    return `<div class="kicker" style="margin-top:14px">${tr("Stå der", "Stand there")}</div>
      <p class="muted">${
        giant
          ? tr(
              "Det finnes ingen bakke her: kameraet svever over skytoppene og ser",
              "There is no ground here: the camera hovers over the cloud tops and looks",
            )
          : tr(
              "Kameraet settes ned på bakken og ser",
              "The camera is set down on the ground and looks",
            )
      } ${tr("mot det du velger, lavt over horisonten. Esc går av.", "towards what you pick, low over the horizon. Esc steps off.")}</p>
      <div class="row stand-row">${viewsOf(sel)
        .map(
          (v) =>
            `<button type="button" class="btn" data-act="stand" data-view="${v}" aria-pressed="false">${viewName(v, sel)}</button>`,
        )
        .join("")}</div>
      <p class="note" data-stand-note hidden></p>`;
  }
  function placeStand(jd: number) {
    if (!standOn) return;
    const c = posOf(standOn.sel, jd);
    if (!c) return;
    scene.stand(standPose(c, standOn.radius, viewTarget(standOn.view, standOn.sel, jd)));
  }
  function stopStand() {
    if (!standOn) return;
    const c = posOf(standOn.sel, K.jdOf(simNow()));
    scene.stand(null, c ?? undefined, 4);
    standOn = null;
    document.body.classList.remove("standing");
    $$('[data-act="stand"]').forEach((b) => b.setAttribute("aria-pressed", "false"));
    $$("[data-stand-note]").forEach((note) => (note.hidden = true));
  }
  function startStand(sel: Sel, view: View) {
    const radius = standRadius(sel);
    const jd = K.jdOf(simNow());
    const c = posOf(sel, jd);
    if (!c || !(radius > 0)) return;
    toggleFollow(false);
    standOn = { sel, view, radius };
    document.body.classList.add("standing");
    placeStand(jd);
    const t = viewTarget(view, sel, jd);
    const dist = hypot([t[0] - c[0], t[1] - c[1], t[2] - c[2]]);
    const r =
      view === "sun"
        ? 695700 / AU_KM
        : view === "earth"
          ? 6371 / AU_KM
          : (planets[parentK[sel.k]]?.radius ?? 1188300) / 1000 / AU_KM;
    const name =
      view === "parent" && sel.kind === "moon" ? bodyName(moons[sel.k].parent) : bodyName("Earth");
    $$('[data-act="stand"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.view === view)),
    );
    $$("[data-stand-note]").forEach((note) => {
      note.hidden = false;
      note.textContent = viewNote(view, angularSize(r, dist), name);
    });
  }
  /* «Skygger på X»: the next times a moon's shadow crosses the planet, looked for over the
     next days (longer for the slow moons of the outer planets). */
  const SHADOW_DAYS: Record<string, number> = {
    Mars: 1,
    Jupiter: 3,
    Saturn: 16,
    Uranus: 30,
    Neptune: 30,
  };
  let shadowList: Transit[] = [];
  function shadowBox(k: number) {
    const name = planets[k].name;
    const days = SHADOW_DAYS[name];
    const js = moonsOf(name);
    if (!days || !js.length) return "";
    const jd = K.jdOf(simNow());
    shadowList = shadowTransits(
      (t) => planetAt(k, t),
      js.map((j) => (t: number) => moonAt(j, t)),
      radiusAU[k],
      jd,
      jd + days,
    ).slice(0, 5);
    return shadowsHtml(bodyName(name), shadowList, (i) => bodyName(moons[js[i]].name));
  }
  const clockBox = (sel: Sel) => {
    const c = clockOf(sel);
    return c ? clockHtml(c, bodyName) : "";
  };

  // The Lagrange points of a planet, and who is parked at them or swarms round them.
  const lagLabel = () =>
    lagOn
      ? tr("Skjul Lagrange-punktene", "Hide the Lagrange points")
      : tr("Vis Lagrange-punktene", "Show the Lagrange points");
  const TROJANS: Record<string, [string, string]> = {
    Mercury: ["Ingen kjente trojanere ennå.", "No known trojans yet."],
    Venus: [
      "Én kjent følger Venus en stund ved L4: 2013 ND15.",
      "One known follows Venus for a while at L4: 2013 ND15.",
    ],
    Earth: [
      "To kjente trojanere, begge ved L4: 2010 TK7 og 2020 XL5. Ved L1, mot sola, står SOHO, ACE, Wind, DSCOVR og Aditya-L1 og ser på sola uten at jorda er i veien. Ved L2, på nattsiden, står James Webb og Euclid: der er sola, jorda og månen i samme retning, så teleskopet kan skjerme seg mot alle tre på en gang.",
      "Two known trojans, both at L4: 2010 TK7 and 2020 XL5. At L1, towards the Sun, SOHO, ACE, Wind, DSCOVR and Aditya-L1 watch the Sun with Earth never in the way. At L2, on the night side, are James Webb and Euclid: there the Sun, Earth and Moon lie in one direction, so the telescope can shield itself from all three at once.",
    ],
    Mars: [
      "En håndfull kjente trojanere, de fleste ved L5, som 5261 Eureka.",
      "A handful of known trojans, most at L5, such as 5261 Eureka.",
    ],
    Jupiter: [
      "Tusenvis, i to svermer: «grekerne» ved L4 og «trojanerne» ved L5. NASAs Lucy flyr forbi flere av dem fra 2027.",
      "Thousands, in two swarms: the Greeks at L4 and the Trojans at L5. NASA's Lucy flies past several of them from 2027.",
    ],
    Saturn: ["Ingen kjente trojanere ennå.", "No known trojans yet."],
    Uranus: [
      "To kjente, begge ved L4: 2011 QF99 og 2014 YX49.",
      "Two known, both at L4: 2011 QF99 and 2014 YX49.",
    ],
    Neptune: ["Rundt tretti kjente, ved både L4 og L5.", "About thirty known, at both L4 and L5."],
  };
  function lagrangeHtml(k: number) {
    const name = planets[k].name;
    const a = hypot(planetAt(k, K.jdOf(simNow())));
    const l1 = (a * Math.cbrt(massRatio(name) / 3) * AU_M) / 1e9;
    const t = TROJANS[name];
    return `<div class="kicker" style="margin-top:14px">${tr("Lagrange-punktene", "The Lagrange points")}</div>
      <p>${tr(
        `Fem steder der tyngden fra sola og ${esc(bodyName(name))} og farten rundt sola går opp, så noe kan følge planeten uten å drive bort. L1 og L2 ligger på linja mot sola, ${nf1.format(l1)} millioner km fra planeten; L3 på andre siden av sola; L4 og L5 60° foran og bak i banen. L4 og L5 er stabile: der samler det seg asteroider, trojanere.`,
        `Five places where the pull of the Sun and ${esc(bodyName(name))} and the speed round the Sun balance, so something can keep pace with the planet without drifting away. L1 and L2 lie on the line to the Sun, ${nf1.format(l1)} million km from the planet; L3 across the Sun; L4 and L5 60° ahead and behind along the orbit. L4 and L5 are stable: asteroids gather there, the trojans.`,
      )}</p>
      ${t ? `<p>${tr(...t)}</p>` : ""}
      <div class="row"><button type="button" class="btn" data-act="lagrange" data-dock aria-pressed="${lagOn}">${lagLabel()}</button>${name === "Jupiter" ? `<button type="button" class="btn ghost" data-act="trojans" aria-pressed="${state.group === TROJAN_GROUP}">${tr("Vis bare trojanerne", "Show only the trojans")}</button>` : ""}</div>
      <p class="note">${tr("Zoom inn mot planeten for å se L1 og L2 skilt fra den.", "Zoom in on the planet to see L1 and L2 apart from it.")}</p>`;
  }

  // Parker Solar Probe and Solar Orbiter: their next closest passes, from JPL's path.
  function diveBox(k: number) {
    const c = craft[k];
    if (c.id !== -96 && c.id !== -144) return "";
    const jd = K.jdOf(simNow());
    const to = Math.min(K.J2000 + c.t1, jd + 400);
    if (jd < K.J2000 + c.t0 || jd >= to) return "";
    return diveHtml(perihelia((t) => craftAt(k, t) ?? [0, 0, 0], jd, to));
  }

  function nearDossier(sel: Sel) {
    const o = near.objects[sel.k];
    const r = o.risk;
    const size = o.diameter
      ? `${o.diameter < 1 ? `${nf.format(Math.round(o.diameter * 1000))} m` : `${nf1.format(o.diameter)} km`} <span class="muted">${tr("(målt eller anslått av NASA)", "(measured or estimated by NASA)")}</span>`
      : o.diameterRange
        ? `${tr("omtrent", "about")} ${nf.format(Math.round(o.diameterRange[0] * 1000))}–${nf.format(Math.round(o.diameterRange[1] * 1000))} m <span class="muted">${tr("(fra lysstyrken: lys eller mørk overflate)", "(from its brightness: light or dark surface)")}</span>`
        : tr("ukjent", "unknown");
    const odds = r ? `1 ${tr("av", "in")} ${nf.format(Math.round(1 / r.probability))}` : null;
    const passes = o.approaches
      .map((a, j) => {
        const ms = K.msOf(a.jd);
        const watch =
          ms < T_MAX && ms > T_MIN
            ? `<button type="button" class="btn small" data-act="passage" data-j="${j}">${tr("Se den", "Watch it")}</button>`
            : "";
        return `<tr title="${nf1.format(a.speed)} km/s ${tr("i forhold til jorda", "relative to Earth")}"><td>${esc(dateNo(ms, { day: "numeric", month: "short", year: "numeric" }))}</td><td>${nf1.format(a.distance / LD_AU)} × ${tr("månen", "the Moon")}</td><td>${nf.format(Math.round(a.distance * AU_KM))} km</td>
        <td>${watch}</td></tr>`;
      })
      .join("");
    const risk = r
      ? `<div class="risk"><div class="kicker">${tr("Sjansen for treff, ifølge NASA", "Chance of impact, according to NASA")}</div>
          <p>${tr(`<b>${odds}</b> til sammen, fordelt på ${nf.format(r.impacts)} mulige treff ${esc(r.years)}.`, `<b>${odds}</b> in total, spread over ${nf.format(r.impacts)} possible impacts ${esc(r.years)}.`)}</p>
          ${facts([
            [tr("Torino-skalaen", "Torino scale"), esc(TORINO[r.torino] ?? r.torino), true],
            [
              tr("Palermo-skalaen", "Palermo scale"),
              `${nf2.format(r.palermo)} <span class="muted">${tr("(under −2: ingen grunn til bekymring; 0: like stor fare som bakgrunnen av ukjente objekter)", "(below −2: no cause for concern; 0: as hazardous as the background of unknown objects)")}</span>`,
              true,
            ],
            r.speed
              ? [
                  tr("Fart mot jorda", "Speed towards Earth"),
                  `${nf1.format(r.speed)} km/s <span class="muted">${tr("(før jordas tyngdekraft trekker den inn)", "(before Earth&#39;s gravity pulls it in)")}</span>`,
                  true,
                ]
              : null,
            [tr("Sist sett", "Last seen"), r.lastSeen],
          ])}
          <p class="note">${tr("Tallene kommer fra NASAs overvåking (Sentry). De bygger på observasjonene så langt, og nesten alltid faller sjansen til null når banen blir bedre kjent.", "The numbers come from NASA&#39;s monitoring (Sentry). They rest on the observations so far, and almost always the chance drops to zero once the orbit is better known.")}</p></div>`
      : "";
    const approaches = o.approaches.length
      ? `<div class="kicker" style="margin-top:12px">${tr("Nærpasseringer", "Close approaches")}</div><table class="planets"><tbody>${passes}</tbody></table>
          ${o.name.includes("Apophis") ? apophisNote(Date.now()) : ""}
          <p class="note">${tr("Avstander og datoer er NASAs (CAD). Siden tegner banen enklere, uten jordas dragning, så selve passeringen i bildet er omtrentlig.", "Distances and dates are NASA&#39;s (CAD). The page draws the orbit more simply, without Earth&#39;s pull, so the approach in the picture is approximate.")}</p>`
      : "";
    const [a, e] = o.elements;
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Nær jorda", "Near Earth")}${o.pha ? tr(" · potensielt farlig", " · potentially hazardous") : ""}</div><h2>${esc(o.name)}</h2>
        ${liveBox([tr("Fra jorda", "From Earth"), tr("Fra sola", "From the Sun"), tr("Fart", "Speed")])}${panelButtons()}
        <div class="row"><button type="button" class="btn primary" data-act="impact">${tr("Hva om den traff? ▸", "What if it hit? ▸")}</button></div>
        ${risk}${approaches}
        ${facts([
          [tr("Størrelse", "Size"), size, true],
          o.H !== null ? [tr("Absolutt størrelse", "Absolute magnitude"), nf1.format(o.H)] : null,
          [
            tr("Avstand fra sola", "Distance from the Sun"),
            `${nf2.format(a * (1 - e))}–${nf2.format(a * (1 + e))} AU`,
          ],
          [tr("Omløpstid", "Orbital period"), years(K.periodYears(a))],
        ])}
        <div id="wiki" class="wiki"></div>`;
    const named = /^\d+ [A-Za-z]/.test(o.name);
    void tell(
      sel,
      named
        ? [
            ["no", o.name],
            ["no", o.name.replace(/^\d+ /, "")],
            ["en", o.name.replace(" ", "_"), FROM_ENGLISH],
          ]
        : [],
      named ? NO_ARTICLE : NO_NAME,
    );
  }

  function smallDossier(sel: Sel) {
    const i = sel.k;
    const a = D.a[i];
    const e = D.e[i];
    const diameter = D.diameter[i];
    const albedo = D.albedo[i];
    const H = D.H[i];
    const epoch = K.msOf(K.J2000 + D.epoch[i]);
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${D.dwarf[i] ? tr("Dvergplanet", "Dwarf planet") : esc(GROUP_ONE[D.group[i]])}</div><h2>${esc(D.name[i])}</h2>
        ${liveBox([tr("Fra sola", "From the Sun"), tr("Fra jorda", "From Earth"), tr("Fart", "Speed")])}${panelButtons()}
        ${facts([
          ["Type", className(D.class[i])],
          [
            tr("Avstand fra sola", "Distance from the Sun"),
            `${nf2.format(a * (1 - e))}–${nf2.format(a * (1 + e))} AU`,
          ],
          [tr("Omløpstid", "Orbital period"), years(K.periodYears(a))],
          [tr("Banehelning", "Inclination"), `${nf2.format(D.i[i])}°`],
          [tr("Eksentrisitet", "Eccentricity"), nf3.format(e)],
          diameter !== null ? ["Diameter", `${nf1.format(diameter)} km`] : null,
          albedo !== null
            ? [
                "Albedo",
                `${nf2.format(albedo)} <span class="muted">${tr("(andel lys den kaster tilbake)", "(share of light it reflects)")}</span>`,
                true,
              ]
            : null,
          H !== null
            ? [
                tr("Absolutt størrelse", "Absolute magnitude"),
                `${nf1.format(H)} <span class="muted">${tr("(lavere er større og lysere)", "(lower is bigger and brighter)")}</span>`,
                true,
              ]
            : null,
          D.pha[i]
            ? [
                tr("Potensielt farlig", "Potentially hazardous"),
                tr(
                  `Ja <span class="muted">(kan komme nærmere jordbanen enn 7,5 mill. km og er stor nok til å gjøre skade; det betyr ikke at den er på vei hit)</span>`,
                  `Yes <span class="muted">(can come closer to Earth&#39;s orbit than 7.5 million km and is big enough to do damage; it does not mean it is heading here)</span>`,
                ),
                true,
              ]
            : null,
          [
            tr("Banen gjelder fra", "Orbit valid from"),
            `${dateNo(epoch)}<br><span class="muted">${tr("Lenger fra denne datoen er posisjonen mer omtrentlig.", "Further from this date the position is more approximate.")}</span>`,
            true,
          ],
        ])}
        ${showerNote(D.name[i], planets[earthK], Date.now())}
        ${D.dwarf[i] ? weighHtml(D.name[i].replace(/^\d+ /, ""), bodyName) : ""}
        ${D.dwarf[i] ? clockBox(sel) : ""}
        ${D.dwarf[i] ? interiorHtml(D.name[i].replace(/^\d+ /, "")) : ""}
        ${D.dwarf[i] ? standBox(sel) : ""}
        ${i === plutoK ? moonList("Pluto") : ""}
        ${D.dwarf[i] ? galleryBox(D.name[i].replace(/^\d+ /, "")) : ""}
        <div id="wiki" class="wiki"></div>`;
    gallery.fill();
    const t = D.wiki[i];
    void tell(sel, t ? titles(t.replace("_", " "), t) : [], t ? NO_ARTICLE : NO_NAME);
  }

  // ---------- the moons of the locked planet ----------
  const periodText = (j: number, f = nf1) =>
    moonPeriod[j] < 2
      ? `${nf1.format(moonPeriod[j] * 24)} ${tr("timer", "hours")}`
      : `${f.format(moonPeriod[j])} ${tr("dager", "days")}`;
  const parentSel = (j: number): Sel =>
    parentK[j] >= 0 ? { kind: "planet", k: parentK[j] } : { kind: "small", k: plutoK };
  const moonsOf = (parent: string) => moons.flatMap((m, j) => (m.parent === parent ? [j] : []));
  /* The moons of `parent` as a list: tap one to mark it on the screen and read about it; at a
     moon (`here`), its brothers and sisters and the way back to the planet. */
  function moonList(parent: string, here = -1) {
    const list = moonsOf(parent);
    const known = KNOWN_MOONS[parent] ?? list.length;
    if (!list.length)
      return known === 0
        ? `${kicker(tr("Måner", "Moons"))}<p class="muted small">${tr(`${bodyName(parent)} har ingen måner.`, `${bodyName(parent)} has no moons.`)}</p>`
        : "";
    const back =
      here >= 0
        ? `<div class="row"><button type="button" class="btn ghost" data-pick="${parentSel(here).kind}:${parentSel(here).k}">← ${esc(bodyName(parent))}</button></div>`
        : "";
    if (here >= 0 && list.length === 1) return back;
    const head =
      known > list.length
        ? tr(
            `Månene · ${list.length} av ${known} kjente`,
            `The moons · ${list.length} of ${known} known`,
          )
        : tr("Månene", "The moons");
    const note =
      here >= 0
        ? tr(
            "Trykk på en annen måne for å se hvor den er nå.",
            "Tap another moon to see where it is now.",
          )
        : tr(
            "Trykk på en måne for å se hvor den er og lese om den. Kameraet trekker seg litt ut, så du ser den sammen med planeten.",
            "Tap a moon to see where it is and read about it. The camera pulls back a little, so you see it together with the planet.",
          );
    const rest =
      known > list.length
        ? `<p class="muted small">${tr(`De andre ${known - list.length} er små, de fleste bare noen få kilometer, og vises ikke her.`, `The other ${known - list.length} are small, most only a few kilometres across, and are not shown here.`)}</p>`
        : "";
    const row = (j: number) => {
      const m = moons[j];
      const me = j === here;
      return `<li><button type="button"${me ? ' aria-current="true"' : ` data-act="spot" data-j="${j}" aria-pressed="false"`}><span><i class="dot" style="background:${moonColor(m.name)}"></i>${esc(bodyName(m.name))}${me ? ` <em>${tr("du er her", "you are here")}</em>` : ""}</span><small>⌀ ${nf.format(Math.round((m.radius ?? 0) * 2))} km · ${periodText(j)}</small></button><div class="moon-card" data-card="${j}" hidden></div></li>`;
    };
    return `${kicker(head)}<p class="muted small">${note}</p><ul class="list moons">${list.map(row).join("")}</ul>${rest}${back}`;
  }
  function moonCard(j: number) {
    const m = moons[j];
    const pk = parentK[j];
    const pr = pk >= 0 ? (planets[pk].radius ?? 0) / 1000 : (PLUTO_R * AU_M) / 1000;
    return `${moonFact(m.name) ? `<p>${esc(moonFact(m.name))}</p>` : ""}${facts([
      [
        `${tr("Avstand fra", "Distance from")} ${m.parent === "Earth" ? tr("jorda", "Earth") : bodyName(m.parent)}`,
        `${nf.format(Math.round(m.a[0] / 100) * 100)} km <span class="muted">(${nf1.format(m.a[0] / pr)} × ${tr("planetens radius", "the planet's radius")})</span>`,
        true,
      ],
      ["Diameter", `${nf.format(Math.round((m.radius ?? 0) * 2))} km`],
      [tr("Omløpstid", "Orbital period"), periodText(j, nf2)],
    ])}<div class="row"><button type="button" class="btn primary" data-act="moonfly" data-j="${j}">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn ghost" data-act="spot" data-j="${j}">${tr("Lukk", "Close")}</button></div>`;
  }
  // Mark a moon (or unmark it), open its card, and pull back so it is in the picture with its
  // planet.
  function spot(j: number) {
    state.spot = state.spot === j ? -1 : j;
    $$('[data-act="spot"][aria-pressed]').forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.j) === state.spot)),
    );
    $$("[data-card]", panel).forEach((c) => {
      const on = Number(c.dataset.card) === state.spot;
      c.hidden = !on;
      c.innerHTML = on ? moonCard(state.spot) : "";
      if (on) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    if (state.spot < 0 || !same(state.selection, parentSel(state.spot))) return;
    const p = posOf(state.selection, K.jdOf(simNow()));
    // Far enough out that the orbit fits in the free part of the screen, between the panels.
    const box = freeBox();
    const cx = scene.width / 2;
    const cy = scene.height / 2;
    const half = Math.min(cx - box.l, box.r - cx, cy - box.t, box.b - cy);
    const focal = scene.height / 2 / Math.tan((scene.camera.fov * Math.PI) / 360);
    const need =
      ((moons[state.spot].a[0] * 1.1) / AU_KM) *
      Math.min(6, Math.max(2.6, focal / Math.max(80, half)));
    if (p && viewD() < need * 0.9) {
      if (!state.following) toggleFollow(true);
      scene.flyTo(p, need, 1600);
    }
  }

  /* The moons as a row of buttons at the bottom of the picture, there as soon as a planet (or
     Pluto) is picked; at a moon, its brothers and sisters and the way back. */
  const moonBarEl = $("#moonbar");
  // The free part of the screen for the ring and arrow, measured in the frame.
  let spotBox: ScreenBox | null = null;
  function moonBar(sel: Sel | null) {
    const parent =
      sel?.kind === "planet"
        ? planets[sel.k].name
        : isPluto(sel)
          ? "Pluto"
          : sel?.kind === "moon"
            ? moons[sel.k].parent
            : null;
    const list = parent ? moonsOf(parent) : [];
    moonBarEl.hidden = !list.length;
    spotBox = null;
    if (!sel || !parent || !list.length) {
      moonBarEl.innerHTML = "";
      return;
    }
    const here = sel.kind === "moon" ? sel.k : -1;
    const name = bodyName(parent);
    const of =
      parent === "Earth"
        ? tr("Jordas måne", "Earth's moon")
        : list.length === 1
          ? tr(`Månen til ${name}`, `${name}'s moon`)
          : tr(`Månene til ${name}`, `${name}'s moons`);
    const chip = (j: number) => {
      const dot = `<i class="dot" style="background:${moonColor(moons[j].name)}"></i>`;
      return j === here
        ? `<button type="button" class="chip" aria-current="true">${dot}${esc(bodyName(moons[j].name))}</button>`
        : `<button type="button" class="chip" data-act="spot" data-j="${j}" aria-pressed="false" title="${tr("Vis hvor den er, og les om den", "Show where it is and read about it")}">${dot}${esc(bodyName(moons[j].name))}</button>`;
    };
    const back =
      here >= 0
        ? `<button type="button" class="chip back" data-pick="${parentSel(here).kind}:${parentSel(here).k}">← ${esc(name)}</button>`
        : "";
    moonBarEl.innerHTML = `${back}<span class="mb-title">${of}</span>${list.map(chip).join("")}`;
  }

  function dossierLive(jd: number) {
    const live = document.querySelector("#live");
    const sel = state.selection;
    if (!live || !sel) return;
    const p = posOf(sel, jd);
    if (!p) {
      const before = jd < K.J2000 + (craft[sel.k]?.t0 ?? 0);
      live.innerHTML = `<div class="wide"><span>${tr("Ingen banedata", "No orbit data")}</span><b>${before ? tr("før oppskytingen", "before launch") : tr("etter at JPL-banen slutter", "after the JPL orbit ends")}</b></div>`;
      return;
    }
    const e = planetAt(earthK, jd);
    const fromSun = hypot(p);
    const fromEarth = distance(p, e);
    const a = posOf(sel, jd - 0.5);
    const b = posOf(sel, jd + 0.5);
    const speed = a && b ? (distance(a, b) * AU_KM) / 86400 : null;
    const speedText = speed === null ? "–" : `${nf1.format(speed)} km/s`;
    const FROM_SUN = tr("Fra sola", "From the Sun");
    const FROM_EARTH = tr("Fra jorda", "From Earth");
    const SPEED = tr("Fart", "Speed");
    let cells: [string, string][];
    if (sel.kind === "sun")
      cells = [
        [FROM_EARTH, `${nf3.format(fromEarth)} AU`],
        [tr("Lyset bruker", "Light takes"), signal(fromEarth * LIGHT_S_PER_AU)],
      ];
    else if (sel.kind === "planet" && sel.k === earthK)
      cells = [
        [FROM_SUN, `${nf3.format(fromSun)} AU`],
        [SPEED, speedText],
        [tr("Lyset fra sola", "Sunlight takes"), signal(fromSun * LIGHT_S_PER_AU)],
      ];
    else if (sel.kind === "planet" || sel.kind === "craft")
      cells = [
        [FROM_SUN, `${nf2.format(fromSun)} AU`],
        sel.kind === "planet" ? [FROM_EARTH, `${nf2.format(fromEarth)} AU`] : [SPEED, speedText],
        [tr("Signal fra jorda", "Signal from Earth"), signal(fromEarth * LIGHT_S_PER_AU)],
      ];
    else if (sel.kind === "moon") {
      const m = moons[sel.k];
      const fromParent = distance(p, parentAt(sel.k, jd)) * AU_KM;
      const a2 = K.moonPosition(m, jd - 0.01);
      const b2 = K.moonPosition(m, jd + 0.01);
      const orbital = (distance(a2, b2) * AU_KM) / 1728;
      const atEarth = m.parent === "Earth";
      cells = [
        [
          atEarth ? FROM_EARTH : `${tr("Fra", "From")} ${bodyName(m.parent)}`,
          `${nf.format(Math.round(fromParent))} km`,
        ],
        [
          FROM_EARTH,
          atEarth
            ? `${nf1.format(fromParent / 299792.458)} ${tr("lyssekunder", "light seconds")}`
            : `${nf2.format(fromEarth)} AU`,
        ],
        [tr("Fart rundt", "Orbital speed"), `${nf2.format(orbital)} km/s`],
      ];
    } else if (sel.kind === "near")
      cells = [
        [
          FROM_EARTH,
          fromEarth < 0.05
            ? `${nf1.format(fromEarth / LD_AU)} × ${tr("månen", "the Moon")}`
            : `${nf2.format(fromEarth)} AU`,
        ],
        [FROM_SUN, `${nf2.format(fromSun)} AU`],
        [SPEED, speedText],
      ];
    else
      cells = [
        [FROM_SUN, `${nf2.format(fromSun)} AU`],
        [FROM_EARTH, `${nf2.format(fromEarth)} AU`],
        [SPEED, speedText],
      ];
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
    if (sel.kind === "craft" && dsn.links && dsnLive()) {
      const ls = dsn.links.filter((l) => l.id === craft[sel.k].id);
      if (ls.length)
        live.insertAdjacentHTML(
          "beforeend",
          `<div class="wide"><span>${tr("Snakker med jorda nå", "Talking to Earth now")}</span><b>${esc(dishes(ls))} · ${esc(flow(ls))}</b></div>`,
        );
    }
    siteLive(jd);
  }

  // ---------- the Deep Space Network, right now ----------
  const dsn = {
    links: null as Dsn.Link[] | null,
    names: {} as Record<string, string>,
    at: 0,
    failed: false,
  };
  const craftById = new Map(craft.map((c, k) => [c.id, k]));
  const dsnLive = () => Math.abs(simNow() - Date.now()) < 2 * 86400000;
  // Where a link ends: one of our spacecraft, Mars or the Moon; null for the ones close to Earth.
  function dsnTarget(l: Dsn.Link): Sel | null {
    const k = craftById.get(l.id);
    if (k !== undefined) return { kind: "craft", k };
    const place = Dsn.PLACES[l.id]?.[0];
    if (place === "mars") return { kind: "planet", k: marsK };
    return place === "moon" && moonK >= 0 ? { kind: "moon", k: moonK } : null;
  }
  const dsnName = (l: Dsn.Link) => {
    const k = craftById.get(l.id);
    if (k !== undefined) return craftName(craft[k]);
    return Dsn.PLACES[l.id]?.[1] ?? dsn.names[l.spacecraft.toLowerCase()] ?? l.spacecraft;
  };
  interface DsnGroup {
    id: number;
    name: string;
    target: Sel | null;
    where?: Dsn.Place;
    links: Dsn.Link[];
  }
  // One row per spacecraft: the dishes it is on, and what flows.
  function dsnGroups(): DsnGroup[] {
    const by = new Map<number, DsnGroup>();
    for (const l of dsn.links ?? []) {
      const g = by.get(l.id) ?? {
        id: l.id,
        name: dsnName(l),
        target: dsnTarget(l),
        where: Dsn.PLACES[l.id]?.[0],
        links: [],
      };
      g.links.push(l);
      by.set(l.id, g);
    }
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  function renderDsn() {
    const box = document.querySelector("#dsn-box");
    if (!box) return;
    const WHERE: Record<Dsn.Place, string> = {
      mars: tr("ved Mars", "at Mars"),
      moon: tr("ved Månen", "at the Moon"),
      earth: tr("nær jorda", "near Earth"),
    };
    const rows = dsnGroups()
      .map((g) => {
        const sub = `${esc(dishes(g.links))} · ${esc(flow(g.links))}${g.where && !craftById.has(g.id) ? ` · ${WHERE[g.where]}` : ""}`;
        return g.target
          ? `<li><button type="button" data-pick="${g.target.kind}:${g.target.k}"><span>${esc(g.name)}</span><small>${sub}</small></button></li>`
          : `<li><div class="dsn-row"><span>${esc(g.name)}</span><small>${sub}</small></div></li>`;
      })
      .join("");
    const status =
      dsn.links === null
        ? `<p class="note">${dsn.failed ? tr("Fikk ikke kontakt med NASA akkurat nå.", "Could not reach NASA just now.") : tr("Henter …", "Fetching …")}</p>`
        : rows
          ? `<ul class="list">${rows}</ul>`
          : `<p class="note">${tr("Ingen forbindelser akkurat nå.", "No links right now.")}</p>`;
    const updated =
      dsn.at && !dsn.failed
        ? ` · ${tr("oppdatert", "updated")} ${new Date(dsn.at).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
        : "";
    box.innerHTML = `<div class="kicker" style="margin-top:14px"><span class="dsn-dot${dsn.failed ? " off" : ""}"></span>${tr("Deep Space Network akkurat nå", "Deep Space Network right now")}</div>
      <p class="muted small">${tr(
        "NASAs antenner i Goldstone, Madrid og Canberra står spredt rundt jorda, så en av dem alltid ser en romsonde. Linjene viser hvem de snakker med nå; strekene går den veien dataene går.",
        "NASA's dishes at Goldstone, Madrid and Canberra are spread round the Earth, so one of them can always see a spacecraft. The lines show who they are talking to now; the dashes run the way the data goes.",
      )}</p>
      ${status}
      ${dsn.links && !dsnLive() ? `<p class="note warn">${tr("Linjene vises bare når klokka står på i dag.", "The lines only show when the clock is at today.")}</p>` : ""}
      <p class="note">${tr("Kilde: NASA DSN Now", "Source: NASA DSN Now")}${updated}</p>`;
  }
  // The lines from the Earth, each frame.
  const dsnA: Vector = [0, 0, 0];
  function dsnFrame(jd: number) {
    if (!dsn.links || !dsnLive() || state.mode !== "spacecraft") {
      scene.updateLinks([]);
      return;
    }
    planetAt(earthK, jd, dsnA);
    const out: { a: Vector; b: Vector; down: boolean }[] = [];
    for (const g of dsnGroups()) {
      const b = g.target && posOf(g.target, jd);
      if (b) out.push({ a: [...dsnA], b, down: g.links.some((l) => l.down) });
    }
    scene.updateLinks(out);
  }
  scene.setLinks();
  Dsn.poll(
    () => state.mode === "spacecraft" || state.selection?.kind === "craft",
    (links, names, at) => {
      dsn.names = names;
      dsn.failed = !links;
      if (links) {
        dsn.links = links;
        dsn.at = at;
      }
      renderDsn();
    },
  );

  // ---------- what the James Webb telescope is looking at ----------
  // The week's schedule from STScI (pipeline/jwst.ts); the visit going on now is picked here.
  const jwst = { data: null as JwstFile | null, asked: false };
  function renderJwst() {
    const box = document.querySelector("#jwst-box");
    if (!box) return;
    if (!jwst.asked) {
      jwst.asked = true;
      fetch("data/jwst.json")
        .then((r) => (r.ok ? (r.json() as Promise<JwstFile>) : null))
        .then((d) => {
          jwst.data = d;
          renderJwst();
        })
        .catch(() => renderJwst());
    }
    const head = kicker(tr("James Webb akkurat nå", "James Webb right now"));
    if (!jwst.data) {
      box.innerHTML = `${head}<p class="note">${tr("Henter planen …", "Fetching the schedule …")}</p>`;
      return;
    }
    const visits = jwst.data.visits;
    const now = Date.now();
    const current = visits.find((x) => startOf(x) <= now && now < startOf(x) + x.duration * 1000);
    const next: JwstVisit[] = [];
    for (const x of visits)
      if (
        startOf(x) > now &&
        !next.some((y) => y.target === x.target) &&
        x.target !== current?.target &&
        next.length < 3
      )
        next.push(x);
    const body = current
      ? `<div class="jw-now"><b>${esc(current.target)}</b><span>${current.category ? `${category(current)} · ` : ""}${esc(current.instrument)}</span>
        ${current.keywords ? `<small lang="en">${esc(current.keywords)}</small>` : ""}<small>${tr("Startet", "Started")} ${hm(startOf(current))} UTC · ${timeLeft((startOf(current) + current.duration * 1000 - now) / 1000)}</small></div>`
      : visits.length && now > startOf(visits[visits.length - 1])
        ? `<p class="note">${tr("Planen for de neste dagene er ikke publisert ennå.", "The schedule for the next days is not published yet.")}</p>`
        : `<p class="note">${tr("Mellom to mål: teleskopet snur seg, eller holder posisjonen.", "Between two targets: the telescope is turning, or keeping station.")}</p>`;
    const coming = next.length
      ? `<div class="jw-next">${tr("Så", "Next")}: ${next.map((x) => `<span>${esc(x.target)}${x.category ? ` <small>(${category(x).toLowerCase()})</small>` : ""} · ${hm(startOf(x))}</span>`).join("")}</div>`
      : "";
    box.innerHTML = `${head}${body}${coming}
      <p class="note">${tr("Fra STScIs ukeplan. Webb står 1,5 millioner km fra jorda, i L2.", "From STScI's weekly schedule. Webb is 1.5 million km from Earth, at L2.")}</p>`;
  }
  setInterval(() => {
    if (state.mode === "spacecraft" && !state.selection) renderJwst();
  }, 30000);

  // ---------- side panels for the modes ----------
  function side() {
    if (state.selection) return;
    const jd = K.jdOf(simNow());
    if (state.mode === "planets") {
      panel.hidden = false;
      const dw = dwarfs.map((i) => [i, hypot(smallAt(i, jd))] as const);
      panel.innerHTML = `<div class="kicker">${tr("Planetene", "The planets")}</div><h2>${tr("Åtte planeter og fem dvergplaneter", "Eight planets and five dwarf planets")}</h2>
        <p class="muted">${tr("Avstandene er ekte. Planetene er tegnet som lysende punkter, for i riktig størrelse ville de vært usynlige herfra.", "The distances are real. The planets are drawn as glowing points, because at true size they would be invisible from here.")}</p>
        <ul class="list">${planets.map((p, k) => `<li><button type="button" data-pick="planet:${k}"><span>${esc(bodyName(p.name))}</span><small>${nf2.format(hypot(planetAt(k, jd)))} ${FROM_SUN_NOW}</small></button></li>`).join("")}</ul>
        <div class="kicker" style="margin-top:16px">${tr("Dvergplaneter", "Dwarf planets")}</div>
        <ul class="list">${dw.map(([i, r]) => `<li><button type="button" data-pick="small:${i}"><span>${esc(D.name[i].replace(/^\d+ /, ""))}</span><small>${nf1.format(r)} ${FROM_SUN_NOW}</small></button></li>`).join("")}</ul>
        ${whereHtml(bodyName)}
        ${meetBox(jd)}
        ${modelsHtml(modelOn, marsMiss())}
        ${formationHtml(formOn)}
        ${lawsBox()}
        <div id="light-box">${lightBox()}</div>
        ${throwHtml(throwOn, throwResult)}
        ${dragHtml(dragOn, dragOut)}
        ${myPlanetHtml(myVa, myVm, myOn, myOutHtml())}
        ${musicHtml(musicOn)}
        ${shrinkHtml(
          shrinkN,
          planets.map((p, k) => ({
            name: bodyName(p.name),
            rKm: radiusAU[k] * (AU_M / 1000),
            a: p.elements[0],
          })),
        )}
        <div id="finds-box">${findsHtml(findYear, bodyName)}</div>
        ${visitorsHtml(visOn)}
        ${cometsHtml(cometsFile, jd, planetAt(earthK, jd), cometOn)}
        ${outerHtml(outerOn, voyagerAU(-31, jd), voyagerAU(-32, jd))}
        ${showersHtml(planets[earthK], Date.now(), D.name)}`;
    } else if (state.mode === "spacecraft") {
      panel.hidden = false;
      const order = craft.map((_, k) => k).sort((a, b) => craft[a].t0 - craft[b].t0);
      const rows = order.map((k) => {
        const c = craft[k];
        const p = craftAt(k, jd);
        const where = p
          ? `${nf1.format(hypot(p))} ${tr("AU fra sola", "AU from the Sun")}`
          : jd < K.J2000 + c.t0
            ? tr("ikke skutt opp ennå", "not launched yet")
            : `${tr("JPL-banen slutter", "JPL orbit ends")} ${new Date(K.msOf(K.J2000 + c.t1)).getUTCFullYear()}`;
        return `<li><button type="button" data-pick="craft:${k}"><span>${esc(craftName(c))}</span><small>${new Date(K.msOf(K.J2000 + c.t0)).getUTCFullYear()} · ${where}</small></button></li>`;
      });
      panel.innerHTML = `<div class="kicker">${tr("Romsondene", "The spacecraft")}</div><h2>${tr("16 romsonder og banene de faktisk fløy", "16 spacecraft and the paths they actually flew")}</h2>
        <p class="muted">${tr("Sterk linje er banen så langt, svak er resten: JPLs prognose eller banen før datoen du ser på. Dra i tidslinjen for å se dem skytes opp.", "The bright line is the path so far, the faint one the rest: JPL&#39;s forecast, or the path before the date you are looking at. Drag the timeline to watch them launch.")}</p>
        <div id="dsn-box"></div><div id="jwst-box"></div>
        ${calendarHtml(Date.now(), (name) => craft.findIndex((c) => c.name === name))}
        ${kicker(tr("Alle sondene", "All the spacecraft"))}
        <ul class="list">${rows.join("")}</ul>${storyList()}`;
      renderDsn();
      renderJwst();
    } else if (state.mode === "near") {
      panel.hidden = false;
      const tab = state.nearTab;
      const row = ({ index, approach }: { index: number; approach?: number }) => {
        const o = near.objects[index];
        const a = approach === undefined ? null : o.approaches[approach];
        const sub =
          tab === "risk"
            ? `1 ${tr("av", "in")} ${nf.format(Math.round(1 / (o.risk?.probability ?? 1)))} · ${esc(o.risk?.years)}`
            : `${esc(a?.date.slice(0, 11))} · ${nf1.format((a?.distance ?? 0) / LD_AU)} × ${tr("månens avstand", "the Moon&#39;s distance")}`;
        return `<li><button type="button" data-pick="near:${index}"><span>${esc(o.name)}</span><small>${sub}</small></button></li>`;
      };
      const intro: Record<NearList, string> = EN
        ? {
            risk: "NASA's list of known objects that cannot be ruled out to hit Earth over the next hundred years. The chances are small, and most drop off the list with more observations.",
            closest:
              "The closest approaches over the next hundred years, by objects of about 50 metres or more.",
            next: "The next approaches within 19 times the Moon's distance, whatever the size. Many are only a few metres and were found recently.",
          }
        : {
            risk: "NASAs liste over kjente objekter som ikke kan utelukkes å treffe jorda de neste hundre årene. Sjansene er små, og de fleste forsvinner fra lista med flere observasjoner.",
            closest:
              "De nærmeste passeringene de neste hundre årene, av objekter på omtrent 50 meter eller mer.",
            next: "De neste passeringene innenfor 19 ganger månens avstand, uansett størrelse. Mange er bare noen meter og ble funnet nylig.",
          };
      panel.innerHTML = `<div class="kicker">${tr("Nær jorda", "Near Earth")} · NASA JPL</div><h2>${tr("Asteroider og kometer som kommer nær", "Asteroids and comets that come close")}</h2>
        <div class="seg tabs" role="tablist">${NEAR_LISTS.map(([key, name]) => `<button type="button" data-tab="${key}" aria-pressed="${key === tab}">${name}</button>`).join("")}</div>
        <p class="muted">${intro[tab]}</p>
        <ul class="list">${near.lists[tab].map(row).join("")}</ul>
        <p class="note">${tr("Oppdatert", "Updated")} ${dateNo(Date.parse(near.fetched))}. ${tr("Klikk for å låse kameraet på den, og «Fly hit» for å komme nær.", "Click to lock the camera on it, and «Fly here» to come close.")}</p>
        <button type="button" class="event" data-act="impact"><span class="ev-head"><i style="background:#fb7185"></i>${tr("Hva om en traff?", "What if one hit?")}</span><span class="ev-text">${tr("Regn ut et nedslag: energien, om den sprekker i lufta eller lager krater, og hvor langt skadene når, tegnet rundt Oslo.", "Work out an impact: the energy, whether it bursts in the air or makes a crater, and how far the damage reaches, drawn round Oslo.")}</span></button>`;
    } else if (state.mode === "small") {
      panel.hidden = false;
      beltRecords ??= records(D);
      panel.innerHTML = `${beltHead(D.a.length)}
        ${spinHtml(spinOn)}
        ${companionHtml(companionOn)}
        ${recordsHtml(beltRecords, (i) => esc(D.name[i]))}`;
    } else panel.hidden = true;
  }
  // The overview is written again every two seconds, but not while a finger or the mouse is
  // down in it: that would pull a slider out of the hand.
  let panelHeld = false;
  panel.addEventListener("pointerdown", () => (panelHeld = true));
  window.addEventListener("pointerup", () => (panelHeld = false));
  window.addEventListener("pointercancel", () => (panelHeld = false));
  setInterval(() => {
    if (state.mode !== "small" && !state.selection && !panelHeld) side();
  }, 2000);

  const actions: Record<string, (b: HTMLElement) => void> = {
    spot: (b) => spot(Number(b.dataset.j)),
    moonfly: (b) => select({ kind: "moon", k: Number(b.dataset.j) }, true),
    // «Hva om?»: the impact window, for the locked object or a free one.
    impact: () => {
      const o = state.selection?.kind === "near" ? near.objects[state.selection.k] : null;
      if (!o) {
        openImpact();
        return;
      }
      const d = o.diameter
        ? o.diameter * 1000
        : o.diameterRange
          ? ((o.diameterRange[0] + o.diameterRange[1]) / 2) * 1000
          : null;
      const r = o.risk;
      const chance = r ? nf.format(Math.round(1 / r.probability)) : "";
      openImpact({
        name: o.name,
        d,
        vinf: r?.speed || o.approaches[0]?.speed,
        odds: r
          ? tr(
              `NASAs sjanse for treff: 1 av ${chance} (${esc(r.years)}). Dette viser hva som ville skjedd, ikke at det skjer.`,
              `NASA's chance of impact: 1 in ${chance} (${esc(r.years)}). This shows what would happen, not that it will.`,
            )
          : tr(
              "Den er ikke på NASAs risikoliste. Dette viser hva som ville skjedd, ikke at det skjer.",
              "It is not on NASA's risk list. This shows what would happen, not that it will.",
            ),
      });
    },
    // Jump to three days before a close approach and play it at a day per second.
    passage: (b) => {
      if (state.selection?.kind !== "near") return;
      const a = near.objects[state.selection.k].approaches[Number(b.dataset.j)];
      setTime(K.msOf(a.jd - 3));
      setWarp(86400);
      toggleFollow(true);
    },
    follow: () => toggleFollow(),
    shrink: (b) => {
      shrinkN = Number(b.dataset.n);
      side();
    },
    companion: () => {
      showCompanion(!companionOn);
      side();
    },
    spin: () => {
      if (spinOn) stopSpin();
      else startSpin();
      side();
    },
    music: () => {
      if (musicOn) stopMusic();
      else startMusic();
      side();
    },
    myoff: () => {
      myOn = false;
      myFlown = false;
      myEl.hidden = true;
      scene.setSketch("my", null);
      side();
    },
    // Dragging on and off: on, the camera looks down on the inner planets.
    drag: () => {
      dragOn = !dragOn;
      document.body.classList.toggle("dragging", dragOn);
      if (dragOn) {
        if (throwOn) stopThrow();
        dragStart = K.jdOf(simNow());
        toggleFollow(false);
        scene.flyTo([0, 0, 0], 16, 1500, [0, -0.02, 1]);
        setDragOut(tr("Ta tak i en planet.", "Grab a planet."));
      } else setDragOut("");
      side();
    },
    // Throwing on and off: on, the camera looks straight down and holds still.
    throw: () => {
      if (throwOn) {
        stopThrow();
        side();
        return;
      }
      throwOn = true;
      dragOn = false;
      document.body.classList.remove("dragging");
      setDragOut("");
      scene.controls.enabled = false;
      document.body.classList.add("throwing");
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 16, 1500, [0, -0.02, 1]);
      setThrowOut(tr("Klikk og dra i rommet for å kaste.", "Click and drag in space to throw."));
      side();
    },
    // A step of how the solar system formed, or taken away when pressed again.
    form: (b) => {
      const k = Number(b.dataset.k);
      showForm(formOn === k ? -1 : k);
      side();
    },
    // The Roche limit as a ring round the planet, seen from a little above.
    roche: (b) => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      rocheOn = on ? sel.k : -1;
      if (!on) {
        scene.setSketch("roche", null);
        return;
      }
      drawRoche(K.jdOf(simNow()));
      const r = rocheLimit(planets[sel.k].name, ICE) * radiusAU[sel.k];
      toggleFollow(true);
      scene.flyTo(planetAt(sel.k, K.jdOf(simNow())), r * 3.2, 1800, [0.1, -0.5, 1]);
    },
    // A beam of light: the ring starts at the Sun; pressing the same speed again stops it.
    beam: (b) => {
      const speed = Number(b.dataset.speed) || 1;
      if (beam && beam.speed === speed) {
        stopBeam();
        return;
      }
      beam = { start: performance.now(), speed, t: 0 };
      toggleFollow(false);
      scene.flyTo([0, 0, 0], speed === 1 ? 4 : 75, 1800, [0.1, -0.45, 1]);
      const box = document.getElementById("light-box");
      if (box) box.innerHTML = lightBox();
    },
    // Equal times on Halley's comet: a spoke from the Sun every 24th of its period, and the
    // orbit, seen from above.
    laws: (b) => {
      if (halleyI < 0) return;
      lawsOn = !lawsOn;
      b.setAttribute("aria-pressed", String(lawsOn));
      b.textContent = lawsOn
        ? tr("Skjul eikene", "Hide the spokes")
        : tr("Vis like tider", "Show equal times");
      if (!lawsOn) {
        scene.setSketch("lawSpokes", null);
        scene.setSketch("lawPath", null);
        return;
      }
      const at = (t: number) => smallAt(halleyI, t);
      const jd = K.jdOf(simNow());
      const days = halleyYears * 365.25;
      scene.setSketch("lawPath", onePeriod(at, jd, days), 0x67e8f9, { opacity: 0.7 });
      scene.setSketch("lawSpokes", spokes(at, jd, days, HALLEY_SPOKES), 0xfbbf24, {
        pairs: true,
        opacity: 0.6,
      });
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 75, 1800, [0.1, -0.35, 1]);
    },
    // A transit: the clock just before it, running 30 minutes a second, the camera beyond the
    // Earth looking past the planet at the Sun.
    transit: () => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const t = transitsAround(sel.k).next;
      if (!t) return;
      setTime(K.msOf(t.start - 0.03));
      setWarp(1800);
      const e = earthNow(t.middle);
      const p = planetNow(sel.k)(t.middle);
      scene.setSketch("transit", [...e, 0, 0, 0], 0xfde68a, { opacity: 0.5 });
      toggleFollow(false);
      const r = hypot(e);
      scene.flyTo(p, r * 0.9, 1800, [e[0] / r, e[1] / r, 0.12]);
    },
    // The opposition: the clock on the day, a line from the Sun through the Earth to the
    // planet, seen from above.
    opposition: (b) => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      const o = on ? nextOppositions(sel.k)[0] : undefined;
      if (!o) {
        scene.setSketch("opp", null);
        return;
      }
      setTime(K.msOf(o.jd));
      setWarp(1);
      const p = planetNow(sel.k)(o.jd);
      scene.setSketch("opp", [0, 0, 0, p[0], p[1], p[2]], 0xfde68a, { opacity: 0.8 });
      toggleFollow(false);
      scene.flyTo([p[0] / 2, p[1] / 2, p[2] / 2], hypot(p) * 1.6, 1800, [0.05, -0.2, 1]);
    },
    // Play the finds from 1600 to today, seen from far enough out to watch Neptune appear.
    finds: () => {
      if (findYear !== null) {
        stopFinds();
        return;
      }
      select(null);
      findStart = performance.now();
      findYear = PLAY[0];
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 80, 2200, [0.2, -0.55, 1]);
    },
    // An old model of the solar system drawn in space, or taken away when pressed again.
    ruler: (b) => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const t = Number(b.dataset.k);
      const off = rulerFrom === sel.k && rulerTo === t;
      rulerFrom = off ? -1 : sel.k;
      rulerTo = t;
      for (const x of b.parentElement?.querySelectorAll("button") ?? [])
        x.setAttribute("aria-pressed", String(!off && x === b));
      const box = panel.querySelector<HTMLElement>("[data-ruler]");
      if (box) box.innerHTML = rulerInner(sel.k, t, K.jdOf(simNow()));
      if (!off) {
        // Look down from far enough to see both ends.
        const jd = K.jdOf(simNow());
        const a = planetAt(sel.k, jd);
        const e = rulerEnd(t, jd);
        const mid: Vector = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2];
        const d = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]);
        toggleFollow(false);
        scene.flyTo(mid, Math.max(2, d * 2), 1500, [0.05, -0.3, 1]);
      }
    },
    sling: (b) => {
      slingBehind = b.dataset.b === "1";
      for (const x of b.parentElement?.querySelectorAll("button") ?? [])
        x.setAttribute("aria-pressed", String(x === b));
      slingDraw();
    },
    scope: (b) => {
      scopeN = Number(b.dataset.n);
      for (const x of b.parentElement?.querySelectorAll("button") ?? [])
        x.setAttribute("aria-pressed", String(x === b));
      scopeLive(K.jdOf(simNow()));
    },
    model: (b) => {
      const m = b.dataset.m as Model;
      toggleFollow(false);
      showModel(modelOn === m ? null : m);
      side();
    },
    // The wobble: the barycentre's path round the Sun, seen from a little above, the clock at
    // 100 days a second so a turn of Jupiter takes 43 seconds.
    wobble: (b) => {
      if (state.selection?.kind !== "sun") return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on
        ? tr("Skjul vuggingen", "Hide the wobble")
        : tr("Vis vuggingen", "Show the wobble");
      showWobble(on);
      if (!on) return;
      setWarp(8640000);
      scene.flyTo([0, 0, 0], 0.075, 1800, [0.1, -0.35, 1]);
    },
    // A meeting: the clock on the night, the lines of sight from the Earth through both
    // planets, seen from just behind the Earth so they nearly lie on top of each other. The
    // parade: the lines to all the planets up and to the Sun, seen from above.
    meet: (b) => {
      const id = b.dataset.id ?? "";
      meetOn = meetOn === id ? "" : id;
      $$('[data-act="meet"]').forEach((x) =>
        x.setAttribute("aria-pressed", String(x.dataset.id === meetOn)),
      );
      const m = meetById.get(meetOn);
      const p = meetOn === "p" ? meetCache.parade : null;
      if (!m && !p) {
        scene.setSketch("meet", null);
        scene.setSketch("meetSun", null);
        return;
      }
      toggleFollow(false);
      const jd = m ? m.jd : p!.best;
      const ks = m ? [BRIGHT_K[m.a], BRIGHT_K[m.b]] : p!.members.map((i) => BRIGHT_K[i]);
      setTime(K.msOf(jd));
      setWarp(1);
      const e = earthNow(jd);
      const ps = ks.map((k) => planetNow(k)(jd));
      scene.setSketch("meet", sightPairs(e, ps, 1.15), 0xfbbf24, { pairs: true, opacity: 0.85 });
      scene.setSketch("meetSun", sightPairs(e, [[0, 0, 0]], 1), 0xfde68a, {
        pairs: true,
        opacity: 0.35,
      });
      if (m) {
        const d: Vector = [ps[0][0] - e[0], ps[0][1] - e[1], ps[0][2] - e[2]];
        const l = hypot(d);
        const ahead: Vector = [e[0] + d[0] / l, e[1] + d[1] / l, e[2] + d[2] / l];
        scene.flyTo(ahead, 1.6, 1800, [-d[0] / l, -d[1] / l, -d[2] / l + 0.12]);
      } else scene.flyTo(e, 6, 1800, [0.05, -0.1, 1]);
    },
    visitors: () => {
      visOn = !visOn;
      scene.setVisitors(visOn ? VISITORS.map((v) => visitorPath(v)) : null);
      $$('[data-act="visitors"]').forEach((b) => {
        b.setAttribute("aria-pressed", String(visOn));
        b.textContent = visOn
          ? tr("Skjul banene", "Hide the paths")
          : tr("Vis banene", "Show the paths");
      });
      if (visOn) {
        toggleFollow(false);
        scene.flyTo([0, 0, 0], 9, 1800, [0.3, -0.5, 1]);
      }
    },
    outer: () => {
      outerOn = !outerOn;
      EDGES.forEach((e, j) =>
        scene.setSketch(`edge${j}`, outerOn ? ring(e.r) : null, e.colour, { opacity: 0.55 }),
      );
      $$('[data-act="outer"]').forEach((b) => {
        b.setAttribute("aria-pressed", String(outerOn));
        b.textContent = outerOn
          ? tr("Skjul grensene", "Hide the edges")
          : tr("Vis grensene", "Show the edges");
      });
      if (outerOn) {
        toggleFollow(false);
        scene.flyTo([0, 0, 0], 420, 2200, [0.3, -0.6, 1]);
      }
    },
    comet: (b) => {
      const k = Number(b.dataset.k);
      const c = cometsFile?.comets[k];
      if (!c) return;
      cometOn = cometOn === k ? -1 : k;
      $$('[data-act="comet"]').forEach((x) =>
        x.setAttribute("aria-pressed", String(Number(x.dataset.k) === cometOn)),
      );
      if (cometOn < 0) {
        scene.setSketch("comet", null);
        return;
      }
      cometEl.innerHTML = `<i></i><b>${esc(c.name)}</b>`;
      scene.setSketch("comet", cometPath(c), 0x67e8f9, { opacity: 0.85 });
      toggleFollow(false);
      const p = cometAt(c, K.jdOf(simNow()));
      scene.flyTo(
        [p[0] / 2, p[1] / 2, p[2] / 2],
        Math.max(2.5, hypot(p) * 2.2),
        1800,
        [0.2, -0.5, 1],
      );
    },
    // A visitor: four months before it was closest to the Sun, three days a second.
    visitor: (b) => {
      const v = VISITORS[Number(b.dataset.j)];
      if (!v) return;
      if (!visOn) actions.visitors(b);
      setTime(K.msOf(v.tp) - 120 * 864e5);
      setWarp(3 * 86400);
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 7, 1800, [0.3, -0.5, 1]);
    },
    // A shower: the comet's orbit, and the Earth on the day it goes through the dust.
    shower: (b) => {
      const ms = Number(b.dataset.ms);
      const i = Number(b.dataset.i);
      setTime(ms);
      setWarp(1);
      if (i >= 0) select({ kind: "small", k: i });
      toggleFollow(false);
      scene.flyTo(planetAt(earthK, K.jdOf(ms)), 2.4, 1800, [0.25, -0.4, 1]);
    },
    // A day in the calendar: wind the clock there and lock on the spacecraft, if it is drawn.
    calgo: (b) => {
      const k = Number(b.dataset.k);
      setTime(Number(b.dataset.ms));
      setWarp(1);
      if (k >= 0) select({ kind: "craft", k }, true);
    },
    // The lines of sight through a backward spell: the clock goes to the closest pass, and the
    // camera looks down on the Earth, the planet and the loop beyond.
    retro: (b) => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on
        ? tr("Skjul linjene", "Hide the lines")
        : tr("Vis hvorfor, i rommet", "Show why, in space");
      const loop = nextLoop(sel.k);
      showRetro(on ? sel.k : null);
      if (!on || !loop) return;
      toggleFollow(false);
      setTime(K.msOf(loop.middle));
      setWarp(1);
      // Frame the whole drawing: the two paths and the loop at the far ends of the lines.
      const pad = loopPad(loop);
      const step = Math.max(2, Math.round((loop.end - loop.start + 2 * pad) / 26));
      const all = sightLines(planetNow(sel.k), earthNow, loop, pad, step).pairs;
      const count = all.length / 3;
      const centre: Vector = [0, 0, 0];
      for (let i = 0; i < all.length; i++) centre[i % 3] += all[i] / count;
      let reach = 0;
      for (let i = 0; i < all.length; i += 3)
        reach = Math.max(reach, Math.hypot(all[i] - centre[0], all[i + 1] - centre[1]));
      scene.flyTo(centre, Math.max(2, reach * 2.3), 1800, [0, -0.2, 1]);
    },
    // The trip: the half ellipse, the clock at the launch and running so the trip takes about
    // half a minute, seen from above.
    trip: (b) => {
      const sel = state.selection;
      if (sel?.kind !== "planet") return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? tr("Skjul reisen", "Hide the trip") : tr("Vis reisen", "Show the trip");
      const t = on ? tripOf(sel.k) : null;
      if (!t) {
        scene.setSketch("trip", null);
        return;
      }
      const end = hypot(planetNow(sel.k)(t.launch + t.h.days));
      scene.setSketch("trip", transferPath(baryNow(t.launch), end), 0x34d399, { opacity: 0.95 });
      toggleFollow(false);
      setTime(K.msOf(t.launch));
      setWarp(WARPS.find((w) => (t.h.days * 86400) / w < 40) ?? WARPS[WARPS.length - 1]);
      scene.flyTo([0, 0, 0], Math.max(1, end) * 3, 1800, [0, -0.15, 1]);
    },
    // Watch a shadow cross: the clock a little into it, running five minutes a second, the
    // camera on the planet from the Sun's side.
    shadow: (b) => {
      const sel = state.selection;
      const s = shadowList[Number(b.dataset.i)];
      if (sel?.kind !== "planet" || !s) return;
      setTime(K.msOf(s.start + (s.end - s.start) * 0.15));
      setWarp(300);
      const p = planetAt(sel.k, K.jdOf(simNow()));
      const r = hypot(p);
      toggleFollow(true);
      scene.flyTo(p, radiusAU[sel.k] * 6, 1800, [-p[0] / r, -p[1] / r + 0.15, 0.25]);
    },
    stand: (b) => {
      const sel = state.selection;
      const view = b.dataset.view as View;
      if (!sel) return;
      if (standOn && standOn.view === view) stopStand();
      else {
        stopStand();
        startStand(sel, view);
      }
    },
    lagrange: () => {
      lagOn = !lagOn;
      $$('[data-act="lagrange"]').forEach((b) => {
        b.setAttribute("aria-pressed", String(lagOn));
        b.textContent = lagLabel();
      });
      const sel = state.selection;
      if (lagOn && sel?.kind === "planet") {
        toggleFollow(false);
        // Almost straight from above, leaning a little away from the planet, so it sits high
        // in the picture with L4 and L5 on either side and L3 low.
        const p = planetAt(sel.k, K.jdOf(simNow()));
        const a = hypot(p);
        scene.flyTo([0, 0, 0], a * 4, 1800, [(-0.1 * p[0]) / a, (-0.1 * p[1]) / a, 1]);
      }
    },
    // Only the trojans among the small bodies, seen from above Jupiter's orbit.
    trojans: (b) => {
      if (state.mode !== "small") setMode("small", false);
      state.group = state.group === TROJAN_GROUP ? null : TROJAN_GROUP;
      apply();
      $$('[data-act="trojans"]').forEach((t) =>
        t.setAttribute("aria-pressed", String(state.group === TROJAN_GROUP)),
      );
      if (state.group === TROJAN_GROUP) {
        if (!lagOn) actions.lagrange(b);
        toggleFollow(false);
        const p = planetAt(
          planets.findIndex((q) => q.name === "Jupiter"),
          K.jdOf(simNow()),
        );
        const a = hypot(p);
        scene.flyTo([0, 0, 0], 18, 1800, [(-0.15 * p[0]) / a, (-0.15 * p[1]) / a, 1]);
      }
    },
    wind: () => {
      sw.wind = !sw.wind;
      fillSun();
      if (sw.wind && scene.cameraDistance([0, 0, 0]) < 1.5) {
        toggleFollow(false);
        scene.flyTo([0, 0, 0], 4.5, 1800, [0, -0.45, 1]);
      }
    },
    // Wind the clock to just before an ejection left, run six hours a second and pull back so
    // the inner planets are in view.
    cme: (b) => {
      const c = sw.data?.cmes[Number(b.dataset.j)];
      if (!c) return;
      sw.focus = Number(b.dataset.j);
      fillSun();
      setTime(Date.parse(c.start) - 3 * 3600e3);
      setWarp(21600);
      toggleFollow(false);
      scene.flyTo([0, 0, 0], 3.2, 1800, [0, -0.45, 1]);
    },
    site: (b) => openSite(Number(b.dataset.j)),
    sitefly: () => {
      if (state.site >= 0) flySite(state.site);
    },
    release: () => select(null),
    flyhere: () => {
      const sel = state.selection;
      const p = sel && posOf(sel, K.jdOf(simNow()));
      if (sel && p) flyHere(sel, p);
    },
  };
  panel.addEventListener("click", (e) => {
    const from = e.target as Element;
    const storyButton = from.closest<HTMLElement>("[data-story]");
    if (storyButton) {
      startStory(storyButton.dataset.story!);
      return;
    }
    const tab = from.closest<HTMLElement>("[data-tab]");
    if (tab) {
      state.nearTab = tab.dataset.tab as NearList;
      side();
      return;
    }
    const pick = from.closest<HTMLElement>("[data-pick]");
    if (pick) select(parsePick(pick.dataset.pick!), true);
    const act = from.closest<HTMLElement>("[data-act]");
    if (act) actions[act.dataset.act!]?.(act);
  });
  // The row of moons at the bottom works like the list in the panel.
  moonBarEl.addEventListener("click", (e) => {
    const from = e.target as Element;
    const pick = from.closest<HTMLElement>("[data-pick]");
    if (pick) {
      select(parsePick(pick.dataset.pick!), true);
      return;
    }
    const act = from.closest<HTMLElement>("[data-act]");
    if (act) actions[act.dataset.act!]?.(act);
  });
  for (const el of [panel, moonBarEl]) {
    el.addEventListener("pointerover", (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-act="spot"][aria-pressed]');
      spotHover = b ? Number(b.dataset.j) : -1;
    });
    el.addEventListener("pointerleave", () => {
      spotHover = -1;
    });
  }

  // ---------- pointer ----------
  const canvas = $("#gl");
  const tip = $("#tip");
  function pickAt(x: number, y: number, radius: number): Sel | null {
    const jd = K.jdOf(simNow());
    const onGlobe = (body: number, sel: Sel) => {
      const px = scene.bodyPixels(body);
      if (px < 4) return false;
      const c = posOf(sel, jd);
      const s = c && scene.screen(c);
      return Boolean(s && Math.hypot(s.x - x, s.y - y) <= px + 4);
    };
    // Up close a planet or the Sun is a globe: anywhere on it picks it.
    const globes: [number, Sel][] = [
      ...planets.map((_, k): [number, Sel] => [k, { kind: "planet", k }]),
      [NP, { kind: "sun", k: 0 }],
    ];
    for (const [g, sel] of globes) if (onGlobe(g, sel)) return sel;
    // Up close a moon is a globe too.
    for (let j = 0; j < NM; j++) {
      const sel: Sel = { kind: "moon", k: j };
      if (onGlobe(MOON_B + j, sel)) return sel;
    }
    // Bright things first: the Sun, planets and spacecraft, then the small bodies.
    const big: Sel[] = [
      { kind: "sun", k: 0 },
      ...planets.map((_, k): Sel => ({ kind: "planet", k })),
      ...(state.mode === "spacecraft" ? craft.map((_, k): Sel => ({ kind: "craft", k })) : []),
      ...moons.flatMap((_, k): Sel[] => (moonShown[k] ? [{ kind: "moon", k }] : [])),
      ...(state.mode === "near" ? near.objects.map((_, k): Sel => ({ kind: "near", k })) : []),
    ];
    const b = scene.nearest(
      x,
      y,
      big.length,
      (k, out) => Boolean(posOf(big[k], jd, out)),
      radius + 4,
    );
    if (b.k >= 0) return big[b.k];
    const pos = smallCache(jd);
    const s = scene.nearest(
      x,
      y,
      n,
      (i, out) => {
        if (!vis[i]) return false;
        out[0] = pos[i * 3];
        out[1] = pos[i * 3 + 1];
        out[2] = pos[i * 3 + 2];
        return true;
      },
      radius,
    );
    return s.k >= 0 ? { kind: "small", k: s.k } : null;
  }
  let down: { x: number; y: number } | null = null;
  let hoverXY: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointermove", (e) => {
    hoverXY = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sj = siteAt(e.clientX - r.left, e.clientY - r.top);
    if (sj >= 0) {
      openSite(sj);
      return;
    }
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 9);
    if (sel && !same(sel, state.selection)) select(sel, true);
    else if (!sel && state.selection && !state.following) select(null);
  });
  const showTip = (at: { x: number; y: number }, title: string, line: string) => {
    tip.hidden = false;
    tip.style.transform = `translate(${at.x + 14}px, ${at.y + 12}px)`;
    tip.innerHTML = `<b>${esc(title)}</b><span>${esc(line)}</span>`;
  };
  function describe(sel: Sel, hovering: boolean): string {
    switch (sel.kind) {
      case "sun":
        return tr("Stjerne", "Star");
      case "planet":
        return "Planet";
      case "moon":
        return `${tr("Måne rundt", "Moon around")} ${bodyName(moons[sel.k].parent)}`;
      case "near": {
        const r = near.objects[sel.k].risk;
        if (!hovering) return tr("Nær jorda", "Near Earth");
        return r
          ? `${tr("På NASAs risikoliste · 1 av", "On NASA's risk list · 1 in")} ${nf.format(Math.round(1 / r.probability))}`
          : tr("Kommer nær jorda", "Comes close to Earth");
      }
      case "craft":
        return hovering
          ? `${tr("Romsonde, skutt opp", "Spacecraft, launched")} ${new Date(K.msOf(K.J2000 + craft[sel.k].t0)).getUTCFullYear()}`
          : `${tr("Romsonde", "Spacecraft")} · ${craft[sel.k].cospar}`;
      default: {
        const i = sel.k;
        const diameter = D.diameter[i];
        const size = hovering && diameter !== null ? ` · ${nf1.format(diameter)} km` : "";
        return `${D.dwarf[i] ? tr("Dvergplanet", "Dwarf planet") : groupNames[D.group[i]]} · ${nf2.format(D.a[i])} AU${size}`;
      }
    }
  }
  function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sj = siteAt(hoverXY.x - r.left, hoverXY.y - r.top);
    if (sj >= 0) {
      const l = SITES[sj];
      canvas.style.cursor = "pointer";
      showTip(hoverXY, l.name, `${yearOfSite(l)} · ${l.place[EN ? 1 : 0]}`);
      return;
    }
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 7);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    showTip(hoverXY, nameOf(sel), describe(sel, true));
  }

  // ---------- search ----------
  const search = $("#search");
  const input = $<HTMLInputElement>("#search input");
  const results = $("#search ul");
  const everything: Sel[] = [
    { kind: "sun", k: 0 },
    ...planets.map((_, k): Sel => ({ kind: "planet", k })),
    ...moons.map((_, k): Sel => ({ kind: "moon", k })),
    ...craft.map((_, k): Sel => ({ kind: "craft", k })),
    ...near.objects.map((_, k): Sel => ({ kind: "near", k })),
  ];
  // Both languages' names, so "jorda" and "earth" both find the Earth.
  const bigLabels = everything.map((s) => {
    const extra =
      s.kind === "craft"
        ? (craft[s.k].nameNo ?? "")
        : s.kind === "planet"
          ? planets[s.k].name
          : s.kind === "moon"
            ? moons[s.k].name
            : s.kind === "sun"
              ? "Sun Sola"
              : "";
    return `${nameOf(s)} ${extra}`.toLowerCase();
  });
  const smallLabels = D.name.map((s) => s.toLowerCase());
  const number = D.designation.map((d) =>
    /^\d+[PI]?(-[A-Z]+)?$/.test(d) ? parseInt(d, 10) : Infinity,
  );
  let hits: Sel[] = [];
  let cursor = 0;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  const closeSearch = () => {
    search.hidden = true;
  };
  function find(query: string) {
    const q = query.trim().toLowerCase();
    hits = [];
    if (q) {
      everything.forEach((s, k) => {
        if (bigLabels[k].includes(q)) hits.push(s);
      });
      const word = new RegExp(`(^|[\\s/(])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
      const small: number[] = [];
      for (let i = 0; i < n && small.length < 300; i++)
        if (smallLabels[i].includes(q)) small.push(i);
      // Whole-word matches first, then dwarf planets, then lower numbers (numbered earlier,
      // usually better known: 1P/Halley before the asteroid 2688 Halley).
      small.sort(
        (a, b) =>
          Number(word.test(smallLabels[b])) - Number(word.test(smallLabels[a])) ||
          D.dwarf[b] - D.dwarf[a] ||
          number[a] - number[b],
      );
      hits.push(...small.map((i): Sel => ({ kind: "small", k: i })));
      hits = hits.slice(0, 10);
    } else {
      hits = [
        { kind: "planet", k: planets.findIndex((p) => p.name === "Jupiter") },
        ...[-31, -98].map((id): Sel => ({ kind: "craft", k: craft.findIndex((c) => c.id === id) })),
        ...["1 Ceres", "1P/Halley", "134340 Pluto"]
          .map((s): Sel => ({ kind: "small", k: D.name.indexOf(s) }))
          .filter((s) => s.k >= 0),
      ];
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits
          .map(
            (s, k) =>
              `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(nameOf(s))}</span><small>${esc(describe(s, false))}</small></button></li>`,
          )
          .join("")
      : tr(
          `<li class="muted empty">Ingen treff blant de ${nf.format(n)} småplanetene, planetene og sondene.</li>`,
          `<li class="muted empty">No match among the ${nf.format(n)} minor planets, the planets and the spacecraft.</li>`,
        );
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) =>
        b.setAttribute("aria-selected", String(k === cursor)),
      );
    } else if (e.key === "Enter" && hits[cursor]) goTo(hits[cursor]);
  });
  results.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button[data-k]");
    if (b) goTo(hits[Number(b.dataset.k)]);
  });
  search.addEventListener("click", (e) => {
    if (e.target === search) closeSearch();
  });
  function goTo(sel: Sel) {
    closeSearch();
    if (sel.kind === "craft" && state.mode !== "spacecraft") setMode("spacecraft", false);
    if (sel.kind === "near" && state.mode !== "near") setMode("near", false);
    if (sel.kind === "small" && !vis[sel.k]) {
      for (const k of CHART_FILTERS) clearFilter(k);
      state.hidden.clear();
      apply();
    }
    select(sel, true);
  }

  // ---------- time controls, timeline and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.now !== undefined) backToNow();
    else setWarp(Number(b.dataset.w));
  });
  const year = $<HTMLInputElement>("#year");
  let dragging = false;
  const YEAR_MS = 365.2425 * 864e5;
  const yearOf = (ms: number) => 1970 + ms / YEAR_MS;
  year.addEventListener("input", () => {
    dragging = true;
    setTime((Number(year.value) - 1970) * YEAR_MS);
  });
  year.addEventListener("change", () => {
    dragging = false;
  });
  const about = $("#about");
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (search.hidden) openSearch();
      else closeSearch();
      return;
    }
    if ((e.target as Element).closest("input[type=search], textarea")) {
      if (e.key === "Escape") closeSearch();
      return;
    }
    const key = e.key.toLowerCase();
    if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(warp() === 0 ? clock.speedBefore / 1000 || 86400 : 0);
    } else if (["1", "2", "3", "4", "5"].includes(e.key)) setWarp(WARPS[Number(e.key)]);
    else if (key === "f" && state.selection) toggleFollow();
    else if (key === "n") backToNow();
    else if (e.key === "Escape") {
      if (!about.hidden) about.hidden = true;
      else if (standOn) stopStand();
      else if (state.selection) select(null);
      else scene.flyTo([0, 0, 0], MODE_VIEW[state.mode]);
    }
  });
  $("#open-search").addEventListener("click", openSearch);
  $("#open-about").addEventListener("click", () => {
    about.hidden = false;
  });
  about.addEventListener("click", (e) => {
    const from = e.target as Element;
    if (from.id === "about" || from.closest("[data-close]")) about.hidden = true;
  });
  setupCards(() => charts?.resize());

  // ---------- about ----------
  $("#data-date").textContent = new Date(meta.fetched).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  $("#about-count").textContent = nf.format(n);
  $("#about-known").textContent = nf.format(meta.known);

  // ---------- charts ----------
  const aJupiter = planets.find((p) => p.name === "Jupiter")!.elements[0];
  // Kirkwood gaps: where a body would go round 3, 5/2, 7/3 or 2 times per Jupiter orbit.
  const kirkwood = [1 / 3, 2 / 5, 3 / 7, 1 / 2].map((r) => aJupiter * r ** (2 / 3));
  charts = new SolarCharts($("#analysis"), D, (key: Filter, value: FilterValue) => {
    if (key === "group") state.group = state.group === value ? null : (value as number | null);
    else if (key === "box") state.box = value as Box | null;
    else state[key] = value as [number, number] | null;
    applySoon();
  });
  paint();
  setMode("small", false);
  scene.camera.position.set(0, 5.2, 5.6);
  // Arriving from the Earth: start at the Earth and pull out to the Sun. From the stars: start
  // at the edge of this level and fly in.
  const arrived = arrival(2);
  if (arrived && !STILL && arrived.dir === "out") {
    const e = planetAt(earthK, K.jdOf(simNow()));
    scene.controls.target.set(e[0], e[2], -e[1]);
    scene.camera.position
      .copy(scene.controls.target)
      .add(scene.camera.position.clone().normalize().multiplyScalar(0.0008));
  } else if (arrived && !STILL) scene.camera.position.setLength(scene.controls.maxDistance * 0.9);
  setupNav(2);
  const viewD = () => scene.camera.position.distanceTo(scene.controls.target);
  edges({
    scene,
    level: 2,
    unit: AU_M,
    out: { to: 3, at: () => viewD() >= scene.controls.maxDistance * 0.95 },
    // Into the Earth, once it is locked and fills much of the screen.
    inn: {
      to: 1,
      at: () =>
        state.selection?.kind === "planet" && state.selection.k === earthK && viewD() <= 0.0006,
    },
  });

  // ---------- the frame ----------
  // The ring round the moon picked in the list, or an arrow at the edge pointing to it.
  const spotEl = $("#spot");
  const spotRing = $("#spot i");
  const spotArrow = $("#spot s");
  const spotName = $("#spot b");
  let spotR = 0;
  function freeBox(): ScreenBox {
    const m = 34;
    const sideRect = panel.hidden ? null : panel.getBoundingClientRect();
    const chartsRect = document.body.classList.contains("no-analysis")
      ? null
      : $("#analysis").getBoundingClientRect();
    const box = {
      l: (sideRect?.width ? sideRect.right : 0) + m,
      r: (chartsRect?.width ? chartsRect.left : scene.width) - m,
      t: 110 + m,
      b: (moonBarEl.hidden ? scene.height - 60 : moonBarEl.getBoundingClientRect().top) - m,
    };
    return box.r - box.l < 120 ? { l: m, r: scene.width - m, t: m, b: scene.height - m } : box;
  }
  function drawSpot(j: number, jd: number) {
    const on = j >= 0 && j < NM;
    spotEl.hidden = !on;
    if (!on) return;
    // The free part of the screen, between the side panels, measured now and then.
    if (!spotBox || tick % 30 === 0) spotBox = freeBox();
    const at = scene.markOnScreen(moonAt(j, jd), spotBox);
    const r = Math.round(Math.max(12, Math.min(240, scene.bodyPixels(MOON_B + j) + 8)));
    const name = bodyName(moons[j].name);
    if (spotName.textContent !== name) spotName.textContent = name;
    spotEl.classList.toggle("out", !at.inside);
    spotEl.style.transform = `translate(${at.x}px, ${at.y}px)`;
    if (at.inside) {
      if (r !== spotR) {
        spotR = r;
        Object.assign(spotRing.style, {
          width: `${2 * r}px`,
          height: `${2 * r}px`,
          left: `${-r}px`,
          top: `${-r}px`,
        });
      }
      spotName.style.transform = `translate(${r + 7}px, -50%)`;
    } else {
      const angle = at.angle ?? 0;
      spotArrow.style.transform = `rotate(${angle}rad)`;
      spotName.style.transform = `translate(${-Math.cos(angle) * 30}px, ${-Math.sin(angle) * 30}px) translate(-50%, -50%)`;
    }
  }
  const clockEl = $("#clock");
  const statusEl = $("#status");
  const reticle = $("#reticle");
  const yearLabel = $("#year-label");
  let tick = 0;
  let lastLive = 0;
  document.body.classList.add("loaded");
  // The finds play over 40 seconds; each new year the orbits, the dwarf planets among the
  // small bodies and the panel's section follow.
  const FIND_RATE = (PLAY[1] - PLAY[0]) / 40;
  const findVis = new Float32Array(n);
  function playFinds(now: number) {
    const y = Math.min(PLAY[1], PLAY[0] + ((now - findStart) / 1000) * FIND_RATE);
    findYear = y;
    const whole = Math.floor(y);
    if (whole === findShown) return;
    findShown = whole;
    planets.forEach((p, k) => scene.setOrbitVisible(k, isKnown(p.name)));
    for (let i = 0; i < n; i++)
      findVis[i] = D.dwarf[i] && isKnown(D.name[i].replace(/^\d+ /, "")) ? 1 : 0;
    scene.setSmallVisible(findVis);
    const box = document.getElementById("finds-box");
    if (box) box.innerHTML = findsHtml(y, bodyName);
    if (y >= PLAY[1]) window.setTimeout(stopFinds, 2500);
  }
  function stopFinds() {
    if (findYear === null) return;
    findYear = null;
    findShown = Number.NaN;
    planets.forEach((_, k) => scene.setOrbitVisible(k, true));
    apply();
    const box = document.getElementById("finds-box");
    if (box) box.innerHTML = findsHtml(null, bodyName);
  }
  function frame(now: number) {
    const ms = simNow();
    if (ms >= T_MAX && warp() > 0) setWarp(0);
    const jd = K.jdOf(ms);
    scene.setTime(jd - K.J2000);
    if (findYear !== null) playFinds(now);
    planets.forEach((p, k) => {
      if (!isKnown(p.name)) {
        scene.setMarker(k, null);
        scene.setBody(k, null);
        return;
      }
      planetAt(k, jd, tmp);
      scene.setMarker(k, tmp);
      scene.setBody(k, tmp);
      const px = scene.bodyPixels(k);
      if (px > 1) {
        const [x, pole] = planetAxes(p.name, jd);
        scene.setBodyAxes(k, x, pole);
      }
      // The glowing marker gives way to the globe once the globe is a few pixels across.
      scene.setMarkerSize(k, markerSizes[k] * fade(px));
    });
    // Moons: globe, marker and orbit, once their planet is close enough to tell them apart.
    const sj = spotHover >= 0 ? spotHover : state.spot;
    if (sj !== spotShown) {
      if (spotShown >= 0) scene.styleLocalLine(spotShown, false);
      if (sj >= 0) scene.styleLocalLine(sj, true);
      spotShown = sj;
    }
    for (let j = 0; j < NM; j++) {
      if (!isKnown(moons[j].name)) {
        moonShown[j] = 0;
        scene.placeLocalLine(j, null, false);
        scene.setBody(MOON_B + j, null);
        scene.setMarker(MOON0 + j, null);
        continue;
      }
      parentAt(j, jd, tmp);
      moonShown[j] = scene.pixels(tmp, moons[j].a[0] / AU_KM) > 14 ? 1 : 0;
      const lit = moonShown[j] === 1 || j === sj;
      if (lit && Math.abs(jd - moonPathAt[j]) > moonPeriod[j] / 6) moonPath(j, jd);
      scene.placeLocalLine(j, tmp, lit);
      moonAt(j, jd, tmp);
      scene.setBody(MOON_B + j, tmp);
      scene.setMarker(MOON0 + j, tmp);
      const px = scene.bodyPixels(MOON_B + j);
      if (px > 1) moonAxes(j, jd, MOON_B + j);
      // Pluto turns the same side to Charon as Charon to Pluto.
      if (moons[j].parent === "Pluto" && scene.bodyPixels(PLUTO_B) > 1)
        moonAxes(j, jd, PLUTO_B, -1);
      scene.setMarkerSize(MOON0 + j, moonShown[j] ? 6 * fade(px) : 0);
    }
    if (plutoK >= 0) scene.setBody(PLUTO_B, isKnown("Pluto") ? smallAt(plutoK, jd, tmp) : null);
    // The ejections and the wind belong to the Sun: shown while it is the target.
    const sunOn = state.selection?.kind === "sun";
    if (sw.data)
      scene.placeCmes(
        sw.data.cmes.map((c) => (sunOn ? cmeDistance(c, ms) : null)),
        sw.focus,
      );
    scene.setWind(sw.wind && sunOn, windPitch(sw.speed ?? 400), sw.turn(ms));
    if (state.mode === "near")
      for (let k = 0; k < NO; k++) scene.setMarker(NEAR0 + k, nearAt(k, jd, tmp));
    scene.markerSize!.needsUpdate = true;
    craft.forEach((_, k) => scene.setMarker(NP + k, craftAt(k, jd, tmp)));
    const sel = state.selection;
    scene.setMarker(SEL_SLOT, sel?.kind === "small" ? posOf(sel, jd, tmp) : null);
    const selP = sel ? posOf(sel, jd) : null;
    if (selP && state.following) scene.track(selP);
    placeStand(jd);
    scene.frame(now);
    // The reticle is placed after the camera has moved this frame, so it sits on the target
    // instead of trailing it by a frame.
    if (sel) {
      const s = selP && scene.screen(selP);
      const b = bodyOf(sel);
      const big = b >= 0 ? scene.bodyPixels(b) : 0;
      reticle.hidden = !s || big > 10;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (now - lastLive > 250) {
        dossierLive(jd);
        scopeLive(jd);
        lastLive = now;
      }
    }
    drawSpot(sj, jd);
    drawLabels(jd);
    drawSites();
    drawLagrange(jd);
    drawVisitors(jd);
    drawComet(jd);
    drawOuter();
    drawStone(jd);
    drawMy(jd);
    drawMusic(jd);
    drawSpin(jd);
    if (tick % 10 === 0) drawCompanion(jd);
    if (tick % 2 === 0) drawRuler(jd);
    if (tick % 3 === 0) {
      drawWobble(jd);
      drawRoche(jd);
    }
    drawBeam(now);
    dsnFrame(jd);
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      clockEl.textContent = new Date(ms).toISOString().slice(0, 10);
      if (!dragging) year.value = yearOf(ms).toFixed(2);
      yearLabel.textContent = dateNo(ms, { day: "numeric", month: "short", year: "numeric" });
      const w = warp();
      const live = w === 1 && Math.abs(ms - Date.now()) < 5000;
      statusEl.textContent =
        w === 0
          ? "PAUSE"
          : live
            ? "LIVE"
            : w === 1
              ? tr("SANNTID", "REAL TIME")
              : tr("SIMULERT", "SIMULATED");
      statusEl.dataset.state = w === 0 ? "pause" : live ? "live" : "sim";
    }
    requestAnimationFrame(frame);
  }
  setWarp(warp());
  requestAnimationFrame(frame);

  // ---------- links ----------
  const modeParam = params.get("mode") ?? params.get("modus");
  const mode = MODES.find((m) => m === modeParam) ?? OLD_MODES[modeParam ?? ""];
  const selectParam = params.get("select") ?? params.get("velg");
  const storyParam = params.get("story") ?? params.get("historie");
  const chapterParam = params.get("chapter") ?? params.get("kapittel");
  // The old keys go; what they asked for is written back under the new ones.
  for (const old of ["modus", "velg", "historie", "kapittel"]) params.delete(old);
  writeHash(params);
  if (mode && mode !== "small") setMode(mode, !selectParam);
  else if (!STILL) scene.flyTo([0, 0, 0], MODE_VIEW.small, arrived ? 3800 : 2400);
  warpReady();
  setupTour(2, {
    home() {
      if (state.selection) select(null);
      if (state.mode !== "small") setMode("small", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.small, 3000);
    },
    saturn: () => {
      const sel = fromKey("Saturn");
      if (sel) goTo(sel);
    },
    apophis() {
      const k = D.name.findIndex((x) => x.endsWith(" Apophis"));
      if (k >= 0) goTo({ kind: "small", k });
    },
    voyager: () => {
      const sel = fromKey("-31");
      if (sel) goTo(sel);
    },
  });
  // The stories of the spacecraft: the clock jumps, the camera locks on and the time runs.
  setupStories({
    show(id, ms, dist, speed) {
      const sel = fromKey(String(id));
      if (!sel) return;
      // JPL's trajectory starts some hours after launch: begin half a day into it.
      const c = craft[sel.k];
      setTime(
        Math.min(K.msOf(K.J2000 + c.t1), Math.max(ms ?? Date.now(), K.msOf(K.J2000 + c.t0 + 0.5))),
      );
      setWarp(speed || 1);
      goTo(sel);
      const p = posOf(sel, K.jdOf(simNow()));
      if (p) scene.flyTo(p, dist, 2200);
    },
    stop() {},
  });
  const want = fromKey(selectParam);
  if (storyParam && STORIES.some((s) => s.id === storyParam))
    startStory(storyParam, Math.max(0, (Number(chapterParam) || 1) - 1));
  else if (want) {
    // A shared link to something shows it up close, as the sender saw it.
    goTo(want);
    const p = posOf(want, K.jdOf(simNow()));
    if (p) flyHere(want, p);
  }
  // #select=Moon&landing=apollo-11 or #select=Mars&landing=curiosity: a landing site.
  const landing = SITES.findIndex((l) => l.id === params.get("landing"));
  if (landing >= 0 && (onMars(landing) ? marsK : moonK) >= 0 && !storyParam) openSite(landing);
  Object.assign(window, {
    __solarSystem: {
      scene,
      state,
      D,
      select,
      setMode,
      setWarp,
      setTime,
      K,
      craft,
      planets,
      openSite,
      SITES,
      dsn,
    },
  });
}

main().catch((err: Error) => {
  console.error(err);
  $("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

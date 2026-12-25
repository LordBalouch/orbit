/* ORBIT, the black holes. Two views:
   - Sagittarius A*: the black hole at the centre of the Milky Way, with the stars that go round
     it on their measured orbits, and the light of the stars behind it bent round it.
   - Mergers: black holes that merged, as measured by their gravitational waves. The one chosen
     spirals in and merges in slow motion, the waves ripple out, and you can hear it.
   Same controls and look as the levels. */

import { lin } from "../solar-system/scene.ts";
import { EN, LOCALE, tr } from "../shared/language.ts";
import { duck } from "../shared/sound.ts";
import { PlayClock } from "../shared/play-clock.ts";
import { setupTour } from "../shared/tour.ts";
import { arrival, edges, setupNav, warpReady } from "../shared/warp.ts";
import {
  type Label,
  Labeller,
  STILL,
  type SearchEntry,
  type Selection,
  buttons,
  element,
  elements,
  escapeHtml,
  facts,
  fmt,
  fmt1,
  fmt3,
  followLabel,
  getJson,
  setupPanels,
  setupPointer,
  setupSearch,
  story,
  writeHash,
} from "../shared/explorer.ts";
import { groupTabs } from "../solar-system/groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { holeGroupOf } from "./groups.ts";
import { areaHtml } from "./area.ts";
import { type SigmaPoint, msigmaHtml, msigmaOut, sigmaPoints } from "./msigma.ts";
import { pulsarHtml, pulsarOut } from "./pulsars.ts";
import { censusHtml, censusOf, censusOut } from "./census.ts";
import { sunHoleHtml, sunHoleOut } from "./sun-hole.ts";
import { extremesHtml, extremesOut } from "./extremes.ts";
import { type MichellWay, michellHtml, michellOut, michellROf, michellSlider } from "./michell.ts";
import { MILESTONES, holeStoryHtml, holeStoryOut } from "./story.ts";
import { flareHtml, flareOut, flareROf } from "./flares.ts";
import { EHT_FIRST, ehtHtml, ehtOut, ehtUv, paintEht } from "./eht.ts";
import { jetHtml, jetOut, jetSpeedOf, jetSpeedSlider, jetSvg } from "./jets.ts";
import {
  etaOf,
  growthHtml,
  growthOut,
  growthValues,
  lambdaOf,
  seedOf,
  seedSlider,
} from "./growth.ts";
import { powerHtml, powerOut, powerSpinOf } from "./power.ts";
import { SYSTEMS, starOf, weighHtml, weighOut, weighStarSlider } from "./weigh.ts";
import { birthOf, birthSlider, remnantHtml, remnantOut, remnantSvg } from "./remnant.ts";
import { type GapView, gapsHtml, gapsOut, gapsSvg } from "./gaps.ts";
import { aimOf, aimSlider, lightHtml, lightOut, lightSvg } from "./light.ts";
import { kerrHtml, kerrOut, kerrSpinOf, kerrSvg } from "./kerr.ts";
import { type ChartPick, HoleCharts, KIND_COLORS, KIND_NAMES, STAR_COLORS } from "./charts.ts";
import type { CentreFile, GalaxyHole, HoleMeta, MergerColumns, SStar } from "./data.ts";
import {
  C_KMS,
  G_KM,
  G_S,
  RS_KM,
  SHADOW,
  chirpMass,
  chirpSound,
  fIsco,
  freqAt,
  lookbackMyr,
  nextPericentre,
  orbitSpeed,
  radiated,
  ringdown,
  sStar,
  separation,
  tauOf,
} from "./physics.ts";
import { fallHtml, fallLook, fallOut, fallR, fallSlider } from "./fall.ts";
import { squeezeHtml, squeezeMass, squeezeOut, squeezeSlider } from "./squeeze.ts";
import { compareHtml, compareView } from "./compare.ts";
import { tdeHtml, tdeOut, holeOf } from "./tde.ts";
import { orbitSvg, orbitText, orbitsHtml, speedOf, startOf } from "./orbits.ts";
import { NEUTRON_MAX, ownHtml, ownMass, ownOut, ownSlider, remnant } from "./own-merger.ts";
import { type Hole, HoleScene } from "./scene.ts";

const LEVEL = 5;
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const AU_M = 1.495978707e11;
const AU_KM = 1.495978707e8;
const LY_PER_PC = 3.261563777;
const LIGHT_MINUTES_PER_AU = 8.316746;
const NOW = 1970 + Date.now() / (365.2425 * 864e5);
const PLUTO_AU = 39.5;
const RINGS_AU = [PLUTO_AU, 100, 1000, 10000];
const CENTRE_VIEW = 4200;
type Mode = "centre" | "mergers";
const SPEEDS: Record<Mode, readonly (readonly [number, string, string])[]> = {
  centre: EN
    ? [
        [0, "❚❚", "Pause (space)"],
        [1, "1 yr/s", "One year per second (2)"],
        [5, "5 yr/s", "Five years per second (3)"],
        [25, "25 yr/s", "Twenty-five years per second (4)"],
      ]
    : [
        [0, "❚❚", "Pause (mellomrom)"],
        [1, "1 år/s", "Ett år per sekund (2)"],
        [5, "5 år/s", "Fem år per sekund (3)"],
        [25, "25 år/s", "Tjuefem år per sekund (4)"],
      ],
  mergers: EN
    ? [
        [0, "❚❚", "Pause (space)"],
        [1, "▶ Slow motion", "Play (2)"],
        [4, "▶▶", "Four times faster (3)"],
      ]
    : [
        [0, "❚❚", "Pause (mellomrom)"],
        [1, "▶ Sakte film", "Spill av (2)"],
        [4, "▶▶", "Fire ganger raskere (3)"],
      ],
};
// The view from the merger: the inspiral from twice the innermost stable orbit, in INSPIRAL
// seconds of slow motion, then the merged hole for AFTER seconds.
const INSPIRAL = 9;
const AFTER = 3.5;
const START_APART = 12;
/** Well-known mergers: name, why. */
const FAMOUS: readonly (readonly [string, string])[] = EN
  ? [
      ["GW150914", "the first ever measured, 14 September 2015"],
      ["GW170817", "two neutron stars, also seen in light"],
      ["GW190521", "a hole of 150 solar masses was born"],
      ["GW231123_135430", "the heaviest so far"],
      ["GW250114_082203", "the clearest signal so far"],
      ["GW230529_181500", "a light hole or a heavy neutron star"],
    ]
  : [
      ["GW150914", "den første som ble målt, 14. september 2015"],
      ["GW170817", "to nøytronstjerner, også sett i lys"],
      ["GW190521", "et hull på 150 solmasser ble til"],
      ["GW231123_135430", "den tyngste hittil"],
      ["GW250114_082203", "det klareste signalet hittil"],
      ["GW230529_181500", "et lett hull eller en tung nøytronstjerne"],
    ];
const WIKI_MERGER: Record<string, string> = {
  GW150914: "First observation of gravitational waves",
  GW170817: "GW170817",
  GW190521: "GW190521",
  GW231123_135430: "GW231123",
  GW250114_082203: "GW250114",
};
/** What was happening on Earth when the waves set out (million years ago). */
const EVENTS: readonly (readonly [number, string])[] = EN
  ? [
      [0.3, "the first modern humans lived"],
      [2.5, "the genus Homo appeared"],
      [66, "the dinosaurs died out"],
      [233, "the first dinosaurs lived"],
      [470, "the first plants grew on land"],
      [539, "animal life took off in the Cambrian explosion"],
      [1000, "life on Earth was mostly single-celled"],
      [2400, "oxygen began to fill the air"],
      [4570, "the Sun and Earth formed"],
    ]
  : [
      [0.3, "de første moderne menneskene levde"],
      [2.5, "slekten Homo oppsto"],
      [66, "dinosaurene døde ut"],
      [233, "de første dinosaurene levde"],
      [470, "de første plantene vokste på land"],
      [539, "dyrelivet tok fart i den kambriske eksplosjonen"],
      [1000, "livet på jorda stort sett var encellet"],
      [2400, "oksygenet begynte å fylle lufta"],
      [4570, "sola og jorda ble dannet"],
    ];
const MONTHS = EN
  ? [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]
  : [
      "januar",
      "februar",
      "mars",
      "april",
      "mai",
      "juni",
      "juli",
      "august",
      "september",
      "oktober",
      "november",
      "desember",
    ];
const SOLAR_MASSES = tr("solmasser", "solar masses");
const YEARS = tr("år", "years");
const FROM_ENGLISH = "fra engelsk Wikipedia";
const ABOUT_HOLES =
  /svart hull|black hole|gravitasjonsbølge|gravitational|nøytronstjerne|neutron star|star|stjerne|Sagittarius/i;

const myrText = (myr: number) =>
  myr < 1000
    ? `${fmt.format(Math.round(myr))} ${tr("millioner år", "million years")}`
    : `${fmt1.format(myr / 1000)} ${tr("milliarder år", "billion years")}`;
function eventAt(myr: number): string {
  const [t, what] = EVENTS.reduce((a, b) =>
    Math.abs(Math.log(b[0] / myr)) < Math.abs(Math.log(a[0] / myr)) ? b : a,
  );
  if (Math.abs(myr - t) <= 0.15 * Math.max(myr, t))
    return `${tr("omtrent da", "about when")} ${what}`;
  return myr > t
    ? `${myrText(myr - t)} ${tr("før", "before")} ${what}`
    : `${myrText(t - myr)} ${tr("etter at", "after")} ${what}`;
}
const lightYearsOfMpc = (mpc: number) =>
  mpc * LY_PER_PC < 1000
    ? `${fmt.format(Math.round(mpc * LY_PER_PC))} ${tr("millioner lysår", "million light years")}`
    : `${fmt1.format((mpc * LY_PER_PC) / 1000)} ${tr("milliarder lysår", "billion light years")}`;
const dateText = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const yearDate = (y: number) => `${MONTHS[Math.floor((y - Math.floor(y)) * 12)]} ${Math.floor(y)}`;
const auText = (au: number) =>
  au < 1
    ? `${fmt.format(Math.round((au * AU_KM) / 1e5) / 10)} ${tr("millioner km", "million km")}`
    : `${fmt.format(Math.round(au))} AU`;
function lightTime(au: number): string {
  const min = au * LIGHT_MINUTES_PER_AU;
  if (min < 120) return `${fmt.format(Math.round(min))} ${tr("lysminutter", "light minutes")}`;
  if (min < 2880) return `${fmt1.format(min / 60)} ${tr("lystimer", "light hours")}`;
  return `${fmt1.format(min / 1440)} ${tr("lysdøgn", "light days")}`;
}
const massLabel = (m: number) =>
  `${fmt3.format(m)} ${SOLAR_MASSES}${m < 3 ? tr(", nøytronstjerne", ", neutron star") : ""}`;
const diskNote = () =>
  `<p class="note">${tr("Nær hullet følger hver piksel lysstrålen sin nøyaktig gjennom det krumme rommet, også stråler som går rundt hullet og kommer tilbake. Skiven er en illustrasjon: Sagittarius A* har bare en svak, varm gasstrøm, som Event Horizon Telescope så som en ring. Men bøyningen er ekte: baksiden av skiven løftes over hullet, og siden som kommer mot deg, lyser sterkest.", "Close to the hole, every pixel follows its ray of light exactly through the curved space, also rays that go round the hole and come back. The disk is an illustration: Sagittarius A* has only a faint, hot flow of gas, seen by the Event Horizon Telescope as a ring. But the bending is real: the far side of the disk is lifted over the hole, and the side coming towards you shines brightest.")}</p>`;
const origin = (_: number, out: number[]) => {
  out.fill(0);
  return true;
};
const liveBox = (labels: readonly string[]) =>
  `<div class="live" id="live">${labels.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;

/** The merger being shown, worked out once. */
interface Merger {
  k: number;
  m1: number;
  m2: number;
  total: number;
  final: number;
  chirp: number;
  /** Seconds before the merger at the innermost stable orbit, and at the start. */
  tauIsco: number;
  tauStart: number;
  /** Separation at the start, km. */
  apart: number;
  ring: { f: number; tau: number };
  /** How many times slower than real. */
  slow: number;
  /** The grid's radius, km. */
  radius: number;
}
interface MergerNow {
  tau: number;
  apart: number;
  phase: number;
  f: number;
  merged: boolean;
}

type Kind = "hole" | "star";
type Pick = Selection<Kind>;
type Target = Pick | { kind: "merger"; k: number };

/** What a link may ask for, with the Norwegian keys of older links. */
function linkParams(hash: URLSearchParams) {
  const mode = hash.get("mode") ?? (hash.get("modus") === "kollisjoner" ? "mergers" : null);
  return {
    mode: mode === "mergers" ? "mergers" : ("centre" as Mode),
    select: hash.get("select") ?? hash.get("velg"),
    disk: (hash.get("disk") ?? hash.get("skive")) === "1",
  };
}
const LEGACY_KEYS = ["velg", "modus", "skive"];
function editHash(change: (h: URLSearchParams) => void) {
  const h = new URLSearchParams(location.hash.slice(1));
  for (const key of LEGACY_KEYS) h.delete(key);
  change(h);
  writeHash(h);
}

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, centre, E] = await Promise.all([
    getJson<HoleMeta>("black-holes/meta"),
    getJson<CentreFile>("black-holes/centre"),
    getJson<MergerColumns>("black-holes/mergers"),
  ]);
  const link = linkParams(new URLSearchParams(location.hash.slice(1)));
  const { stars, sagittarius } = centre;
  const RS = sagittarius.schwarzschildAu;
  const nStars = stars.length;
  const nMergers = E.name.length;
  const s2 = Math.max(
    0,
    stars.findIndex((s) => s.name === "S2"),
  );
  const mergerIndex = (name: string) => E.name.indexOf(name);

  // ---------- scene ----------
  const scene = new HoleScene(element("#gl"), { still: STILL });
  const markerColors = new Float32Array(nStars * 3);
  const markerSizes = new Float32Array(nStars).fill(7);
  stars.forEach((s, k) => markerColors.set(lin(STAR_COLORS[s.kind]), k * 3));
  scene.setMarkers(markerColors, markerSizes);
  scene.setOrbits(
    stars.map((s) => {
      const points = new Float32Array(360 * 3);
      const p = [0, 0, 0];
      for (let j = 0; j < 360; j++) {
        points.set(sStar(s, s.pericentreYear + (j / 360) * s.period, p), j * 3);
      }
      return points;
    }),
    0x7c93b5,
  );
  scene.setRings(RINGS_AU);
  scene.setHoleMarkers(1);
  scene.setTrails(500, [KIND_COLORS.BBH, "#fde68a"]);
  scene.setNeutronStars(3);

  // ---------- clocks ----------
  const clocks: Record<Mode, PlayClock> = {
    centre: new PlayClock({ min: 1900, max: 2200, now: NOW, speed: STILL ? 0 : 1 }),
    mergers: new PlayClock({
      min: 0,
      max: INSPIRAL + AFTER,
      now: INSPIRAL - 0.6,
      start: 0,
      speed: STILL ? 0 : 1,
      loop: true,
    }),
  };
  const state = {
    mode: link.mode,
    selection: null as Pick | null,
    following: false,
    star: s2,
    merger: Math.max(0, mergerIndex("GW150914")),
    disk: link.disk,
  };
  const clock = () => clocks[state.mode];
  const year = element<HTMLInputElement>("#year");
  function setSpeed(speed: number) {
    clock().setSpeed(speed);
    elements("#warp button[data-w]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.w) === speed)),
    );
  }
  function showSpeeds() {
    element("#warp").innerHTML =
      SPEEDS[state.mode]
        .map(
          ([w, label, title]) =>
            `<button type="button" data-w="${w}" title="${title}">${label}</button>`,
        )
        .join("") +
      (state.mode === "centre"
        ? `<button type="button" data-now title="${tr("Tilbake til i dag (N)", "Back to today (N)")}">${tr("I DAG", "TODAY")}</button>`
        : `<button type="button" data-now title="${tr("Start på nytt (N)", "Start again (N)")}">START</button>`);
    const c = clock();
    year.min = String(c.min);
    year.max = String(c.max);
    year.step = state.mode === "centre" ? "0.05" : "0.01";
    setSpeed(c.speed);
  }

  // ---------- the merger being shown ----------
  let shown: Merger | null = null;
  const currentMerger = () => {
    if (!shown) shown = setMerger(state.merger);
    return shown;
  };
  function setMerger(k: number): Merger {
    state.merger = k;
    const m1 = E.mass1[k];
    const m2 = E.mass2[k];
    const total = m1 + m2;
    const final = E.finalMass[k] ?? 0.95 * total;
    const chirp = chirpMass(m1, m2);
    const tauIsco = tauOf(fIsco(total), chirp);
    const tauStart = tauOf(fIsco(total) / (START_APART / 6) ** 1.5, chirp);
    const ring = ringdown(final);
    const merger: Merger = {
      k,
      m1,
      m2,
      total,
      final,
      chirp,
      tauIsco,
      tauStart,
      apart: START_APART * total * G_KM,
      ring,
      slow: INSPIRAL / (tauStart - tauIsco),
      radius: 260 * total * G_KM,
    };
    shown = merger;
    scene.setRipples(merger.radius);
    const u = rippleUniforms();
    u.uMc.value = chirp;
    u.uTisco.value = tauIsco;
    u.uFring.value = ring.f;
    u.uTring.value = ring.tau;
    u.uHeight.value = 0.045 * merger.radius;
    u.uR.value = merger.radius;
    u.uM1.value = m1;
    u.uM2.value = m2;
    u.uWell.value = (0.0024 * merger.radius * merger.radius) / total;
    scene.pushTrails([null, null], true);
    clocks.mergers.set(0);
    scene.showRipples(state.mode === "mergers");
    if (state.mode === "mergers") editHash((h) => h.set("select", E.name[k]));
    return merger;
  }
  const rippleUniforms = () => {
    if (!scene.ripple) throw new Error("no ripples");
    return scene.ripple.material.uniforms;
  };
  // Positions (galactic km) of the two holes, the time left (real seconds) and the separation, at
  // the time t on the slow-motion clock.
  const P1 = [0, 0, 0];
  const P2 = [0, 0, 0];
  function mergerAt(t: number): MergerNow {
    const m = currentMerger();
    const tau = m.tauStart - t / m.slow;
    if (tau > m.tauIsco) {
      const apart = separation(tau, m.m1, m.m2);
      const phase = -((tau / (5 * G_S * m.chirp)) ** 0.625);
      const c = Math.cos(phase);
      const s = Math.sin(phase);
      P1[0] = ((apart * m.m2) / m.total) * c;
      P1[1] = ((apart * m.m2) / m.total) * s;
      P2[0] = -((apart * m.m1) / m.total) * c;
      P2[1] = -((apart * m.m1) / m.total) * s;
      return { tau, apart, phase, f: freqAt(tau, m.chirp), merged: false };
    }
    return {
      tau,
      apart: 0,
      phase: -((m.tauIsco / (5 * G_S * m.chirp)) ** 0.625),
      f: m.ring.f,
      merged: true,
    };
  }

  // ---------- modes ----------
  let charts: HoleCharts | null = null;
  function setMode(mode: Mode, fly = true) {
    if (mode === "mergers" && state.selection) select(null);
    state.mode = mode;
    editHash((h) => {
      if (mode === "centre") h.delete("mode");
      else h.set("mode", mode);
      if (mode === "mergers") h.set("select", E.name[state.merger]);
      else if (state.selection?.kind !== "star") h.delete("select");
    });
    elements("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    const atCentre = mode === "centre";
    if (scene.markers) scene.markers.visible = atCentre;
    scene.showOrbits(atCentre);
    scene.showRings(atCentre);
    if (scene.holeMarks) scene.holeMarks.visible = atCentre;
    scene.showTrails(!atCentre);
    if (scene.ns) scene.ns.visible = !atCentre;
    const merger = currentMerger();
    scene.showRipples(!atCentre);
    scene.controls.maxDistance = atCentre ? 60000 : 1e5;
    scene.setPivot({ minDistance: atCentre ? RS * 4 : 1 });
    showSpeeds();
    if (atCentre) {
      element("#shown").innerHTML =
        `<b>${nStars}</b> ${tr("stjerner rundt", "stars round")} Sagittarius A*`;
      if (fly && !state.selection) scene.flyTo([0, 0, 0], CENTRE_VIEW);
    } else {
      element("#shown").innerHTML =
        `<b>${fmt.format(nMergers)}</b> ${tr("kollisjoner målt med gravitasjonsbølger", "mergers measured with gravitational waves")}`;
      if (fly) scene.flyTo([0, 0, 0], merger.apart * 3.2);
    }
    showLegend();
    updateCharts();
    setTimeout(() => charts?.resize(), 30);
    showSide();
  }
  element("#mode").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-mode]");
    if (button && button.dataset.mode !== state.mode) setMode(button.dataset.mode as Mode);
  });
  function showLegend() {
    const box = element("#legend");
    if (state.mode === "centre") {
      const count = (kind: SStar["kind"]) => stars.filter((s) => s.kind === kind).length;
      const kinds: [SStar["kind"], string][] = [
        ["early", tr("Unge, varme stjerner", "Young, hot stars")],
        ["late", tr("Eldre, kalde stjerner", "Older, cool stars")],
        ["", tr("Ukjent type", "Unknown type")],
      ];
      box.innerHTML = kinds
        .filter(([kind]) => count(kind))
        .map(
          ([kind, name]) =>
            `<span class="lg"><i style="background:${STAR_COLORS[kind]}"></i>${name}<span>${count(kind)}</span></span>`,
        )
        .join("");
    } else {
      box.innerHTML = (["BBH", "NSBH", "BNS"] as const)
        .map(
          (kind) =>
            `<span class="lg"><i style="background:${KIND_COLORS[kind]}"></i>${KIND_NAMES[kind]}<span>${meta.perKind[kind]}</span></span>`,
        )
        .join("");
    }
  }
  function updateCharts() {
    if (state.mode === "centre") charts?.updateStars(stars, state.star, clocks.centre.value());
    else charts?.updateMergers(E, state.merger);
  }

  // ---------- labels ----------
  const labeller = new Labeller(scene);
  const holeLabel: Label = { el: labeller.make("Sagittarius A*", "bh") };
  const starLabels: Label[] = stars.map((s) => ({ el: labeller.make(s.name, "planet") }));
  const ringLabels = RINGS_AU.map((r) => ({
    point: [0, -r, 0] as const,
    el: labeller.make(
      r === PLUTO_AU
        ? tr("39,5 AU: Plutos avstand fra sola", "39.5 AU: Pluto's distance from the Sun")
        : `${fmt.format(r)} AU`,
      "dwarf",
    ),
  }));
  const sunLabel: Label = {
    el: labeller.make(
      tr("→ mot sola og jorda, 27 000 lysår", "→ towards the Sun and Earth, 27,000 light years"),
      "dwarf",
    ),
  };
  const mergerLabels: Label[] = [{ el: labeller.make("", "bh") }, { el: labeller.make("", "bh") }];
  const allLabels = [holeLabel, ...starLabels, ...ringLabels, sunLabel, ...mergerLabels];
  function drawLabels(t: number, now: MergerNow | null) {
    labeller.begin(allLabels);
    const view = scene.camera.position.distanceTo(scene.controls.target);
    if (state.mode === "centre") {
      labeller.put(holeLabel, [0, 0, 0], true);
      const chosen = state.selection?.kind === "star" ? state.selection.k : -1;
      if (chosen >= 0) labeller.put(starLabels[chosen], sStar(stars[chosen], t) as never, true);
      // The nearest to the camera first.
      const camera = scene.camera.position;
      const order = stars
        .map((s, k) => {
          const p = sStar(s, t);
          return [Math.hypot(p[0] - camera.x, p[1] + camera.z, p[2] - camera.y), k, p] as const;
        })
        .sort((a, b) => a[0] - b[0]);
      let count = 0;
      for (const [, k, p] of order) {
        if (k !== chosen && count < 18 && labeller.put(starLabels[k], p as never)) count++;
      }
      for (const r of ringLabels) {
        if (-r.point[1] > view * 0.04 && -r.point[1] < view * 1.6) labeller.put(r, r.point);
      }
      labeller.put(sunLabel, [-Math.min(view * 0.7, 40000), 0, 0]);
    } else if (now) {
      const m = currentMerger();
      if (now.merged) {
        mergerLabels[0].el.textContent =
          E.kind[m.k] === "BNS"
            ? tr("rester, usikkert hva", "remnant, uncertain what")
            : `${fmt3.format(m.final)} ${SOLAR_MASSES}`;
        labeller.put(mergerLabels[0], [0, 0, 0], true);
      } else {
        mergerLabels[0].el.textContent = massLabel(m.m1);
        mergerLabels[1].el.textContent = massLabel(m.m2);
        labeller.put(mergerLabels[0], P1 as never, true);
        labeller.put(mergerLabels[1], P2 as never, true);
      }
    }
  }

  // ---------- locking a target ----------
  const panel = element("#side");
  const reticle = element("#reticle");
  const positionOf = (sel: Pick, t: number, out = [0, 0, 0]) => {
    if (sel.kind === "star") return sStar(stars[sel.k], t, out);
    out.fill(0);
    return out;
  };
  function select(sel: Pick | null, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.selection = sel;
    editHash((h) => {
      if (sel) h.set("select", sel.kind === "hole" ? "Sgr A*" : stars[sel.k].name);
      else h.delete("select");
    });
    reticle.hidden = !sel;
    if (sel?.kind === "star") {
      state.star = sel.k;
      scene.highlightOrbit(sel.k);
    } else scene.highlightOrbit(-1);
    updateCharts();
    if (!sel) {
      showSide();
      return;
    }
    showDossier(sel);
    if (fly) {
      scene.flyTo(positionOf(sel, clocks.centre.value()), sel.kind === "hole" ? 1.6 : 120);
      toggleFollow(sel.kind === "star");
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection);
    elements('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = followLabel(state.following);
    });
    scene.setPivot(
      state.following
        ? { minDistance: state.selection?.kind === "hole" ? RS * 4 : 0.5, follow: true }
        : { minDistance: RS * 4 },
    );
  }
  let storyFor: unknown = null;
  function tell(tries: Parameters<typeof story>[0], none: string) {
    const token = {};
    storyFor = token;
    void story(tries, none, () => storyFor === token, ABOUT_HOLES);
  }

  const rsKm = RS * AU_KM;
  const holeFacts = () =>
    facts([
      [
        tr("Masse", "Mass"),
        `${fmt1.format(sagittarius.mass / 1e6)} ${tr("millioner", "million")} ${SOLAR_MASSES}`,
      ],
      [
        tr("Avstand", "Distance"),
        `${fmt.format(Math.round((sagittarius.distance * LY_PER_PC) / 100) * 100)} ${tr("lysår, i stjernebildet Skytten", "light years, in the constellation Sagittarius")}`,
      ],
      [
        "Schwarzschild-radius",
        `${fmt1.format(rsKm / 1e6)} ${tr("millioner km", "million km")} <span class="muted">(${fmt.format(Math.round(rsKm / 696000))} ${tr("ganger solas radius", "times the Sun&#39;s radius")})</span>`,
        true,
      ],
      [
        tr("Skyggen", "The shadow"),
        `${fmt1.format((SHADOW * rsKm) / 1e6)} ${tr("millioner km i radius", "million km in radius")}, ${fmt2.format(SHADOW * RS)} AU`,
      ],
      [tr("Avbildet", "Imaged"), "Event Horizon Telescope, 2022"],
      [
        tr("Kilde", "Source"),
        tr(
          "Gillessen mfl. 2017 (masse og avstand fra banene)",
          "Gillessen et al. 2017 (mass and distance from the orbits)",
        ),
      ],
    ]);
  /* Close in, every pixel follows its ray exactly through the curved space round the hole. The
     glowing disk is an illustration of what that bending does: Sagittarius A* has only a faint,
     hot flow of gas, seen by the Event Horizon Telescope as a ring. */
  const diskButton = () =>
    `<button type="button" class="btn" data-act="disk" aria-pressed="${state.disk}" title="${tr("En glødende skive rundt hullet, som illustrasjon", "A glowing disk round the hole, as an illustration")}">${tr("Glødende skive", "Glowing disk")}</button>`;

  function showDossier(sel: Pick) {
    panel.hidden = false;
    if (sel.kind === "hole") {
      panel.innerHTML = `<div class="kicker">${tr("Mål låst · Supermassivt svart hull", "Target locked · Supermassive black hole")}</div><h2>Sagittarius A*</h2>
        ${buttons(state.following, diskButton())}${holeFacts()}
        <p class="muted">${tr("Ingen stjerne i banene kommer nær nok til å bli revet i stykker. Lys som passerer nærmere enn skyggen, kommer aldri ut igjen.", "No star in these orbits comes close enough to be torn apart. Light that passes closer than the shadow never comes out again.")}</p>
        ${diskNote()}
        <div id="wiki" class="wiki"></div>`;
      tell(
        [
          ["no", "Sagittarius A*"],
          ["en", "Sagittarius A*", FROM_ENGLISH],
        ],
        tr("Fant ingen artikkel.", "No article found."),
      );
      return;
    }
    const s = stars[sel.k];
    const next = nextPericentre(s, clocks.centre.value());
    panel.innerHTML = `<div class="kicker">${tr("Mål låst · Stjerne rundt", "Target locked · Star round")} Sagittarius A*</div><h2>${escapeHtml(s.name)}</h2>
      ${liveBox([tr("Fra hullet", "From the hole"), tr("Fart", "Speed"), tr("Lyset til hullet", "Light to the hole")])}${buttons(state.following, `<button type="button" class="btn" data-act="hole">${tr("Hullet", "The hole")} <kbd>H</kbd></button>`)}
      ${facts([
        [tr("Rundt hullet på", "Round the hole in"), `${fmt3.format(s.period)} ${YEARS}`],
        [
          tr("Nærmest", "Closest"),
          `${auText(s.pericentre)} <span class="muted">(${fmt1.format(s.pericentre / PLUTO_AU)} ${tr("ganger Plutos avstand fra sola", "times Pluto&#39;s distance from the Sun")})</span>`,
          true,
        ],
        [tr("Lengst unna", "Furthest"), auText(s.a * (1 + s.e))],
        [
          tr("Toppfart", "Top speed"),
          `${fmt.format(Math.round(s.topSpeed))} km/s, ${fmt1.format((s.topSpeed / C_KMS) * 100)} % ${tr("av lysfarten", "of the speed of light")}`,
        ],
        [tr("Nærmest neste gang", "Closest next time"), yearDate(next)],
        [
          tr("Banen", "The orbit"),
          `${tr("eksentrisitet", "eccentricity")} ${fmt.format(s.e)}, ${tr("helning", "inclination")} ${fmt.format(Math.round(s.inclination))}°`,
        ],
        s.kind
          ? [
              "Type",
              s.kind === "early"
                ? tr("Ung, varm stjerne (B-type)", "Young, hot star (B type)")
                : tr("Eldre, kald stjerne", "Older, cool star"),
            ]
          : null,
        s.magnitudeK === null
          ? null
          : [
              tr("Lysstyrke", "Brightness"),
              `${fmt1.format(s.magnitudeK)} ${tr("i infrarødt (K)", "in the infrared (K)")}`,
            ],
        [tr("Kilde", "Source"), tr("Gillessen mfl. 2017", "Gillessen et al. 2017")],
      ])}
      <div id="wiki" class="wiki"></div>`;
    const wiki = s.name === "S2" ? "S2 (star)" : s.name === "S4716" ? "S4716" : "";
    tell(
      wiki ? [["en", wiki, FROM_ENGLISH]] : [],
      s.name === "S2"
        ? tr("Fant ingen artikkel.", "No article found.")
        : tr(
            "Ingen egen artikkel om denne stjernen. Den er en av stjernene som viser at det er et svart hull i sentrum.",
            "No article of its own about this star. It is one of the stars that show there is a black hole at the centre.",
          ),
    );
  }

  /** The merger panel: always shown in the mergers view. */
  // «Lag din egen kollisjon»: the two masses, kept between mergers.
  let ownM1 = 36;
  let ownM2 = 29;
  const ownSound = (shift: number) => {
    const { mf } = remnant(ownM1, ownM2);
    const ring = ownM1 >= NEUTRON_MAX || ownM2 >= NEUTRON_MAX;
    return chirpSound(ownM1, ownM2, mf, 0, 44100, shift, 4, ring);
  };
  function setOwn(m1: number, m2: number, sliders: boolean) {
    ownM1 = m1;
    ownM2 = m2;
    const out = panel.querySelector("[data-own-out]");
    if (out) out.innerHTML = ownOut(m1, m2);
    [m1, m2].forEach((m, k) => {
      const label = panel.querySelector(`[data-own-m="${k + 1}"]`);
      if (label) label.textContent = fmt1.format(m);
      const input = panel.querySelector<HTMLInputElement>(`input[data-own="${k + 1}"]`);
      if (sliders && input) input.value = String(ownSlider(m));
    });
    paintWave("#own-wave", ownSound(1));
  }
  function showMerger() {
    const k = state.merger;
    const z = E.redshift[k];
    const travelled = z === null ? null : lookbackMyr(z);
    const kind = E.kind[k];
    const energy = kind === "BBH" ? radiated(E.mass1[k], E.mass2[k], E.finalMass[k]) : null;
    const final = E.finalMass[k];
    const snr = E.snr[k];
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Kollisjon", "Merger")} · ${escapeHtml(KIND_NAMES[kind])}</div><h2>${escapeHtml(E.name[k])}</h2>
      <div class="sub mono">${dateText(E.date[k])} · ${escapeHtml(E.catalogue[k])}</div>
      ${liveBox([tr("Avstand mellom", "Separation"), tr("Bølgene", "The waves"), tr("Fart rundt", "Orbital speed")])}
      <div class="sound"><div class="kicker">${tr("Hør signalet", "Hear the signal")}</div>
        <div class="row"><button type="button" class="btn primary" data-act="play" data-shift="1" data-dock>${tr("▶ Ekte tone", "▶ Real pitch")}</button><button type="button" class="btn" data-act="play" data-shift="4" data-dock>${tr("▶ To oktaver opp", "▶ Two octaves up")}</button></div>
        <canvas id="wave" aria-label="${tr("Bølgeformen", "The waveform")}"></canvas><div class="note" id="wave-note"></div></div>
      ${facts([
        [
          tr("Massene", "The masses"),
          `${fmt3.format(E.mass1[k])} ${tr("og", "and")} ${fmt3.format(E.mass2[k])} ${SOLAR_MASSES}`,
        ],
        final && kind !== "BNS"
          ? [tr("Ble til", "Became"), `${fmt3.format(final)} ${SOLAR_MASSES}`]
          : null,
        energy && energy.dm > 0
          ? [
              tr("Ble til bølger", "Became waves"),
              tr(
                `${fmt1.format(energy.dm)} solmasser, like mye energi som sola stråler ut på ${fmt2.format(energy.sunYears / 1e12)} billioner år`,
                `${fmt1.format(energy.dm)} solar masses, as much energy as the Sun gives off in ${fmt2.format(energy.sunYears / 1e12)} trillion years`,
              ),
            ]
          : null,
        kind === "BBH"
          ? null
          : [
              tr("Nøytronstjerner", "Neutron stars"),
              kind === "BNS"
                ? tr(
                    "Begge er nøytronstjerner. Hva som ble igjen, en tung nøytronstjerne eller et lite svart hull, er usikkert.",
                    "Both are neutron stars. What was left, a heavy neutron star or a small black hole, is uncertain.",
                  )
                : tr("Den letteste er en nøytronstjerne.", "The lighter one is a neutron star."),
            ],
        [tr("Avstand", "Distance"), lightYearsOfMpc(E.distance[k])],
        travelled
          ? [
              tr("Bølgene reiste", "The waves travelled"),
              `${myrText(travelled)}, ${eventAt(travelled)}`,
            ]
          : null,
        snr === null
          ? null
          : [
              tr("Styrke", "Strength"),
              `${tr("signal/støy", "signal-to-noise")} ${fmt1.format(snr)}`,
            ],
        [
          tr("Kilde", "Source"),
          tr("LIGO, Virgo og KAGRA (GWOSC)", "LIGO, Virgo and KAGRA (GWOSC)"),
        ],
      ])}
      <p class="note">${tr("Avstanden er fra hvor sterkt signalet var. Retningen er bare et stort område på himmelen, så kollisjonen står ikke på kartet.", "The distance comes from how strong the signal was. The direction is only a large patch of sky, so the merger is not on the map.")}</p>
      <div class="sound">${ownHtml(ownM1, ownM2)}</div>
      <div class="kicker spaced">${tr("Kjente kollisjoner", "Famous mergers")}</div>
      <ul class="list">${FAMOUS.filter(([n]) => mergerIndex(n) >= 0)
        .map(
          ([n, why]) =>
            `<li><button type="button" data-merger="${mergerIndex(n)}" aria-current="${mergerIndex(n) === k}"><span>${escapeHtml(n)}</span><small>${escapeHtml(why)}</small></button></li>`,
        )
        .join("")}</ul>
      ${areaHtml(E, k)}
      ${gapsHtml(E, gapView, k)}
      ${pulsarHtml(pulsarYears, pulsarSeed)}
      <div id="wiki" class="wiki"></div>`;
    drawWave(k);
    paintWave("#own-wave", ownSound(1));
    const title = WIKI_MERGER[E.name[k]];
    tell(
      title ? [["en", title, FROM_ENGLISH]] : [],
      tr(
        "Ingen egen artikkel om denne kollisjonen. Den er en av hundrevis som er målt siden 2015.",
        "No article of its own about this merger. It is one of hundreds measured since 2015.",
      ),
    );
  }

  // «Kast noe inn»: the hole's mass, how close, and the clock's hand, turned every frame.
  let fallM = 4.3e6;
  let fallAt = 10;
  let fallAngle = 0;
  let fallRaf = 0;
  let fallLast = 0;
  function setFall(mass: number, r: number, slider: boolean) {
    fallM = mass;
    fallAt = r;
    const out = panel.querySelector("[data-fall-out]");
    if (out) out.innerHTML = fallOut(mass, r);
    const input = panel.querySelector<HTMLInputElement>("input[data-fall]");
    if (slider && input) input.value = String(fallSlider(r));
    const look = fallLook(mass, r);
    const svg = panel.querySelector<SVGElement>("svg.fall");
    svg?.style.setProperty("--fall-colour", look.colour);
    panel
      .querySelector(".fall-person")
      ?.setAttribute("transform", `scale(${look.scaleX.toFixed(3)} ${look.scaleY.toFixed(3)})`);
    elements('[data-act="fall-mass"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.m) === mass)),
    );
    if (!fallRaf) {
      fallLast = performance.now();
      fallRaf = requestAnimationFrame(spinClock);
    }
  }
  function spinClock(now: number) {
    const hand = panel.querySelector(".fall-hand");
    if (!hand) {
      fallRaf = 0;
      return;
    }
    fallAngle =
      (fallAngle + ((now - fallLast) / 1000) * (360 / fallLook(fallM, fallAt).period)) % 360;
    fallLast = now;
    hand.setAttribute("transform", `rotate(${fallAngle.toFixed(2)} 60 60)`);
    fallRaf = requestAnimationFrame(spinClock);
  }
  // «M87* ved siden av Sgr A*»: which view.
  let compareMode: "sky" | "true" = "sky";
  let orbitR = 40;
  let tdeM = 4.3e6;
  let tdeStar = 1;
  let orbitF = 0.8;
  let kerrA = 0.9;
  let remnantM = 40;
  let powerSpin = 0;
  let storyK = 0;
  let extremeK = 3;
  let msigma: SigmaPoint[] | null = null;
  let msigmaK = 0;
  let pulsarYears = 15;
  let pulsarSeed = 1;
  let censusN = 1e8;
  let sunHole = true;
  let michellWay: MichellWay = "grow";
  let michellR = 500;
  let flareR = 7.3;
  let flareTilt = 30;
  const ehtOn = EHT_FIRST();
  let jetB = 0.99;
  let jetT = 14;
  let growth = { seed: 100, lambda: 1, eta: 0.1 };
  let weighK = 0;
  let weighTilt = SYSTEMS()[0].tilt;
  let weighStar = SYSTEMS()[0].star;
  let remnantPoor = true;
  let gapView: GapView = "before";
  let lightB = 7;
  // «Gjør det om til et svart hull»: the mass, kept between visits.
  let squeezeKg = 5.97e24;
  function setSqueeze(kg: number, slider: boolean) {
    squeezeKg = kg;
    const out = panel.querySelector("[data-squeeze-out]");
    if (out) out.innerHTML = squeezeOut(kg);
    const input = panel.querySelector<HTMLInputElement>("input[data-squeeze]");
    if (slider && input) input.value = String(squeezeSlider(kg));
  }
  function showSide() {
    if (state.mode === "mergers") {
      showMerger();
      return;
    }
    if (state.selection) {
      showDossier(state.selection);
      return;
    }
    panel.hidden = false;
    const closest = stars
      .map((_, k) => k)
      .sort((a, b) => stars[a].pericentre - stars[b].pericentre)
      .slice(0, 10);
    panel.innerHTML = `<div class="kicker">${tr("Sentrum av Melkeveien", "The centre of the Milky Way")}</div><h2>Sagittarius A*</h2>
      <p class="muted">${tr("Et svart hull på fire millioner solmasser. Vi ser det ikke, men stjernene rundt det går i baner som bare et så tungt og lite objekt kan holde. Det ga Nobelprisen i fysikk i 2020.", "A black hole of four million solar masses. We cannot see it, but the stars round it move in orbits that only such a heavy, small object can hold. It earned the Nobel Prize in Physics in 2020.")}</p>
      <div class="row"><button type="button" class="btn primary" data-act="hole" data-dock>${tr("Fly inn til hullet", "Fly in to the hole")} <kbd>H</kbd></button>${diskButton()}</div>
      ${holeFacts()}${diskNote()}
      ${fallHtml(fallM, fallAt)}
      ${squeezeHtml(squeezeKg)}
      ${compareHtml(compareMode)}
      ${flareHtml(flareR, flareTilt)}
      ${msigmaHtml()}
      ${orbitsHtml(orbitR, orbitF)}
      ${lightHtml(lightB)}
      ${kerrHtml(kerrA)}
      ${remnantHtml(remnantM, remnantPoor)}
      ${weighHtml(weighK, weighTilt, weighStar)}
      ${powerHtml(powerSpin)}
      ${growthHtml(growth.seed, growth.lambda, growth.eta)}
      ${jetHtml(jetB, jetT)}
      ${ehtHtml(ehtOn)}
      ${tdeHtml(tdeM, tdeStar)}
      ${extremesHtml(extremeK)}
      ${sunHoleHtml(sunHole)}
      ${censusHtml(meta, censusN)}
      ${holeStoryHtml(storyK)}
      ${michellHtml(michellWay, michellR)}
      <div class="kicker spaced">${tr("Kommer nærmest", "Come closest")}</div>
      <ul class="list">${closest.map((k) => `<li><button type="button" data-pick="${k}"><span>${escapeHtml(stars[k].name)}</span><small>${auText(stars[k].pericentre)} · ${fmt3.format(stars[k].period)} ${YEARS}</small></button></li>`).join("")}</ul>`;
    setFall(fallM, fallAt, false);
    paintEhtNow();
    drawMsigma();
  }
  /** Fills in «Hull og galakse vokser sammen», loading the galaxies the first time. */
  function drawMsigma() {
    const fill = () => {
      const out = panel.querySelector("[data-msigma-out]");
      if (out && msigma) out.innerHTML = msigmaOut(msigma, msigmaK);
    };
    if (msigma) return fill();
    void getJson<GalaxyHole[]>("black-holes/galaxies").then((galaxies) => {
      msigma = sigmaPoints(galaxies);
      fill();
    });
  }
  function setPulsars() {
    const out = panel.querySelector("[data-pulsars-out]");
    if (out) out.innerHTML = pulsarOut(pulsarYears, pulsarSeed);
  }
  function setMichell() {
    const out = panel.querySelector("[data-michell-out]");
    if (out) out.innerHTML = michellOut(michellWay, michellR);
  }
  function setStory(k: number) {
    storyK = k;
    const out = panel.querySelector("[data-hole-story-out]");
    if (out) out.innerHTML = holeStoryOut(k);
  }
  function setFlare() {
    const out = panel.querySelector("[data-flare-out]");
    if (out) out.innerHTML = flareOut(flareR, flareTilt);
  }
  function paintEhtNow() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.eht-img");
    if (canvas) paintEht(canvas, ehtOn);
  }
  function setJet() {
    const out = panel.querySelector("[data-jet-out]");
    if (out) out.innerHTML = jetSvg(jetB, jetT) + jetOut(jetB, jetT);
  }
  function setGrowth() {
    const { seed, lambda, eta } = growth;
    const out = panel.querySelector("[data-growth-out]");
    if (out) out.innerHTML = growthOut(seed, lambda, eta);
    const values = panel.querySelector("[data-growth-values]");
    if (values) values.innerHTML = growthValues(seed, lambda, eta);
  }
  function setWeigh() {
    const out = panel.querySelector("[data-weigh-out]");
    if (out) out.innerHTML = weighOut(weighK, weighTilt, weighStar);
  }
  function setRemnant(m: number) {
    remnantM = m;
    const out = panel.querySelector("[data-remnant-out]");
    if (out) out.innerHTML = remnantSvg(m, remnantPoor) + remnantOut(m, remnantPoor);
  }
  function setLight(b: number) {
    lightB = b;
    const out = panel.querySelector("[data-light-out]");
    if (out) out.innerHTML = lightSvg(b) + lightOut(b);
  }
  function setKerr(a: number, moveSlider: boolean) {
    kerrA = a;
    const out = panel.querySelector("[data-kerr-out]");
    if (out) out.innerHTML = kerrSvg(a) + kerrOut(a);
    const slider = panel.querySelector<HTMLInputElement>("input[data-kerr]");
    if (slider && moveSlider) slider.value = String(Math.round((a / 0.998) * 1000));
  }
  function setDisk(on: boolean) {
    state.disk = on;
    scene.setDisk(on);
    elements('[data-act="disk"]').forEach((b) => b.setAttribute("aria-pressed", String(on)));
    editHash((h) => {
      if (on) h.set("disk", "1");
      else h.delete("disk");
    });
  }
  const actions: Record<string, (button: HTMLElement) => void> = {
    disk: () => setDisk(!state.disk),
    follow: () => toggleFollow(),
    release: () => select(null),
    hole: () => goTo({ kind: "hole", k: 0 }),
    play: (button) => play(Number(button.dataset.shift)),
    own: (button) => setOwn(Number(button.dataset.m1), Number(button.dataset.m2), true),
    "own-play": (button) => playSound(ownSound(Number(button.dataset.shift))),
    "fall-mass": (button) => setFall(Number(button.dataset.m), fallAt, false),
    squeeze: (button) => setSqueeze(Number(button.dataset.kg), true),
    kerr: (button) => setKerr(Number(button.dataset.a), true),
    msigma: (button) => {
      msigmaK = Number(button.dataset.k);
      drawMsigma();
    },
    "pulsars-new": () => {
      pulsarSeed += 1;
      setPulsars();
    },
    "sun-hole": (button) => {
      sunHole = button.dataset.hole === "true";
      const out = panel.querySelector("[data-sun-hole-out]");
      if (out) out.innerHTML = sunHoleOut(sunHole);
      elements('[data-act="sun-hole"]').forEach((b) =>
        b.setAttribute("aria-pressed", String((b.dataset.hole === "true") === sunHole)),
      );
    },
    extreme: (button) => {
      extremeK = Number(button.dataset.k);
      const out = panel.querySelector("[data-extremes-out]");
      if (out) out.innerHTML = extremesOut(extremeK);
    },
    michell: (button) => {
      michellWay = button.dataset.way === "squeeze" ? "squeeze" : "grow";
      michellR = michellWay === "grow" ? 500 : 2 / 695_700;
      setMichell();
      const slider = panel.querySelector<HTMLInputElement>("input[data-michell]");
      if (slider) slider.value = String(michellSlider(michellWay, michellR));
      elements('[data-act="michell"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.way === michellWay)),
      );
    },
    "hole-story": (button) => setStory(Number(button.dataset.k)),
    "hole-story-step": (button) =>
      setStory(Math.max(0, Math.min(MILESTONES.length - 1, storyK + Number(button.dataset.step)))),
    flare: (button) => {
      flareTilt = Number(button.dataset.tilt);
      setFlare();
      elements('[data-act="flare"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(Number(b.dataset.tilt) === flareTilt)),
      );
    },
    eht: (button) => {
      const k = Number(button.dataset.k);
      ehtOn[k] = !ehtOn[k];
      button.setAttribute("aria-pressed", String(ehtOn[k]));
      const uv = panel.querySelector("[data-eht-uv]");
      if (uv) uv.innerHTML = ehtUv(ehtOn);
      const out = panel.querySelector("[data-eht-out]");
      if (out) out.innerHTML = ehtOut(ehtOn);
      paintEhtNow();
    },
    jet: (button) => {
      jetB = Number(button.dataset.beta);
      jetT = Number(button.dataset.theta);
      setJet();
      const speed = panel.querySelector<HTMLInputElement>('input[data-jet="speed"]');
      if (speed) speed.value = String(jetSpeedSlider(jetB));
      const angle = panel.querySelector<HTMLInputElement>('input[data-jet="angle"]');
      if (angle) angle.value = String(Math.round(jetT));
    },
    "growth-seed": (button) => {
      growth.seed = Number(button.dataset.m);
      const slider = panel.querySelector<HTMLInputElement>('input[data-growth="seed"]');
      if (slider) slider.value = String(seedSlider(growth.seed));
      setGrowth();
    },
    weigh: (button) => {
      weighK = Number(button.dataset.k);
      const sys = SYSTEMS()[weighK];
      weighTilt = sys.tilt;
      weighStar = sys.star;
      setWeigh();
      const tilt = panel.querySelector<HTMLInputElement>('input[data-weigh="tilt"]');
      if (tilt) tilt.value = String(Math.round(weighTilt));
      const star = panel.querySelector<HTMLInputElement>('input[data-weigh="star"]');
      if (star) star.value = String(weighStarSlider(weighStar));
      elements('[data-act="weigh"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(Number(b.dataset.k) === weighK)),
      );
    },
    remnant: (button) => {
      setRemnant(Number(button.dataset.m));
      const slider = panel.querySelector<HTMLInputElement>("input[data-remnant]");
      if (slider) slider.value = String(birthSlider(remnantM));
    },
    "remnant-metal": (button) => {
      remnantPoor = button.dataset.poor === "true";
      setRemnant(remnantM);
      elements('[data-act="remnant-metal"]').forEach((b) =>
        b.setAttribute("aria-pressed", String((b.dataset.poor === "true") === remnantPoor)),
      );
    },
    gaps: (button) => {
      gapView = button.dataset.view === "after" ? "after" : "before";
      const out = panel.querySelector("[data-gaps-out]");
      if (out)
        out.innerHTML = gapsSvg(E, gapView, state.merger) + gapsOut(E, gapView, state.merger);
      elements('[data-act="gaps"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === gapView)),
      );
    },
    light: (button) => {
      setLight(Number(button.dataset.b));
      const slider = panel.querySelector<HTMLInputElement>("input[data-light]");
      if (slider) slider.value = String(aimSlider(lightB));
    },
    "tde-star": (button) => {
      tdeStar = Number(button.dataset.k);
      const out = panel.querySelector("[data-tde-out]");
      if (out) out.innerHTML = tdeOut(tdeM, tdeStar);
      elements('[data-act="tde-star"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(Number(b.dataset.k) === tdeStar)),
      );
    },
    compare: (button) => {
      compareMode = button.dataset.view === "true" ? "true" : "sky";
      const view = panel.querySelector("[data-compare-view]");
      if (view) view.innerHTML = compareView(compareMode);
      elements('[data-act="compare"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === compareMode)),
      );
    },
  };
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.matches("input[data-fall]")) setFall(fallM, fallR(Number(input.value)), false);
    if (input.matches("input[data-squeeze]")) setSqueeze(squeezeMass(Number(input.value)), false);
    if (input.matches("input[data-tde]")) {
      tdeM = holeOf(Number(input.value));
      const out = panel.querySelector("[data-tde-out]");
      if (out) out.innerHTML = tdeOut(tdeM, tdeStar);
    }
    if (input.matches("input[data-pulsars]")) {
      pulsarYears = Number(input.value);
      setPulsars();
    }
    if (input.matches("input[data-census]")) {
      censusN = censusOf(Number(input.value));
      const out = panel.querySelector("[data-census-out]");
      if (out) out.innerHTML = censusOut(censusN);
    }
    if (input.matches("input[data-michell]")) {
      michellR = michellROf(michellWay, Number(input.value));
      setMichell();
    }
    if (input.matches("input[data-flare]")) {
      flareR = flareROf(Number(input.value));
      setFlare();
    }
    if (input.matches("input[data-jet]")) {
      if (input.dataset.jet === "speed") jetB = jetSpeedOf(Number(input.value));
      else jetT = Number(input.value);
      setJet();
    }
    if (input.matches("input[data-growth]")) {
      const v = Number(input.value);
      if (input.dataset.growth === "seed") growth.seed = seedOf(v);
      else if (input.dataset.growth === "lambda") growth.lambda = lambdaOf(v);
      else growth.eta = etaOf(v);
      setGrowth();
    }
    if (input.matches("input[data-power]")) {
      powerSpin = powerSpinOf(Number(input.value));
      const out = panel.querySelector("[data-power-out]");
      if (out) out.innerHTML = powerOut(powerSpin);
    }
    if (input.matches("input[data-weigh]")) {
      if (input.dataset.weigh === "tilt") weighTilt = Number(input.value);
      else weighStar = starOf(Number(input.value));
      setWeigh();
    }
    if (input.matches("input[data-remnant]")) setRemnant(birthOf(Number(input.value)));
    if (input.matches("input[data-light]")) setLight(aimOf(Number(input.value)));
    if (input.matches("input[data-kerr]")) setKerr(kerrSpinOf(Number(input.value)), false);
    if (input.matches("input[data-orbit]")) {
      if (input.dataset.orbit === "start") orbitR = startOf(Number(input.value));
      else orbitF = speedOf(Number(input.value));
      const out = panel.querySelector("[data-orbit-out]");
      if (out) out.innerHTML = orbitSvg(orbitR, orbitF) + orbitText(orbitR, orbitF);
    }
    if (!input.matches("input[data-own]")) return;
    const m = ownMass(Number(input.value));
    if (input.dataset.own === "1") setOwn(m, ownM2, false);
    else setOwn(ownM1, m, false);
  });
  panel.addEventListener("click", (e) => {
    const from = e.target as Element;
    const star = from.closest<HTMLElement>("[data-pick]");
    if (star) select({ kind: "star", k: Number(star.dataset.pick) }, true);
    const merger = from.closest<HTMLElement>("[data-merger]");
    if (merger) goTo({ kind: "merger", k: Number(merger.dataset.merger) });
    const act = from.closest<HTMLElement>("[data-act]");
    if (act) actions[act.dataset.act ?? ""]?.(act);
  });

  function showLive(t: number, now: MergerNow | null) {
    const live = document.querySelector("#live");
    if (!live) return;
    let cells: [string, string][] | null = null;
    if (state.mode === "centre" && state.selection?.kind === "star") {
      const s = stars[state.selection.k];
      const r = Math.hypot(...sStar(s, t));
      const v = orbitSpeed(sagittarius.mass, s.a, r);
      cells = [
        [tr("Fra hullet", "From the hole"), auText(r)],
        [tr("Fart", "Speed"), `${fmt.format(Math.round(v))} km/s`],
        [tr("Lyset til hullet", "Light to the hole"), lightTime(r)],
      ];
    } else if (state.mode === "mergers" && now) {
      if (now.merged) {
        cells = [
          [tr("Avstand mellom", "Separation"), tr("smeltet sammen", "merged")],
          [
            tr("Bølgene", "The waves"),
            `${fmt.format(Math.round(currentMerger().ring.f))} Hz, ${tr("dør ut", "fading")}`,
          ],
          [tr("Fart rundt", "Orbital speed"), "–"],
        ];
      } else {
        const v = Math.PI * now.f * now.apart;
        cells = [
          [tr("Avstand mellom", "Separation"), `${fmt.format(Math.round(now.apart))} km`],
          [tr("Bølgene", "The waves"), `${fmt.format(Math.round(now.f))} Hz`],
          [
            tr("Fart rundt", "Orbital speed"),
            `${fmt.format(Math.round((v / C_KMS) * 100))} % ${tr("av lysfarten", "of the speed of light")}`,
          ],
        ];
      }
    }
    if (cells)
      live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  // ---------- the sound ----------
  let audio: AudioContext | null = null;
  let source: AudioBufferSourceNode | null = null;
  const sound = (k: number, shift: number) =>
    chirpSound(
      E.mass1[k],
      E.mass2[k],
      E.finalMass[k],
      E.redshift[k],
      44100,
      shift,
      4,
      E.kind[k] === "BBH",
    );
  type Sound = ReturnType<typeof chirpSound>;
  function paintWave(selector: string, s: Sound) {
    const canvas = document.querySelector<HTMLCanvasElement>(selector);
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const r = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * r;
    canvas.height = canvas.clientHeight * r;
    const { width: w, height: h } = canvas;
    const n = s.samples.length;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#fb923c";
    g.lineWidth = r;
    g.beginPath();
    for (let x = 0; x < w; x++) {
      let lo = 0;
      let hi = 0;
      for (let i = Math.floor((x / w) * n); i < Math.floor(((x + 1) / w) * n); i++) {
        lo = Math.min(lo, s.samples[i]);
        hi = Math.max(hi, s.samples[i]);
      }
      g.moveTo(x + 0.5, h / 2 - hi * h * 0.45);
      g.lineTo(x + 0.5, h / 2 - lo * h * 0.45);
    }
    g.stroke();
  }
  function drawWave(k: number) {
    const s = sound(k, 1);
    paintWave("#wave", s);
    const from = fmt.format(Math.round(s.fStart));
    const to = fmt.format(Math.round(s.fEnd));
    const seconds = fmt1.format(s.seconds);
    const ring = s.fRing === null ? "" : fmt.format(Math.round(s.fRing));
    element("#wave-note").textContent = EN
      ? `${s.capped ? "The last " : ""}${seconds} seconds, from ${from} to ${to} Hz, ` +
        (ring
          ? `then the new hole rings at ${ring} Hz.`
          : "then it stops: neutron stars are torn apart, and the end is simplified here.")
      : `${s.capped ? "De siste " : ""}${seconds} sekunder, fra ${from} til ${to} Hz, ` +
        (ring
          ? `så ringer det nye hullet på ${ring} Hz.`
          : "så slutter det: nøytronstjerner blir revet i stykker, og slutten er forenklet her.");
  }
  const play = (shift: number) => playSound(sound(state.merger, shift));
  function playSound(s: Sound) {
    audio ??= new AudioContext();
    source?.stop();
    const buffer = audio.createBuffer(1, s.samples.length, 44100);
    buffer.copyToChannel(s.samples, 0);
    source = audio.createBufferSource();
    source.buffer = buffer;
    const gain = audio.createGain();
    gain.gain.value = 0.8;
    source.connect(gain).connect(audio.destination);
    source.start();
    duck(buffer.duration + 0.5);
  }

  // ---------- the pointer ----------
  function pick(x: number, y: number, radius: number): Pick | null {
    if (state.mode !== "centre") return null;
    const t = clocks.centre.value();
    const hole = scene.nearest(x, y, 1, origin, radius + 4);
    const star = scene.nearest(
      x,
      y,
      nStars,
      (k: number, out: number[]) => {
        sStar(stars[k], t, out);
        return true;
      },
      radius,
    );
    if (hole.k >= 0 && (star.k < 0 || hole.d2 <= star.d2)) return { kind: "hole", k: 0 };
    return star.k >= 0 ? { kind: "star", k: star.k } : null;
  }
  const tipOf = (sel: Pick): readonly [string, string] =>
    sel.kind === "hole"
      ? [
          "Sagittarius A*",
          tr("Svart hull, 4,3 millioner solmasser", "Black hole, 4.3 million solar masses"),
        ]
      : [
          stars[sel.k].name,
          `${tr("Rundt på", "Round in")} ${fmt3.format(stars[sel.k].period)} ${YEARS} · ${tr("nærmest", "closest")} ${auText(stars[sel.k].pericentre)}`,
        ];
  const hover = setupPointer({ pick, tipOf, select, state });

  // ---------- search ----------
  function goTo(target: Target) {
    if (target.kind === "merger") {
      setMerger(target.k);
      if (state.mode === "mergers") {
        scene.flyTo([0, 0, 0], currentMerger().apart * 3.2);
        updateCharts();
        showSide();
      } else setMode("mergers");
      return;
    }
    if (state.mode !== "centre") setMode("centre", false);
    select(target, true);
  }
  const entries: SearchEntry<Target>[] = [
    {
      selection: { kind: "hole", k: 0 },
      text: "sagittarius a* sgr a* svart hull black hole sentrum centre",
      label: "Sagittarius A*",
      sub: tr(
        "Det svarte hullet i sentrum av Melkeveien",
        "The black hole at the centre of the Milky Way",
      ),
    },
    ...stars.map((s, k) => ({
      selection: { kind: "star", k } as Target,
      text: s.name.toLowerCase(),
      label: s.name,
      sub: `${tr("Stjerne · rundt på", "Star · round in")} ${fmt3.format(s.period)} ${YEARS}`,
    })),
    ...E.name.map((name, k) => ({
      selection: { kind: "merger", k } as Target,
      text: `${name} ${E.date[k]}`.toLowerCase(),
      label: name,
      sub: `${KIND_NAMES[E.kind[k]]} · ${fmt3.format(E.mass1[k])} + ${fmt3.format(E.mass2[k])} ${SOLAR_MASSES}`,
    })),
  ];
  const search = setupSearch(
    entries,
    ["Sagittarius A*", "S2", "S38", "S55", ...FAMOUS.map(([n]) => n)],
    goTo,
  );

  // ---------- time controls and keys ----------
  element("#warp").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button");
    if (!button) return;
    const c = clock();
    if (button.dataset.now !== undefined) {
      c.set(state.mode === "centre" ? c.now : 0);
      setSpeed(state.mode === "centre" ? 0 : c.speed || 1);
    } else setSpeed(Number(button.dataset.w));
  });
  let dragging = false;
  year.addEventListener("input", () => {
    dragging = true;
    clock().set(Number(year.value));
  });
  year.addEventListener("change", () => {
    dragging = false;
  });
  const about = element("#about");
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (search.isOpen()) search.close();
      else search.open();
      return;
    }
    if ((e.target as Element).closest("input[type=search], textarea")) return;
    const speeds = SPEEDS[state.mode];
    const key = e.key.toLowerCase();
    if (e.key === "/") {
      e.preventDefault();
      search.open();
    } else if (e.key === " ") {
      e.preventDefault();
      const c = clock();
      setSpeed(c.speed === 0 ? c.speedBefore || speeds[1][0] : 0);
    } else if (["1", "2", "3", "4"].includes(e.key) && speeds[Number(e.key) - 1]) {
      setSpeed(speeds[Number(e.key) - 1][0]);
    } else if (key === "f" && state.selection) toggleFollow();
    else if (key === "h") goTo({ kind: "hole", k: 0 });
    else if (e.key === "Escape") {
      if (!about.hidden) about.hidden = true;
      else if (state.selection) select(null);
      else if (state.mode === "centre") scene.flyTo([0, 0, 0], CENTRE_VIEW);
    }
  });
  setupPanels(() => charts);
  setPartGroups({ tabs: groupTabs(), of: holeGroupOf });
  const counts: [string, number][] = [
    ["about-stars", nStars],
    ["about-events", nMergers],
    ["about-near", meta.nearby],
    ["about-far", meta.galaxies],
  ];
  for (const [id, v] of counts) element(`#${id}`).textContent = fmt.format(v);

  // ---------- start ----------
  charts = new HoleCharts(element("#analysis"), (chosen: ChartPick) =>
    goTo(chosen.kind === "star" ? { kind: "star", k: chosen.k } : chosen),
  );
  const wantedMerger = mergerIndex(link.select ?? "");
  if (wantedMerger >= 0) state.merger = wantedMerger;
  setMode(link.mode === "mergers" || wantedMerger >= 0 ? "mergers" : "centre", false);
  scene.camera.position.set(0, 1800, 3600);
  const arrived = arrival(LEVEL);
  if (arrived && !STILL) {
    scene.camera.position.setLength(state.mode === "centre" ? 50000 : 1e5 * 0.9);
  }
  setupNav(LEVEL);
  edges({ scene, level: LEVEL, unit: () => (state.mode === "centre" ? AU_M : 1000) });

  // ---------- the frame ----------
  const clockText = element("#clock");
  const status = element("#status");
  const yearLabel = element("#year-label");
  let tick = 0;
  let lastLive = 0;
  let lastChart = 0;
  let wasMerged = false;
  let flash = 0;
  const point = [0, 0, 0];
  document.body.classList.add("loaded");
  function frame(now: number) {
    const c = clock();
    const t = c.value();
    let mergerNow: MergerNow | null = null;
    if (state.mode === "centre") {
      if (t >= c.max && c.speed > 0) setSpeed(0);
      for (let k = 0; k < nStars; k++) scene.setMarker(k, sStar(stars[k], t, point));
      scene.setHoles([{ p: [0, 0, 0], rs: RS }]);
      scene.setExact(true);
      scene.setGlow(0.6);
      scene.setHoleMarker(0, scene.pixels([0, 0, 0], SHADOW * RS) < 3 ? [0, 0, 0] : null);
      if (state.selection && state.following) scene.track(positionOf(state.selection, t));
      if (now - lastChart > 2000) {
        updateCharts();
        lastChart = now;
      }
    } else {
      const m = currentMerger();
      mergerNow = mergerAt(t);
      if (t < 0.05) scene.pushTrails([null, null], true);
      const u = rippleUniforms();
      u.uTau.value = mergerNow.tau;
      u.uPhiRef.value = mergerNow.phase;
      if (mergerNow.merged) {
        if (!wasMerged) flash = 1;
        // Two neutron stars: what was left is uncertain, so it is drawn as a glowing remnant.
        const neutronStars = E.kind[m.k] === "BNS";
        scene.setHoles(neutronStars ? [] : [{ p: [0, 0, 0], rs: RS_KM * m.final }]);
        scene.setExact(false);
        scene.placeNeutronStar(0, null);
        scene.placeNeutronStar(1, null);
        scene.placeNeutronStar(2, neutronStars ? [0, 0, 0] : null);
        u.uP1.value.set(0, 0, 0);
        u.uP2.value.set(0, 0, 0);
        u.uM1.value = m.final;
        u.uM2.value = 0;
      } else {
        const holes: Hole[] = [];
        if (m.m1 >= 3) holes.push({ p: P1, rs: RS_KM * m.m1 });
        if (m.m2 >= 3) holes.push({ p: P2, rs: RS_KM * m.m2 });
        scene.setHoles(holes);
        scene.setExact(false);
        scene.placeNeutronStar(0, m.m1 < 3 ? P1 : null);
        scene.placeNeutronStar(1, m.m2 < 3 ? P2 : null);
        scene.placeNeutronStar(2, null);
        scene.pushTrails([P1, P2]);
        u.uP1.value.set(P1[0], 0, -P1[1]);
        u.uP2.value.set(P2[0], 0, -P2[1]);
        if (wasMerged) {
          u.uM1.value = m.m1;
          u.uM2.value = m.m2;
        }
        flash = 0;
      }
      wasMerged = mergerNow.merged;
      flash *= 0.94;
      scene.setGlow(0.6 + flash * 6);
    }
    scene.frame(now);
    if (state.selection && state.mode === "centre") {
      const s = scene.screen(positionOf(state.selection, t) as never);
      reticle.hidden =
        !s || (state.selection.kind === "hole" && scene.pixels([0, 0, 0], SHADOW * RS) > 10);
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (now - lastLive > 200) {
      showLive(t, mergerNow);
      lastLive = now;
    }
    if (tick % 2 === 0) drawLabels(t, mergerNow);
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      if (state.mode === "centre") {
        const today = Math.abs(t - NOW) < 0.1;
        clockText.textContent = yearDate(t);
        yearLabel.textContent = today ? tr("i dag", "today") : String(Math.floor(t));
        status.textContent =
          c.speed === 0 ? (today ? tr("I DAG", "TODAY") : "PAUSE") : tr("SIMULERT", "SIMULATED");
        status.dataset.state = c.speed === 0 ? (today ? "live" : "pause") : "sim";
      } else if (mergerNow) {
        const ms = mergerNow.tau * 1000;
        const slower = fmt.format(
          Math.round(currentMerger().slow * c.speed || currentMerger().slow),
        );
        clockText.textContent = mergerNow.merged
          ? ms > -50
            ? tr("SAMMENSMELTING", "MERGER")
            : `${fmt1.format(-ms)} ms ${tr("etter", "after")}`
          : `${fmt.format(Math.round(ms))} ms ${tr("før sammensmeltingen", "before the merger")}`;
        yearLabel.textContent = tr(
          `sakte film, ${slower} ganger langsommere`,
          `slow motion, ${slower} times slower`,
        );
        status.textContent = c.speed === 0 ? "PAUSE" : tr("SAKTE FILM", "SLOW MOTION");
        status.dataset.state = c.speed === 0 ? "pause" : "sim";
      }
      if (!dragging) year.value = String(t);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (state.mode === "centre") {
    const k = stars.findIndex((s) => s.name === link.select);
    if (link.select === "Sgr A*") select({ kind: "hole", k: 0 }, true);
    else if (k >= 0) select({ kind: "star", k }, true);
    else if (!STILL) scene.flyTo([0, 0, 0], CENTRE_VIEW, arrived ? 4200 : 2400);
  } else if (STILL) {
    const { apart } = currentMerger();
    scene.camera.position.set(0, apart, apart * 2.6);
  } else scene.flyTo([0, 0, 0], currentMerger().apart * 3.2, arrived ? 4200 : 2400);
  warpReady();
  setupTour(LEVEL, {
    home() {
      if (state.mode !== "centre") setMode("centre", false);
      if (state.selection) select(null);
      setSpeed(5);
      scene.flyTo([0, 0, 0], CENTRE_VIEW, 3600);
    },
    hole: () => select({ kind: "hole", k: 0 }, true),
    merger: () => goTo({ kind: "merger", k: mergerIndex("GW150914") }),
  });
  setDisk(state.disk);
  window.__blackHoles = {
    scene,
    state,
    stars,
    mergers: E,
    select,
    setMode,
    setMerger,
    setSpeed,
    clocks,
    merger: () => shown,
  };
}

declare global {
  interface Window {
    __blackHoles?: unknown;
  }
}

main().catch((error: Error) => {
  console.error(error);
  element("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${escapeHtml(error.message)}</p>`;
});

/* ORBIT, level 4: the galaxies. Two views: the nearby galaxies, each at its measured distance,
   and the large-scale map from the 2MASS Redshift Survey. The clock is the light's journey:
   how far light has come in the time chosen, and what was happening on Earth when the light we
   see from a galaxy set out. */

import { lin } from "../solar-system/scene.ts";
import { EN, tr } from "../shared/language.ts";
import { arrival, edges, setupNav, warpReady, warpTo } from "../shared/warp.ts";
import { setupTour } from "../shared/tour.ts";
import {
  type Fact,
  type Label,
  Labeller,
  LightClock,
  type Point,
  STILL,
  type SearchEntry,
  type Selection,
  buttons,
  cells,
  element,
  elements,
  escapeHtml,
  facts,
  fmt,
  fmt1,
  fmt3,
  followLabel,
  getJson,
  sameSelection,
  setupKeys,
  setupPanels,
  setupPointer,
  setupSearch,
  story,
  writeHash,
} from "../shared/explorer.ts";
import type { Range } from "../shared/linked-charts.ts";
import { type FilterKey, GalaxyCharts, type Group, type Rectangle } from "./charts.ts";
import { END, SIDEWAYS, CollisionView } from "./collision-view.ts";
import type { Vector } from "./collision.ts";
import type { CentreFile, GalaxyHole } from "../black-holes/data.ts";
import type { ClusterLabel, GalaxyMeta, NearbyGalaxy, SurveyColumns } from "./data.ts";
import { GalaxyScene } from "./scene.ts";
import { FURTHEST, expansionHtml, expansionOut, scaleAt, shrink } from "./expansion.ts";
import { type Frame, blueshiftHtml, coming, speedColour, speedIn } from "./blueshift.ts";
import { forkHtml } from "./tuning-fork.ts";
import { galaxyGroupOf } from "./groups.ts";
import { groupTabs } from "../solar-system/groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { SUN, radiusOf, rotationHtml, rotationOut } from "./rotation.ts";
import { galacticHtml, galacticOut, myrOf } from "./galactic-year.ts";
import { cepheidHtml, cepheidOut, lyOf } from "./cepheid.ts";
import { debateHtml, debateOut } from "./debate.ts";
import { hereHtml, hereOut } from "./you-are-here.ts";
import { MILKY_WAY_STARS, haloFor, haloesHtml, starsOf } from "./haloes.ts";
import { gasRatio, isDead, redDeadHtml } from "./red-dead.ts";
import { GROUP_MPC, MPC_PER_KMS_GYR, motionHtml, towardsCentre } from "./motion.ts";
import { Gallery } from "../solar-system/gallery.ts";
import { galleryQuery } from "./pictures.ts";
import { recordOut, recordsHtml } from "./records.ts";
import { starbirthCount, starbirthHtml, starbirthOut } from "./starbirth.ts";
import { leavittHtml, leavittOut } from "./leavitt.ts";
import { FOUND_LAST, foundHtml, foundOut, foundYear } from "./found.ts";
import { deepHtml, deepOut } from "./deep-field.ts";
import { irHtml, irOut, irView } from "./infrared.ts";
import { enceladusHtml, enceladusOut } from "./enceladus.ts";
import { MEASURED, fermiHtml, fermiOut } from "./fermi.ts";
import { type HillsRun, hillsHtml, hillsOut, paintHills, runHills } from "./hills.ts";
import { handHtml, handOut } from "./in-hand.ts";
import { messierHtml, messierOut } from "./messier.ts";
import { modelOut, modelsHtml } from "./models.ts";
import { DF2_SIGMA, noDarkHtml, noDarkOut } from "./no-dark.ts";
import { earlyHtml, earlyOut } from "./too-early.ts";
import { massHtml, massOut } from "./mw-mass.ts";
import { distanceOf, nightHtml, nightOut } from "./night-sky.ts";
import { centreHtml, centreOut } from "./centre-north.ts";
import { bortleHtml, bortleOut, paintBortle } from "./bortle.ts";
import { type Player, playGrid, readGrid, soundHtml } from "./sound.ts";
import { pioneerHtml, pioneerOut } from "./pioneer.ts";
import { dustHtml, dustOut, waveOf } from "./dust.ts";
import { BURSTS, frbHtml, frbOut, paintFrb } from "./frb.ts";
import { newCounter, runYears, supernovaHtml, supernovaOut } from "./supernova.ts";
import { habitableHtml, habitableOut } from "./habitable.ts";
import { elementsHtml, elementsOut } from "./elements.ts";
import { dayHtml, dayOut } from "./day.ts";
import { namesHtml, namesOut } from "./names.ts";
import { DEEPEST, recipeHtml, recipeOut } from "./recipe.ts";
import { hundredHtml, hundredOut } from "./hundred.ts";
import { methuselahHtml, methuselahOut } from "./methuselah.ts";
import { gaiaHtml, gaiaOut } from "./gaia-sky.ts";
import { MEASURED_MASS, lmcHtml, lmcMassOf, lmcOut, lmcSliderOf } from "./lmc-pull.ts";
import { makeWheel, paintWheel, stepWheel, wheelDone, wheelHtml, wheelOut } from "./cartwheel.ts";
import { missingHtml, missingOut } from "./missing.ts";
import { paintRadio, radioHtml, radioOut } from "./radio.ts";
import { spectroHtml, spectroOut } from "./spectroscope.ts";
import { sunWaveHtml, sunWaveOut } from "./sun-wave.ts";
import {
  makeStream,
  paintStream,
  stepStream,
  streamDone,
  streamHtml,
  streamOut,
} from "./stream.ts";
import { type SpiralMode, paintSpiral, spiralHtml, spiralOut } from "./spiral.ts";
import { STOPS, localHtml, localOut } from "./local-tour.ts";
import { BIG, VIEWS, seen, skyFromHtml, skyFromOut } from "./sky-from.ts";
import { buildHtml, buildOut, paintBuild } from "./build.ts";
import { countHtml, countOut, hit, inTarget, makeField, paintField } from "./count.ts";
import { activeHtml, activeOut, angleOf } from "./active.ts";
import { sliderOfSpeed, speedOf, tullyHtml, tullyOut } from "./tully-fisher.ts";
import {
  TOOMRE_START,
  makeToomre,
  paintToomre,
  periOf,
  stepToomre,
  toomreDone,
  toomreHtml,
  toomreOut,
} from "./toomre.ts";
import { SATELLITE_MPC, satellitesHtml } from "./satellites.ts";
import {
  fitHubble,
  hubbleHtml,
  hubbleOf,
  hubbleOut,
  sliderOfHubble,
  spread,
} from "./hubble-law.ts";
import {
  BILLION_LIGHT_YEARS,
  HUBBLE,
  MLY_PER_MPC,
  distanceText,
  eventAt,
  lightNote,
  lightRadius,
  ringText,
  travelTime,
  yearsText,
} from "./words.ts";

const LEVEL = 4;
const LIGHT_SPEED_KMS = 299792.458;
const MPC_METRES = 3.085677581491367e22;
const GROUP_COLORS = ["#22d3ee", "#f59e0b", "#fb7185", "#a78bfa", "#64748b"];
const LIGHT_YEARS = tr("lysår", "light years");
const MILLION_LIGHT_YEARS = tr("millioner lysår", "million light years");
const SOLAR_MASSES = tr("solmasser", "solar masses");
const GALAXIES = tr("galakser", "galaxies");
const LOCKED = tr("Mål låst", "Target locked");
const UNNAMED = tr("Galakse uten navn", "Unnamed galaxy");
const ONE_OF_GROUP = EN
  ? [
      "Spiral galaxy",
      "Elliptical galaxy",
      "Lenticular or spheroidal galaxy",
      "Irregular galaxy",
      "Galaxy",
    ]
  : [
      "Spiralgalakse",
      "Elliptisk galakse",
      "Linseformet eller sfæroidal galakse",
      "Irregulær galakse",
      "Galakse",
    ];
type Mode = "nearby" | "survey";
/** Where NASA's pictures go in a panel (gallery.ts fills it), or nothing without a search. */
function pictures(query: string | null): string {
  return query ? `<div id="gallery" data-world="${escapeHtml(query)}"></div>` : "";
}
const VIEW_DISTANCE: Record<Mode, number> = { nearby: 9, survey: 1400 };
const RINGS_MLY = [1, 5, 10, 30, 80, 300, 1000, 2000];
// The clock is log10 of the light's travel time in Myr: from ten thousand years to the edge.
const U_MIN = -2;
/** The Milky Way's centre, galactic Mpc (8.2 kpc from the Sun). */
const MILKY_WAY_CENTRE: Vector = [0.0082, 0, 0];

const METHOD: Record<string, string> = EN
  ? {
      star: "the motion of stars",
      stars: "the motion of stars",
      gas: "the motion of gas",
      maser: "masers, microwave light from gas near the hole",
      reverb: "echoes in the light from the gas round the hole",
      CO: "molecular gas (CO)",
    }
  : {
      star: "stjernenes bevegelse",
      stars: "stjernenes bevegelse",
      gas: "gassens bevegelse",
      maser: "masere, mikrobølgelys fra gass nær hullet",
      reverb: "ekko i lyset fra gassen rundt hullet",
      CO: "molekylgass (CO)",
    };

// ---------- the black holes (level 5's files) ----------
/** Black holes with measured masses in other galaxies, from level 5's galaxies.json, and
    Sagittarius A* from its centre.json. */
type Hole = GalaxyHole;
const holeFile = <T>(file: string) => getJson<T>(`black-holes/${file}`).catch(() => null);
async function loadHoles(): Promise<Hole[]> {
  const [far, centre] = await Promise.all([
    holeFile<GalaxyHole[]>("galaxies"),
    holeFile<CentreFile>("centre"),
  ]);
  const holes: Hole[] = far ?? [];
  if (centre) {
    const { sagittarius } = centre;
    holes.unshift({
      name: "Sagittarius A*",
      wiki: "Sagittarius A*",
      distance: sagittarius.distance / 1e6,
      logMass: Math.log10(sagittarius.mass),
      upperLimit: false,
      method: "stars",
      position: sagittarius.position.map((x) => x / 1e6) as Vector,
    });
  }
  return holes;
}

const massText = (m: number) =>
  m >= 1e9
    ? `${fmt1.format(m / 1e9)} ${tr("milliarder", "billion")}`
    : m >= 1e6
      ? `${fmt1.format(m / 1e6)} ${tr("millioner", "million")}`
      : fmt.format(Math.round(m / 1000) * 1000);

// ---------- links ----------
/** What a link may ask for, with the Norwegian keys of older links. */
function linkParams(hash: URLSearchParams) {
  const mode = hash.get("mode") ?? (hash.get("modus") === "store" ? "survey" : null);
  const collision = hash.get("collision") ?? hash.get("kollisjon");
  return {
    mode: (mode === "survey" ? "survey" : "nearby") as Mode,
    select: hash.get("select") ?? hash.get("velg"),
    holes: (hash.get("holes") ?? hash.get("svarte")) === "1",
    collision: collision === null ? null : Number(collision),
  };
}
const LEGACY_KEYS = ["velg", "modus", "kollisjon", "svarte"];

type Kind = "nearby" | "survey" | "cluster" | "hole";
type Pick = Selection<Kind>;

interface Filters {
  hubble: Rectangle | null;
  nearDistance: Range | null;
  nearType: number | null;
  size: Range | null;
  sky: Rectangle | null;
  surveyTime: Range | null;
  surveyType: number | null;
  luminosity: Range | null;
}
const FILTERS: Record<Mode, FilterKey[]> = {
  nearby: ["nearDistance", "size", "hubble", "nearType"],
  survey: ["surveyTime", "luminosity", "sky", "surveyType"],
};
const mly = (mpc: number) => mpc * MLY_PER_MPC;
const span = (a: Range) =>
  `${fmt.format(Math.round(Math.min(...a)))}–${fmt.format(Math.round(Math.max(...a)))}`;
/** Write a point into the scene's buffer for picking. */
const into = (p: Point, out: number[]) => {
  out[0] = p[0];
  out[1] = p[1];
  out[2] = p[2];
  return true;
};
const within = (v: number, r: Range) => v >= Math.min(...r) && v <= Math.max(...r);

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, nearby, survey, clusters, holes] = await Promise.all([
    getJson<GalaxyMeta>("galaxies/meta"),
    getJson<NearbyGalaxy[]>("galaxies/nearby"),
    getJson<SurveyColumns>("galaxies/survey"),
    getJson<ClusterLabel[]>("galaxies/clusters"),
    loadHoles(),
  ]);
  const hash = new URLSearchParams(location.hash.slice(1));
  const wantedLink = linkParams(hash);
  const sagittariusLogMass = holes[0]?.logMass ?? 6.63;
  const groups: Group[] = (EN ? meta.groupsEn : meta.groups).map((name, k) => ({
    name,
    color: GROUP_COLORS[k],
  }));

  // ---------- names ----------
  // The data names things in Norwegian; in English, the familiar ones get their English names.
  const englishNames = new Map<string, string>();
  for (const g of nearby) {
    if (g.name !== g.wiki && !/^(M|NGC|IC|UGC)\s?\d/.test(g.name)) englishNames.set(g.name, g.wiki);
  }
  for (const c of clusters) englishNames.set(c.name, c.nameEn);
  const shown = (name: string) => (EN && englishNames.get(name)) || name;

  // ---------- data ----------
  const nNear = nearby.length;
  const milkyWayK = nearby.findIndex((g) => g.catalogue === "Milky Way");
  const andromedaK = nearby.findIndex((g) => g.catalogue === "MESSIER031");
  const nSurvey = survey.x.length;
  const far = {
    n: nSurvey,
    lon: new Float32Array(nSurvey),
    lat: new Float32Array(nSurvey),
    distance: new Float32Array(nSurvey),
    magnitude: new Float32Array(nSurvey),
    lookback: survey.lookback,
    group: survey.group,
  };
  for (let i = 0; i < nSurvey; i++) {
    const x = survey.x[i];
    const y = survey.y[i];
    const z = survey.z[i];
    const r = Math.hypot(x, y, z);
    far.distance[i] = r;
    far.lon[i] = (Math.atan2(y, x) * 180) / Math.PI;
    far.lat[i] = (Math.asin(z / r) * 180) / Math.PI;
    // Absolute brightness from the apparent one and the luminosity distance (no K-correction).
    const k = survey.magnitudeK[i];
    far.magnitude[i] =
      k === null ? Number.NaN : k - 25 - 5 * Math.log10(r * (1 + survey.cz[i] / LIGHT_SPEED_KMS));
  }
  const uMax = Math.log10(Math.max(...survey.lookback) * 1.02);

  // ---------- scene ----------
  const scene = new GalaxyScene(element("#gl"), { still: STILL });
  scene.setGrid(RINGS_MLY.map((v) => v / MLY_PER_MPC));
  // The nearby galaxies' colours by type, kept for when the speed colours are turned off.
  const typeColors = new Float32Array(nNear * 3);
  {
    const positions = new Float32Array(nNear * 3);
    const radius = new Float32Array(nNear);
    const colors = typeColors;
    const minPx = new Float32Array(nNear);
    const age = new Float32Array(nNear);
    nearby.forEach((g, i) => {
      const home = i === milkyWayK;
      positions.set([g.x, g.y, g.z], i * 3);
      radius[i] = home ? 0 : (g.diameter ?? 0) / 2000;
      colors.set(lin(GROUP_COLORS[g.group]), i * 3);
      minPx[i] = home ? 0 : Math.max(1.6, Math.min(7, 1.6 + (12 - (g.magnitudeK ?? 14)) * 0.45));
      age[i] = g.distance * MLY_PER_MPC;
    });
    scene.setGalaxies("nearby", nNear, positions, radius, colors, minPx, age);
  }
  {
    const positions = new Float32Array(nSurvey * 3);
    const colors = new Float32Array(nSurvey * 3);
    const minPx = new Float32Array(nSurvey);
    for (let i = 0; i < nSurvey; i++) {
      positions.set([survey.x[i], survey.y[i], survey.z[i]], i * 3);
      colors.set(lin(GROUP_COLORS[survey.group[i]]), i * 3);
      const m = far.magnitude[i];
      minPx[i] = Number.isNaN(m) ? 1.1 : Math.max(1.1, Math.min(4.5, 1.1 + (-22 - m) * 0.8));
    }
    const age = Float32Array.from(survey.lookback);
    scene.setGalaxies("survey", nSurvey, positions, new Float32Array(nSurvey), colors, minPx, age);
  }
  const foundYears = nearby.map((g) => foundYear(g.catalogue));
  const deadPoints = nearby.map((g, i) => {
    if (g.magnitudeK == null || i === milkyWayK) return null;
    const stars = starsOf(g.magnitudeK - 25 - 5 * Math.log10(g.distance));
    const ratio = gasRatio(g.logHydrogen, stars);
    return { stars: Math.log10(stars), ratio, dead: isDead(g.typeT, ratio) };
  });
  const foundBy = (year: number) => foundYears.filter((y) => y <= year).length;
  // «Mørk materie-briller»: the dark matter round each nearby galaxy, hidden until asked for.
  const haloes = nearby.map((g, i) =>
    haloFor(
      g.magnitudeK == null ? null : g.magnitudeK - 25 - 5 * Math.log10(g.distance),
      i === milkyWayK ? MILKY_WAY_STARS : undefined,
    ),
  );
  {
    const positions = new Float32Array(nNear * 3);
    const radius = new Float32Array(nNear);
    const colors = new Float32Array(nNear * 3);
    const age = new Float32Array(nNear);
    const purple = lin("#a78bfa");
    nearby.forEach((g, i) => {
      positions.set([g.x, g.y, g.z], i * 3);
      radius[i] = haloes[i]?.r ?? 0;
      colors.set(purple, i * 3);
      age[i] = g.distance * MLY_PER_MPC;
    });
    scene.setGalaxies("haloes", nNear, positions, radius, colors, new Float32Array(nNear), age);
    scene.setGalaxyDim("haloes", 0);
  }
  // «Lokalgruppen i bevegelse»: an arrow from each member, along the line from the Milky Way's
  // centre, as far as it would go in a billion years.
  const movers = nearby.flatMap((g, i) => {
    const pos: [number, number, number] = [g.x - MILKY_WAY_CENTRE[0], g.y, g.z];
    const mpc = Math.hypot(...pos);
    if (i === milkyWayK || g.velocityHelio === null || mpc > GROUP_MPC) return [];
    return [{ i, v: towardsCentre(g.velocityHelio, [g.x, g.y, g.z]), mpc, pos }];
  });
  {
    const positions = new Float32Array(movers.length * 6);
    const colors = new Float32Array(movers.length * 6);
    movers.forEach((m, k) => {
      const g = nearby[m.i];
      const step = (m.v * MPC_PER_KMS_GYR) / m.mpc;
      positions.set(
        [g.x, g.y, g.z, g.x + m.pos[0] * step, g.y + m.pos[1] * step, g.z + m.pos[2] * step],
        k * 6,
      );
      const c = lin(m.v < 0 ? "#60a5fa" : "#f87171");
      colors.set([...c, ...c], k * 6);
    });
    scene.setArrows(positions, colors);
  }
  // The Milky Way: a sketch of the right size round its centre.
  scene.setMilkyWay(MILKY_WAY_CENTRE, 0.016);
  // Markers: 0 the selected galaxy, then the clusters.
  const nClusters = clusters.length;
  const markerColors = new Float32Array((1 + nClusters) * 3);
  const markerSizes = new Float32Array(1 + nClusters);
  clusters.forEach((_, k) => markerColors.set(lin("#fde68a"), (1 + k) * 3));
  scene.setMarkers(markerColors, markerSizes);
  clusters.forEach((c, k) => scene.setMarker(1 + k, [c.x, c.y, c.z]));
  scene.setHoleMarkers(Math.max(1, holes.length), 16);
  holes.forEach((b, k) => scene.setHoleMarker(k, b.position));
  const showHoleMarks = (on: boolean) => {
    if (scene.holeMarks) scene.holeMarks.visible = on;
  };
  showHoleMarks(false);

  const clock = new LightClock(U_MIN, uMax, [0.2, 0.6]);

  // ---------- filters ----------
  const state = {
    mode: wantedLink.mode,
    selection: null as Pick | null,
    following: false,
    holes: false,
    haloes: false,
    /** «Galaksene i den rekkefølgen vi fant dem»: galaxies named later are hidden. */
    found: FOUND_LAST,
    /** «Rød og død»: show only the galaxies that have stopped making stars. */
    dead: false,
    /** «Lokalgruppen i bevegelse»: the arrows in 3D. */
    motion: false,
    filters: {
      hubble: null,
      nearDistance: null,
      nearType: null,
      size: null,
      sky: null,
      surveyTime: null,
      surveyType: null,
      luminosity: null,
    } as Filters,
  };
  const { filters } = state;
  function passNear(i: number, except: string) {
    const g = nearby[i];
    const d = mly(g.distance);
    if (except !== "nearType" && filters.nearType !== null && g.group !== filters.nearType)
      return false;
    if (except !== "nearDistance" && filters.nearDistance && !within(d, filters.nearDistance))
      return false;
    if (except !== "size" && filters.size) {
      if (g.diameter === null || !within(g.diameter * MLY_PER_MPC, filters.size)) return false;
    }
    if (except !== "hubble" && filters.hubble) {
      const { x, y } = filters.hubble;
      if (g.velocity === null || !within(d, x) || !within(g.velocity, y)) return false;
    }
    return true;
  }
  function passFar(i: number, except: string) {
    if (
      except !== "surveyType" &&
      filters.surveyType !== null &&
      far.group[i] !== filters.surveyType
    )
      return false;
    if (
      except !== "surveyTime" &&
      filters.surveyTime &&
      !within(far.lookback[i], filters.surveyTime)
    )
      return false;
    if (
      except !== "luminosity" &&
      filters.luminosity &&
      !within(far.magnitude[i], filters.luminosity)
    )
      return false;
    if (except !== "sky" && filters.sky) {
      const { x, y } = filters.sky;
      if (!within(far.lon[i], x) || !within(far.lat[i], y)) return false;
    }
    return true;
  }
  const visibleNear = new Float32Array(nNear);
  const visibleFar = new Float32Array(nSurvey);
  let charts: GalaxyCharts | null = null;
  function apply() {
    let count = 0;
    if (state.mode === "nearby") {
      for (let i = 0; i < nNear; i++) {
        visibleNear[i] =
          passNear(i, "") && foundYears[i] <= state.found && (!state.dead || deadPoints[i]?.dead)
            ? 1
            : 0;
        count += visibleNear[i];
      }
      scene.setGalaxyVisible("nearby", visibleNear);
      scene.setGalaxyVisible("haloes", visibleNear);
      element("#shown").innerHTML =
        `<b>${fmt.format(count)}</b> ${tr("av", "of")} ${fmt.format(nNear)} ${tr("nabogalakser", "nearby galaxies")}`;
      const r = charts?.updateNearby(nearby, passNear, groups, filters.nearType);
      if (r) {
        element("#size-note").textContent = tr(
          `tusen lysår, bare de ${fmt.format(r.known)} med målt størrelse`,
          `thousand light years, only the ${fmt.format(r.known)} with a measured size`,
        );
      }
    } else {
      for (let i = 0; i < nSurvey; i++) {
        visibleFar[i] = passFar(i, "") ? 1 : 0;
        count += visibleFar[i];
      }
      scene.setGalaxyVisible("survey", visibleFar);
      element("#shown").innerHTML =
        `<b>${fmt.format(count)}</b> ${tr("av", "of")} ${fmt.format(nSurvey)} ${GALAXIES}`;
      charts?.updateSurvey(far, passFar, groups, filters.surveyType);
    }
    showLegend();
    showChips();
    // The tuning fork in the panel follows the type filter.
    const type = filters[typeKey()];
    elements(".tf-part").forEach((p) => p.classList.toggle("on", Number(p.dataset.type) === type));
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };
  const typeKey = () => (state.mode === "nearby" ? "nearType" : "surveyType");
  function showLegend() {
    const key = typeKey();
    const perGroup = state.mode === "nearby" ? meta.perGroupNearby : meta.perGroupSurvey;
    element("#legend").innerHTML = groups
      .map((g, k) =>
        perGroup[k]
          ? `<button type="button" class="lg" data-type="${k}" aria-pressed="${filters[key] === null || filters[key] === k}"><i style="background:${g.color}"></i>${escapeHtml(g.name)}<span>${fmt.format(perGroup[k])}</span></button>`
          : "",
      )
      .join("");
  }
  element("#legend").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-type]");
    if (!button) return;
    const key = typeKey();
    const k = Number(button.dataset.type);
    filters[key] = filters[key] === k ? null : k;
    apply();
  });
  function showChips() {
    const chips: [FilterKey, string][] = [];
    if (state.mode === "nearby") {
      const { hubble, nearDistance, nearType, size } = filters;
      if (hubble) {
        chips.push([
          "hubble",
          `${tr("Avstand", "Distance")} ${span(hubble.x)} ${MILLION_LIGHT_YEARS}, ${tr("fart", "speed")} ${span(hubble.y)} km/s`,
        ]);
      }
      if (nearDistance)
        chips.push([
          "nearDistance",
          `${tr("Avstand", "Distance")} ${span(nearDistance)} ${MILLION_LIGHT_YEARS}`,
        ]);
      if (nearType !== null) chips.push(["nearType", groups[nearType].name]);
      if (size) {
        chips.push([
          "size",
          `Diameter ${fmt3.format(size[0])}–${fmt3.format(size[1])} ${tr("tusen lysår", "thousand light years")}`,
        ]);
      }
    } else {
      const { sky, surveyTime, surveyType, luminosity } = filters;
      if (sky) chips.push(["sky", tr("Himmelutsnitt", "Part of the sky")]);
      if (surveyTime) {
        chips.push([
          "surveyTime",
          `${tr("Lyset brukte", "Light took")} ${span(surveyTime)} ${tr("millioner år", "million years")}`,
        ]);
      }
      if (surveyType !== null) chips.push(["surveyType", groups[surveyType].name]);
      if (luminosity) {
        chips.push([
          "luminosity",
          `${tr("Lysstyrke", "Luminosity")} ${fmt1.format(luminosity[0])} ${tr("til", "to")} ${fmt1.format(luminosity[1])}`,
        ]);
      }
    }
    element("#chips").innerHTML =
      chips
        .map(
          ([k, text]) =>
            `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${escapeHtml(text)} <span aria-hidden="true">×</span></button>`,
        )
        .join("") +
      (chips.length > 1
        ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>`
        : "");
  }
  function clearFilters(keys: readonly FilterKey[]) {
    for (const k of keys) {
      filters[k] = null;
      charts?.clearFilter(k);
    }
  }
  element("#chips").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-clear]");
    if (!button) return;
    const which = button.dataset.clear;
    clearFilters(which === "all" ? FILTERS[state.mode] : [which as FilterKey]);
    apply();
  });

  // ---------- «Hvem kommer mot oss?» ----------
  let speedFrame: Frame = "type";
  const towardsSun = coming(nearby, "sun");
  const towardsGroup = new Set(coming(nearby, "group"));
  function setSpeedFrame(chosen: Frame) {
    speedFrame = chosen;
    if (chosen === "type") scene.setGalaxyColors("nearby", typeColors);
    else {
      const colors = new Float32Array(nNear * 3);
      nearby.forEach((g, i) => colors.set(speedColour(speedIn(g, chosen)), i * 3));
      scene.setGalaxyColors("nearby", colors);
    }
    elements('[data-act="speed-frame"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.frame === chosen)),
    );
  }
  function blueshiftBox() {
    // Those that seem to come towards the Sun, but move away from the Local Group.
    // Named ones first, since most are faint dwarfs with catalogue numbers.
    const only = towardsSun
      .filter((i) => !towardsGroup.has(i))
      .sort((a, b) => familiar(b) - familiar(a) || nearby[b].distance - nearby[a].distance)
      .slice(0, 3);
    const names = only
      .map(
        (i) =>
          `<button type="button" class="linkish" data-pick="nearby:${i}">${escapeHtml(nearbyName(i))}</button> (${distanceText(nearby[i].distance)})`,
      )
      .join(", ");
    const farthest = names
      ? tr(
          `Noen kommer mot sola, men fjerner seg fra Den lokale gruppen, blant dem ${names}. Det er vi som farer mot dem, med sola rundt Melkeveien.`,
          `Some come towards the Sun but move away from the Local Group, among them ${names}. It is we who rush towards them, with the Sun round the Milky Way.`,
        )
      : "";
    return blueshiftHtml(
      speedFrame,
      {
        sun: towardsSun.length,
        group: towardsGroup.size,
        measured: nearby.filter((g) => g.velocityHelio !== null).length,
      },
      farthest,
    );
  }

  // ---------- «Spol utvidelsen» ----------
  let expandGyr = 0;
  let expandCentre = "mw";
  let expandRaf = 0;
  const bigCluster = (en: string) => clusters.findIndex((c) => c.nameEn === en);
  const expandCentres: [string, string][] = [
    ["mw", tr("Melkeveien", "The Milky Way")],
    ...["Coma Cluster", "Perseus Cluster"]
      .map(bigCluster)
      .filter((k) => k >= 0)
      .map((k): [string, string] => [`cluster:${k}`, shown(clusters[k].name)]),
  ];
  function centreOf(key: string): Point {
    if (!key.startsWith("cluster:")) return [0, 0, 0];
    const c = clusters[Number(key.slice(8))];
    return [c.x, c.y, c.z];
  }
  function expanded(p: Point): Point {
    return expandGyr > 0 ? shrink(p, centreOf(expandCentre), scaleAt(expandGyr)) : p;
  }
  function applyExpansion() {
    const a = expandGyr > 0 ? scaleAt(expandGyr) : 1;
    scene.setExpansion("survey", a, centreOf(expandCentre));
    clusters.forEach((c, k) => scene.setMarker(1 + k, expanded([c.x, c.y, c.z])));
    const out = panel.querySelector("[data-expand-out]");
    if (out) out.innerHTML = expansionOut(expandGyr);
  }
  function stopExpansion() {
    cancelAnimationFrame(expandRaf);
    expandRaf = 0;
    const play = panel.querySelector('[data-act="expand-play"]');
    if (play) play.textContent = tr("▶ Spill av", "▶ Play");
  }
  function setExpansion(gyr: number) {
    expandGyr = gyr;
    applyExpansion();
    const input = panel.querySelector<HTMLInputElement>("input[data-expand]");
    if (input) input.value = String(Math.round((1000 * gyr) / FURTHEST));
  }
  // Play the expansion from the furthest back to today, in eight seconds.
  function playExpansion() {
    if (expandRaf) {
      stopExpansion();
      return;
    }
    const from = expandGyr > 0.05 ? expandGyr : FURTHEST;
    const start = performance.now();
    const play = panel.querySelector('[data-act="expand-play"]');
    if (play) play.textContent = tr("❚❚ Pause", "❚❚ Pause");
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ((8000 * from) / FURTHEST));
      setExpansion(from * (1 - t));
      if (t < 1) expandRaf = requestAnimationFrame(step);
      else stopExpansion();
    };
    expandRaf = requestAnimationFrame(step);
  }
  function resetExpansion() {
    stopExpansion();
    if (expandGyr > 0) setExpansion(0);
  }

  // ---------- modes ----------
  function setMode(mode: Mode, fly = true) {
    resetExpansion();
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    for (const key of LEGACY_KEYS) h.delete(key);
    if (mode === "nearby") h.delete("mode");
    else h.set("mode", mode);
    writeHash(h);
    elements("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    scene.setGalaxyDim("nearby", mode === "nearby" ? 1 : 0);
    // Tens of thousands of galaxies overlap in projection: each is kept faint.
    scene.setGalaxyDim("survey", mode === "survey" ? 0.32 : 0);
    showHaloes();
    scene.showArrows(state.motion && mode === "nearby");
    for (let k = 0; k < nClusters; k++) markerSizes[1 + k] = mode === "survey" ? 7 : 0;
    scene.setMarkerSizes(markerSizes);
    if (fly && !state.selection) scene.flyTo([0, 0, 0], VIEW_DISTANCE[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    showOverview();
  }
  element("#mode").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-mode]");
    if (!button || button.dataset.mode === state.mode) return;
    if (state.selection) select(null);
    setMode(button.dataset.mode as Mode);
  });

  // ---------- names, positions and labels ----------
  const nearbyName = (i: number) => shown(nearby[i].name);
  const holeName = (k: number) =>
    k === 0 ? holes[0].name : `${tr("Hullet i", "The hole in")} ${shown(holes[k].name)}`;
  function nameOf(sel: Pick): string {
    if (sel.kind === "hole") return shown(holes[sel.k].name);
    if (sel.kind === "nearby") return nearbyName(sel.k);
    if (sel.kind === "cluster") return shown(clusters[sel.k].name);
    return survey.name[sel.k] || UNNAMED;
  }
  function positionOf(sel: Pick): Point {
    if (sel.kind === "hole") return holes[sel.k].position;
    if (sel.kind === "nearby") {
      const g = nearby[sel.k];
      return sel.k === milkyWayK ? MILKY_WAY_CENTRE : [g.x, g.y, g.z];
    }
    if (sel.kind === "cluster") {
      const c = clusters[sel.k];
      return expanded([c.x, c.y, c.z]);
    }
    return expanded([survey.x[sel.k], survey.y[sel.k], survey.z[sel.k]]);
  }
  const labeller = new Labeller(scene);
  interface PickLabel extends Label {
    selection: Pick;
  }
  const pickLabel = (selection: Pick, className: string): PickLabel => ({
    selection,
    el: labeller.make(nameOf(selection), className),
  });
  // Nearby: the familiar ones first, then by brightness. Far: the clusters, then bright named
  // ones.
  const familiar = (i: number) => Number(nearby[i].wiki !== nearby[i].name);
  const nearOrder = nearby
    .map((_, i) => i)
    .filter((i) => i !== milkyWayK)
    .sort(
      (a, b) =>
        familiar(b) - familiar(a) || (nearby[a].magnitudeK ?? 99) - (nearby[b].magnitudeK ?? 99),
    );
  const nearLabels = [
    pickLabel({ kind: "nearby", k: milkyWayK }, "sun"),
    ...nearOrder.slice(0, 120).map((k) => pickLabel({ kind: "nearby", k }, "planet")),
  ];
  const farNamed: number[] = [];
  for (let i = 0; i < nSurvey; i++) {
    if (survey.name[i] && !Number.isNaN(far.magnitude[i])) farNamed.push(i);
  }
  farNamed.sort((a, b) => (survey.magnitudeK[a] ?? 99) - (survey.magnitudeK[b] ?? 99));
  const farLabels = [
    ...clusters.map((_, k) => pickLabel({ kind: "cluster", k }, "sun")),
    ...farNamed.slice(0, 150).map((k) => pickLabel({ kind: "survey", k }, "planet")),
  ];
  const ringLabels = RINGS_MLY.map((v) => ({
    point: [0, -v / MLY_PER_MPC, 0] as const,
    el: labeller.make(ringText(v), "dwarf"),
  }));
  const selectedLabel: Label = { el: labeller.make("", "planet") };
  const holeOrder = holes
    .map((_, k) => k)
    .filter((k) => !holes[k].upperLimit)
    .sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : holes[b].logMass - holes[a].logMass));
  const holeLabels = holeOrder.slice(0, 40).map((k) => pickLabel({ kind: "hole", k }, "bh"));
  const collision = new CollisionView(
    scene,
    labeller,
    [nearby[andromedaK].x * 1000, nearby[andromedaK].y * 1000, nearby[andromedaK].z * 1000],
    [nearbyName(milkyWayK), "Andromeda", tr("Sola", "The Sun")],
  );
  const allLabels = [
    ...nearLabels,
    ...farLabels,
    ...ringLabels,
    selectedLabel,
    ...holeLabels,
    ...collision.allLabels(),
  ];
  const viewDistance = () => scene.camera.position.distanceTo(scene.controls.target);
  function drawLabels() {
    labeller.begin(allLabels);
    if (collision.on) {
      collision.putLabels({ milkyWay: nearbyName(milkyWayK) });
      return;
    }
    const view = viewDistance();
    if (state.selection) {
      selectedLabel.el.textContent = nameOf(state.selection);
      labeller.put(selectedLabel, positionOf(state.selection), true);
    }
    if (state.holes) {
      let count = 0;
      for (const label of holeLabels) {
        if (count >= 18) break;
        if (sameSelection(label.selection, state.selection)) continue;
        if (labeller.put(label, positionOf(label.selection), label.selection.k === 0)) count++;
      }
    }
    let count = 0;
    for (const label of state.mode === "nearby" ? nearLabels : farLabels) {
      if (count > 34) break;
      const { kind, k } = label.selection;
      if (sameSelection(label.selection, state.selection)) continue;
      if (kind === "nearby" && !visibleNear[k] && k !== milkyWayK) continue;
      if (kind === "survey" && !visibleFar[k]) continue;
      if (labeller.put(label, positionOf(label.selection))) count++;
    }
    for (const r of ringLabels) {
      if (-r.point[1] > view * 0.04 && -r.point[1] < view * 1.6) labeller.put(r, r.point);
    }
  }

  // ---------- locking a target ----------
  const panel = element("#side");
  setPartGroups({ tabs: groupTabs(), of: galaxyGroupOf });
  const reticle = element("#reticle");
  function keyOf(sel: Pick): string {
    if (sel.kind === "cluster") return `cluster:${clusters[sel.k].nameEn}`;
    if (sel.kind === "hole") return `hole:${holes[sel.k].name}`;
    if (sel.kind === "nearby") return nearby[sel.k].wiki;
    return survey.name[sel.k];
  }
  /** A target from a link: English or Norwegian names, and the prefixes of older links. */
  function fromKey(key: string | null): Pick | null {
    if (!key) return null;
    const lower = key.toLowerCase();
    const [prefix, rest] = lower.includes(":")
      ? [lower.slice(0, lower.indexOf(":")), lower.slice(lower.indexOf(":") + 1)]
      : ["", lower];
    if (prefix === "hole" || prefix === "bh") {
      const k = holes.findIndex((b) => b.name.toLowerCase() === rest);
      return k >= 0 ? { kind: "hole", k } : null;
    }
    if (prefix === "cluster" || prefix === "hop") {
      const k = clusters.findIndex(
        (c) => c.name.toLowerCase() === rest || c.nameEn.toLowerCase() === rest,
      );
      return k >= 0 ? { kind: "cluster", k } : null;
    }
    const k = nearby.findIndex((g) =>
      [g.name, g.wiki, g.catalogue].some((name) => name.toLowerCase() === lower),
    );
    if (k >= 0) return { kind: "nearby", k };
    const j = survey.name.findIndex((s) => s && s.toLowerCase() === lower);
    return j >= 0 ? { kind: "survey", k: j } : null;
  }
  function select(sel: Pick | null, fly = false) {
    if (sel) resetExpansion();
    if (state.following && !sel) toggleFollow(false);
    state.selection = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    for (const key of LEGACY_KEYS) h.delete(key);
    if (sel) h.set("select", keyOf(sel));
    else h.delete("select");
    writeHash(h);
    reticle.hidden = !sel;
    const own = sel?.kind === "nearby" || sel?.kind === "survey";
    markerSizes[0] = own ? 6 : 0;
    if (sel && own) {
      const group = sel.kind === "nearby" ? nearby[sel.k].group : survey.group[sel.k];
      markerColors.set(lin(GROUP_COLORS[group]), 0);
    }
    scene.setMarkerColors(markerColors);
    scene.setMarkerSizes(markerSizes);
    scene.setMarker(0, sel && own ? positionOf(sel) : null);
    if (!sel) {
      showOverview();
      return;
    }
    showDossier(sel);
    if (fly) {
      scene.flyTo(positionOf(sel), closeUp(sel));
      toggleFollow(true);
    }
  }
  /** Near enough to see its neighbours: a galaxy some five diameters away at least. */
  function closeUp(sel: Pick): number {
    const away = Math.hypot(...positionOf(sel));
    if (sel.kind === "nearby") {
      if (sel.k === milkyWayK) return 0.09;
      return Math.max(0.08, ((nearby[sel.k].diameter ?? 5) / 1000) * 6, away * 0.05);
    }
    if (sel.kind === "cluster") return 25;
    if (sel.kind === "hole") return sel.k === 0 ? 0.09 : Math.max(0.3, away * 0.05);
    return Math.max(4, away * 0.04);
  }
  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection);
    elements('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = followLabel(state.following);
    });
    scene.setPivot(state.following ? { minDistance: 1e-4, follow: true } : { minDistance: 1e-4 });
  }

  const ABOUT_GALAXIES = /galakse|galaxy|galaxies|hop|cluster|supercluster|stjerne|dwarf/i;
  function showDossier(sel: Pick) {
    panel.hidden = false;
    const stillWanted = () => sameSelection(state.selection, sel);
    const tell = (tries: Parameters<typeof story>[0], none: string) =>
      story(tries, none, stillWanted, ABOUT_GALAXIES);
    const fromEnglish = "fra engelsk Wikipedia";
    if (sel.kind === "hole") {
      const b = holes[sel.k];
      const times = 10 ** (b.logMass - sagittariusLogMass);
      const centre = sel.k === 0;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Supermassivt svart hull", "Supermassive black hole")}</div><h2>${escapeHtml(holeName(sel.k))}</h2>
        ${buttons(state.following, `<button type="button" class="btn bh" data-act="holes-page">${centre ? tr("Åpne svarte hull", "Open black holes") : tr("Svarte hull", "Black holes")}</button>`)}
        ${facts([
          [
            tr("Masse", "Mass"),
            `${b.upperLimit ? tr("under ", "below ") : ""}${massText(10 ** b.logMass)} ${SOLAR_MASSES}`,
          ],
          centre
            ? null
            : [
                tr("Mot Sagittarius A*", "Against Sagittarius A*"),
                times >= 1
                  ? tr(
                      `${fmt.format(Math.round(times))} ganger tyngre`,
                      `${fmt.format(Math.round(times))} times heavier`,
                    )
                  : tr(
                      `${fmt.format(Math.round(1 / times))} ganger lettere`,
                      `${fmt.format(Math.round(1 / times))} times lighter`,
                    ),
              ],
          [
            tr("Avstand", "Distance"),
            centre
              ? tr(
                  "27 000 lysår, i sentrum av Melkeveien",
                  "27,000 light years, at the centre of the Milky Way",
                )
              : distanceText(b.distance),
          ],
          [tr("Målt fra", "Measured from"), METHOD[b.method] ?? b.method],
          [
            tr("Kilde", "Source"),
            centre ? tr("Gillessen mfl. 2017", "Gillessen et al. 2017") : "van den Bosch 2016",
          ],
        ])}
        ${b.upperLimit ? `<p class="muted">${tr("Bare en øvre grense: hullet er ikke tyngre enn dette, men kan være mye lettere, eller ikke finnes.", "Only an upper limit: the hole is no heavier than this, but may be much lighter, or not exist.")}</p>` : ""}
        <div id="wiki" class="wiki"></div>`;
      void tell(
        b.wiki
          ? [
              ["no", b.wiki],
              ["en", b.wiki, fromEnglish],
            ]
          : [],
        tr("Ingen egen artikkel om denne galaksen.", "No article of its own about this galaxy."),
      );
      return;
    }
    if (sel.kind === "nearby" && sel.k === milkyWayK) {
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Vår galakse", "Our galaxy")}</div><h2>${tr("Melkeveien", "The Milky Way")}</h2>${buttons(state.following)}
        ${facts([
          ["Type", tr("Stavspiral", "Barred spiral")],
          ["Diameter", tr("omtrent 100 000 lysår", "about 100,000 light years")],
          [
            tr("Sola", "The Sun"),
            tr("26 000 lysår fra sentrum", "26,000 light years from the centre"),
          ],
          [
            tr("Tegningen", "The drawing"),
            `<span class="muted">${tr("En skisse, ikke data: vi kan ikke se Melkeveien utenfra.", "A sketch, not data: we cannot see the Milky Way from outside.")}</span>`,
            true,
          ],
        ])}
        <div id="wiki" class="wiki"></div>${pictures("Milky Way")}`;
      gallery.fill();
      void tell(
        [
          ["no", "Melkeveien"],
          ["en", "Milky Way", fromEnglish],
        ],
        tr("Fant ingen artikkel.", "No article found."),
      );
      return;
    }
    if (sel.kind === "nearby") {
      const g = nearby[sel.k];
      const t = mly(g.distance);
      const hubble = g.distance * HUBBLE;
      const own = g.velocity === null ? null : g.velocity - hubble;
      const tidal = g.tidalIndex;
      const rows: Fact[] = [
        [
          "Type",
          `${groups[g.group].name}${g.typeT === null ? "" : ` <span class="muted">(T = ${fmt.format(g.typeT)})</span>`}`,
          true,
        ],
        g.diameter === null
          ? null
          : [
              "Diameter",
              `${fmt.format(Math.round(g.diameter * MLY_PER_MPC))}${tr(" 000", ",000")} ${LIGHT_YEARS}`,
            ],
        g.velocity === null
          ? null
          : [
              tr("Fart", "Speed"),
              EN
                ? `${g.velocity >= 0 ? "moving away" : "approaching"} at ${fmt.format(Math.abs(g.velocity))} km/s <span class="muted">(relative to the Local Group)</span>`
                : `${g.velocity >= 0 ? "fjerner seg" : "nærmer seg"} med ${fmt.format(Math.abs(g.velocity))} km/s <span class="muted">(i forhold til Den lokale gruppen)</span>`,
              true,
            ],
        own === null
          ? null
          : [
              tr("Egen fart", "Own speed"),
              `${own >= 0 ? "+" : ""}${fmt.format(Math.round(own))} km/s <span class="muted">${tr("utover Hubbles lov (som gir", "beyond Hubble&#39;s law (which gives")} ${fmt.format(Math.round(hubble))} ${tr("km/s på denne avstanden)", "km/s at this distance)")}</span>`,
              true,
            ],
        g.logHydrogen === null
          ? null
          : [
              tr("Hydrogengass", "Hydrogen gas"),
              `${fmt3.format(10 ** g.logHydrogen / 1e6)} ${tr("millioner", "million")} ${SOLAR_MASSES}`,
            ],
        tidal === null
          ? null
          : [
              tr("Naboer", "Neighbours"),
              `${tidal > 0 ? tr("Påvirkes av en nabo", "Pulled by a neighbour") : tr("Ganske alene", "Fairly alone")} <span class="muted">(${tr("tidevannsindeks", "tidal index")} ${fmt1.format(tidal)})</span>`,
              true,
            ],
        [tr("Kilde", "Source"), "Updated Nearby Galaxy Catalog (2013)"],
      ];
      const speed =
        g.velocity === null ? "–" : `${g.velocity > 0 ? "+" : ""}${fmt.format(g.velocity)} km/s`;
      const collide =
        sel.k === andromedaK
          ? `<button type="button" class="btn" data-act="collide" title="${tr("Hva skjer når den kommer? (K)", "What happens when it arrives? (K)")}">${tr("Kollisjonen", "The collision")}</button>`
          : "";
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${escapeHtml(ONE_OF_GROUP[g.group])}</div><h2>${escapeHtml(nearbyName(sel.k))}</h2>
        ${nearbyName(sel.k) === g.catalogue ? "" : `<div class="sub mono">${escapeHtml(g.catalogue)}</div>`}
        ${cells([
          [tr("Avstand", "Distance"), distanceText(g.distance)],
          [tr("Lyset bruker", "Light takes"), yearsText(t)],
          [tr("Fart", "Speed"), speed],
        ])}${buttons(state.following, collide)}
        <p class="muted">${escapeHtml(lightNote(t))}</p>
        ${facts(rows)}
        <div id="wiki" class="wiki"></div>${pictures(galleryQuery(g.catalogue, g.wiki))}`;
      gallery.fill();
      void tell(
        [
          ["no", g.name],
          ["en", g.wiki, fromEnglish],
        ],
        tr("Ingen artikkel om denne.", "No article about this one."),
      );
      return;
    }
    if (sel.kind === "cluster") {
      const c = clusters[sel.k];
      let members = 0;
      for (let i = 0; i < nSurvey; i++) {
        if (Math.hypot(survey.x[i] - c.x, survey.y[i] - c.y, survey.z[i] - c.z) < 5) members++;
      }
      const t = travelTime(c.distance);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Galaksehop", "Galaxy cluster")}</div><h2>${escapeHtml(nameOf(sel))}</h2>
        ${cells([
          [tr("Avstand", "Distance"), distanceText(c.distance)],
          [tr("Rødforskyvning", "Redshift"), `${fmt.format(c.cz)} km/s`],
          [
            tr("Innen 16 mill. lysår", "Within 16 million light years"),
            `${fmt.format(members)} ${GALAXIES}`,
          ],
        ])}${buttons(state.following)}
        ${t ? `<p class="muted">${escapeHtml(lightNote(t))}</p>` : ""}
        ${facts([
          [tr("Sentralgalakse", "Central galaxy"), c.galaxy],
          [
            tr("Galaksene rundt", "The galaxies round it"),
            tr(
              "Telt i 2MRS innen 5 megaparsec. Hopene er strukket ut mot oss, fordi galaksene i dem farer rundt med opptil tusen km/s, og den farten legges til rødforskyvningen.",
              "Counted in 2MRS within 5 megaparsecs. The clusters are stretched out towards us, because their galaxies rush about at up to a thousand km/s, and that speed adds to the redshift.",
            ),
          ],
        ])}
        <div id="wiki" class="wiki"></div>${pictures(c.wiki)}`;
      gallery.fill();
      void tell([["en", c.wiki, fromEnglish]], tr("Fant ingen artikkel.", "No article found."));
      return;
    }
    const i = sel.k;
    const t = survey.lookback[i];
    const m = far.magnitude[i];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${escapeHtml(ONE_OF_GROUP[survey.group[i]])}</div><h2>${escapeHtml(nameOf(sel))}</h2>
      ${cells([
        [tr("Avstand", "Distance"), distanceText(far.distance[i])],
        [tr("Lyset bruker", "Light takes"), yearsText(t)],
        [tr("Rødforskyvning", "Redshift"), `${fmt.format(survey.cz[i])} km/s`],
      ])}${buttons(state.following)}
      <p class="muted">${escapeHtml(lightNote(t))}</p>
      ${facts([
        ["Type", groups[survey.group[i]].name],
        Number.isNaN(m)
          ? null
          : [
              tr("Lysstyrke", "Luminosity"),
              `${fmt1.format(m)} <span class="muted">${tr("(absolutt, i infrarødt K-bånd; Melkeveien er omtrent −24)", "(absolute, in the infrared K band; the Milky Way is about −24)")}</span>`,
              true,
            ],
        [
          tr("Avstanden", "The distance"),
          `<span class="muted">${tr("Fra rødforskyvningen. Galaksens egen fart kan flytte den noen titalls millioner lysår.", "From the redshift. The galaxy&#39;s own speed can move it by a few tens of millions of light years.")}</span>`,
          true,
        ],
        [tr("Kilde", "Source"), "2MASS Redshift Survey (2012)"],
      ])}
      <div id="wiki" class="wiki"></div>`;
    const name = survey.name[i];
    const messier = name ? /^M(\d+)/.exec(name) : null;
    void tell(
      name ? [["en", messier ? `Messier ${messier[1]}` : name, fromEnglish]] : [],
      name
        ? tr("Ingen artikkel om denne.", "No article about this one.")
        : tr(
            "Den har ikke noe navn, bare et katalognummer.",
            "It has no name, only a catalogue number.",
          ),
    );
  }

  // «Ekte bilder»: pictures from NASA's library in the panel of a galaxy or cluster with a name.
  const gallery = new Gallery(() => gallery.fill());

  // ---------- the side panel ----------
  // «Mål Hubbles lov selv»: the slope on the slider, and the best fit, worked out on first showing.
  let rotationR = SUN;
  let galacticMyr = 66;
  let hubbleH = 70;
  let cepheidK = 0;
  let cepheidLy = 10_000;
  let tullyV = 229;
  let debateK = 0;
  let hereK = 0;
  let recordK = 0;
  let starbirthK = 0;
  let leavittYear = 1923;
  let deepK = 0;
  let irGalaxy = 0;
  let spectroK = 0;
  let missingYear = 1999;
  let enceladusLit = false;
  let handK = 0;
  let messierYear = 1781;
  let messierNow = false;
  let modelK = 1;
  let noDarkSigma = DF2_SIGMA;
  let earlyZ = 10;
  let massK = 1;
  let nightV = 0;
  let nightHalo = false;
  let centreLat = 59.9;
  let bortleK = 8;
  let pioneerK = 2;
  let dustV = 2;
  let frbK = 0;
  let snCounter = newCounter();
  let habitableR = 8.2;
  let elGyr = 13.8;
  let elPicked = 26;
  let elBody = false;
  let dayHour = 15.88;
  let namesK = 0;
  let recipeZoom = 0;
  let hundredLight = false;
  let hundredK = 6;
  let methuselahK = 0;
  let gaiaK = 0;
  let lmcV = lmcSliderOf(MEASURED_MASS);
  let frbGuess = 0;
  let pioneerV = 40;
  let soundPlayer: Player | null = null;
  let soundGrid: Float32Array[] | null = null;
  const soundOn = [true, true, true];
  let fermiKms = MEASURED;
  let hillsShare = 0.6;
  let hillsShots = 0;
  let hillsRun: HillsRun | null = null;
  let hillsFrom = 0;
  let hillsRaf = 0;
  let radioL = 30;
  const radioHeard = new Set<number>([30]);
  let radioArms = false;
  let radioSweep = 0;
  let radioLast = 0;
  let radioLeft = 0;
  let sunWaveT = 0;
  let spectroZ = 0;
  let irK = 0;
  // «Lokalgruppen på én flytur»: the stop, and the timer when it plays by itself.
  let localK = -1;
  // «Himmelen fra Andromeda»: where you stand, and how the big three look from there.
  let skyK = 0;
  // «Bygg en galakse»: a spiral like ours to start with.
  const built = { bulge: 0.25, gas: 0.15, merged: false };
  // «Tell galaksene»: the drawn field, the galaxies clicked, and whether the answer is shown.
  let activeAngle = 30;
  function activeBox() {
    const examples = ["NGC5128", "CIRCINUS", "NGC4945"]
      .map((c) => nearby.findIndex((g) => g.catalogue === c))
      .filter((i) => i >= 0)
      .map(
        (i) =>
          `<button type="button" class="linkish" data-pick="nearby:${i}">${escapeHtml(nearbyName(i))}</button>`,
      )
      .join(", ");
    return activeHtml(activeAngle, examples);
  }
  let countSeed = 1;
  let countField = makeField(countSeed);
  const counted = new Set<number>();
  let countReveal = false;
  function drawCount() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.count-sim");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintField(ctx, countField, counted, countReveal);
    const out = panel.querySelector("[data-count-out]");
    if (out) out.innerHTML = countOut(counted.size, inTarget(countField).length, countReveal);
  }
  function drawBuild() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.build-sim");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintBuild(ctx, built, canvas.width);
    const out = panel.querySelector("[data-build-out]");
    if (out) out.innerHTML = buildOut(built);
    panel
      .querySelector('[data-act="build-merge"]')
      ?.setAttribute("aria-pressed", String(built.merged));
  }
  const byCatalogue = (c: string) => nearby.findIndex((g) => g.catalogue === c);
  const where = (i: number): [number, number, number] => [nearby[i].x, nearby[i].y, nearby[i].z];
  function skyRows(k: number) {
    const from = VIEWS[k].from;
    const eye = from ? where(byCatalogue(from)) : ([0, 0, 0] as [number, number, number]);
    return BIG.map((b) => {
      const i = byCatalogue(b.catalogue);
      const here = b.catalogue === (from ?? "Milky Way");
      const mpc = here ? 0 : Math.hypot(...where(i).map((v, j) => v - eye[j]));
      const look = here
        ? { deg: 0, mag: 0 }
        : seen(b.diameter ?? nearby[i].diameter ?? 0, b.absV, mpc);
      return { name: b.name, mpc, deg: look.deg, mag: look.mag };
    });
  }
  function skyFrom(k: number) {
    skyK = k;
    const out = panel.querySelector("[data-sky-from-out]");
    if (out) out.innerHTML = skyFromOut(skyRows(k));
    const home = where(milkyWayK);
    const from = VIEWS[k].from;
    if (!from) {
      scene.flyTo(home, 0.08, 2600);
      return;
    }
    // Just in front of the galaxy, looking back at the Milky Way, so its own glow is behind you.
    const eye = where(byCatalogue(from));
    const dir: [number, number, number] = [eye[0] - home[0], eye[1] - home[1], eye[2] - home[2]];
    scene.flyTo(home, Math.hypot(...dir) * 0.97, 3200, dir);
  }
  let localTimer = 0;
  function goLocal(k: number) {
    localK = Math.max(0, Math.min(STOPS.length - 1, k));
    const stop = STOPS[localK];
    const i = nearby.findIndex((g) => g.catalogue === stop.catalogue);
    const a = nearby[milkyWayK];
    const b = nearby[andromedaK];
    const target: [number, number, number] =
      i >= 0
        ? [nearby[i].x, nearby[i].y, nearby[i].z]
        : [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
    scene.flyTo(target, stop.distance, 2600);
    const out = panel.querySelector("[data-local-out]");
    if (out) out.innerHTML = localOut(localK);
  }
  function playLocal(on: boolean) {
    clearTimeout(localTimer);
    localTimer = 0;
    const play = panel.querySelector('[data-act="local-play"]');
    if (play) {
      play.textContent = on ? "❚❚" : "▶";
      play.setAttribute("aria-label", on ? tr("Pause", "Pause") : tr("Spill av", "Play"));
    }
    if (!on) return;
    goLocal(localK + 1 >= STOPS.length ? 0 : localK + 1);
    if (localK < STOPS.length - 1)
      localTimer = window.setTimeout(
        () => playLocal(panel.querySelector("[data-local-out]") !== null),
        7000,
      );
    else if (play) play.textContent = "▶";
  }
  // «Stjernefødsel nå»: the counter runs from when the page was opened.
  setInterval(() => {
    const count = panel.querySelector("[data-starbirth-count]");
    if (count) count.textContent = starbirthCount(performance.now() / 1000);
  }, 200);
  // «Kollider to galakser selv»: a step per 8 ms, about ten seconds for a run.
  let toomre = makeToomre(TOOMRE_START, true);
  let toomrePlaying = false;
  let toomreLast = 0;
  let toomreBehind = 0;
  let toomreFrame = 0;
  function toomreTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.toomre-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      toomrePlaying = false;
      return;
    }
    const now = performance.now();
    if (toomrePlaying) {
      toomreBehind = Math.min(toomreBehind + now - toomreLast, 400);
      for (; toomreBehind >= 8 && !toomreDone(toomre); toomreBehind -= 8) stepToomre(toomre);
      if (toomreDone(toomre)) toomrePlaying = false;
    }
    toomreLast = now;
    paintToomre(ctx, toomre, canvas.width);
    toomreFrame++;
    const out = panel.querySelector("[data-toomre-out]");
    if (out && (!toomrePlaying || toomreFrame % 10 === 0)) out.innerHTML = toomreOut(toomre);
    const play = panel.querySelector('[data-act="toomre-play"]');
    if (play) play.textContent = toomrePlaying ? "❚❚" : "▶";
    if (toomrePlaying) requestAnimationFrame(toomreTick);
  }
  let spiralMyr = 0;
  let spiralMode: SpiralMode = "wave";
  let spiralPlaying = false;
  let spiralLast = 0;
  let spiralFrame = 0;
  function spiralTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.spiral-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      spiralPlaying = false;
      return;
    }
    const now = performance.now();
    // 100 million years a second, whatever the frame rate.
    if (spiralPlaying) spiralMyr += Math.min(now - spiralLast, 250) / 10;
    spiralLast = now;
    paintSpiral(ctx, spiralMyr, spiralMode, canvas.width);
    spiralFrame++;
    const out = panel.querySelector("[data-spiral-out]");
    if (out && (!spiralPlaying || spiralFrame % 6 === 0))
      out.innerHTML = spiralOut(Math.round(spiralMyr), spiralMode);
    const play = panel.querySelector('[data-act="spiral-play"]');
    if (play) play.textContent = spiralPlaying ? "❚❚" : "▶";
    if (spiralPlaying) requestAnimationFrame(spiralTick);
  }
  let stream = makeStream();
  let streamPlaying = false;
  let streamLast = 0;
  let streamBehind = 0;
  let streamFrame = 0;
  function streamTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.stream-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      streamPlaying = false;
      return;
    }
    const now = performance.now();
    if (streamPlaying) {
      // One million years every 5 ms: 200 million years a second.
      streamBehind = Math.min(streamBehind + now - streamLast, 500);
      for (; streamBehind >= 5 && !streamDone(stream); streamBehind -= 5) stepStream(stream);
      if (streamDone(stream)) streamPlaying = false;
    }
    streamLast = now;
    paintStream(ctx, stream, canvas.width);
    streamFrame++;
    const out = panel.querySelector("[data-stream-out]");
    if (out && (!streamPlaying || streamFrame % 6 === 0)) out.innerHTML = streamOut(stream);
    const play = panel.querySelector('[data-act="stream-play"]');
    if (play) {
      play.textContent = streamPlaying ? "❚❚" : "▶";
      play.setAttribute(
        "aria-label",
        streamPlaying ? tr("Pause", "Pause") : tr("Spill av", "Play"),
      );
    }
    if (streamPlaying) requestAnimationFrame(streamTick);
  }
  function playStream(on: boolean) {
    if (on && streamDone(stream)) stream = makeStream();
    const was = streamPlaying;
    streamPlaying = on;
    streamLast = performance.now();
    streamBehind = 0;
    if (!was) requestAnimationFrame(streamTick);
  }
  let wheel = makeWheel(0);
  let wheelPlaying = false;
  let wheelLast = 0;
  let wheelBehind = 0;
  let wheelFrame = 0;
  function wheelTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.wheel-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      wheelPlaying = false;
      return;
    }
    const now = performance.now();
    if (wheelPlaying) {
      // One million years every 20 ms: 50 million years a second.
      wheelBehind = Math.min(wheelBehind + now - wheelLast, 500);
      for (; wheelBehind >= 20 && !wheelDone(wheel); wheelBehind -= 20) stepWheel(wheel);
      if (wheelDone(wheel)) wheelPlaying = false;
    }
    wheelLast = now;
    paintWheel(ctx, wheel, canvas.width);
    wheelFrame++;
    const out = panel.querySelector("[data-wheel-out]");
    if (out && (!wheelPlaying || wheelFrame % 6 === 0)) out.innerHTML = wheelOut(wheel);
    const play = panel.querySelector('[data-act="wheel-play"]');
    if (play) play.textContent = wheelPlaying ? "❚❚" : "▶";
    if (wheelPlaying) requestAnimationFrame(wheelTick);
  }
  function playWheel(on: boolean) {
    if (on && wheelDone(wheel)) wheel = makeWheel(wheel.offset);
    const was = wheelPlaying;
    wheelPlaying = on;
    wheelLast = performance.now();
    wheelBehind = 0;
    if (!was) requestAnimationFrame(wheelTick);
  }
  function hillsTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.hills-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      hillsRaf = 0;
      return;
    }
    // The whole run in five seconds, whatever the frame rate.
    const total = hillsRun ? hillsRun.frames.length - 1 : 0;
    const hillsAt = hillsRun ? Math.round(((performance.now() - hillsFrom) / 5000) * total) : 0;
    paintHills(ctx, hillsRun, hillsAt, canvas.width);
    if (hillsRun && hillsAt < total) {
      hillsRaf = requestAnimationFrame(hillsTick);
      return;
    }
    hillsRaf = 0;
    const out = panel.querySelector("[data-hills-out]");
    if (out) out.innerHTML = hillsOut(hillsRun, hillsShare);
  }
  function stopSound() {
    soundPlayer?.stop();
    soundPlayer = null;
    const line = panel.querySelector<HTMLElement>(".snd-line");
    if (line) line.hidden = true;
    const play = panel.querySelector('[data-act="sound-play"]');
    if (play) play.textContent = tr("Spill av", "Play");
  }
  function soundTick() {
    if (!soundPlayer) return;
    const sndFrame = panel.querySelector<HTMLElement>(".snd-frame");
    const line = panel.querySelector<HTMLElement>(".snd-line");
    const at = soundPlayer.at();
    if (!sndFrame || !line || sndFrame.offsetParent === null || at >= 1) {
      stopSound();
      return;
    }
    line.hidden = false;
    line.style.left = `${(at * 100).toFixed(2)}%`;
    soundPlayer.update(soundOn);
    requestAnimationFrame(soundTick);
  }
  function startSound(img: HTMLImageElement) {
    soundGrid ??= readGrid(img);
    soundPlayer = playGrid(soundGrid);
    const play = panel.querySelector('[data-act="sound-play"]');
    if (play) play.textContent = tr("Stopp", "Stop");
    requestAnimationFrame(soundTick);
  }
  function drawFrb() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.frb-sim");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintFrb(ctx, BURSTS[frbK], frbGuess, canvas.width, canvas.height);
    const out = panel.querySelector("[data-frb-out]");
    if (out) out.innerHTML = frbOut(frbK, frbGuess);
  }
  function drawElements() {
    const out = panel.querySelector("[data-elements-out]");
    if (out) out.innerHTML = elementsOut(elGyr, elPicked, elBody);
  }
  function setDust(v: number) {
    dustV = v;
    const out = panel.querySelector("[data-dust-out]");
    if (out) out.innerHTML = dustOut(waveOf(dustV));
    elements('[data-act="dust-wave"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.v) === dustV)),
    );
  }
  function drawBortle() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.bortle-sim");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintBortle(ctx, bortleK, canvas.width, canvas.height);
  }
  function drawRadio() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.radio-sim");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintRadio(ctx, radioHeard, radioL, radioArms, canvas.width);
    const out = panel.querySelector("[data-radio-out]");
    if (out) out.innerHTML = radioOut(radioL, radioHeard.size);
    const input = panel.querySelector<HTMLInputElement>("input[data-radio]");
    if (input) input.value = String(radioL);
  }
  function radioTick() {
    if (radioSweep === 0 || !panel.querySelector("canvas.radio-sim")) {
      radioSweep = 0;
      return;
    }
    const now = performance.now();
    // 45 degrees a second, one degree at a time.
    const steps = Math.min(Math.floor((now - radioLast) / 22), radioLeft);
    if (steps > 0) {
      radioLast += steps * 22;
      for (let i = 0; i < steps; i++) {
        radioL = (radioL + 1) % 360;
        radioHeard.add(radioL);
      }
      radioLeft -= steps;
      drawRadio();
    }
    if (radioLeft <= 0) sweepRadio(false);
    else radioSweep = requestAnimationFrame(radioTick);
  }
  function sweepRadio(on: boolean) {
    cancelAnimationFrame(radioSweep);
    radioSweep = 0;
    if (on) {
      radioLeft = 360;
      radioLast = performance.now();
      radioSweep = requestAnimationFrame(radioTick);
    }
    const b = panel.querySelector('[data-act="radio-sweep"]');
    if (b)
      b.textContent = on ? tr("Stopp", "Stop") : tr("Sveip hele himmelen", "Sweep the whole sky");
  }
  function playSpiral(on: boolean) {
    const was = spiralPlaying;
    spiralPlaying = on;
    spiralLast = performance.now();
    if (!was) requestAnimationFrame(spiralTick);
  }
  function resetToomre(peri: number, prograde: boolean) {
    toomre = makeToomre(peri, prograde);
    panel
      .querySelectorAll<HTMLElement>('[data-act="toomre-spin"]')
      .forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.pro === "1") === prograde)));
    if (!toomrePlaying) requestAnimationFrame(toomreTick);
  }
  function playToomre() {
    if (toomreDone(toomre)) toomre = makeToomre(toomre.peri, toomre.prograde);
    toomrePlaying = !toomrePlaying;
    toomreLast = performance.now();
    toomreBehind = 0;
    requestAnimationFrame(toomreTick);
  }
  let bestHubble: { h: number; n: number; off: number } | null = null;
  function hubbleBox() {
    if (!bestHubble) {
      const fit = fitHubble(nearby);
      bestHubble = { ...fit, off: spread(nearby, fit.h) };
    }
    return hubbleHtml(hubbleH, spread(nearby, hubbleH), bestHubble);
  }
  function setHubble(h: number, slider: boolean) {
    hubbleH = h;
    charts?.setHubble(h);
    const out = panel.querySelector("[data-hubble-out]");
    if (out && bestHubble) out.innerHTML = hubbleOut(h, spread(nearby, h), bestHubble);
    const input = panel.querySelector<HTMLInputElement>("input[data-hubble]");
    if (slider && input) input.value = String(sliderOfHubble(h));
  }
  function setTully(v: number, slider: boolean) {
    tullyV = v;
    const out = panel.querySelector("[data-tully-out]");
    if (out) out.innerHTML = tullyOut(v);
    const input = panel.querySelector<HTMLInputElement>("input[data-tully]");
    if (slider && input) input.value = String(sliderOfSpeed(v));
  }
  function showHaloes() {
    scene.setGalaxyDim("haloes", state.haloes && state.mode === "nearby" ? 1 : 0);
  }
  function haloesBox() {
    const home = haloes[milkyWayK];
    const andromeda = haloes[andromedaK];
    if (!home || !andromeda) return "";
    const a = nearby[milkyWayK];
    const b = nearby[andromedaK];
    return haloesHtml(state.haloes, home, andromeda, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
  }
  function satellitesBox() {
    const list = nearby
      .map((g, k) => ({ k, name: g.name, label: escapeHtml(nearbyName(k)), mpc: g.distance }))
      .filter((s) => s.k !== milkyWayK && s.mpc < SATELLITE_MPC)
      .sort((a, b) => a.mpc - b.mpc);
    return satellitesHtml(list);
  }
  function showOverview() {
    if (collision.on) {
      collision.showPanel();
      return;
    }
    if (state.selection) return;
    panel.hidden = false;
    if (state.mode === "nearby") {
      const big = nearby
        .map((_, i) => i)
        .filter((i) => i !== milkyWayK && (nearby[i].diameter ?? 0) > 2)
        .slice(0, 12);
      panel.innerHTML = `<div class="kicker">${tr("Nabolaget", "The neighbourhood")}</div><h2>${fmt.format(nNear)} ${tr("galakser innenfor 85 millioner lysår", "galaxies within 85 million light years")}</h2>
        <p class="muted">${tr("Hver av dem med sin egen målte avstand. Dra i tidslinjen og se hvor langt lyset kommer, og hva som skjedde på jorda da lyset dro.", "Each with its own measured distance. Drag the timeline to see how far the light gets, and what was happening on Earth when the light set out.")}</p>
        <div class="kicker spaced">${tr("De nærmeste store", "The nearest big ones")}</div>
        <ul class="list">${[milkyWayK, ...big].map((i) => `<li><button type="button" data-pick="nearby:${i}"><span>${escapeHtml(nearbyName(i))}</span><small>${i === milkyWayK ? tr("her", "here") : distanceText(nearby[i].distance)}</small></button></li>`).join("")}</ul>
        <div class="row spaced"><button type="button" class="btn" data-act="collide" title="${tr("Hva skjer når Andromeda kommer? (K)", "What happens when Andromeda arrives? (K)")}">${tr("Kollisjonen med Andromeda", "The collision with Andromeda")}</button></div>
        ${localHtml(localK, localTimer !== 0)}
        ${hereHtml(hereK)}
        ${motionHtml(
          movers.map((m) => ({ name: escapeHtml(nearbyName(m.i)), v: m.v, mpc: m.mpc })),
          state.motion,
        )}
        ${skyFromHtml(skyK, skyRows(skyK))}
        ${satellitesBox()}
        ${blueshiftBox()}
        <div data-cepheid-box>${cepheidHtml(cepheidK, cepheidLy)}</div>
        ${hubbleBox()}
        ${spectroHtml(spectroK, spectroZ)}
        ${radioHtml(radioL, radioHeard.size, false, radioArms)}
        ${hillsHtml(hillsShare, hillsRun)}
        ${rotationHtml(rotationR)}
        <div data-haloes-box>${haloesBox()}</div>
        ${tullyHtml(tullyV)}
        ${noDarkHtml(noDarkSigma)}
        ${buildHtml(built)}
        ${countHtml(counted.size, inTarget(countField).length, countReveal)}
        ${galacticHtml(galacticMyr)}
        ${sunWaveHtml(sunWaveT)}
        ${toomreHtml(toomre, toomrePlaying)}
        ${spiralHtml(Math.round(spiralMyr), spiralMode, spiralPlaying)}
        ${streamHtml(stream, streamPlaying)}
        ${wheelHtml(wheel, wheelPlaying)}
        ${pioneerHtml(pioneerK, pioneerV)}
        ${dustHtml(dustV)}
        ${frbHtml(frbK, frbGuess)}
        ${supernovaHtml(snCounter)}
        ${habitableHtml(habitableR)}
        ${lmcHtml(lmcV)}
        ${elementsHtml(elGyr, elPicked, elBody)}
        ${dayHtml(dayHour)}
        ${namesHtml(namesK)}
        ${methuselahHtml(methuselahK)}
        ${foundHtml(state.found, foundBy(state.found), nNear)}
        ${leavittHtml(leavittYear)}
        ${debateHtml(debateK)}
        ${enceladusHtml(enceladusLit)}
        ${messierHtml(messierYear, messierNow)}
        ${modelsHtml(modelK)}
        ${deepHtml(deepK)}
        ${irHtml(irGalaxy, irK)}
        ${handHtml(handK)}
        ${fermiHtml(fermiKms)}
        ${nightHtml(nightV, nightHalo)}
        ${centreHtml(centreLat)}
        ${bortleHtml(bortleK)}
        ${soundHtml(soundPlayer !== null, soundOn)}
        ${gaiaHtml(gaiaK)}
        ${recordsHtml(recordK)}
        ${missingHtml(missingYear)}
        ${earlyHtml(earlyZ)}
        ${massHtml(massK)}
        ${recipeHtml(recipeZoom)}
        ${hundredHtml(hundredLight, hundredK)}
        ${activeBox()}
        ${redDeadHtml(
          deadPoints.filter((p) => p !== null),
          state.dead,
        )}
        ${starbirthHtml(starbirthK)}
        ${forkHtml(filters.nearType, meta.perGroupNearby)}`;
      requestAnimationFrame(toomreTick);
      requestAnimationFrame(spiralTick);
      requestAnimationFrame(streamTick);
      requestAnimationFrame(wheelTick);
      sweepRadio(false);
      drawRadio();
      drawBortle();
      drawFrb();
      requestAnimationFrame(soundTick);
      cancelAnimationFrame(hillsRaf);
      hillsFrom = 0;
      hillsTick();
      drawBuild();
      drawCount();
    } else {
      panel.innerHTML = `<div class="kicker">${tr("Det store bildet", "The big picture")}</div><h2>${fmt.format(nSurvey)} ${tr("galakser ut til", "galaxies out to")} ${fmt1.format(Math.max(...survey.lookback) / 1000)} ${BILLION_LIGHT_YEARS}</h2>
        <p class="muted">${tr("Galaksene ligger ikke jevnt fordelt, men i hoper, vegger og tråder med tomrom imellom. Båndet uten galakser er Melkeveiens eget støv, som skjuler det som ligger bak.", "The galaxies are not spread evenly, but lie in clusters, walls and filaments with voids between. The band without galaxies is the Milky Way&#39;s own dust, which hides what lies behind.")}</p>
        <div class="kicker spaced">${tr("Hopene", "The clusters")}</div>
        <ul class="list">${clusters.map((c, k) => `<li><button type="button" data-pick="cluster:${k}"><span>${escapeHtml(shown(c.name))}</span><small>${distanceText(c.distance)}</small></button></li>`).join("")}</ul>
        ${expansionHtml(expandGyr, expandCentres, expandCentre, expandRaf !== 0)}
        ${forkHtml(filters.surveyType, meta.perGroupSurvey)}`;
    }
  }
  const actions: Record<string, (button: HTMLElement) => void> = {
    follow: () => toggleFollow(),
    release: () => select(null),
    "holes-page": () => {
      const centre = state.selection?.kind === "hole" && state.selection.k === 0;
      // The black-hole page still reads the Norwegian key.
      warpTo(5, LEVEL, centre ? "#select=Sgr%20A*" : "");
    },
    collide: () => setCollision(true),
    "sound-play": () => {
      if (soundPlayer) {
        stopSound();
        return;
      }
      const img = panel.querySelector<HTMLImageElement>("img.snd-img");
      if (!img) return;
      if (img.complete) startSound(img);
      else img.addEventListener("load", () => startSound(img), { once: true });
    },
    "sound-scope": (button) => {
      const ch = Number(button.dataset.ch);
      soundOn[ch] = !soundOn[ch];
      button.setAttribute("aria-pressed", String(soundOn[ch]));
    },
    play: () => collision.play(!collision.running),
    restart: () => collision.reset(true),
    exit: () => setCollision(false),
    auto: () => {
      collision.auto = true;
      collision.showPanel();
    },
    sideways: (button) => setCollision(true, Number(button.dataset.speed)),
    hubble: (button) => setHubble(Number(button.dataset.h), true),
    cepheid: (button) => {
      cepheidK = Number(button.dataset.k);
      const box = panel.querySelector("[data-cepheid-box]");
      if (box) box.innerHTML = cepheidHtml(cepheidK, cepheidLy);
    },
    haloes: () => {
      state.haloes = !state.haloes;
      showHaloes();
      // Into the Local Group, between the Milky Way and Andromeda, where the haloes are big.
      if (state.haloes && !state.selection) {
        const a = nearby[milkyWayK];
        const b = nearby[andromedaK];
        scene.flyTo([(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], 2.2);
      }
      const box = panel.querySelector("[data-haloes-box]");
      if (box) box.innerHTML = haloesBox();
    },
    motion: (button) => {
      state.motion = !state.motion;
      button.setAttribute("aria-pressed", String(state.motion));
      scene.showArrows(state.motion && state.mode === "nearby");
      if (state.motion && !state.selection) scene.flyTo(MILKY_WAY_CENTRE, 2.6);
    },
    "red-dead": (button) => {
      state.dead = !state.dead;
      button.setAttribute("aria-pressed", String(state.dead));
      apply();
    },
    "count-reveal": () => {
      countReveal = true;
      drawCount();
    },
    "count-new": () => {
      countSeed++;
      countField = makeField(countSeed);
      counted.clear();
      countReveal = false;
      drawCount();
    },
    "build-merge": () => {
      built.merged = !built.merged;
      drawBuild();
    },
    "sky-from": (button) => {
      skyFrom(Number(button.dataset.k));
      elements('[data-act="sky-from"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    "local-play": () => playLocal(localTimer === 0),
    "local-step": (button) => {
      playLocal(false);
      goLocal(localK + Number(button.dataset.step));
    },
    spectro: (button) => {
      spectroK = Number(button.dataset.k);
      spectroZ = 0;
      const out = panel.querySelector("[data-spectro-out]");
      if (out) out.innerHTML = spectroOut(spectroK, spectroZ);
      const input = panel.querySelector<HTMLInputElement>("input[data-spectro]");
      if (input) input.value = "0";
      elements('[data-act="spectro"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    ir: (button) => {
      irGalaxy = Number(button.dataset.k);
      const view = panel.querySelector("[data-ir-view]");
      if (view) view.innerHTML = irView(irGalaxy, irK);
      elements('[data-act="ir"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    deep: (button) => {
      deepK = Number(button.dataset.k);
      const out = panel.querySelector("[data-deep-out]");
      if (out) out.innerHTML = deepOut(deepK);
      elements('[data-act="deep"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    starbirth: (button) => {
      starbirthK = Number(button.dataset.k);
      const out = panel.querySelector("[data-starbirth-out]");
      if (out) out.innerHTML = starbirthOut(starbirthK);
      elements('[data-act="starbirth"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    record: (button) => {
      recordK = Number(button.dataset.k);
      const out = panel.querySelector("[data-record-out]");
      if (out) out.innerHTML = recordOut(recordK);
      elements('[data-act="record"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    here: (button) => {
      hereK = Number(button.dataset.k);
      const out = panel.querySelector("[data-here-out]");
      if (out) out.innerHTML = hereOut(hereK);
      elements('[data-act="here"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    debate: (button) => {
      debateK = Number(button.dataset.k);
      const out = panel.querySelector("[data-debate-out]");
      if (out) out.innerHTML = debateOut(debateK);
      elements('[data-act="debate"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    tully: (button) => setTully(Number(button.dataset.v), true),
    "toomre-play": () => playToomre(),
    "spiral-play": () => playSpiral(!spiralPlaying),
    "stream-play": () => playStream(!streamPlaying),
    "wheel-play": () => playWheel(!wheelPlaying),
    "night-halo": (button) => {
      nightHalo = !nightHalo;
      button.setAttribute("aria-pressed", String(nightHalo));
      const out = panel.querySelector("[data-night-out]");
      if (out) out.innerHTML = nightOut(distanceOf(nightV), nightHalo);
    },
    "gaia-map": (button) => {
      gaiaK = Number(button.dataset.k);
      const out = panel.querySelector("[data-gaia-out]");
      if (out) out.innerHTML = gaiaOut(gaiaK);
      elements('[data-act="gaia-map"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    methuselah: (button) => {
      methuselahK = Number(button.dataset.k);
      const out = panel.querySelector("[data-methuselah-out]");
      if (out) out.innerHTML = methuselahOut(methuselahK);
    },
    "hundred-by": (button) => {
      hundredLight = button.dataset.light === "1";
      elements('[data-act="hundred-by"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      const out = panel.querySelector("[data-hundred-out]");
      if (out) out.innerHTML = hundredOut(hundredLight, hundredK);
    },
    "hundred-kind": (button) => {
      hundredK = Number(button.dataset.k);
      const out = panel.querySelector("[data-hundred-out]");
      if (out) out.innerHTML = hundredOut(hundredLight, hundredK);
    },
    "recipe-zoom": (button) => {
      recipeZoom = Math.max(0, Math.min(DEEPEST, recipeZoom + Number(button.dataset.step)));
      const out = panel.querySelector("[data-recipe-out]");
      if (out) out.innerHTML = recipeOut(recipeZoom);
    },
    "names-theme": (button) => {
      namesK = Number(button.dataset.k);
      const out = panel.querySelector("[data-names-out]");
      if (out) out.innerHTML = namesOut(namesK);
      elements('[data-act="names-theme"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    element: (button) => {
      elPicked = Number(button.dataset.z);
      drawElements();
    },
    "elements-body": (button) => {
      elBody = !elBody;
      button.setAttribute("aria-pressed", String(elBody));
      drawElements();
    },
    "sn-run": (button) => {
      runYears(snCounter, Number(button.dataset.years));
      const out = panel.querySelector("[data-sn-out]");
      if (out) out.innerHTML = supernovaOut(snCounter);
    },
    "sn-reset": () => {
      snCounter = newCounter();
      const out = panel.querySelector("[data-sn-out]");
      if (out) out.innerHTML = supernovaOut(snCounter);
    },
    "frb-pick": (button) => {
      frbK = Number(button.dataset.k);
      frbGuess = 0;
      const slider = panel.querySelector<HTMLInputElement>("input[data-frb]");
      if (slider) slider.value = "0";
      elements('[data-act="frb-pick"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      drawFrb();
    },
    "dust-wave": (button) => {
      setDust(Number(button.dataset.v));
      const slider = panel.querySelector<HTMLInputElement>("input[data-dust]");
      if (slider) slider.value = String(dustV);
    },
    pulsar: (button) => {
      pioneerK = Number(button.dataset.k);
      const out = panel.querySelector("[data-pioneer-out]");
      if (out) out.innerHTML = pioneerOut(pioneerK, pioneerV);
    },
    "wheel-reset": () => {
      wheel = makeWheel(wheel.offset);
      requestAnimationFrame(wheelTick);
    },
    "radio-sweep": () => sweepRadio(radioSweep === 0),
    "hills-go": () => {
      hillsShots++;
      // Turn each new pair by the golden angle, so no two arrive alike.
      hillsRun = runHills(hillsShare, hillsShots * 2.39996);
      hillsFrom = performance.now();
      const out = panel.querySelector("[data-hills-out]");
      if (out) out.innerHTML = hillsOut(null, hillsShare);
      cancelAnimationFrame(hillsRaf);
      hillsRaf = requestAnimationFrame(hillsTick);
    },
    "in-hand": (button) => {
      handK = Number(button.dataset.k);
      const out = panel.querySelector("[data-hand-out]");
      if (out) out.innerHTML = handOut(handK);
      elements('[data-act="in-hand"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    "centre-place": (button) => {
      centreLat = Number(button.dataset.lat);
      const out = panel.querySelector("[data-centre-out]");
      if (out) out.innerHTML = centreOut(centreLat);
      const slider = panel.querySelector<HTMLInputElement>("input[data-centre-lat]");
      if (slider) slider.value = String(centreLat);
      elements('[data-act="centre-place"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    "mw-mass": (button) => {
      massK = Number(button.dataset.k);
      const out = panel.querySelector("[data-mw-mass-out]");
      if (out) out.innerHTML = massOut(massK);
      elements('[data-act="mw-mass"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    model: (button) => {
      modelK = Number(button.dataset.k);
      const out = panel.querySelector("[data-model-out]");
      if (out) out.innerHTML = modelOut(modelK);
      elements('[data-act="model"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
    },
    "messier-now": (button) => {
      messierNow = !messierNow;
      button.setAttribute("aria-pressed", String(messierNow));
      const out = panel.querySelector("[data-messier-out]");
      if (out) out.innerHTML = messierOut(messierYear, messierNow);
    },
    enceladus: (button) => {
      enceladusLit = !enceladusLit;
      button.setAttribute("aria-pressed", String(enceladusLit));
      const out = panel.querySelector("[data-enceladus-out]");
      if (out) out.innerHTML = enceladusOut(enceladusLit);
    },
    "radio-arms": (button) => {
      radioArms = !radioArms;
      button.setAttribute("aria-pressed", String(radioArms));
      drawRadio();
    },
    "stream-reset": () => {
      stream = makeStream();
      playStream(streamPlaying);
    },
    "spiral-reset": () => {
      spiralMyr = 0;
      playSpiral(spiralPlaying);
    },
    "spiral-mode": (button) => {
      spiralMode = button.dataset.mode === "stars" ? "stars" : "wave";
      elements('[data-act="spiral-mode"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      spiralMyr = 0;
      playSpiral(spiralPlaying);
    },
    "toomre-spin": (button) => resetToomre(toomre.peri, button.dataset.pro === "1"),
    fork: (part) => {
      const key = typeKey();
      const k = Number(part.dataset.type);
      filters[key] = filters[key] === k ? null : k;
      apply();
    },
    "speed-frame": (button) => setSpeedFrame((button.dataset.frame ?? "type") as Frame),
    "expand-play": () => playExpansion(),
    "expand-centre": (button) => {
      expandCentre = button.dataset.centre ?? "mw";
      elements('[data-act="expand-centre"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.centre === expandCentre)),
      );
      applyExpansion();
      scene.flyTo(expanded(centreOf(expandCentre)), VIEW_DISTANCE.survey);
    },
  };
  panel.addEventListener("click", (e) => {
    const from = e.target as Element;
    if (from instanceof HTMLCanvasElement && from.matches("canvas.count-sim")) {
      const box = from.getBoundingClientRect();
      const k = hit(
        countField,
        ((e.clientX - box.left) / box.width) * from.width,
        ((e.clientY - box.top) / box.height) * from.height,
      );
      if (k >= 0 && !counted.delete(k)) counted.add(k);
      drawCount();
      return;
    }
    const picked = from.closest<HTMLElement>("[data-pick]");
    if (picked) {
      const [kind, k] = (picked.dataset.pick ?? "").split(":");
      select({ kind: kind as Kind, k: Number(k) }, true);
    }
    const act = from.closest<HTMLElement>("[data-act]");
    if (act) actions[act.dataset.act ?? ""]?.(act);
  });
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.matches("input[data-hubble]")) setHubble(hubbleOf(Number(input.value)), false);
    if (input.matches("input[data-galactic]")) {
      galacticMyr = myrOf(Number(input.value));
      const out = panel.querySelector("[data-galactic-out]");
      if (out) out.innerHTML = galacticOut(galacticMyr);
    }
    if (input.matches("input[data-active]")) {
      activeAngle = angleOf(Number(input.value));
      const out = panel.querySelector("[data-active-out]");
      if (out) out.innerHTML = activeOut(activeAngle);
    }
    if (input.matches("input[data-build]")) {
      built[input.dataset.build === "gas" ? "gas" : "bulge"] = Number(input.value) / 1000;
      drawBuild();
    }
    if (input.matches("input[data-found]")) {
      state.found = Number(input.value);
      apply();
      const out = panel.querySelector("[data-found-out]");
      if (out) out.innerHTML = foundOut(state.found, foundBy(state.found), nNear);
    }
    if (input.matches("input[data-hills]")) {
      hillsShare = Number(input.value) / 100;
      hillsRun = null;
      cancelAnimationFrame(hillsRaf);
      hillsTick();
    }
    if (input.matches("input[data-dust]")) setDust(Number(input.value));
    if (input.matches("input[data-day]")) {
      dayHour = Number(input.value);
      const out = panel.querySelector("[data-day-out]");
      if (out) out.innerHTML = dayOut(dayHour);
    }
    if (input.matches("input[data-elements]")) {
      elGyr = Number(input.value);
      drawElements();
    }
    if (input.matches("input[data-lmc]")) {
      lmcV = Number(input.value);
      const out = panel.querySelector("[data-lmc-out]");
      if (out) out.innerHTML = lmcOut(lmcMassOf(lmcV));
    }
    if (input.matches("input[data-habitable]")) {
      habitableR = Number(input.value);
      const out = panel.querySelector("[data-habitable-out]");
      if (out) out.innerHTML = habitableOut(habitableR);
    }
    if (input.matches("input[data-frb]")) {
      frbGuess = Number(input.value);
      drawFrb();
    }
    if (input.matches("input[data-pioneer]")) {
      pioneerV = Number(input.value);
      const out = panel.querySelector("[data-pioneer-out]");
      if (out) out.innerHTML = pioneerOut(pioneerK, pioneerV);
    }
    if (input.matches("input[data-wheel]")) {
      wheel = makeWheel(Number(input.value));
      requestAnimationFrame(wheelTick);
    }
    if (input.matches("input[data-bortle]")) {
      bortleK = 8 - Number(input.value);
      const out = panel.querySelector("[data-bortle-out]");
      if (out) out.innerHTML = bortleOut(bortleK);
      drawBortle();
    }
    if (input.matches("input[data-centre-lat]")) {
      centreLat = Number(input.value);
      const out = panel.querySelector("[data-centre-out]");
      if (out) out.innerHTML = centreOut(centreLat);
      elements('[data-act="centre-place"]').forEach((b) =>
        b.setAttribute("aria-pressed", String(Number(b.dataset.lat) === centreLat)),
      );
    }
    if (input.matches("input[data-night]")) {
      nightV = Number(input.value);
      const out = panel.querySelector("[data-night-out]");
      if (out) out.innerHTML = nightOut(distanceOf(nightV), nightHalo);
    }
    if (input.matches("input[data-early]")) {
      earlyZ = Number(input.value);
      const out = panel.querySelector("[data-early-out]");
      if (out) out.innerHTML = earlyOut(earlyZ);
    }
    if (input.matches("input[data-no-dark]")) {
      noDarkSigma = Number(input.value);
      const out = panel.querySelector("[data-no-dark-out]");
      if (out) out.innerHTML = noDarkOut(noDarkSigma);
    }
    if (input.matches("input[data-messier]")) {
      messierYear = Number(input.value);
      const out = panel.querySelector("[data-messier-out]");
      if (out) out.innerHTML = messierOut(messierYear, messierNow);
    }
    if (input.matches("input[data-fermi]")) {
      fermiKms = Number(input.value);
      const out = panel.querySelector("[data-fermi-out]");
      if (out) out.innerHTML = fermiOut(fermiKms);
    }
    if (input.matches("input[data-missing]")) {
      missingYear = Number(input.value);
      const out = panel.querySelector("[data-missing-out]");
      if (out) out.innerHTML = missingOut(missingYear);
    }
    if (input.matches("input[data-radio]")) {
      sweepRadio(false);
      const to = Number(input.value);
      // Fill in every degree passed on the way, so a quick drag leaves no gaps.
      const step = Math.sign(to - radioL);
      for (let l = radioL; l !== to; l += step) radioHeard.add(l);
      radioL = to;
      radioHeard.add(to);
      drawRadio();
    }
    if (input.matches("input[data-sun-wave]")) {
      sunWaveT = Number(input.value);
      const out = panel.querySelector("[data-sun-wave-out]");
      if (out) out.innerHTML = sunWaveOut(sunWaveT);
    }
    if (input.matches("input[data-spectro]")) {
      spectroZ = Number(input.value) / 10_000;
      const out = panel.querySelector("[data-spectro-out]");
      if (out) out.innerHTML = spectroOut(spectroK, spectroZ);
    }
    if (input.matches("input[data-ir]")) {
      irK = Number(input.value);
      const out = panel.querySelector("[data-ir-out]");
      if (out) out.innerHTML = irOut(irK);
      elements("[data-ir-dim]").forEach((d) =>
        d.classList.toggle("on", Number(d.dataset.irDim) === irK),
      );
    }
    if (input.matches("input[data-leavitt]")) {
      leavittYear = Number(input.value);
      const out = panel.querySelector("[data-leavitt-out]");
      if (out) out.innerHTML = leavittOut(leavittYear);
    }
    if (input.matches("input[data-cepheid]")) {
      cepheidLy = lyOf(Number(input.value));
      const out = panel.querySelector("[data-cepheid-out]");
      if (out) out.innerHTML = cepheidOut(cepheidK, cepheidLy);
    }
    if (input.matches("input[data-tully]")) setTully(speedOf(Number(input.value)), false);
    if (input.matches("input[data-toomre]"))
      resetToomre(periOf(Number(input.value)), toomre.prograde);
    if (input.matches("input[data-rotation]")) {
      rotationR = radiusOf(Number(input.value));
      const out = panel.querySelector("[data-rotation-out]");
      if (out) out.innerHTML = rotationOut(rotationR);
    }
    if (input.matches("input[data-expand]")) {
      stopExpansion();
      expandGyr = (Number(input.value) / 1000) * FURTHEST;
      applyExpansion();
    }
  });
  function setHoles(on: boolean) {
    state.holes = on;
    showHoleMarks(on);
    element("#toggle-bh").setAttribute("aria-pressed", String(on));
    if (!on && state.selection?.kind === "hole") select(null);
  }
  element("#toggle-bh").addEventListener("click", () => setHoles(!state.holes));

  // ---------- the collision with Andromeda ----------
  const tip = element("#tip");
  function setCollision(on: boolean, sideways = collision.sideways) {
    if (on && state.selection) select(null);
    const h = new URLSearchParams(location.hash.slice(1));
    for (const key of LEGACY_KEYS) h.delete(key);
    if (on) h.set("collision", String(sideways));
    else h.delete("collision");
    writeHash(h);
    document.body.classList.toggle("collide", on);
    if (!on) {
      collision.leave();
      showHoleMarks(state.holes);
      setMode(state.mode, false);
      scene.flyTo([0, 0, 0], VIEW_DISTANCE[state.mode]);
      return;
    }
    const was = collision.on;
    scene.setGalaxyDim("nearby", 0);
    scene.setGalaxyDim("survey", 0);
    scene.setGalaxyDim("haloes", 0);
    scene.setMarkerSizes(new Float32Array(markerSizes.length));
    showHoleMarks(false);
    tip.hidden = true;
    collision.enter(sideways);
    if (!was) scene.flyTo(collision.centreOfMass(), 1.7, 2400);
    showOverview();
  }
  // Zooming yourself during the collision: the camera stops zooming by itself.
  element("#gl").addEventListener("wheel", () => collision.manual(), { passive: true });

  // ---------- the pointer ----------

  function pick(x: number, y: number, radius: number): Pick | null {
    if (state.holes) {
      const h = scene.nearest(
        x,
        y,
        holes.length,
        (k: number, out: number[]) => into(holes[k].position, out),
        radius + 4,
      );
      if (h.k >= 0) return { kind: "hole", k: h.k };
    }
    if (state.mode === "survey") {
      const c = scene.nearest(
        x,
        y,
        nClusters,
        (k: number, out: number[]) => into(positionOf({ kind: "cluster", k }), out),
        radius + 2,
      );
      if (c.k >= 0) return { kind: "cluster", k: c.k };
      // Tens of thousands: read the columns straight, without a point per galaxy.
      const s = scene.nearest(
        x,
        y,
        nSurvey,
        (k: number, out: number[]) => {
          if (!visibleFar[k]) return false;
          out[0] = survey.x[k];
          out[1] = survey.y[k];
          out[2] = survey.z[k];
          return true;
        },
        radius,
      );
      return s.k >= 0 ? { kind: "survey", k: s.k } : null;
    }
    const s = scene.nearest(
      x,
      y,
      nNear,
      (k: number, out: number[]) =>
        visibleNear[k] ? into(positionOf({ kind: "nearby", k }), out) : false,
      radius + 2,
    );
    return s.k >= 0 ? { kind: "nearby", k: s.k } : null;
  }
  function tipOf(sel: Pick): readonly [string, string] {
    if (sel.kind === "hole") {
      const b = holes[sel.k];
      return [
        nameOf(sel),
        `${tr("Svart hull", "Black hole")}, ${b.upperLimit ? tr("under ", "below ") : ""}${massText(10 ** b.logMass)} ${SOLAR_MASSES}`,
      ];
    }
    if (sel.kind === "cluster")
      return [
        nameOf(sel),
        `${tr("Galaksehop", "Galaxy cluster")} · ${distanceText(clusters[sel.k].distance)}`,
      ];
    if (sel.kind === "nearby") {
      const g = nearby[sel.k];
      return [nameOf(sel), `${ONE_OF_GROUP[g.group]} · ${distanceText(g.distance)}`];
    }
    return [
      nameOf(sel),
      `${ONE_OF_GROUP[survey.group[sel.k]]} · ${distanceText(far.distance[sel.k])}`,
    ];
  }
  const hover = setupPointer({ pick, tipOf, select, state, enabled: () => !collision.on });

  // ---------- search ----------
  const entries: SearchEntry<Pick>[] = [
    ...nearby.map((g, k) => ({
      selection: { kind: "nearby", k } as Pick,
      text: `${g.name} ${g.catalogue} ${g.wiki}`.toLowerCase(),
      label: nearbyName(k),
      sub: `${ONE_OF_GROUP[g.group]} · ${k === milkyWayK ? tr("her", "here") : distanceText(g.distance)}`,
    })),
    ...clusters.map((c, k) => ({
      selection: { kind: "cluster", k } as Pick,
      text: `${c.name} ${c.galaxy} ${c.nameEn}`.toLowerCase(),
      label: shown(c.name),
      sub: `${tr("Galaksehop", "Galaxy cluster")} · ${distanceText(c.distance)}`,
    })),
    ...holes.map((b, k) => ({
      selection: { kind: "hole", k } as Pick,
      text: `svart hull black hole ${b.name} ${b.wiki}`.toLowerCase(),
      label: holeName(k),
      sub: `${tr("Svart hull", "Black hole")} · ${b.upperLimit ? tr("under ", "below ") : ""}${massText(10 ** b.logMass)} ${SOLAR_MASSES}`,
    })),
  ];
  for (let i = 0; i < nSurvey; i++) {
    const name = survey.name[i];
    if (!name) continue;
    entries.push({
      selection: { kind: "survey", k: i },
      text: name.toLowerCase(),
      label: name,
      sub: `${ONE_OF_GROUP[survey.group[i]]} · ${distanceText(far.distance[i])}`,
    });
  }
  const suggested = ["MESSIER031", "LMC", "MESSIER033", "NGC5128", "NGC5194"].map((catalogue) =>
    nearbyName(nearby.findIndex((g) => g.catalogue === catalogue)),
  );
  function goTo(sel: Pick) {
    if (sel.kind === "hole") {
      setHoles(true);
      select(sel, true);
      return;
    }
    const mode: Mode = sel.kind === "nearby" ? "nearby" : "survey";
    if (mode !== state.mode) {
      state.selection = null;
      setMode(mode, false);
    }
    clearFilters(FILTERS[mode]);
    apply();
    select(sel, true);
  }
  const search = setupSearch(
    entries,
    [...suggested, shown("Virgohopen"), shown("Comahopen")],
    goTo,
  );

  // ---------- keys and panels ----------
  setupPanels(() => charts);
  setupKeys({
    search,
    clock,
    follow: () => {
      if (state.selection) toggleFollow();
    },
    escape: () => {
      if (collision.on) setCollision(false);
      else if (state.selection) select(null);
      else scene.flyTo([0, 0, 0], VIEW_DISTANCE[state.mode]);
    },
    first(e) {
      const key = e.key.toLowerCase();
      if (key === "k") {
        setCollision(!collision.on);
        return true;
      }
      if (!collision.on) {
        if (key !== "b") return false;
        setHoles(!state.holes);
        return true;
      }
      // While the collision runs: space plays and pauses, Escape and / work as ever.
      if (e.key === " ") {
        e.preventDefault();
        collision.play(!collision.running);
        return true;
      }
      return e.key !== "Escape" && e.key !== "/";
    },
  });
  element("#about-near").textContent = fmt.format(nNear);
  element("#about-far").textContent = fmt.format(nSurvey);

  // ---------- charts ----------
  charts = new GalaxyCharts(element("#analysis"), (key, value) => {
    const k = key as FilterKey;
    if (k === "nearType" || k === "surveyType") filters[k] = filters[k] === value ? null : value;
    else filters[k] = value;
    applySoon();
  });
  setMode(state.mode, false);
  scene.camera.position.set(0, 4, 7);
  scene.setPivot({ minDistance: 1e-4 });
  // Arriving from the stars: start just outside the Milky Way and pull out. From the black
  // holes: start far out and fly in.
  const arrived = arrival(LEVEL);
  if (arrived && !STILL) scene.camera.position.setLength(arrived.dir === "out" ? 0.05 : 3000);
  setupNav(LEVEL);
  edges({
    scene,
    level: LEVEL,
    unit: MPC_METRES,
    out: { to: 6, at: () => viewDistance() >= scene.controls.maxDistance * 0.95 },
    inn: { to: 3, at: () => scene.camera.position.length() <= 0.0004 },
  });

  // ---------- the frame ----------
  const clockText = element("#clock");
  const status = element("#status");
  const yearLabel = element("#year-label");
  const year = element<HTMLInputElement>("#year");
  let tick = 0;
  document.body.classList.add("loaded");
  function frame(now: number) {
    const u = clock.now();
    if (u >= uMax && clock.speed > 0) clock.setSpeed(0);
    const t = 10 ** u;
    const all = clock.all();
    scene.setAge(all ? 1e9 : t);
    scene.setLightSphere(all || collision.on ? 0 : lightRadius(t));
    // The Milky Way sketch: fainter in the large-scale view, and dimmed close up, where its glow
    // would fill the screen.
    const camera = scene.camera.position;
    const toMilkyWay = Math.hypot(camera.x - MILKY_WAY_CENTRE[0], camera.y, camera.z);
    scene.setMilkyWayAlpha(
      collision.on
        ? 0
        : (state.mode === "nearby" ? 1 : 0.6) *
            Math.min(1, Math.max(0.12, (toMilkyWay - 0.01) / 0.1)),
    );
    if (collision.on) collision.frame(now, Boolean(scene.fly));
    const selected = state.selection ? positionOf(state.selection) : null;
    if (selected && state.following) scene.track(selected);
    scene.frame(now);
    if (state.selection) {
      const s = selected && scene.screen(selected);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (tick % 2 === 0) drawLabels();
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0 && collision.on) {
      clockText.textContent = collision.clockText();
      [status.textContent, status.dataset.state] = collision.status();
      collision.showLive();
    } else if (tick % 6 === 0) {
      if (all) {
        clockText.textContent = tr("alt lys som har nådd oss", "all the light that has reached us");
        yearLabel.textContent = tr("i dag", "today");
      } else {
        clockText.textContent = `${tr("lys som har reist i", "light that has travelled for")} ${yearsText(t)}`;
        yearLabel.textContent = eventAt(t) ?? yearsText(t);
      }
      status.textContent =
        clock.speed > 0
          ? tr("LYSET REISER", "LIGHT TRAVELLING")
          : all
            ? tr("I DAG", "TODAY")
            : "PAUSE";
      status.dataset.state = clock.speed > 0 ? "sim" : all ? "live" : "pause";
      if (!clock.dragging) year.value = String(u);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const wanted = fromKey(wantedLink.select);
  if (!wanted) scene.flyTo([0, 0, 0], VIEW_DISTANCE[state.mode], arrived ? 4200 : 2400);
  warpReady();
  setupTour(LEVEL, {
    home() {
      if (state.selection) select(null);
      if (state.mode !== "nearby") setMode("nearby", false);
      scene.flyTo([0, 0, 0], VIEW_DISTANCE.nearby, 4200);
    },
    andromeda: () => goTo({ kind: "nearby", k: andromedaK }),
    survey() {
      if (state.selection) select(null);
      setMode("survey", true);
    },
  });
  if (wantedLink.holes) setHoles(true);
  if (wanted) goTo(wanted);
  if (wantedLink.collision !== null) {
    const speed = wantedLink.collision;
    setCollision(true, SIDEWAYS.some(([v]) => v === speed) ? speed : collision.sideways);
  }
  window.__galaxies = {
    scene,
    state,
    nearby,
    survey,
    far,
    clusters,
    select,
    setMode,
    apply,
    clock,
    collision,
    setCollision,
    end: END,
  };
}

declare global {
  interface Window {
    __galaxies?: unknown;
  }
}

main().catch((error: Error) => {
  console.error(error);
  element("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${escapeHtml(error.message)}</p>`;
});

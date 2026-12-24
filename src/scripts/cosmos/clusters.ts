/* ORBIT, level 5: the galaxy clusters. Two views: the clusters with measured masses (X-rays and
   Planck) and the optical Abell clusters, and the superclusters they gather in. The galaxies of
   level 4 are in the background. The clock is the light's journey, as on level 4. */

import { lin } from "../solar-system/scene.ts";
import { arrival, edges, setupNav, warpReady, warpTo } from "../shared/warp.ts";
import { setupTour } from "../shared/tour.ts";
import { EN, tr } from "../shared/language.ts";
import { CosmosScene } from "./scene.ts";
import { ClusterCharts, type Group } from "./charts.ts";
import { MLY_PER_MPC, MPC_METRES, comovingAtLookback, lookback } from "./cosmology.ts";
import { gyrText, historyAt, lightNote, mpcText } from "./words.ts";
import { addressHtml } from "./address.ts";
import { clusterGroupOf } from "./groups.ts";
import { fingersHtml, slice, type Slice } from "./fingers.ts";
import { Hum, hzAt, perseusHtml, perseusOut, rulerX } from "./perseus.ts";
import { found, szHtml, szOut, zOf } from "./sz.ts";
import { heatHtml, heatOut } from "./heat.ts";
import { xrayHtml } from "./xray.ts";
import { dipoleHtml, dipoleOut, paintDipole } from "./dipole.ts";
import { CLUSTER_DEEPEST, clusterRecipeHtml, clusterRecipeOut } from "./cluster-recipe.ts";
import { attractorHtml, spotsOf } from "./attractor.ts";
import { CFA_DEC, cfaHtml, cfaOut, equatorialOf, fanOf } from "./cfa.ts";
import { r500Of, skySizeHtml, widthOnSky } from "./sky-size.ts";
import { FINDINGS, clusterHistoryHtml, historyOut } from "./cluster-history.ts";
import { type Flow, flowOf, laniakeaHtml, lumpsOf, paintFlow } from "./laniakea.ts";
import { dresslerHtml, dresslerOut } from "./dressler.ts";
import { GIANTS, largestHtml, largestOut } from "./largest.ts";
import { type ErassFile, erassHtml, erassOut, erassZ, paintErass } from "./erosita.ts";
import {
  type Meal,
  cannibalHtml,
  cannibalMass,
  cannibalOut,
  cannibalRadius,
  createMeal,
  paintMeal,
  sinkTime,
  stepMeal,
} from "./cannibal.ts";
import { LUMPS, boundHtml, boundOut, massOf, massSlider, radiusOf, radiusSlider } from "./bound.ts";
import { EDGE, createJelly, jellyHtml, jellyOut, paintJelly, stepJelly } from "./jellyfish.ts";
import { groupTabs } from "../solar-system/groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { voidHtml } from "./void.ts";
import { bulletHtml, bulletOut, bulletSvg } from "./bullet.ts";
import { createWeb, done, paintWeb, stepWeb, webHtml, webOut } from "./web.ts";
import {
  type Source,
  VIEW,
  backdrop,
  einsteinRadius,
  lensHtml,
  lensScale,
  paintLens,
} from "./lens.ts";
import {
  type Weighing,
  fliers,
  weigh,
  zwickyHtml,
  zwickyMass,
  zwickyOut,
  zwickySlider,
} from "./zwicky.ts";
import {
  galaxiesNow,
  hashSelection,
  type ClusterFile,
  type GalaxyFile,
  type MetaFile,
  type SuperclusterFile,
  type Vector,
} from "./data.ts";
import {
  LightClock,
  Labeller,
  STILL,
  bothWikis,
  buttons,
  cells,
  element,
  elements,
  englishWiki,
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
  type Label,
  type Selection,
} from "../shared/explorer.ts";

const LEVEL = 6; // the key in warp.ts; on the page it is "Nivå 5"
const CATALOGUES: readonly (Group & { one: string })[] = [
  {
    name: tr("Røntgen (MCXC)", "X-ray (MCXC)"),
    one: tr("Galaksehop funnet i røntgen", "Galaxy cluster found in X-rays"),
    color: "#a78bfa",
  },
  {
    name: "Planck (PSZ2)",
    one: tr("Galaksehop funnet av Planck", "Galaxy cluster found by Planck"),
    color: "#22d3ee",
  },
  {
    name: tr("Abell (optisk)", "Abell (optical)"),
    one: tr("Abell-hop", "Abell cluster"),
    color: "#94a3b8",
  },
];
const HOW_MEASURED = EN
  ? [
      "The mass is computed from how brightly the hot gas shines in X-rays.",
      "The mass is computed from the shadow the cluster casts in the background radiation.",
      "Found by counting galaxies on photographs. The mass is not measured.",
    ]
  : [
      "Massen er regnet fra hvor sterkt den varme gassen lyser i røntgen.",
      "Massen er regnet fra skyggen hopen kaster i bakgrunnsstrålingen.",
      "Funnet ved å telle galakser på fotografier. Massen er ikke målt.",
    ];
const SOURCES = [
  tr("MCXC (Piffaretti mfl. 2011)", "MCXC (Piffaretti et al. 2011)"),
  "Planck PSZ2 (2016)",
  tr("Abell-katalogen, via MSCC (2014)", "The Abell catalogue, via MSCC (2014)"),
];
const LOCKED = tr("Mål låst", "Target locked");
const SUPERCLUSTER = tr("Superhop", "Supercluster");
const CLUSTERS_WORD = tr("hoper", "clusters");
const TRILLION_SUNS = tr("billioner solmasser", "trillion solar masses");
type Mode = "clusters" | "superclusters";
const VIEW_DISTANCE: Record<Mode, number> = { clusters: 2600, superclusters: 900 };
const RINGS_MLY = [100, 300, 1000, 3000, 10000];
const SUPER_COLOR = "#fde68a";
const massText = (m: number) => `${fmt3.format(m * 100)} ${TRILLION_SUNS}`;
const decimalComma = (s: string) => (EN ? s : s.replace(".", ","));
/** R500 from M500: the radius inside which the mean density is 500 times the critical density
    (taken at today's value, which is close enough for a drawing). */
const CRITICAL_DENSITY = 1.27e11; // solar masses per Mpc³ for H0 = 67.7
const r500 = (m14: number) => Math.cbrt((3 * m14 * 1e14) / (4 * Math.PI * 500 * CRITICAL_DENSITY));

type Kind = "cluster" | "super";
type Pick = Selection<Kind>;
type Range = [number, number];
interface Filters {
  catalogue: number | null;
  massTime: { time: Range; mass: Range } | null;
  mass: Range | null;
  time: Range | null;
  richness: Range | null;
  sizeTime: { time: Range; size: Range } | null;
}
const within = (v: number, [a, b]: Range) => v >= Math.min(a, b) && v <= Math.max(a, b);
const span = (r: Range) => `${fmt1.format(r[0])}–${fmt1.format(r[1])}`;
const pickButton = (pick: string, label: string, sub: string) =>
  `<li><button type="button" data-pick="${pick}"><span>${escapeHtml(label)}</span><small>${sub}</small></button></li>`;
const FILTERS: Record<Mode, (keyof Filters)[]> = {
  clusters: ["massTime", "mass", "time", "catalogue"],
  superclusters: ["richness", "sizeTime"],
};

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, C, S, galaxyFile] = await Promise.all([
    getJson<MetaFile>("cosmos/meta"),
    getJson<ClusterFile>("cosmos/clusters"),
    getJson<SuperclusterFile[]>("cosmos/superclusters"),
    getJson<GalaxyFile>("galaxies/survey"),
  ]);
  const hash = new URLSearchParams(location.hash.slice(1));

  // ---------- data ----------
  const n = C.x.length;
  const lookbacks = new Float32Array(n);
  const distances = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    lookbacks[i] = lookback(C.redshift[i]);
    distances[i] = Math.hypot(C.x[i], C.y[i], C.z[i]);
  }
  const byAbell = new Map<string, number>();
  for (let i = 0; i < n; i++)
    if (C.abell[i] && !byAbell.has(C.abell[i])) byAbell.set(C.abell[i], i);
  const superOf = new Map<string, number>();
  const supers = S.map((s, j) => {
    for (const m of s.members) superOf.set(m.slice(0, 5), j);
    return Object.assign(s, {
      lookback: lookback(s.redshift),
      distance: Math.hypot(...s.centre),
      size: (s.length ?? 0) * MLY_PER_MPC,
    });
  });
  const NS = supers.length;
  const galaxies = galaxiesNow(galaxyFile);

  // ---------- scene ----------
  const scene = new CosmosScene(element("#gl"), { still: STILL, maxDistance: 12000 });
  scene.setGrid(RINGS_MLY.map((v) => v / MLY_PER_MPC));
  scene.setGalaxies(
    "galaxies",
    galaxies.n,
    galaxies.positions,
    new Float32Array(galaxies.n),
    new Float32Array(galaxies.n * 3).fill(0.32),
    new Float32Array(galaxies.n).fill(1.1),
    galaxies.lookbacks,
  );
  {
    const positions = new Float32Array(n * 3);
    const radii = new Float32Array(n);
    const colors = new Float32Array(n * 3);
    const minPx = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const m = C.mass[i];
      positions.set([C.x[i], C.y[i], C.z[i]], i * 3);
      radii[i] = m !== null ? r500(m) : 0.9;
      colors.set(lin(CATALOGUES[C.catalogue[i]].color), i * 3);
      minPx[i] = m !== null ? Math.max(1.8, Math.min(7.5, 2.2 + Math.log10(m / 0.1) * 2)) : 1.6;
    }
    scene.setGalaxies("clusters", n, positions, radii, colors, minPx, lookbacks);
  }
  // Superclusters: a line from each member to the centre.
  scene.setLines(
    "super",
    new Float32Array(supers.flatMap((s) => s.memberPositions.flatMap((m) => [...m, ...s.centre]))),
    SUPER_COLOR,
    0.28,
  );
  // Markers: 0 the selected cluster, then the supercluster centres.
  const markerColors = new Float32Array((1 + NS) * 3);
  const markerSizes = new Float32Array(1 + NS);
  supers.forEach((_, j) => markerColors.set(lin(SUPER_COLOR), (1 + j) * 3));
  scene.setMarkers(markerColors, markerSizes);
  supers.forEach((s, j) => scene.setMarker(1 + j, s.centre));

  // ---------- the light's journey ----------
  const U_MAX = Math.log10(lookbacks.reduce((a, b) => Math.max(a, b), 0) * 1.02);
  const clock = new LightClock(-2, U_MAX);

  // ---------- filters ----------
  const state = {
    mode: "clusters" as Mode,
    selection: null as Pick | null,
    following: false,
    filters: {
      catalogue: null,
      massTime: null,
      mass: null,
      time: null,
      richness: null,
      sizeTime: null,
    } as Filters,
  };
  const { filters } = state;
  function passCluster(i: number, except: string): boolean {
    const m = C.mass[i];
    if (
      except !== "catalogue" &&
      filters.catalogue !== null &&
      C.catalogue[i] !== filters.catalogue
    )
      return false;
    if (
      except !== "mass" &&
      filters.mass &&
      !(m !== null && m >= filters.mass[0] && m < filters.mass[1])
    )
      return false;
    if (
      except !== "time" &&
      filters.time &&
      !(lookbacks[i] >= filters.time[0] && lookbacks[i] < filters.time[1])
    )
      return false;
    if (except !== "massTime" && filters.massTime) {
      const r = filters.massTime;
      if (m === null || lookbacks[i] < r.time[0] || lookbacks[i] > r.time[1] || !within(m, r.mass))
        return false;
    }
    return true;
  }
  function passSuper(j: number, except: string): boolean {
    const s = supers[j];
    if (
      except !== "richness" &&
      filters.richness &&
      !(s.count >= filters.richness[0] && s.count < filters.richness[1])
    )
      return false;
    if (except !== "sizeTime" && filters.sizeTime) {
      const r = filters.sizeTime;
      if (s.lookback < r.time[0] || s.lookback > r.time[1] || !within(s.size, r.size)) return false;
    }
    return true;
  }
  const visible = new Float32Array(n);
  const visibleSupers = new Uint8Array(NS);
  let charts: ClusterCharts | null = null;
  const shown = element("#shown");
  function apply() {
    if (state.mode === "clusters") {
      let count = 0;
      for (let i = 0; i < n; i++) count += visible[i] = passCluster(i, "") ? 1 : 0;
      scene.setGalaxyVisible("clusters", visible);
      shown.innerHTML = `<b>${fmt.format(count)}</b> ${tr("av", "of")} ${fmt.format(n)} ${tr("galaksehoper", "galaxy clusters")}`;
      charts?.updateClusters(
        { lookback: lookbacks, mass: C.mass, catalogue: C.catalogue },
        n,
        passCluster,
        CATALOGUES,
        filters.catalogue,
      );
    } else {
      let count = 0;
      for (let j = 0; j < NS; j++) count += visibleSupers[j] = passSuper(j, "") ? 1 : 0;
      for (let j = 0; j < NS; j++)
        markerSizes[1 + j] = visibleSupers[j] ? Math.min(14, 4 + supers[j].count * 0.35) : 0;
      scene.setMarkerSizes(markerSizes);
      shown.innerHTML = `<b>${fmt.format(count)}</b> ${tr("av", "of")} ${fmt.format(NS)} ${tr("superhoper", "superclusters")}`;
      charts?.updateSuperclusters(
        supers.map((s) => ({
          count: s.count,
          lookback: s.lookback,
          size: s.size,
          label: s.name || `MSCC ${s.number}`,
        })),
        passSuper,
      );
    }
    showLegend();
    showChips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };
  const legend = element("#legend");
  function showLegend() {
    if (state.mode !== "clusters") {
      legend.innerHTML = `<button type="button" class="lg" aria-pressed="true"><i style="background:${SUPER_COLOR}"></i>${tr("Superhoper", "Superclusters")}<span>${fmt.format(NS)}</span></button>`;
      return;
    }
    legend.innerHTML = CATALOGUES.map(
      (g, k) =>
        `<button type="button" class="lg" data-type="${k}" aria-pressed="${filters.catalogue === null || filters.catalogue === k}"><i style="background:${g.color}"></i>${escapeHtml(g.name)}<span>${fmt.format(meta.perCatalogue[k])}</span></button>`,
    ).join("");
  }
  legend.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-type]");
    if (!button) return;
    const k = Number(button.dataset.type);
    filters.catalogue = filters.catalogue === k ? null : k;
    apply();
  });
  const chipBox = element("#chips");
  function showChips() {
    const chips: [keyof Filters | "all", string][] = [];
    if (state.mode === "clusters") {
      if (filters.massTime)
        chips.push([
          "massTime",
          tr("Utsnitt av masse og avstand", "Selection of mass and distance"),
        ]);
      if (filters.mass)
        chips.push([
          "mass",
          `${tr("Masse", "Mass")} ${fmt3.format(filters.mass[0] * 100)}–${fmt3.format(filters.mass[1] * 100)} ${TRILLION_SUNS}`,
        ]);
      if (filters.time)
        chips.push([
          "time",
          `${tr("Lyset brukte", "Light took")} ${span(filters.time)} ${tr("mrd. år", "billion years")}`,
        ]);
      if (filters.catalogue !== null) chips.push(["catalogue", CATALOGUES[filters.catalogue].name]);
    } else {
      if (filters.richness)
        chips.push([
          "richness",
          `${fmt.format(filters.richness[0])}–${fmt.format(filters.richness[1])} ${CLUSTERS_WORD}`,
        ]);
      if (filters.sizeTime)
        chips.push([
          "sizeTime",
          tr("Utsnitt av størrelse og avstand", "Selection of size and distance"),
        ]);
    }
    chipBox.innerHTML =
      chips
        .map(
          ([k, t]) =>
            `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${escapeHtml(t)} <span aria-hidden="true">×</span></button>`,
        )
        .join("") +
      (chips.length > 1
        ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>`
        : "");
  }
  function clearFilters(keys: readonly (keyof Filters)[]) {
    for (const key of keys) {
      filters[key] = null;
      const brush = ClusterCharts.BRUSH[key];
      if (brush) charts?.clearBrush(brush);
    }
  }
  chipBox.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-clear]");
    if (!button) return;
    const key = button.dataset.clear as keyof Filters | "all";
    clearFilters(key === "all" ? FILTERS[state.mode] : [key]);
    apply();
  });

  // ---------- modes ----------
  function setMode(mode: Mode, fly = true) {
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    h.delete("modus");
    if (mode === "clusters") h.delete("mode");
    else h.set("mode", mode);
    writeHash(h);
    elements("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    scene.setGalaxyDim("clusters", mode === "clusters" ? 0.9 : 0.35);
    scene.setLinesAlpha("super", mode === "superclusters" ? 1 : 0);
    if (mode === "clusters") {
      markerSizes.fill(0, 1);
      scene.setMarkerSizes(markerSizes);
    }
    if (fly && !state.selection) scene.flyTo([0, 0, 0], VIEW_DISTANCE[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    showOverview();
  }
  element("#mode").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-mode]");
    const mode = button?.dataset.mode as Mode | undefined;
    if (mode && mode !== state.mode) {
      if (state.selection) select(null);
      setMode(mode);
    }
  });

  // ---------- names and labels ----------
  const clusterName = (i: number) => (EN && C.nameEn[i] ? C.nameEn[i] : C.name[i]);
  const superName = (j: number) => (EN && supers[j].nameEn ? supers[j].nameEn : supers[j].name);
  const nameOf = (sel: Pick) =>
    sel.kind === "super"
      ? superName(sel.k) || `${SUPERCLUSTER} MSCC ${supers[sel.k].number}`
      : clusterName(sel.k) || C.id[sel.k];
  function positionOf(sel: Pick, out: Vector = [0, 0, 0]): Vector {
    if (sel.kind === "super") {
      const c = supers[sel.k].centre;
      out[0] = c[0];
      out[1] = c[1];
      out[2] = c[2];
    } else {
      out[0] = C.x[sel.k];
      out[1] = C.y[sel.k];
      out[2] = C.z[sel.k];
    }
    return out;
  }
  const labeller = new Labeller(scene);
  const famous: number[] = [];
  const comaK = C.nameEn.indexOf("Coma Cluster");
  const perseusK = C.nameEn.indexOf("Perseus Cluster");
  const szFound = found(C.catalogue, C.redshift);
  let szS = 0;
  let heatSigma = 1008;
  let xrayMix = 0;
  let clusterZoom = 0;
  let historyK = 0;
  let dresslerS = 0;
  let erassS = 60;
  let erass: ErassFile | null = null;
  let erassAsked = false;
  function drawErass() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.er-map");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (!erass) {
      if (!erassAsked) {
        erassAsked = true;
        void getJson<ErassFile>("cosmos/erass1").then((f) => {
          erass = f;
          drawErass();
        });
      }
      return;
    }
    paintErass(ctx, erass, erassZ(erassS), canvas.width, canvas.height);
    const out = panel.querySelector("[data-erass-out]");
    if (out) out.innerHTML = erassOut(erass, erassZ(erassS));
  }
  let largestK = GIANTS.length - 1;
  let mealMassS = 67;
  let mealRadiusS = 34;
  let meal: Meal = createMeal(cannibalRadius(mealRadiusS), cannibalMass(mealMassS));
  let mealPlaying = false;
  let mealLast = 0;
  let mealBehind = 0;
  /** How long a run lasts in the model, Gyr: until eaten, at most 20. */
  const mealSpan = () => Math.min(20, sinkTime(meal.r0, meal.mass) * 1.08);
  function mealTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.cn-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      mealPlaying = false;
      return;
    }
    const now = performance.now();
    if (mealPlaying) {
      mealBehind = Math.min(mealBehind + now - mealLast, 160);
      // About six seconds a run: 300 steps of 20 ms.
      for (; mealBehind >= 20; mealBehind -= 20) stepMeal(meal, mealSpan() / 300);
      if (meal.t >= mealSpan()) mealPlaying = false;
    }
    mealLast = now;
    paintMeal(ctx, meal, canvas.width);
    const play = panel.querySelector('[data-act="cannibal-play"]');
    if (play) play.textContent = mealPlaying ? "❚❚" : tr("▶ Slipp galaksen", "▶ Let the galaxy go");
    if (mealPlaying) requestAnimationFrame(mealTick);
  }
  let flow: Flow | null = null;
  let flowOnlyOurs = false;
  function drawFlow() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.lk-flow");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    flow ??= flowOf(lumpsOf(C));
    paintFlow(ctx, flow, canvas.width, flowOnlyOurs);
  }
  function setHistory(k: number) {
    historyK = Math.max(0, Math.min(FINDINGS.length - 1, k));
    const out = panel.querySelector("[data-cluster-history-out]");
    if (out) out.innerHTML = historyOut(historyK);
  }
  let dipoleK = 1;
  function drawDipole() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.dipole-map");
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) paintDipole(ctx, dipoleK, canvas.width, canvas.height);
  }
  const attractorSpots = spotsOf(galaxyFile);
  let attractorOptical = true;
  const cfaPoints = fanOf(galaxyFile);
  let cfaDec = CFA_DEC;
  let boundMass = LUMPS[3][2];
  let boundRadius = LUMPS[3][3];
  for (let i = 0; i < n; i++) if (C.nameEn[i]) famous.push(i);
  const heavy: number[] = [];
  for (let i = 0; i < n; i++) if (!C.nameEn[i] && C.mass[i] !== null && C.name[i]) heavy.push(i);
  heavy.sort((a, b) => (C.mass[b] ?? 0) - (C.mass[a] ?? 0));
  type PickLabel = Label & { selection: Pick };
  const clusterLabels: PickLabel[] = [...famous, ...heavy.slice(0, 60)].map((i) => ({
    selection: { kind: "cluster", k: i },
    el: labeller.make(clusterName(i), famous.includes(i) ? "sun" : "planet"),
  }));
  const superOrder = supers
    .map((_, j) => j)
    .sort(
      (a, b) =>
        Number(Boolean(supers[b].name)) - Number(Boolean(supers[a].name)) ||
        supers[b].count - supers[a].count,
    );
  const superLabels: PickLabel[] = superOrder.slice(0, 40).map((j) => ({
    selection: { kind: "super", k: j },
    el: labeller.make(
      superName(j) || `MSCC ${supers[j].number}`,
      supers[j].name ? "sun" : "planet",
    ),
  }));
  const ringLabels = RINGS_MLY.map((v) => ({
    point: [0, -v / MLY_PER_MPC, 0] as Vector,
    el: labeller.make(
      v < 1000
        ? `${fmt.format(v)} ${tr("millioner lysår", "million light years")}`
        : `${fmt.format(v / 1000)} ${tr("milliarder lysår", "billion light years")}`,
      "dwarf",
    ),
  }));
  const home: Label = { el: labeller.make(tr("Melkeveien", "Milky Way"), "sun") };
  const laniakea: Label = {
    el: labeller.make(tr("Laniakea, vår superhop", "Laniakea, our supercluster"), "dwarf"),
  };
  const selectedLabel: Label = { el: labeller.make("", "planet") };
  const viewDistance = () => scene.camera.position.distanceTo(scene.controls.target);
  function drawLabels() {
    labeller.begin([
      ...clusterLabels,
      ...superLabels,
      ...ringLabels,
      home,
      laniakea,
      selectedLabel,
    ]);
    const view = viewDistance();
    if (state.selection) {
      selectedLabel.el.textContent = nameOf(state.selection);
      labeller.put(selectedLabel, positionOf(state.selection), true);
    }
    labeller.put(home, [0, 0, 0], true);
    // The Great Attractor, roughly the middle of Laniakea, towards the Norma cluster.
    if (view < 1500) labeller.put(laniakea, [43, -57, 11]);
    let count = 0;
    for (const label of state.mode === "clusters" ? clusterLabels : superLabels) {
      if (count > 30) break;
      const { kind, k } = label.selection;
      if (sameSelection(label.selection, state.selection)) continue;
      if (kind === "cluster" ? !visible[k] : !visibleSupers[k]) continue;
      if (labeller.put(label, positionOf(label.selection))) count++;
    }
    for (const r of ringLabels)
      if (-r.point[1] > view * 0.04 && -r.point[1] < view * 1.6) labeller.put(r, r.point);
  }

  // ---------- locking a target ----------
  const panel = element("#side");
  const keyOf = (sel: Pick) =>
    sel.kind === "super"
      ? `super:${supers[sel.k].nameEn || supers[sel.k].number}`
      : C.nameEn[sel.k] || C.name[sel.k] || C.id[sel.k];
  function fromKey(key: string | null): Pick | null {
    if (!key) return null;
    const lower = key.toLowerCase();
    if (lower.startsWith("super:")) {
      const v = lower.slice(6);
      const j = supers.findIndex(
        (s) => s.name.toLowerCase() === v || s.nameEn.toLowerCase() === v || String(s.number) === v,
      );
      return j >= 0 ? { kind: "super", k: j } : null;
    }
    for (let i = 0; i < n; i++) {
      if (
        C.name[i].toLowerCase() === lower ||
        C.nameEn[i].toLowerCase() === lower ||
        C.id[i].toLowerCase() === lower
      )
        return { kind: "cluster", k: i };
    }
    return null;
  }
  const reticle = element("#reticle");
  function select(sel: Pick | null, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.selection = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    h.delete("velg");
    if (sel) h.set("select", keyOf(sel));
    else h.delete("select");
    writeHash(h);
    reticle.hidden = !sel;
    const own = sel?.kind === "cluster";
    markerSizes[0] = own ? 7 : 0;
    if (own) markerColors.set(lin(CATALOGUES[C.catalogue[sel.k]].color), 0);
    scene.setMarkerColors(markerColors);
    scene.setMarkerSizes(markerSizes);
    scene.setMarker(0, own ? positionOf(sel) : null);
    if (!sel) {
      showOverview();
      return;
    }
    showDossier(sel);
    if (fly) {
      const distance =
        sel.kind === "super"
          ? Math.max(60, (supers[sel.k].length || 40) * 2.2)
          : Math.max(14, distances[sel.k] * 0.03);
      scene.flyTo(positionOf(sel), distance);
      toggleFollow(true);
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection);
    elements('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = followLabel(state.following);
    });
    scene.setPivot(state.following ? { minDistance: 1e-3, follow: true } : { minDistance: 1e-3 });
  }
  // «Vei hopen som Zwicky»: the nearby clusters with enough bright galaxies, weighed on first look.
  const weighed = new Map<number, Weighing | null>();
  function weighing(i: number): Weighing | null {
    if (!weighed.has(i)) {
      const w =
        C.redshift[i] < 0.04 ? weigh(galaxyFile, [C.x[i], C.y[i], C.z[i]], C.redshift[i]) : null;
      weighed.set(i, w && w.members.length >= 25 && w.stars > 0 ? w : null);
    }
    return weighed.get(i) ?? null;
  }
  let zwicky: Weighing | null = null;
  let fingers: Slice | null = null;
  let fingersRound = false;
  let zwickyTimer = 0;
  function setZwicky(mass: number, slider: boolean) {
    if (!zwicky) return;
    const out = panel.querySelector("[data-zwicky-out]");
    if (out) out.innerHTML = zwickyOut(zwicky, mass);
    const input = panel.querySelector<HTMLInputElement>("input[data-zwicky]");
    if (slider && input) input.value = String(zwickySlider(zwicky, mass));
    const away = fliers(zwicky, mass);
    panel.querySelectorAll(".zw-dot").forEach((dot, k) => dot.classList.toggle("away", away[k]));
  }
  // «Gravitasjonslinse»: the blue galaxy the visitor drags, the backdrop, and the mass slider.
  const lensSources: Source[] = [
    { x: 0.35, y: 0.2, size: 0.14, flat: 0.6, angle: 0.5, rgb: [120, 180, 255] },
    ...backdrop(),
  ];
  let lensPct = 100;
  function drawLens() {
    const canvas = panel.querySelector<HTMLCanvasElement>("#lens");
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const side = canvas.width;
    const image = g.createImageData(side, side);
    paintLens(image.data, side, lensScale(lensPct), lensSources);
    g.putImageData(image, 0, 0);
    // Where the blue galaxy really is.
    const s = lensSources[0];
    g.setLineDash([3, 3]);
    g.strokeStyle = "rgba(186,230,253,0.7)";
    g.beginPath();
    g.arc((0.5 + s.x / (2 * VIEW)) * side, (0.5 - s.y / (2 * VIEW)) * side, 9, 0, 2 * Math.PI);
    g.stroke();
  }
  function lensDrag(canvas: HTMLCanvasElement) {
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      lensSources[0].x = ((e.clientX - r.left) / r.width - 0.5) * 2 * VIEW;
      lensSources[0].y = (0.5 - (e.clientY - r.top) / r.height) * 2 * VIEW;
      drawLens();
    };
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      move(e);
      canvas.addEventListener("pointermove", move);
    });
    canvas.addEventListener("pointerup", () => canvas.removeEventListener("pointermove", move));
  }
  // «Perseus synger»: the note, raised an octave at a time.
  let perseusOct = 57;
  let hum: Hum | null = null;
  function stopHum() {
    hum?.stop();
    hum = null;
  }
  function paintPerseus() {
    const out = panel.querySelector("[data-perseus-out]");
    if (out) out.innerHTML = perseusOut(perseusOct);
    panel.querySelector("[data-perseus-dot]")?.setAttribute("cx", rulerX(perseusOct).toFixed(1));
    panel.querySelector("svg.ps-waves")?.classList.toggle("playing", hum !== null);
    const play = panel.querySelector('[data-act="perseus-play"]');
    if (play) {
      play.textContent = hum ? tr("Stopp", "Stop") : tr("▶ Spill tonen", "▶ Play the note");
      play.setAttribute("aria-pressed", String(hum !== null));
    }
  }
  function showDossier(sel: Pick) {
    stopHum();
    zwicky = null;
    clearTimeout(zwickyTimer);
    panel.hidden = false;
    const stillWanted = () => sameSelection(state.selection, sel);
    if (sel.kind === "super") {
      const s = supers[sel.k];
      const members = s.members
        .map((a) => byAbell.get(a.slice(0, 5)))
        .filter((i): i is number => i !== undefined);
      const named = members.filter((i) => C.name[i]).slice(0, 14);
      const length = `${fmt.format(Math.round(s.size))} ${tr("millioner lysår", "million light years")}`;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${SUPERCLUSTER}</div><h2>${escapeHtml(nameOf(sel))}</h2>
        ${s.name ? `<div class="sub mono">MSCC ${s.number}</div>` : ""}
        ${cells([
          [tr("Avstand", "Distance"), mpcText(s.distance)],
          [tr("Hoper", "Clusters"), fmt.format(s.count)],
          [tr("Lengde", "Length"), length],
        ])}${buttons(state.following)}
        <p class="muted">${escapeHtml(lightNote(s.lookback, "it"))}</p>
        ${facts([
          [tr("Rødforskyvning", "Redshift"), `z = ${decimalComma(s.redshift.toFixed(3))}`],
          [
            tr("Lengde", "Length"),
            tr(
              `${fmt.format(Math.round(s.size))} millioner lysår mellom de to hopene som er lengst fra hverandre`,
              `${fmt.format(Math.round(s.size))} million light years between the two clusters furthest apart`,
            ),
          ],
          [
            tr("Kilde", "Source"),
            tr(
              "Main SuperCluster Catalogue (Chow-Martínez mfl. 2014)",
              "Main SuperCluster Catalogue (Chow-Martínez et al. 2014)",
            ),
          ],
        ])}
        ${named.length ? `<div class="kicker" style="margin-top:12px">${tr("Hoper i den", "Clusters in it")}</div><ul class="list">${named.map((i) => pickButton(`cluster:${i}`, clusterName(i), C.mass[i] !== null ? massText(C.mass[i] as number) : "Abell")).join("")}</ul>` : ""}
        <div id="wiki" class="wiki"></div>`;
      const none = s.name
        ? tr("Fant ingen artikkel.", "No article found.")
        : tr(
            "Denne superhopen har ikke noe eget navn, bare et nummer i katalogen.",
            "This supercluster has no name of its own, only a catalogue number.",
          );
      void story(s.nameEn ? bothWikis(s.nameEn) : [], none, stillWanted);
      return;
    }
    const i = sel.k;
    const m = C.mass[i];
    zwicky = weighing(i);
    fingers = zwicky ? slice(galaxyFile, [C.x[i], C.y[i], C.z[i]], zwicky.sigma) : null;
    // Strong lenses: heavy clusters far enough away for the bending to show.
    const lensTheta =
      m !== null && C.redshift[i] >= 0.1 ? einsteinRadius(m * 1e14, C.redshift[i]) : 0;
    const sj = C.abell[i] ? superOf.get(C.abell[i]) : undefined;
    const superButton =
      sj !== undefined
        ? `<button type="button" class="btn" data-act="super">${tr("Superhopen", "The supercluster")}</button>`
        : "";
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${escapeHtml(CATALOGUES[C.catalogue[i]].one)}</div><h2>${escapeHtml(nameOf(sel))}</h2>
      ${C.name[i] ? `<div class="sub mono">${escapeHtml(C.id[i])}</div>` : ""}
      ${cells([
        [tr("Avstand", "Distance"), mpcText(distances[i])],
        [tr("Lyset bruker", "Light takes"), gyrText(lookbacks[i])],
        [
          tr("Solmasser", "Solar masses"),
          m !== null ? `${fmt3.format(m * 100)} ${tr("bill.", "trillion")}` : "–",
        ],
      ])}${buttons(state.following, superButton)}
      <p class="muted">${escapeHtml(lightNote(lookbacks[i], "it"))}</p>
      ${facts([
        m !== null
          ? [
              tr("Masse", "Mass"),
              `${massText(m)} <span class="muted">(${fmt.format(Math.round((m * 1e14) / 1.2e12))} ${tr("ganger Melkeveien med mørk materie", "times the Milky Way with its dark matter")})</span>`,
              true,
            ]
          : null,
        [tr("Rødforskyvning", "Redshift"), `z = ${decimalComma(C.redshift[i].toFixed(4))}`],
        [tr("Hvordan", "How"), HOW_MEASURED[C.catalogue[i]]],
        sj !== undefined ? [SUPERCLUSTER, superName(sj) || `MSCC ${supers[sj].number}`] : null,
        [tr("Kilde", "Source"), SOURCES[C.catalogue[i]]],
      ])}
      ${
        m !== null
          ? skySizeHtml(
              widthOnSky(r500Of(m, C.redshift[i]), distances[i], C.redshift[i]),
              equatorialOf(C.x[i], C.y[i], C.z[i])[1],
            )
          : ""
      }
      ${zwicky ? zwickyHtml(zwicky, zwicky.stars) : ""}
      ${fingers ? fingersHtml(fingers, fingersRound) : ""}
      ${lensTheta ? lensHtml(lensTheta, lensPct) : ""}
      <div id="wiki" class="wiki"></div>`;
    const lensCanvas = panel.querySelector<HTMLCanvasElement>("#lens");
    if (lensCanvas) {
      lensDrag(lensCanvas);
      drawLens();
    }
    // Let the galaxies sit a moment before the stars alone let them go.
    clearTimeout(zwickyTimer);
    if (zwicky) {
      const w = zwicky;
      zwickyTimer = window.setTimeout(() => zwicky === w && setZwicky(w.stars, false), 900);
    }
    const abell = C.abell[i];
    const tries = C.nameEn[i]
      ? bothWikis(C.nameEn[i])
      : abell
        ? englishWiki(`Abell ${Number(abell.slice(1))}`)
        : [];
    void story(
      tries,
      tr("Ingen artikkel om denne hopen.", "No article about this cluster."),
      stillWanted,
    );
  }
  let bulletS = 1000;
  // ---------- build the cosmic web ----------
  let web = createWeb(true);
  let webPlaying = false;
  let webFrame = 0;
  let webLast = 0;
  let webBehind = 0;
  function webTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.web-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      webPlaying = false;
      return;
    }
    // About eight seconds for the whole run, whatever the frame rate: a step per 20 ms.
    const now = performance.now();
    if (webPlaying) {
      webBehind = Math.min(webBehind + now - webLast, 160);
      for (; webBehind >= 20 && !done(web); webBehind -= 20) stepWeb(web, 1 / 400);
      if (done(web)) webPlaying = false;
    }
    webLast = now;
    paintWeb(ctx, web, canvas.width);
    webFrame++;
    const out = panel.querySelector("[data-web-out]");
    if (out && (!webPlaying || webFrame % 12 === 0)) out.innerHTML = webOut(web);
    const play = panel.querySelector('[data-act="web-play"]');
    if (play) play.textContent = webPlaying ? "❚❚" : "▶";
    if (webPlaying) requestAnimationFrame(webTick);
  }
  function setBound(mass: number, r: number, sliders: boolean) {
    boundMass = mass;
    boundRadius = r;
    const out = panel.querySelector("[data-bound-out]");
    if (out) out.innerHTML = boundOut(mass, r);
    if (sliders) {
      const m = panel.querySelector<HTMLInputElement>('input[data-bound="mass"]');
      const rr = panel.querySelector<HTMLInputElement>('input[data-bound="radius"]');
      if (m) m.value = String(massSlider(mass));
      if (rr) rr.value = String(radiusSlider(r));
    }
    panel.querySelectorAll<HTMLElement>('[data-act="bound"]').forEach((b) => {
      const lump = LUMPS[Number(b.dataset.k)];
      b.setAttribute("aria-pressed", String(lump[2] === mass && lump[3] === r));
    });
  }
  function setXray(mix: number) {
    xrayMix = mix;
    const img = panel.querySelector<HTMLElement>("img.xr-xray");
    if (img) img.style.opacity = String(mix / 100);
    const input = panel.querySelector<HTMLInputElement>("input[data-xray]");
    if (input) input.value = String(mix);
    panel.querySelectorAll<HTMLElement>('[data-act="xray"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.mix) === mix));
    });
  }
  function setCfa(dec: number) {
    cfaDec = dec;
    const out = panel.querySelector("[data-cfa-out]");
    if (out) out.innerHTML = cfaOut(cfaPoints, cfaDec);
    const input = panel.querySelector<HTMLInputElement>("input[data-cfa]");
    if (input) input.value = String(cfaDec);
  }
  function setHeat() {
    const out = panel.querySelector("[data-heat-out]");
    if (out) out.innerHTML = heatOut(heatSigma);
    const input = panel.querySelector<HTMLInputElement>("input[data-heat]");
    if (input) input.value = String(heatSigma);
    panel.querySelectorAll<HTMLElement>('[data-act="heat"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.sigma) === heatSigma));
    });
  }
  // ---------- jellyfish ----------
  let jelly = createJelly();
  let jellyPlaying = false;
  let jellyLast = 0;
  let jellyBehind = 0;
  let jellyFrame = 0;
  function jellyTick() {
    const canvas = panel.querySelector<HTMLCanvasElement>("canvas.jelly-sim");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      jellyPlaying = false;
      return;
    }
    const now = performance.now();
    if (jellyPlaying) {
      jellyBehind = Math.min(jellyBehind + now - jellyLast, 160);
      for (; jellyBehind >= 20; jellyBehind -= 20) stepJelly(jelly, true);
      if (jelly.at <= -EDGE) jellyPlaying = false;
    }
    jellyLast = now;
    paintJelly(ctx, jelly, canvas.width, canvas.height);
    const out = panel.querySelector("[data-jelly-out]");
    if (out && (!jellyPlaying || jellyFrame++ % 10 === 0)) out.innerHTML = jellyOut(jelly);
    const play = panel.querySelector('[data-act="jelly-play"]');
    if (play)
      play.textContent = jellyPlaying
        ? "❚❚"
        : tr("▶ Fall gjennom hopen", "▶ Fall through the cluster");
    if (jellyPlaying) requestAnimationFrame(jellyTick);
  }
  function setWeb(dark: boolean) {
    web = createWeb(dark);
    panel
      .querySelectorAll<HTMLElement>('[data-act="web-dark"], [data-act="web-plain"]')
      .forEach((b) => {
        b.setAttribute("aria-pressed", String((b.dataset.act === "web-dark") === dark));
      });
    if (!webPlaying) {
      webPlaying = true;
      requestAnimationFrame(webTick);
    }
  }

  function showOverview() {
    if (state.selection) return;
    stopHum();
    panel.hidden = false;
    if (state.mode === "clusters") {
      const list = [...famous].sort((a, b) => distances[a] - distances[b]);
      const furthest = (distances.reduce((a, b) => Math.max(a, b), 0) * MLY_PER_MPC) / 1000;
      panel.innerHTML = `<div class="kicker">${tr("Galaksehopene", "The galaxy clusters")}</div><h2>${fmt.format(n)} ${tr("hoper ut til", "clusters out to")} ${fmt1.format(furthest)} ${tr("milliarder lysår", "billion light years")}</h2>
        <p class="muted">${tr("En galaksehop er hundrevis eller tusenvis av galakser som holdes sammen av tyngdekraften, i en sky av glovarm gass. Det meste av massen er mørk materie. Størrelsen på prikkene følger massen.", "A galaxy cluster is hundreds or thousands of galaxies held together by gravity, in a cloud of searing hot gas. Most of the mass is dark matter. The size of the dots follows the mass.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("Kjente hoper", "Well-known clusters")}</div>
        <ul class="list">${list.map((i) => pickButton(`cluster:${i}`, clusterName(i), mpcText(distances[i]))).join("")}</ul>
        ${
          comaK >= 0
            ? `<div class="kicker spaced">${tr("Vei en hop som Zwicky", "Weigh a cluster like Zwicky")}</div>
        <p class="muted">${tr("Galaksene i en hop farer rundt så fort at stjernene alene ikke kan holde på dem. Slik ble mørk materie oppdaget, i Comahopen i 1933. Prøv selv: lås Comahopen og dra i massen.", "The galaxies in a cluster rush about so fast that the stars alone cannot hold on to them. That is how dark matter was discovered, in the Coma Cluster in 1933. Try it yourself: lock the Coma Cluster and drag the mass.")}</p>
        <ul class="list">${pickButton(`cluster:${comaK}`, clusterName(comaK), tr("vei den", "weigh it"))}</ul>`
            : ""
        }
        ${perseusHtml(
          perseusOct,
          false,
          perseusK >= 0
            ? `<button type="button" class="btn ghost" data-pick="cluster:${perseusK}">${tr("Lås Perseushopen", "Lock the Perseus Cluster")}</button>`
            : "",
        )}
        ${bulletHtml(bulletS)}
        ${szHtml(szS, szFound)}
        ${jellyHtml(jelly, jellyPlaying)}
        ${heatHtml(heatSigma)}
        ${xrayHtml(xrayMix)}
        ${clusterRecipeHtml(clusterZoom)}
        ${clusterHistoryHtml(historyK)}
        ${cannibalHtml(mealMassS, mealRadiusS, false)}
        ${dresslerHtml(dresslerS)}
        ${erassHtml(erassS, erass)}`;
      drawErass();
      mealPlaying = false;
      requestAnimationFrame(mealTick);
      jellyPlaying = false;
      requestAnimationFrame(jellyTick);
    } else {
      const list = supers
        .map((_, j) => j)
        .filter((j) => supers[j].name)
        .sort((a, b) => supers[a].distance - supers[b].distance);
      panel.innerHTML = `<div class="kicker">${tr("Superhopene", "The superclusters")}</div><h2>${fmt.format(NS)} ${tr("superhoper ut til 2 milliarder lysår", "superclusters out to 2 billion light years")}</h2>
        <p class="muted">${tr("Hopene samler seg i superhoper, de største strukturene i universet. De er ikke bundet sammen: universet utvider seg raskere enn tyngdekraften rekker å trekke dem sammen. Linjene går fra hver hop inn til midten av superhopen sin.", "Clusters gather in superclusters, the largest structures in the universe. They are not bound: the universe expands faster than gravity can pull them together. The lines run from each cluster in to the middle of its supercluster.")}</p>
        <p class="muted">${tr("Vi bor i <b>Laniakea</b>, en superhop på 520 millioner lysår med 100 000 galakser. Grensen er funnet fra hvordan galaksene beveger seg, og den er ikke i katalogen her.", "We live in <b>Laniakea</b>, a supercluster 520 million light years across with 100,000 galaxies. Its border is found from how the galaxies move, and it is not in the catalogue here.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("Navngitte superhoper", "Named superclusters")}</div>
        <ul class="list">${list.map((j) => pickButton(`super:${j}`, superName(j), `${fmt.format(supers[j].count)} ${CLUSTERS_WORD} · ${mpcText(supers[j].distance)}`)).join("")}</ul>
        ${webHtml(web.dark, webPlaying)}
        ${voidHtml()}
        ${addressHtml()}
        <div data-attractor>${attractorHtml(attractorSpots, attractorOptical)}</div>
        ${cfaHtml(cfaPoints, cfaDec)}
        ${boundHtml(boundMass, boundRadius)}
        ${dipoleHtml(dipoleK)}
        ${laniakeaHtml(flowOnlyOurs)}
        ${largestHtml(largestK)}`;
      drawDipole();
      drawFlow();
      webPlaying = false;
      requestAnimationFrame(webTick);
    }
  }
  panel.addEventListener("click", (e) => {
    const target = e.target as Element;
    const pick = target.closest<HTMLElement>("[data-pick]");
    if (pick) {
      const [kind, k] = (pick.dataset.pick ?? "").split(":");
      goTo({ kind: kind as Kind, k: Number(k) });
    }
    const action = target.closest<HTMLElement>("[data-act]")?.dataset.act;
    if (action === "address") {
      const button = target.closest<HTMLElement>("[data-act]");
      const zoom = Number(button?.dataset.zoom);
      if (zoom) warpTo(zoom, LEVEL);
      const key = button?.dataset.select;
      const sel = key ? fromKey(key) : null;
      if (sel) goTo(sel);
    }
    if (action === "web-play") {
      if (done(web)) setWeb(web.dark);
      else {
        webPlaying = !webPlaying;
        if (webPlaying) requestAnimationFrame(webTick);
      }
    }
    if (action === "web-dark" || action === "web-plain") setWeb(action === "web-dark");
    if (action === "zwicky") {
      const m = Number(target.closest<HTMLElement>("[data-m]")?.dataset.m);
      if (m) setZwicky(m, true);
    }
    if (action === "attractor") {
      attractorOptical = target.closest<HTMLElement>("[data-optical]")?.dataset.optical === "1";
      const box = panel.querySelector("[data-attractor]");
      if (box) box.innerHTML = attractorHtml(attractorSpots, attractorOptical);
      // Start from the old look, so the galaxies fade in or out.
      const sky = panel.querySelector("svg.ga-sky");
      sky?.classList.toggle("optical", !attractorOptical);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => sky?.classList.toggle("optical", attractorOptical)),
      );
    }
    if (action === "cfa") setCfa(CFA_DEC);
    if (action === "largest") {
      largestK = Number(target.closest<HTMLElement>("[data-k]")?.dataset.k);
      const out = panel.querySelector("[data-largest-out]");
      if (out) out.innerHTML = largestOut(largestK);
    }
    if (action === "cannibal-play") {
      if (meal.t >= mealSpan()) meal = createMeal(meal.r0, meal.mass);
      mealPlaying = !mealPlaying;
      mealLast = performance.now();
      requestAnimationFrame(mealTick);
    }
    if (action === "laniakea") {
      flowOnlyOurs = target.closest<HTMLElement>("[data-only]")?.dataset.only === "1";
      drawFlow();
      panel.querySelectorAll<HTMLElement>('[data-act="laniakea"]').forEach((b) => {
        b.setAttribute("aria-pressed", String((b.dataset.only === "1") === flowOnlyOurs));
      });
    }
    if (action === "cluster-history")
      setHistory(Number(target.closest<HTMLElement>("[data-k]")?.dataset.k));
    if (action === "cluster-history-step")
      setHistory(historyK + Number(target.closest<HTMLElement>("[data-step]")?.dataset.step));
    if (action === "dipole") {
      dipoleK = Number(target.closest<HTMLElement>("[data-k]")?.dataset.k);
      drawDipole();
      const out = panel.querySelector("[data-dipole-out]");
      if (out) out.innerHTML = dipoleOut(dipoleK);
      panel.querySelectorAll<HTMLElement>('[data-act="dipole"]').forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.k) === dipoleK));
      });
    }
    if (action === "cluster-zoom") {
      const step = Number(target.closest<HTMLElement>("[data-step]")?.dataset.step);
      clusterZoom = Math.max(0, Math.min(CLUSTER_DEEPEST, clusterZoom + step));
      const out = panel.querySelector("[data-cluster-recipe-out]");
      if (out) out.innerHTML = clusterRecipeOut(clusterZoom);
    }
    if (action === "xray") setXray(Number(target.closest<HTMLElement>("[data-mix]")?.dataset.mix));
    if (action === "bound") {
      const lump = LUMPS[Number(target.closest<HTMLElement>("[data-k]")?.dataset.k)];
      if (lump) setBound(lump[2], lump[3], true);
    }
    if (action === "heat") {
      heatSigma = Number(target.closest<HTMLElement>("[data-sigma]")?.dataset.sigma);
      setHeat();
    }
    if (action === "jelly-play") {
      if (jelly.at <= -EDGE) jelly = createJelly(1.5, jelly.speed);
      jellyPlaying = !jellyPlaying;
      jellyLast = performance.now();
      requestAnimationFrame(jellyTick);
    }
    if (action === "jelly-reset") {
      jelly = createJelly(1.5, jelly.speed);
      jellyPlaying = false;
      requestAnimationFrame(jellyTick);
    }
    if (action === "perseus-play") {
      if (hum) stopHum();
      else hum = new Hum(hzAt(perseusOct));
      paintPerseus();
    }
    if (action === "fingers") {
      fingersRound = target.closest<HTMLElement>("[data-round]")?.dataset.round === "1";
      panel.querySelector("svg.fingers")?.classList.toggle("round", fingersRound);
      panel.querySelectorAll<HTMLElement>('[data-act="fingers"]').forEach((b) => {
        b.setAttribute("aria-pressed", String((b.dataset.round === "1") === fingersRound));
      });
    }
    if (action === "follow") toggleFollow();
    else if (action === "release") select(null);
    else if (action === "super" && state.selection) {
      const j = superOf.get(C.abell[state.selection.k]);
      if (j !== undefined) goTo({ kind: "super", k: j });
    }
  });
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.matches("input[data-bullet]")) {
      bulletS = Number(input.value);
      const out = panel.querySelector("[data-bullet-out]");
      if (out) out.innerHTML = `${bulletSvg(bulletS)}<p>${bulletOut(bulletS)}</p>`;
    }
    if (input.matches("input[data-cfa]")) setCfa(Number(input.value));
    if (input.matches("input[data-erass]")) {
      erassS = Number(input.value);
      drawErass();
    }
    if (input.matches("input[data-dressler]")) {
      dresslerS = Number(input.value);
      const out = panel.querySelector("[data-dressler-out]");
      if (out) out.innerHTML = dresslerOut(dresslerS);
    }
    if (input.matches("input[data-cannibal]")) {
      if (input.dataset.cannibal === "mass") mealMassS = Number(input.value);
      else mealRadiusS = Number(input.value);
      meal = createMeal(cannibalRadius(mealRadiusS), cannibalMass(mealMassS));
      mealPlaying = false;
      const out = panel.querySelector("[data-cannibal-out]");
      if (out) out.innerHTML = cannibalOut(meal.r0, meal.mass);
      requestAnimationFrame(mealTick);
    }
    if (input.matches("input[data-xray]")) setXray(Number(input.value));
    if (input.matches("input[data-bound]")) {
      const s = Number(input.value);
      if (input.dataset.bound === "mass") setBound(massOf(s), boundRadius, false);
      else setBound(boundMass, radiusOf(s), false);
    }
    if (input.matches("input[data-heat]")) {
      heatSigma = Number(input.value);
      setHeat();
    }
    if (input.matches("input[data-jelly]")) {
      jelly.speed = Number(input.value);
      const label = panel.querySelector("[data-jelly-speed]");
      if (label) label.textContent = `${fmt.format(jelly.speed)} km/s`;
      if (!jellyPlaying) requestAnimationFrame(jellyTick);
    }
    if (input.matches("input[data-sz]")) {
      szS = Number(input.value);
      const out = panel.querySelector("[data-sz-out]");
      if (out) out.innerHTML = szOut(zOf(szS));
    }
    if (input.matches("input[data-perseus]")) {
      perseusOct = Number(input.value);
      hum?.set(hzAt(perseusOct));
      paintPerseus();
    }
    if (input.matches("input[data-lens]")) {
      lensPct = Number(input.value);
      const label = panel.querySelector("[data-lens-pct]");
      if (label) label.textContent = `${lensPct} %`;
      drawLens();
    }
    if (zwicky && input.matches("input[data-zwicky]"))
      setZwicky(zwickyMass(zwicky, Number(input.value)), false);
  });
  function goTo(sel: Pick) {
    const mode: Mode = sel.kind === "super" ? "superclusters" : "clusters";
    if (mode !== state.mode) {
      state.selection = null;
      setMode(mode, false);
    }
    clearFilters(FILTERS[mode]);
    apply();
    select(sel, true);
  }

  // ---------- pointer, search, keys ----------
  const hover = setupPointer<Pick>({
    state,
    select,
    pick(x, y, radius) {
      if (state.mode === "superclusters") {
        const s = scene.nearest(
          x,
          y,
          NS,
          (j: number, out: Vector) =>
            visibleSupers[j] ? (positionOf({ kind: "super", k: j }, out), true) : false,
          radius + 4,
        );
        return s.k >= 0 ? { kind: "super", k: s.k } : null;
      }
      const s = scene.nearest(
        x,
        y,
        n,
        (i: number, out: Vector) =>
          visible[i] ? (positionOf({ kind: "cluster", k: i }, out), true) : false,
        radius + 2,
      );
      return s.k >= 0 ? { kind: "cluster", k: s.k } : null;
    },
    tipOf: (sel) =>
      sel.kind === "super"
        ? [
            nameOf(sel),
            `${SUPERCLUSTER} · ${fmt.format(supers[sel.k].count)} ${CLUSTERS_WORD} · ${mpcText(supers[sel.k].distance)}`,
          ]
        : [
            nameOf(sel),
            `${C.mass[sel.k] !== null ? `${massText(C.mass[sel.k] as number)} · ` : ""}${mpcText(distances[sel.k])}`,
          ],
  });
  const entries = [
    ...C.x.map((_, i) => ({
      selection: { kind: "cluster", k: i } as Pick,
      text: `${C.name[i]} ${C.id[i]} ${C.nameEn[i]} ${C.abell[i]}`.toLowerCase(),
      label: clusterName(i) || C.id[i],
      sub: `${CATALOGUES[C.catalogue[i]].one} · ${mpcText(distances[i])}`,
    })),
    ...supers.map((s, j) => ({
      selection: { kind: "super", k: j } as Pick,
      text: `superhop supercluster ${s.name} ${s.nameEn} mscc ${s.number}`.toLowerCase(),
      label: superName(j) || `${SUPERCLUSTER} MSCC ${s.number}`,
      sub: `${SUPERCLUSTER} · ${fmt.format(s.count)} ${CLUSTERS_WORD} · ${mpcText(s.distance)}`,
    })),
  ];
  const suggestions = EN
    ? [
        "Coma Cluster",
        "Virgo Cluster",
        "Perseus Cluster",
        "Bullet Cluster",
        "Abell 1689",
        "Shapley Supercluster",
        "Hercules Supercluster",
      ]
    : [
        "Comahopen",
        "Virgohopen",
        "Perseushopen",
        "Kulehopen",
        "Abell 1689",
        "Shapley-superhopen",
        "Herkules-superhopen",
      ];
  const search = setupSearch(entries, suggestions, goTo);
  setupKeys({
    search,
    clock,
    follow: () => {
      if (state.selection) toggleFollow();
    },
    escape: () =>
      state.selection ? select(null) : scene.flyTo([0, 0, 0], VIEW_DISTANCE[state.mode]),
  });
  setupPanels(() => charts);
  setPartGroups({ tabs: groupTabs(), of: clusterGroupOf });
  element("#about-n").textContent = fmt.format(n);
  element("#about-m").textContent = fmt.format(meta.withMass);
  element("#about-s").textContent = fmt.format(NS);

  // ---------- charts ----------
  charts = new ClusterCharts(element("#analysis"), (key, value) => {
    if (key === "catalogue") filters.catalogue = filters.catalogue === value ? null : value;
    else filters[key as keyof Filters] = value;
    applySoon();
  });
  const wantedMode = hash.get("mode") ?? hash.get("modus");
  setMode(
    wantedMode === "superclusters" || wantedMode === "superhoper" ? "superclusters" : "clusters",
    false,
  );
  scene.camera.position.set(0, 400, 800);
  scene.setPivot({ minDistance: 1e-3 });
  const arrived = arrival(LEVEL);
  if (arrived && !STILL) scene.camera.position.setLength(arrived.dir === "out" ? 120 : 11000);
  setupNav(LEVEL);
  edges({
    scene,
    level: LEVEL,
    unit: MPC_METRES,
    out: { to: 7, at: () => viewDistance() >= scene.controls.maxDistance * 0.95 },
    inn: { to: 4, at: () => scene.camera.position.length() <= 40 },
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
    if (u >= U_MAX && clock.speed > 0) clock.setSpeed(0);
    const t = 10 ** u;
    const all = clock.all();
    scene.setAge(all ? 1e9 : t);
    scene.setLightSphere(all ? 0 : comovingAtLookback(t));
    // The galaxies: a faint haze from afar, clear round a cluster up close.
    const view = viewDistance();
    scene.setGalaxyDim(
      "galaxies",
      Math.max(
        state.mode === "clusters" ? 0.1 : 0.16,
        Math.min(0.6, 0.6 - (Math.log10(view) - 1.5) * 0.4),
      ),
    );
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
    if (tick % 6 === 0) {
      clockText.textContent = all
        ? tr("alt lys som har nådd oss", "all the light that has reached us")
        : `${tr("lys som har reist i", "light that has travelled for")} ${gyrText(t)}`;
      yearLabel.textContent = all ? tr("i dag", "today") : (historyAt(t) ?? gyrText(t));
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

  const wanted = fromKey(hashSelection(hash));
  if (!wanted) scene.flyTo([0, 0, 0], VIEW_DISTANCE[state.mode], arrived ? 4200 : 2400);
  warpReady();
  setupTour(LEVEL, {
    home() {
      if (state.selection) select(null);
      if (state.mode !== "clusters") setMode("clusters", false);
      scene.flyTo([0, 0, 0], VIEW_DISTANCE.clusters, 4200);
    },
    coma: () => {
      const coma = fromKey("Coma Cluster");
      if (coma) goTo(coma);
    },
    shapley: () => {
      const shapley = fromKey("super:Shapley Supercluster");
      if (shapley) goTo(shapley);
    },
  });
  if (wanted) goTo(wanted);
  window.__clusters = { scene, state, C, supers, select, setMode, apply };
}

declare global {
  interface Window {
    __clusters?: unknown;
  }
}

main().catch((error: Error) => {
  console.error(error);
  element("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${escapeHtml(error.message)}</p>`;
});

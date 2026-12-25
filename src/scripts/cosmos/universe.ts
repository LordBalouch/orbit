/* ORBIT, level 6: the observable universe. Everything we can see, at the distance it is now:
   the galaxies of level 4, the clusters of level 5, 150 000 quasars out to redshift 7, and the
   microwave background as a shell at 45 billion light years, inside the edge of what light has
   had time to bring us. The clock is the light's journey, back to the Big Bang. */

import { lin } from "../solar-system/scene.ts";
import { arrival, edges, setupNav, warpReady, warpTo } from "../shared/warp.ts";
import { setupTour } from "../shared/tour.ts";
import { EN, cite, tr } from "../shared/language.ts";
import { CosmosScene } from "./scene.ts";
import { universeGroupOf } from "./universe-groups.ts";
import { angularHtml, angularOut } from "./angular.ts";
import { limitOf, nakedEyeHtml, nakedEyeOut, sliderOfLimit } from "./naked-eye.ts";
import { beyondHtml, beyondOut, curvatureOf, sliderOfCurvature } from "./beyond.ts";
import { emptinessHtml } from "./emptiness.ts";
import {
  darkAgeOf,
  darkAgesHtml,
  darkAgesOut,
  paintDarkAges,
  sliderOfDarkAge,
} from "./dark-ages.ts";
import { UNIVERSE_STEPS, universeStoryHtml, universeStoryOut } from "./universe-story.ts";
import { expandHtml, expandOut } from "./expand-here.ts";
import { deepFieldHtml } from "./deep-field.ts";
import { inflationHtml, inflationOut, paintInflation } from "./inflation.ts";
import { sliderOfSlowZ, slowHtml, slowOut, slowZOf } from "./slow-time.ts";
import { lymanHtml, lymanOut, lymanZOf, sliderOfLymanZ } from "./lyman.ts";
import {
  NOW as RECIPE_NOW,
  recipeTimeHtml,
  recipeTimeOf,
  recipeTimeOut,
  sliderOfRecipeTime,
} from "./recipe-time.ts";
import { HORN_SOURCES, hornHtml, hornOut } from "./horn.ts";
import { baoHtml, baoOut } from "./bao.ts";
import { bbnHtml, bbnOut, etaOf, sliderOfEta } from "./bbn.ts";
import { blackbodyHtml, blackbodyOut, kelvinOf, sliderOfKelvin } from "./blackbody.ts";
import { type SupernovaFile, bestOf, supernovaHtml, supernovaOut } from "./supernovae.ts";
import { groupTabs } from "../solar-system/groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { UniverseCharts } from "./charts.ts";
import {
  PLANCK,
  baryonsOf,
  peaksHtml,
  peaksOut,
  totalOf,
  recipeText,
  type Recipe,
} from "./cmb-peaks.ts";
import {
  OURS,
  presetOf,
  universeHtml,
  universeOut,
  valueOf as universeValue,
  sliderOf as universeSlider,
  valueText as universeText,
  type Universe,
} from "./own-universe.ts";
import {
  AGE,
  CMB_DISTANCE,
  CMB_REDSHIFT,
  HORIZON,
  MLY_PER_MPC,
  MPC_METRES,
  comoving,
  comovingAtLookback,
  lookback,
} from "./cosmology.ts";
import { ageThen, gyrText, historyAt, lightNote, mpcText } from "./words.ts";
import {
  redshiftHtml,
  redshiftOf,
  redshiftOut,
  sliderOfRedshift,
  sphereLines,
} from "./redshift.ts";
import {
  EVENT_HORIZON,
  HUBBLE_SPHERE,
  contactAfter,
  horizonHtml,
  reachAfter,
  redshiftAt,
  scaleAfter,
  signalOut,
} from "./horizon.ts";
import {
  FUTURE_END,
  futureHtml,
  futureOf,
  futureOut,
  inContact,
  sliderOfFuture,
} from "./future.ts";
import {
  SEEN,
  covered,
  olbersHtml,
  olbersOut,
  paintSky,
  reachOf,
  sliderOfReach,
} from "./olbers.ts";
import {
  galaxiesNow,
  hashSelection,
  type ClusterFile,
  type GalaxyFile,
  type LandmarkFile,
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
  escapeHtml,
  facts,
  fmt,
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

const LEVEL = 7; // the key in warp.ts; on the page it is "Nivå 6"
const VIEW = 36000;
const CMB_NAME = tr("Bakgrunnsstrålingen", "The background radiation");
const LOCKED = tr("Mål låst", "Target locked");
const CLUSTER = tr("Galaksehop", "Galaxy cluster");
const QUASAR = tr("Kvasar", "Quasar");
type Layer = "galaxies" | "clusters" | "quasars" | "cmb";
const LAYERS: Record<Layer, { name: string; color: string }> = {
  galaxies: { name: tr("Galakser", "Galaxies"), color: "#94a3b8" },
  clusters: { name: tr("Galaksehoper", "Galaxy clusters"), color: "#a78bfa" },
  quasars: { name: tr("Kvasarer", "Quasars"), color: "#f472b6" },
  cmb: { name: CMB_NAME, color: "#38bdf8" },
};
const isLayer = (s: string | undefined): s is Layer => s !== undefined && s in LAYERS;
const RINGS_GLY = [1, 5, 10, 20, 30, 40];
/** Quasar colours by redshift: near ones blue, far ones red. */
const QUASAR_STOPS: readonly (readonly [number, string])[] = [
  [0, "#7dd3fc"],
  [1.5, "#a78bfa"],
  [2.5, "#f472b6"],
  [4, "#fb7185"],
  [6, "#ef4444"],
];
function quasarColor(z: number): [number, number, number] {
  let k = 1;
  while (k < QUASAR_STOPS.length - 1 && QUASAR_STOPS[k][0] < z) k++;
  const [z0, c0] = QUASAR_STOPS[k - 1];
  const [z1, c1] = QUASAR_STOPS[k];
  const f = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
  const a = lin(c0);
  const b = lin(c1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const decimalComma = (s: string) => (EN ? s : s.replace(/\./g, ","));
const redshiftText = (z: number) => `z = ${decimalComma(z.toFixed(z < 1 ? 3 : 2))}`;
/** How much bigger the universe has grown since the light left: 1 + z. */
const grown = (z: number) =>
  `${fmt.format(Math.round((1 + z) * 10) / 10)} ${tr("ganger", "times")}`;

const within = (v: number, [a, b]: [number, number]) => v >= Math.min(a, b) && v <= Math.max(a, b);
const whatOf = (m: LandmarkFile) => (EN && m.whatEn) || m.what;
const direction = (lon: number, lat: number) =>
  `${tr("galaktisk lengde", "galactic longitude")} ${fmt.format(Math.round(lon))}°, ${tr("bredde", "latitude")} ${fmt.format(Math.round(lat))}°`;
const pickButton = (pick: string, label: string, sub: string) =>
  `<li><button type="button" data-pick="${pick}"><span>${escapeHtml(label)}</span><small>${sub}</small></button></li>`;

type Kind = "landmark" | "deep" | "cmb" | "cluster" | "quasar";
type Pick = Selection<Kind>;
type Range = [number, number];

/** The quasars, unpacked from 8 bytes each (pipeline/cosmos.ts). */
function unpackQuasars(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const n = buffer.byteLength / 8;
  const quasars = {
    n,
    positions: new Float32Array(n * 3),
    redshift: new Float32Array(n),
    lookback: new Float32Array(n),
    distance: new Float32Array(n),
    lon: new Float32Array(n),
    lat: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) {
    const x = view.getInt16(i * 8, true) / 2;
    const y = view.getInt16(i * 8 + 2, true) / 2;
    const z = view.getInt16(i * 8 + 4, true) / 2;
    quasars.positions.set([x, y, z], i * 3);
    quasars.redshift[i] = view.getUint16(i * 8 + 6, true) / 2000;
    quasars.lookback[i] = lookback(quasars.redshift[i]);
    const r = Math.hypot(x, y, z);
    quasars.distance[i] = r;
    quasars.lon[i] = (Math.atan2(y, x) * 180) / Math.PI;
    quasars.lat[i] = (Math.asin(z / r) * 180) / Math.PI;
  }
  return quasars;
}

async function main() {
  if (STILL) document.body.classList.add("still");
  const [C, galaxyFile, landmarks, quasarBuffer] = await Promise.all([
    getJson<ClusterFile>("cosmos/clusters"),
    getJson<GalaxyFile>("galaxies/survey"),
    getJson<LandmarkFile[]>("cosmos/landmarks"),
    fetch("data/cosmos/quasars.bin").then((r) => {
      if (!r.ok) throw new Error(`quasars: ${r.status}`);
      return r.arrayBuffer();
    }),
  ]);
  const hash = new URLSearchParams(location.hash.slice(1));

  // ---------- data ----------
  const Q = unpackQuasars(quasarBuffer);
  const nQ = Q.n;
  const nC = C.x.length;
  const clusterPositions = new Float32Array(nC * 3);
  const clusterLookbacks = new Float32Array(nC);
  for (let i = 0; i < nC; i++) {
    clusterPositions.set([C.x[i], C.y[i], C.z[i]], i * 3);
    clusterLookbacks[i] = lookback(C.redshift[i]);
  }
  const galaxies = galaxiesNow(galaxyFile);
  const marks = landmarks.filter((m) => m.redshift > 0);
  const deep = landmarks.find((m) => !m.redshift);

  // ---------- scene ----------
  const scene = new CosmosScene(element("#gl"), { still: STILL, maxDistance: 90000, far: 4e5 });
  scene.setGrid(RINGS_GLY.map((v) => (v * 1000) / MLY_PER_MPC));
  scene.setCmb("img/cosmos/cmb.jpg", CMB_DISTANCE);
  scene.setHorizon(HORIZON);
  scene.setGalaxies(
    "galaxies",
    galaxies.n,
    galaxies.positions,
    new Float32Array(galaxies.n),
    new Float32Array(galaxies.n * 3).fill(0.4),
    new Float32Array(galaxies.n).fill(1.1),
    galaxies.lookbacks,
  );
  const clusterColor = lin(LAYERS.clusters.color);
  scene.setGalaxies(
    "clusters",
    nC,
    clusterPositions,
    new Float32Array(nC),
    new Float32Array(nC * 3).map((_, k) => clusterColor[k % 3]),
    new Float32Array(nC).fill(1.6),
    clusterLookbacks,
  );
  {
    const colors = new Float32Array(nQ * 3);
    for (let i = 0; i < nQ; i++) colors.set(quasarColor(Q.redshift[i]), i * 3);
    scene.setGalaxies(
      "quasars",
      nQ,
      Q.positions,
      new Float32Array(nQ),
      colors,
      new Float32Array(nQ).fill(1.3),
      Q.lookback,
    );
  }
  // Markers: 0 the selected quasar or cluster, then the landmarks.
  const NM = marks.length;
  const markerColors = new Float32Array((1 + NM) * 3);
  const markerSizes = new Float32Array(1 + NM);
  marks.forEach((_, k) => {
    markerColors.set(lin("#fde68a"), (1 + k) * 3);
    markerSizes[1 + k] = 9;
  });
  scene.setMarkers(markerColors, markerSizes);
  marks.forEach((m, k) => scene.setMarker(1 + k, m.position));
  // A line from us towards the Hubble Ultra Deep Field, out to the edge.
  if (deep) scene.setLines("deep", new Float32Array([0, 0, 0, ...deep.position]), "#fde68a", 0.35);

  // ---------- the light's journey ----------
  const U_MAX = Math.log10(AGE);
  const clock = new LightClock(-2, U_MAX);

  // ---------- layers and filters ----------
  const state = {
    selection: null as Pick | null,
    following: false,
    layers: { galaxies: true, clusters: true, quasars: true, cmb: true } as Record<Layer, boolean>,
    filters: { redshift: null as Range | null, sky: null as { lon: Range; lat: Range } | null },
  };
  const { filters } = state;
  function passQuasar(i: number, except: string): boolean {
    if (
      except !== "redshift" &&
      filters.redshift &&
      !(Q.redshift[i] >= filters.redshift[0] && Q.redshift[i] < filters.redshift[1])
    )
      return false;
    if (
      except !== "sky" &&
      filters.sky &&
      !(within(Q.lon[i], filters.sky.lon) && within(Q.lat[i], filters.sky.lat))
    )
      return false;
    return true;
  }
  const visibleQuasars = new Float32Array(nQ);
  // A sample of the quasars for the sky chart: 25 000 is plenty to see the survey's footprint.
  const sky: number[] = [];
  for (let i = 0; i < nQ; i += Math.max(1, Math.floor(nQ / 25000))) sky.push(i);
  let charts: UniverseCharts | null = null;
  const shown = element("#shown");
  function apply() {
    let count = 0;
    for (let i = 0; i < nQ; i++) count += visibleQuasars[i] = passQuasar(i, "") ? 1 : 0;
    scene.setGalaxyVisible("quasars", visibleQuasars);
    const parts: string[] = [];
    if (state.layers.galaxies)
      parts.push(`${fmt.format(galaxies.n)} ${tr("galakser", "galaxies")}`);
    if (state.layers.clusters) parts.push(`${fmt.format(nC)} ${tr("hoper", "clusters")}`);
    if (state.layers.quasars)
      parts.push(`<b>${fmt.format(count)}</b> ${tr("kvasarer", "quasars")}`);
    shown.innerHTML =
      parts.join(", ") || tr("bare bakgrunnsstrålingen", "only the background radiation");
    charts?.updateQuasars(Q, passQuasar, sky);
    showChips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };
  function showLayers() {
    scene.setGalaxyDim("galaxies", state.layers.galaxies ? 0.22 : 0);
    scene.setGalaxyDim("clusters", state.layers.clusters ? 0.6 : 0);
    scene.setGalaxyDim("quasars", state.layers.quasars ? 0.16 : 0);
    elements("#mode button").forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(isLayer(b.dataset.layer) && state.layers[b.dataset.layer]),
      ),
    );
    element("#legend").innerHTML = QUASAR_STOPS.map(([z, color], k) => {
      const text =
        k === QUASAR_STOPS.length - 1
          ? `${tr("Kvasar, z over", "Quasar, z above")} ${z}`
          : `${QUASAR}, z ${z}–${QUASAR_STOPS[k + 1][0]}`;
      return `<span class="lg" aria-pressed="true"><i style="background:${color}"></i>${decimalComma(text)}</span>`;
    }).join("");
    apply();
  }
  element("#mode").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-layer]");
    const layer = button?.dataset.layer;
    if (!isLayer(layer)) return;
    state.layers[layer] = !state.layers[layer];
    showLayers();
  });
  const chipBox = element("#chips");
  function showChips() {
    const chips: [string, string][] = [];
    if (filters.redshift) {
      const f = (v: number) => decimalComma(v.toFixed(2));
      chips.push([
        "redshift",
        `${tr("Kvasarer med", "Quasars with")} z ${f(filters.redshift[0])}–${f(filters.redshift[1])}`,
      ]);
    }
    if (filters.sky) chips.push(["sky", tr("Himmelutsnitt", "Sky selection")]);
    chipBox.innerHTML = chips
      .map(
        ([k, t]) =>
          `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${escapeHtml(t)} <span aria-hidden="true">×</span></button>`,
      )
      .join("");
  }
  chipBox.addEventListener("click", (e) => {
    const key = (e.target as Element).closest<HTMLElement>("[data-clear]")?.dataset.clear as
      | keyof typeof filters
      | undefined;
    if (!key) return;
    filters[key] = null;
    charts?.clearBrush(UniverseCharts.BRUSH[key]);
    apply();
  });

  // ---------- names and labels ----------
  // A point on the microwave background, straight "up" from the galactic plane.
  const cmbPoint: Vector = [0, 0, CMB_DISTANCE];
  const clusterName = (i: number) => (EN && C.nameEn[i]) || C.name[i] || C.id[i];
  function nameOf(sel: Pick): string {
    switch (sel.kind) {
      case "landmark":
        return marks[sel.k].name;
      case "deep":
        return deep?.name ?? "";
      case "cmb":
        return CMB_NAME;
      case "cluster":
        return clusterName(sel.k);
      default:
        return QUASAR;
    }
  }
  function positionOf(sel: Pick, out: Vector = [0, 0, 0]): Vector {
    const p: ArrayLike<number> =
      sel.kind === "landmark"
        ? marks[sel.k].position
        : sel.kind === "deep" && deep
          ? deep.position
          : sel.kind === "cmb"
            ? cmbPoint
            : sel.kind === "cluster"
              ? [C.x[sel.k], C.y[sel.k], C.z[sel.k]]
              : Q.positions.subarray(sel.k * 3, sel.k * 3 + 3);
    out[0] = p[0];
    out[1] = p[1];
    out[2] = p[2];
    return out;
  }
  const labeller = new Labeller(scene);
  type PickLabel = Label & { selection: Pick };
  const landmarkLabels: PickLabel[] = marks.map((m, k) => ({
    selection: { kind: "landmark", k },
    el: labeller.make(m.name, "sun"),
  }));
  const ringLabels = RINGS_GLY.map((v) => ({
    point: [0, -(v * 1000) / MLY_PER_MPC, 0] as Vector,
    el: labeller.make(
      `${fmt.format(v)} ${v === 1 ? tr("milliard lysår", "billion light year") : tr("milliarder lysår", "billion light years")}`,
      "dwarf",
    ),
  }));
  const fixedLabels: (Label & { point: Vector; layer?: Layer })[] = [
    { point: [0, 0, 0], el: labeller.make(tr("Melkeveien", "Milky Way"), "sun") },
    {
      point: [0, 0, CMB_DISTANCE],
      el: labeller.make(
        tr(
          "Bakgrunnsstrålingen, 45 milliarder lysår",
          "The background radiation, 45 billion light years",
        ),
        "planet",
      ),
      layer: "cmb",
    },
    {
      point: [0, 0, -HORIZON],
      el: labeller.make(
        tr(
          "Kanten av det observerbare universet, 46 milliarder lysår",
          "The edge of the observable universe, 46 billion light years",
        ),
        "dwarf",
      ),
    },
  ];
  const famous: number[] = [];
  for (let i = 0; i < nC; i++) if (C.nameEn[i]) famous.push(i);
  const clusterLabels: PickLabel[] = famous.map((i) => ({
    selection: { kind: "cluster", k: i },
    el: labeller.make(clusterName(i), "planet"),
  }));
  const deepLabel: PickLabel | null = deep
    ? { selection: { kind: "deep", k: 0 }, el: labeller.make(`→ ${deep.name}`, "dwarf") }
    : null;
  const selectedLabel: Label = { el: labeller.make("", "planet") };
  function drawLabels() {
    labeller.begin([
      ...landmarkLabels,
      ...ringLabels,
      ...fixedLabels,
      ...clusterLabels,
      selectedLabel,
      ...(deepLabel ? [deepLabel] : []),
    ]);
    const view = scene.camera.position.distanceTo(scene.controls.target);
    if (state.selection) {
      selectedLabel.el.textContent = nameOf(state.selection);
      labeller.put(selectedLabel, positionOf(state.selection), true);
    }
    for (const f of fixedLabels)
      if (!f.layer || state.layers[f.layer]) labeller.put(f, f.point, true);
    for (const l of landmarkLabels)
      if (!sameSelection(l.selection, state.selection)) labeller.put(l, positionOf(l.selection));
    if (deep && deepLabel && !sameSelection(deepLabel.selection, state.selection))
      labeller.put(deepLabel, deep.position.map((v) => v * 0.6) as Vector);
    if (state.layers.clusters && view < 6000)
      for (const l of clusterLabels)
        if (!sameSelection(l.selection, state.selection)) labeller.put(l, positionOf(l.selection));
    for (const r of ringLabels)
      if (-r.point[1] > view * 0.03 && -r.point[1] < view * 1.6) labeller.put(r, r.point);
  }

  // ---------- locking a target ----------
  const panel = element("#side");
  function keyOf(sel: Pick): string {
    if (sel.kind === "quasar") return `quasar:${sel.k}`;
    if (sel.kind === "cmb") return "cmb";
    if (sel.kind === "cluster") return C.nameEn[sel.k] || C.name[sel.k] || C.id[sel.k];
    return nameOf(sel);
  }
  function fromKey(key: string | null): Pick | null {
    if (!key) return null;
    const lower = key.toLowerCase();
    if (lower === "cmb" || lower === "bakgrunnsstralingen") return { kind: "cmb", k: 0 };
    const quasar = /^(?:quasar|kvasar):(\d+)$/.exec(lower);
    if (quasar) {
      const k = Number(quasar[1]);
      return k < nQ ? { kind: "quasar", k } : null;
    }
    const k = marks.findIndex((m) => m.name.toLowerCase() === lower);
    if (k >= 0) return { kind: "landmark", k };
    if (deep && deep.name.toLowerCase() === lower) return { kind: "deep", k: 0 };
    const i = C.name.findIndex(
      (name, j) =>
        (name && name.toLowerCase() === lower) ||
        (C.nameEn[j] && C.nameEn[j].toLowerCase() === lower),
    );
    return i >= 0 ? { kind: "cluster", k: i } : null;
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
    const own = sel && (sel.kind === "quasar" || sel.kind === "cluster");
    markerSizes[0] = own ? 7 : 0;
    if (own)
      markerColors.set(sel.kind === "quasar" ? quasarColor(Q.redshift[sel.k]) : clusterColor, 0);
    scene.setMarkerColors(markerColors);
    scene.setMarkerSizes(markerSizes);
    scene.setMarker(0, own ? positionOf(sel) : null);
    if (!sel) {
      showOverview();
      return;
    }
    showDossier(sel);
    if (fly) {
      const p = positionOf(sel);
      const r = Math.hypot(...p);
      if (sel.kind === "cmb") scene.flyTo([0, 0, 0], VIEW * 0.75);
      else
        scene.flyTo(p, sel.kind === "cluster" ? Math.max(30, r * 0.05) : Math.max(300, r * 0.12));
      toggleFollow(sel.kind !== "cmb");
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection) && state.selection?.kind !== "cmb";
    elements('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = followLabel(state.following);
    });
    scene.setPivot(state.following ? { minDistance: 1e-3, follow: true } : { minDistance: 1e-3 });
  }
  // «Reis bakover i rødforskyvning»: the redshift on the slider, and two rings once it is moved.
  let redshiftZ = 1;
  let redshiftRings = false;
  const redshiftPresets: [string, number][] = [
    [tr("Sola ble født", "The Sun was born"), 0.43],
    ...marks.map((m): [string, number] => [m.name, m.redshift]),
    [CMB_NAME, CMB_REDSHIFT],
  ];
  function drawRings(on: boolean) {
    if (on && !redshiftRings) {
      const unit = sphereLines();
      scene.setLines("z-now", unit, "#fbbf24", 0.9);
      scene.setLines("z-then", unit, "#7dd3fc", 0.8);
      redshiftRings = true;
    }
    if (!redshiftRings) return;
    const now = comoving(redshiftZ);
    scene.setLinesScale("z-now", now);
    scene.setLinesScale("z-then", now / (1 + redshiftZ));
    const visible = on && redshiftZ > 1e-4 ? 1 : 0;
    scene.setLinesAlpha("z-now", visible);
    scene.setLinesAlpha("z-then", visible);
  }
  function setRedshift(z: number, slider: boolean) {
    redshiftZ = z;
    const out = panel.querySelector("[data-redshift-out]");
    if (out) out.innerHTML = redshiftOut(z);
    const input = panel.querySelector<HTMLInputElement>("input[data-redshift]");
    if (slider && input) input.value = String(sliderOfRedshift(z));
    drawRings(true);
  }
  // «Fjerne galakser ser større ut»
  let angularZ = 3;
  function setAngular(z: number, slider: boolean) {
    angularZ = z;
    const out = panel.querySelector("[data-angular-out]");
    if (out) out.innerHTML = angularOut(z);
    const input = panel.querySelector<HTMLInputElement>("input[data-angular]");
    if (slider && input) input.value = String(sliderOfRedshift(z));
  }
  // «Supernovaene som avslørte akselerasjonen», loaded the first time the box is shown.
  let snDark = 0;
  let supernovae: { sn: SupernovaFile; best: { darkEnergy: number; chi2: number } } | null = null;
  let snLoading = false;
  function setSupernovae(darkEnergy: number, slider: boolean) {
    snDark = darkEnergy;
    const input = panel.querySelector<HTMLInputElement>("input[data-supernovae]");
    if (slider && input) input.value = String(Math.round(darkEnergy * 100));
    const out = panel.querySelector("[data-supernovae-out]");
    if (out && supernovae) out.innerHTML = supernovaOut(supernovae.sn, supernovae.best, darkEnergy);
  }
  function drawSupernovae() {
    if (supernovae) return setSupernovae(snDark, true);
    if (snLoading) return;
    snLoading = true;
    void getJson<SupernovaFile>("cosmos/supernovae").then((sn) => {
      supernovae = { sn, best: bestOf(sn) };
      setSupernovae(snDark, true);
    });
  }
  // «En perfekt svart kropp»
  let bbKelvin = 2.725;
  function setBlackbody(kelvin: number, slider: boolean) {
    bbKelvin = kelvin;
    const out = panel.querySelector("[data-blackbody-out]");
    if (out) out.innerHTML = blackbodyOut(kelvin);
    const input = panel.querySelector<HTMLInputElement>("input[data-blackbody]");
    if (slider && input) input.value = String(sliderOfKelvin(kelvin));
  }
  // «De tre første minuttene»
  let bbnEta = 3.5;
  function setBbn(eta: number, slider: boolean) {
    bbnEta = eta;
    const out = panel.querySelector("[data-bbn-out]");
    if (out) out.innerHTML = bbnOut(eta);
    const input = panel.querySelector<HTMLInputElement>("input[data-bbn]");
    if (slider && input) input.value = String(sliderOfEta(eta));
  }
  // «Standardlinjalen»
  let baoMatter = 1;
  function setBao(matter: number, slider: boolean) {
    baoMatter = matter;
    const out = panel.querySelector("[data-bao-out]");
    if (out) out.innerHTML = baoOut(matter);
    const input = panel.querySelector<HTMLInputElement>("input[data-bao]");
    if (slider && input) input.value = String(Math.round(matter * 100));
  }
  // «Støyen i hornantennen»
  let hornRemoved: boolean[] = Array.from({ length: HORN_SOURCES }, () => false);
  let hornTurned = false;
  function setHorn() {
    const out = panel.querySelector("[data-horn-out]");
    if (out) out.innerHTML = hornOut(hornRemoved, hornTurned);
  }
  // «Hva universet er laget av, gjennom tiden»
  let recipeGyr = RECIPE_NOW;
  function setRecipeTime(gyr: number, slider: boolean) {
    recipeGyr = gyr;
    const out = panel.querySelector("[data-recipe-time-out]");
    if (out) out.innerHTML = recipeTimeOut(gyr);
    const input = panel.querySelector<HTMLInputElement>("input[data-recipe-time]");
    if (slider && input) input.value = String(sliderOfRecipeTime(gyr));
  }
  // «Skogen foran kvasarene»
  let lymanZ = 3;
  function setLyman(z: number, slider: boolean) {
    lymanZ = z;
    const out = panel.querySelector("[data-lyman-out]");
    if (out) out.innerHTML = lymanOut(z);
    const input = panel.querySelector<HTMLInputElement>("input[data-lyman]");
    if (slider && input) input.value = String(sliderOfLymanZ(z));
  }
  // «Tiden går saktere der ute»
  let slowZ = 1;
  function setSlow(z: number, slider: boolean) {
    slowZ = z;
    const out = panel.querySelector("[data-slow-out]");
    if (out) out.innerHTML = slowOut(z);
    const input = panel.querySelector<HTMLInputElement>("input[data-slow]");
    if (slider && input) input.value = String(sliderOfSlowZ(z));
  }
  // «Inflasjonen og horisontproblemet»
  let efolds = 0;
  function setInflation(n: number, slider: boolean) {
    efolds = n;
    const out = panel.querySelector("[data-inflation-out]");
    if (out) out.innerHTML = inflationOut(n);
    const input = panel.querySelector<HTMLInputElement>("input[data-inflation]");
    if (slider && input) input.value = String(n);
    const canvas = panel.querySelector<HTMLCanvasElement>("#inflation");
    if (canvas) paintInflation(canvas, n);
  }
  // «Hvor mye vokser rommet hos deg?»
  let expandK = 0;
  // «Slik fant vi ut av universet»
  let storyK = 0;
  function setUniverseStory(k: number) {
    storyK = Math.max(0, Math.min(UNIVERSE_STEPS - 1, k));
    const out = panel.querySelector("[data-universe-story-out]");
    if (out) out.innerHTML = universeStoryOut(storyK);
  }
  // «Den mørke tidsalderen og de første stjernene»
  let darkGyr = 0.05;
  function setDarkAges(gyr: number, slider: boolean) {
    darkGyr = gyr;
    const out = panel.querySelector("[data-dark-ages-out]");
    if (out) out.innerHTML = darkAgesOut(gyr);
    const input = panel.querySelector<HTMLInputElement>("input[data-dark-ages]");
    if (slider && input) input.value = String(sliderOfDarkAge(gyr));
    const canvas = panel.querySelector<HTMLCanvasElement>("#dark-ages");
    if (canvas) paintDarkAges(canvas, gyr);
  }
  // «Hvor stort er universet utenfor det vi ser?»
  let curvature = 0.0031;
  function setBeyond(k: number, slider: boolean) {
    curvature = k;
    const out = panel.querySelector("[data-beyond-out]");
    if (out) out.innerHTML = beyondOut(k);
    const input = panel.querySelector<HTMLInputElement>("input[data-beyond]");
    if (slider && input) input.value = String(sliderOfCurvature(k));
  }
  // «Det fjerneste du kan se med øyet»
  let skyLimit = 6;
  function setNakedEye(m: number, slider: boolean) {
    skyLimit = m;
    const out = panel.querySelector("[data-naked-eye-out]");
    if (out) out.innerHTML = nakedEyeOut(m);
    const input = panel.querySelector<HTMLInputElement>("input[data-naked-eye]");
    if (slider && input) input.value = String(sliderOfLimit(m));
  }
  // «Grensen vi aldri når»: three spheres, and a light signal sent today.
  let horizonMade = false;
  let signalGyr = 0;
  let signalRaf = 0;
  const SIGNAL_END = 100;
  const quasarsBeyond = Q.distance.reduce((n, d) => n + (d > EVENT_HORIZON ? 1 : 0), 0);
  function showHorizon(on: boolean) {
    if (on && !horizonMade) {
      const unit = sphereLines();
      scene.setLines("hz-hubble", unit, "#60a5fa", 0.6);
      scene.setLines("hz-event", unit, "#f87171", 0.9);
      scene.setLines("hz-signal", unit, "#4ade80", 0.9);
      scene.setLinesScale("hz-hubble", HUBBLE_SPHERE);
      scene.setLinesScale("hz-event", EVENT_HORIZON);
      horizonMade = true;
    }
    if (!horizonMade) return;
    scene.setLinesAlpha("hz-hubble", on ? 1 : 0);
    scene.setLinesAlpha("hz-event", on ? 1 : 0);
    scene.setLinesAlpha("hz-signal", on && signalGyr > 0 ? 1 : 0);
  }
  function setSignal(gyr: number) {
    signalGyr = gyr;
    scene.setLinesScale("hz-signal", Math.max(1e-3, reachAfter(gyr)));
    scene.setLinesAlpha("hz-signal", gyr > 0 ? 1 : 0);
    const out = panel.querySelector("[data-horizon-out]");
    if (out) out.innerHTML = signalOut(gyr);
  }
  function stopSignal() {
    cancelAnimationFrame(signalRaf);
    signalRaf = 0;
    const button = panel.querySelector('[data-act="horizon-send"]');
    if (button) button.textContent = tr("▶ Send et lyssignal", "▶ Send a light signal");
  }
  // A hundred billion years in twelve seconds, slow at first so the start can be seen.
  function sendSignal() {
    if (signalRaf) {
      stopSignal();
      return;
    }
    showHorizon(true);
    // Close enough to see the spheres fill the view.
    if (signalGyr === 0 || signalGyr >= SIGNAL_END) scene.flyTo([0, 0, 0], EVENT_HORIZON * 3.2);
    const from = signalGyr >= SIGNAL_END ? 0 : signalGyr;
    const start = performance.now() - 12000 * Math.sqrt(from / SIGNAL_END);
    const button = panel.querySelector('[data-act="horizon-send"]');
    if (button) button.textContent = tr("❚❚ Pause", "❚❚ Pause");
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 12000);
      setSignal(SIGNAL_END * p * p);
      if (p < 1) signalRaf = requestAnimationFrame(step);
      else stopSignal();
    };
    signalRaf = requestAnimationFrame(step);
  }
  // «Framtida»: how far ahead (Gyr), and the galaxies' distances for counting who is in touch.
  let futureGyr = 0;
  let futureRaf = 0;
  const galaxyDistances = new Float32Array(galaxies.n);
  for (let i = 0; i < galaxies.n; i++)
    galaxyDistances[i] = Math.hypot(
      galaxies.positions[i * 3],
      galaxies.positions[i * 3 + 1],
      galaxies.positions[i * 3 + 2],
    );
  // What frame() shows for the future: the lookback of the contact border, and the sphere.
  let futureAge = 0;
  let futureSphere = 0;
  function setFuture(gyr: number, slider: boolean) {
    futureGyr = gyr;
    const r = Math.max(0, contactAfter(gyr));
    futureSphere = r;
    futureAge = r > 0 ? lookback(redshiftAt(r)) : 0;
    const out = panel.querySelector("[data-future-out]");
    if (out) out.innerHTML = futureOut(gyr, inContact(galaxyDistances, gyr), galaxies.n);
    const input = panel.querySelector<HTMLInputElement>("input[data-future]");
    if (slider && input) input.value = String(sliderOfFuture(gyr));
  }
  function stopFuture() {
    cancelAnimationFrame(futureRaf);
    futureRaf = 0;
    const button = panel.querySelector('[data-act="future-play"]');
    if (button) button.textContent = tr("▶ Spill av", "▶ Play");
  }
  function playFuture() {
    if (futureRaf) {
      stopFuture();
      return;
    }
    const from = futureGyr >= FUTURE_END ? 0 : futureGyr;
    const start = performance.now() - 14000 * Math.sqrt(from / FUTURE_END);
    const button = panel.querySelector('[data-act="future-play"]');
    if (button) button.textContent = tr("❚❚ Pause", "❚❚ Pause");
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 14000);
      setFuture(FUTURE_END * p * p, true);
      if (p < 1) futureRaf = requestAnimationFrame(step);
      else stopFuture();
    };
    futureRaf = requestAnimationFrame(step);
  }
  // «Hvorfor er natta mørk?»: how far we look, and the patch of sky.
  let olbersLy = SEEN;
  function setOlbers(ly: number, slider: boolean) {
    olbersLy = ly;
    const out = panel.querySelector("[data-olbers-out]");
    if (out) out.innerHTML = olbersOut(ly);
    const input = panel.querySelector<HTMLInputElement>("input[data-olbers]");
    if (slider && input) input.value = String(sliderOfReach(ly));
    const canvas = panel.querySelector<HTMLCanvasElement>("#olbers");
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const image = g.createImageData(canvas.width, canvas.height);
    paintSky(image.data, canvas.width * canvas.height, covered(ly));
    g.putImageData(image, 0, 0);
  }
  function showDossier(sel: Pick) {
    drawRings(false);
    stopFuture();
    if (futureGyr > 0) setFuture(0, false);
    stopSignal();
    showHorizon(false);
    panel.hidden = false;
    const stillWanted = () => sameSelection(state.selection, sel);
    const notFound = tr("Fant ingen artikkel.", "No article found.");
    if (sel.kind === "cmb") {
      const t = lookback(CMB_REDSHIFT);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Det eldste lyset", "The oldest light")}</div><h2>${CMB_NAME}</h2>
        ${cells([
          [tr("Avstand nå", "Distance now"), mpcText(CMB_DISTANCE)],
          [tr("Lyset bruker", "Light takes"), gyrText(t)],
          [
            tr("Sendt ut", "Sent out"),
            tr("372 000 år etter Big Bang", "372,000 years after the Big Bang"),
          ],
        ])}${buttons(state.following)}
        <p class="muted">${tr(
          `Lyset fra da universet var så tett og varmt at det lyste overalt. Da det ble gjennomsiktig, slapp lyset fri. Det har reist siden, og rommet har strukket det ${grown(CMB_REDSHIFT)}, fra gult lys på 3 000 grader til mikrobølger på 2,7 grader over det absolutte nullpunkt.`,
          `Light from when the universe was so dense and hot that it glowed everywhere. When it became transparent, the light was set free. It has travelled ever since, and space has stretched it ${grown(CMB_REDSHIFT)}, from yellow light at 3,000 degrees to microwaves at 2.7 degrees above absolute zero.`,
        )}</p>
        ${facts([
          [tr("Rødforskyvning", "Redshift"), `z = ${fmt.format(CMB_REDSHIFT).replace(/\s/g, " ")}`],
          [
            tr("Flekkene", "The spots"),
            tr(
              "Forskjeller i temperatur på noen hundretusendeler av en grad. Der det var litt tettere, vokste galaksene og hopene fram.",
              "Differences in temperature of a few hundred-thousandths of a degree. Where it was a little denser, the galaxies and clusters grew.",
            ),
          ],
          [
            tr("Bak den", "Behind it"),
            tr(
              "Kan vi ikke se med lys. Bare tyngdebølger og nøytrinoer kommer gjennom.",
              "We cannot see with light. Only gravitational waves and neutrinos get through.",
            ),
          ],
          [
            tr("Kartet", "The map"),
            tr(
              "WMAP etter ni år (NASA/WMAP Science Team, 2012)",
              "WMAP after nine years (NASA/WMAP Science Team, 2012)",
            ),
          ],
        ])}
        <div id="wiki" class="wiki"></div>`;
      void story(
        [
          ["no", "Den kosmiske bakgrunnsstrålingen"],
          ["en", "Cosmic microwave background", "fra engelsk Wikipedia"],
        ],
        notFound,
        stillWanted,
      );
      return;
    }
    if (sel.kind === "landmark" || sel.kind === "deep") {
      const m = sel.kind === "landmark" ? marks[sel.k] : (deep as LandmarkFile);
      const since =
        m.lookback !== null
          ? `<p class="muted">${escapeHtml(lightNote(m.lookback))} ${tr(`Siden har universet blitt ${grown(m.redshift)} så stort.`, `Since then the universe has grown ${grown(m.redshift)} bigger.`)}</p>`
          : "";
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Landemerke", "Landmark")}</div><h2>${escapeHtml(m.name)}</h2>
        ${
          m.lookback !== null
            ? cells([
                [tr("Avstand nå", "Distance now"), mpcText(m.distance)],
                [tr("Lyset bruker", "Light takes"), gyrText(m.lookback)],
                [tr("Rødforskyvning", "Redshift"), redshiftText(m.redshift)],
              ])
            : ""
        }${buttons(state.following)}
        <p class="muted">${escapeHtml(whatOf(m))}</p>
        ${since}
        ${facts([
          [tr("Kilde", "Source"), cite(m.source)],
          [tr("Retning", "Direction"), direction(m.lon, m.lat)],
        ])}
        <div id="wiki" class="wiki"></div>`;
      void story(
        bothWikis(m.name),
        notFound,
        stillWanted,
        /galaxy|galakse|quasar|kvasar|field|felt|hubble/i,
      );
      return;
    }
    if (sel.kind === "cluster") {
      const i = sel.k;
      const t = lookback(C.redshift[i]);
      const openOnLevel5 = `<button type="button" class="btn" data-act="clusters">${tr("Åpne på nivå 5", "Open on level 5")}</button>`;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${CLUSTER}</div><h2>${escapeHtml(nameOf(sel))}</h2>
        ${cells([
          [tr("Avstand nå", "Distance now"), mpcText(Math.hypot(C.x[i], C.y[i], C.z[i]))],
          [tr("Lyset bruker", "Light takes"), gyrText(t)],
          [tr("Rødforskyvning", "Redshift"), redshiftText(C.redshift[i])],
        ])}${buttons(state.following, openOnLevel5)}
        <p class="muted">${escapeHtml(lightNote(t))}</p><div id="wiki" class="wiki"></div>`;
      void story(
        C.nameEn[i] ? bothWikis(C.nameEn[i]) : [],
        tr("Mer om hopen på nivå 5.", "More about the cluster on level 5."),
        stillWanted,
      );
      return;
    }
    const i = sel.k;
    const z = Q.redshift[i];
    const t = Q.lookback[i];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${QUASAR}</div><h2>${tr("Kvasar ved", "Quasar at")} ${redshiftText(z)}</h2>
      ${cells([
        [tr("Avstand nå", "Distance now"), mpcText(Q.distance[i])],
        [tr("Lyset bruker", "Light takes"), gyrText(t)],
        [tr("Universet var", "The universe was"), ageThen(t)],
      ])}${buttons(state.following)}
      <p class="muted">${tr("En kvasar er et supermassivt svart hull som sluker gass så fort at gassen rundt lyser sterkere enn alle stjernene i galaksen til sammen. Derfor ser vi dem lenger ut enn noe annet.", "A quasar is a supermassive black hole swallowing gas so fast that the gas round it outshines all the stars in its galaxy together. That is why we see them further out than anything else.")}</p>
      <p class="muted">${escapeHtml(lightNote(t))} ${tr(`Siden har universet blitt ${grown(z)} så stort, og lyset er strukket like mye.`, `Since then the universe has grown ${grown(z)} bigger, and the light is stretched as much.`)}</p>
      ${facts([
        [tr("Retning", "Direction"), direction(Q.lon[i], Q.lat[i])],
        [tr("Kilde", "Source"), tr("SDSS DR16Q (Lyke mfl. 2020)", "SDSS DR16Q (Lyke et al. 2020)")],
      ])}`;
  }
  function showOverview() {
    if (state.selection) return;
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Det observerbare universet", "The observable universe")}</div><h2>${tr("46 milliarder lysår i alle retninger", "46 billion light years in every direction")}</h2>
      <p class="muted">${tr("Alt vi kan se, der det er nå. Universet er 13,8 milliarder år gammelt, men kanten er 46 milliarder lysår unna, fordi rommet har utvidet seg mens lyset var på vei.", "Everything we can see, where it is now. The universe is 13.8 billion years old, but the edge is 46 billion light years away, because space has expanded while the light was on its way.")}</p>
      <p class="muted">${tr("Ytterst er bakgrunnsstrålingen, det eldste lyset. Innenfor den: kvasarene, så langt ut vi ser enkeltting med lys, og helt inne de nærmeste galaksene og hopene, en liten prikk i midten.", "Outermost is the background radiation, the oldest light. Inside it: the quasars, as far out as we can see single objects with light, and right in the middle the nearest galaxies and clusters, a small dot at the centre.")}</p>
      <div class="kicker" style="margin-top:12px">${tr("Landemerker", "Landmarks")}</div>
      <ul class="list">${marks.map((m, k) => pickButton(`landmark:${k}`, m.name, `${redshiftText(m.redshift)} · ${mpcText(m.distance)}`)).join("")}
        ${deep ? pickButton("deep:0", deep.name, tr("retning", "direction")) : ""}
        ${pickButton("cmb:0", CMB_NAME, mpcText(CMB_DISTANCE))}</ul>
      ${redshiftHtml(redshiftZ, redshiftPresets)}
      ${angularHtml(angularZ)}
      ${slowHtml(slowZ)}
      ${bbnHtml(bbnEta)}
      ${inflationHtml(efolds)}
      ${baoHtml(baoMatter)}
      ${supernovaHtml(snDark)}
      ${blackbodyHtml(bbKelvin)}
      ${lymanHtml(lymanZ)}
      ${deepFieldHtml()}
      ${darkAgesHtml(darkGyr)}
      ${horizonHtml(quasarsBeyond, nQ, signalRaf !== 0)}
      ${futureHtml(futureGyr, inContact(galaxyDistances, futureGyr), galaxies.n, futureRaf !== 0)}
      ${olbersHtml(olbersLy)}
      ${universeStoryHtml(storyK)}
      ${hornHtml(hornRemoved, hornTurned)}
      ${recipeTimeHtml(recipeGyr)}
      ${expandHtml(expandK)}
      ${emptinessHtml()}
      ${beyondHtml(curvature)}
      ${nakedEyeHtml(skyLimit)}
      ${universeHtml(ownU)}
      ${peaksHtml(recipe)}`;
    setOlbers(olbersLy, false);
    setInflation(efolds, false);
    setDarkAges(darkGyr, false);
    drawSupernovae();
    drawRings(redshiftRings);
    if (signalGyr > 0) setSignal(signalGyr);
  }
  // ---------- make your own universe ----------
  let ownU: Universe = { ...OURS };
  let recipe: Recipe = { ...PLANCK };
  function setOwnUniverse(sliders: boolean) {
    panel.querySelectorAll<HTMLInputElement>("input[data-ou]").forEach((input) => {
      const key = input.dataset.ou as keyof Universe;
      if (sliders) input.value = String(universeSlider(key, ownU[key]));
    });
    panel.querySelectorAll<HTMLElement>("[data-ou-value]").forEach((b) => {
      const key = b.dataset.ouValue as keyof Universe;
      b.textContent = universeText(key, ownU[key]);
    });
    const out = panel.querySelector("[data-ou-out]");
    if (out) out.innerHTML = universeOut(ownU);
  }
  panel.addEventListener("click", (e) => {
    const target = e.target as Element;
    const pick = target.closest<HTMLElement>("[data-pick]");
    if (pick) {
      const [kind, k] = (pick.dataset.pick ?? "").split(":");
      select({ kind: kind as Kind, k: Number(k) }, true);
    }
    const action = target.closest<HTMLElement>("[data-act]")?.dataset.act;
    if (action === "follow") toggleFollow();
    else if (action === "release") select(null);
    else if (action === "clusters" && state.selection)
      warpTo(6, LEVEL, `#select=${encodeURIComponent(keyOf(state.selection))}`);
    else if (action === "olbers")
      setOlbers(Number(target.closest<HTMLElement>("[data-ly]")?.dataset.ly), true);
    else if (action === "future-play") playFuture();
    else if (action === "future-now") {
      stopFuture();
      setFuture(0, true);
    } else if (action === "horizon-send") sendSignal();
    else if (action === "horizon-off") {
      stopSignal();
      showHorizon(false);
    } else if (action === "supernovae") {
      const de = target.closest<HTMLElement>("[data-de]")?.dataset.de;
      if (supernovae || de !== "best")
        setSupernovae(de === "best" ? (supernovae?.best.darkEnergy ?? 0) : Number(de), true);
    } else if (action === "horn") {
      const k = Number(target.closest<HTMLElement>("[data-k]")?.dataset.k);
      hornRemoved = hornRemoved.map((r, i) => (i === k ? !r : r));
      hornTurned = false;
      setHorn();
    } else if (action === "horn-turn") {
      hornTurned = true;
      setHorn();
    } else if (action === "naked-eye")
      setNakedEye(Number(target.closest<HTMLElement>("[data-m]")?.dataset.m), true);
    else if (action === "beyond")
      setBeyond(Number(target.closest<HTMLElement>("[data-k]")?.dataset.k), true);
    else if (action === "dark-ages")
      setDarkAges(Number(target.closest<HTMLElement>("[data-t]")?.dataset.t), true);
    else if (action === "universe-story")
      setUniverseStory(Number(target.closest<HTMLElement | SVGElement>("[data-k]")?.dataset.k));
    else if (action === "universe-story-step")
      setUniverseStory(storyK + Number(target.closest<HTMLElement>("[data-step]")?.dataset.step));
    else if (action === "expand") {
      expandK = Number(target.closest<HTMLElement>("[data-k]")?.dataset.k);
      const out = panel.querySelector("[data-expand-out]");
      if (out) out.innerHTML = expandOut(expandK);
    } else if (action === "inflation")
      setInflation(Number(target.closest<HTMLElement>("[data-n]")?.dataset.n), true);
    else if (action === "slow")
      setSlow(Number(target.closest<HTMLElement>("[data-z]")?.dataset.z), true);
    else if (action === "lyman")
      setLyman(Number(target.closest<HTMLElement>("[data-z]")?.dataset.z), true);
    else if (action === "recipe-time")
      setRecipeTime(Number(target.closest<HTMLElement>("[data-t]")?.dataset.t), true);
    else if (action === "bao")
      setBao(Number(target.closest<HTMLElement>("[data-m]")?.dataset.m), true);
    else if (action === "bbn")
      setBbn(Number(target.closest<HTMLElement>("[data-eta]")?.dataset.eta), true);
    else if (action === "blackbody")
      setBlackbody(Number(target.closest<HTMLElement>("[data-k]")?.dataset.k), true);
    else if (action === "angular")
      setAngular(Number(target.closest<HTMLElement>("[data-z]")?.dataset.z), true);
    else if (action === "redshift")
      setRedshift(Number(target.closest<HTMLElement>("[data-z]")?.dataset.z), true);
    else if (action === "ou-preset") {
      ownU = { ...presetOf(Number(target.closest<HTMLElement>("[data-k]")?.dataset.k)) };
      setOwnUniverse(true);
    }
  });
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.matches("input[data-redshift]")) setRedshift(redshiftOf(Number(input.value)), false);
    if (input.matches("input[data-supernovae]")) setSupernovae(Number(input.value) / 100, false);
    if (input.matches("input[data-blackbody]")) setBlackbody(kelvinOf(Number(input.value)), false);
    if (input.matches("input[data-recipe-time]"))
      setRecipeTime(recipeTimeOf(Number(input.value)), false);
    if (input.matches("input[data-naked-eye]")) setNakedEye(limitOf(Number(input.value)), false);
    if (input.matches("input[data-beyond]")) setBeyond(curvatureOf(Number(input.value)), false);
    if (input.matches("input[data-dark-ages]")) setDarkAges(darkAgeOf(Number(input.value)), false);
    if (input.matches("input[data-inflation]")) setInflation(Number(input.value), false);
    if (input.matches("input[data-slow]")) setSlow(slowZOf(Number(input.value)), false);
    if (input.matches("input[data-lyman]")) setLyman(lymanZOf(Number(input.value)), false);
    if (input.matches("input[data-bao]")) setBao(Number(input.value) / 100, false);
    if (input.matches("input[data-bbn]")) setBbn(etaOf(Number(input.value)), false);
    if (input.matches("input[data-angular]")) setAngular(redshiftOf(Number(input.value)), false);
    if (input.matches("input[data-olbers]")) setOlbers(reachOf(Number(input.value)), false);
    if (input.matches("input[data-cp]")) {
      const key = input.dataset.cp as keyof Recipe;
      const v = Number(input.value);
      recipe = { ...recipe, [key]: key === "baryons" ? baryonsOf(v) : totalOf(v) };
      const label = panel.querySelector(`[data-cp-value="${key}"]`);
      if (label) label.textContent = recipeText(recipe[key]);
      const out = panel.querySelector("[data-cp-out]");
      if (out) out.innerHTML = peaksOut(recipe);
    }
    if (input.matches("input[data-ou]")) {
      const key = input.dataset.ou as keyof Universe;
      ownU = { ...ownU, [key]: universeValue(key, Number(input.value)) };
      setOwnUniverse(false);
    }
    if (input.matches("input[data-future]")) {
      stopFuture();
      setFuture(futureOf(Number(input.value)), false);
    }
  });

  // ---------- pointer, search, keys ----------
  const hover = setupPointer<Pick>({
    state,
    select,
    pick(x, y, radius) {
      const m = scene.nearest(
        x,
        y,
        NM,
        (k: number, out: Vector) => (positionOf({ kind: "landmark", k }, out), true),
        radius + 4,
      );
      if (m.k >= 0) return { kind: "landmark", k: m.k };
      if (state.layers.clusters) {
        const c = scene.nearest(
          x,
          y,
          famous.length,
          (k: number, out: Vector) => (positionOf({ kind: "cluster", k: famous[k] }, out), true),
          radius + 2,
        );
        if (c.k >= 0) return { kind: "cluster", k: famous[c.k] };
      }
      if (state.layers.quasars) {
        const q = scene.nearest(
          x,
          y,
          nQ,
          (i: number, out: Vector) =>
            visibleQuasars[i] ? (positionOf({ kind: "quasar", k: i }, out), true) : false,
          radius,
        );
        if (q.k >= 0) return { kind: "quasar", k: q.k };
      }
      return null;
    },
    tipOf: (sel) =>
      sel.kind === "landmark"
        ? [
            marks[sel.k].name,
            `${redshiftText(marks[sel.k].redshift)} · ${mpcText(marks[sel.k].distance)}`,
          ]
        : sel.kind === "cluster"
          ? [nameOf(sel), `${CLUSTER} · ${redshiftText(C.redshift[sel.k])}`]
          : [
              QUASAR,
              `${redshiftText(Q.redshift[sel.k])} · ${tr("lyset har reist i", "light has travelled for")} ${gyrText(Q.lookback[sel.k])}`,
            ],
  });
  const entries = [
    ...marks.map((m, k) => ({
      selection: { kind: "landmark", k } as Pick,
      text: `${m.name} ${m.what} ${m.whatEn}`.toLowerCase(),
      label: m.name,
      sub: `${redshiftText(m.redshift)} · ${mpcText(m.distance)}`,
    })),
    ...(deep
      ? [
          {
            selection: { kind: "deep", k: 0 } as Pick,
            text: `${deep.name} hubble`.toLowerCase(),
            label: deep.name,
            sub: tr("Retning", "Direction"),
          },
        ]
      : []),
    {
      selection: { kind: "cmb", k: 0 } as Pick,
      text: "bakgrunnsstrålingen cmb kosmisk mikrobølge big bang cosmic microwave background radiation",
      label: CMB_NAME,
      sub: mpcText(CMB_DISTANCE),
    },
    ...famous.map((i) => ({
      selection: { kind: "cluster", k: i } as Pick,
      text: `${C.name[i]} ${C.nameEn[i]}`.toLowerCase(),
      label: clusterName(i),
      sub: `${CLUSTER} · ${redshiftText(C.redshift[i])}`,
    })),
  ];
  const search = setupSearch(entries, [...marks.map((m) => m.name), CMB_NAME], (sel) =>
    select(sel, true),
  );
  setupKeys({
    search,
    clock,
    follow: () => {
      if (state.selection) toggleFollow();
    },
    escape: () => (state.selection ? select(null) : scene.flyTo([0, 0, 0], VIEW)),
  });
  setupPanels(() => charts);
  setPartGroups({ tabs: groupTabs(), of: universeGroupOf });
  element("#about-g").textContent = fmt.format(galaxies.n);
  element("#about-h2").textContent = fmt.format(nC);
  element("#about-q").textContent = fmt.format(nQ);

  // ---------- charts ----------
  charts = new UniverseCharts(element("#analysis"), (key, value) => {
    filters[key as keyof typeof filters] = value;
    applySoon();
  });
  {
    const curve: [number, number, number][] = [];
    for (let lz = -2; lz <= Math.log10(1100) + 1e-9; lz += 0.02) {
      const z = 10 ** lz;
      curve.push([z, (comoving(z) * MLY_PER_MPC) / 1000, lookback(z)]);
    }
    charts.cosmology(
      curve,
      marks.map((m) => ({
        name: m.name,
        redshift: m.redshift,
        gly: (m.distance * MLY_PER_MPC) / 1000,
      })),
      AGE,
      (HORIZON * MLY_PER_MPC) / 1000,
    );
    const travelEdges = Array.from({ length: 29 }, (_, k) => k * 0.5);
    const count = (ages: Float32Array) => {
      const counts = Array.from({ length: travelEdges.length - 1 }, () => 0);
      for (const age of ages) counts[Math.min(counts.length - 1, Math.floor(age / 0.5))]++;
      return counts;
    };
    charts.seen(travelEdges, [
      { ...LAYERS.quasars, counts: count(Q.lookback) },
      { ...LAYERS.clusters, counts: count(clusterLookbacks) },
      { ...LAYERS.galaxies, counts: count(galaxies.lookbacks) },
    ]);
  }
  showLayers();
  showOverview();
  scene.camera.position.set(0, 9000, 18000);
  scene.setPivot({ minDistance: 1e-3 });
  const arrived = arrival(LEVEL);
  if (arrived && !STILL) scene.camera.position.setLength(2500);
  setupNav(LEVEL);
  edges({
    scene,
    level: LEVEL,
    unit: MPC_METRES,
    inn: { to: 6, at: () => scene.camera.position.length() <= 1200 },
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
    // In the future the sphere is how far new light can still come from, and the background
    // radiation fades as it cools.
    const future = futureGyr > 0;
    scene.setAge(future ? futureAge : all ? 1e9 : t);
    scene.setLightSphere(future ? futureSphere : all ? 0 : comovingAtLookback(t));
    // The microwave background shows when its light has arrived, and is fainter from inside,
    // where it fills the sky.
    const inside = scene.camera.position.length() < CMB_DISTANCE;
    const cooled = future ? 1 / Math.sqrt(scaleAfter(futureGyr)) : 1;
    scene.setCmbAlpha(state.layers.cmb ? (all ? (inside ? 0.55 : 0.9) : 0.12) * cooled : 0);
    const selected =
      state.selection && state.selection.kind !== "cmb" ? positionOf(state.selection) : null;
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
  if (!wanted) scene.flyTo([0, 0, 0], VIEW, arrived ? 5200 : 3200);
  warpReady();
  setupTour(LEVEL, {
    home() {
      if (state.selection) select(null);
      scene.flyTo([0, 0, 0], VIEW, 5200);
    },
    quasar: () => select(fromKey("J0313−1806"), true),
    cmb: () => select({ kind: "cmb", k: 0 }, true),
  });
  if (wanted) select(wanted, true);
  window.__universe = { scene, state, Q, select };
}

declare global {
  interface Window {
    __universe?: unknown;
  }
}

main().catch((error: Error) => {
  console.error(error);
  element("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${escapeHtml(error.message)}</p>`;
});

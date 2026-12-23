/* ORBIT, level 3: the stars and their planets. Wires the data, the two clocks (the stars' motion
   over a hundred thousand years, and the exoplanets by year of discovery), the scene, the labels,
   the side panel and the charts. Same controls and look as levels 1 and 2. */

import type { CentreFile, NearbyHole } from "../black-holes/data.ts";
import { lin } from "../solar-system/scene.ts";
import { groupTabs } from "../solar-system/groups.ts";
import { setPartGroups } from "../shared/parts.ts";
import { starGroupOf } from "./groups.ts";
import {
  type Label,
  Labeller,
  STILL,
  type SearchEntry,
  type Selection,
  type StoryTry,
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
  sameSelection,
  setupPanels,
  setupPointer,
  setupSearch,
  story,
  writeHash,
} from "../shared/explorer.ts";
import { EN, LOCALE, cite, tr } from "../shared/language.ts";
import type { Group } from "../shared/linked-charts.ts";
import { PlayClock } from "../shared/play-clock.ts";
import { setupTour } from "../shared/tour.ts";
import { arrival, edges, setupNav, warpReady, warpTo } from "../shared/warp.ts";
import {
  EPOCH,
  LY_PER_PC,
  type Planets,
  closestApproach,
  linkPlanets,
  starAt as starAtYear,
  systemAt,
  unpackStars,
} from "./catalogue.ts";
import { type Filter, type FilterValue, type Rectangle, StarCharts } from "./charts.ts";
import type { Exoplanets, StarMeta, StarName } from "./data.ts";
import { Radio, bubbleRadius } from "./radio.ts";
import { KMS_PC_YR, StarScene } from "./scene.ts";
import { closePasses, encountersHtml, neighbours } from "./encounters.ts";
import { seenHtml } from "./lighttime.ts";
import { illusionHtml, shapeSegments, sideOf } from "./illusion.ts";
import { apexHtml, solarMotion } from "./apex.ts";
import { parallaxHtml, parallaxSvg } from "./parallax.ts";
import { betaOf, shipOut, travelHtml } from "./travel.ts";
import { foundHtml } from "./found.ts";
import { discoveredHtml } from "./discovered.ts";
import { neighbourRecords, neighbourRecordsHtml, properMotion } from "./neighbour-records.ts";
import { standHtml, standOut } from "./stand.ts";
import { lifeHtml, lifeOut, massOf, sliderOf } from "./life.ts";
import {
  ageYears,
  birthHtml,
  birthInfo,
  birthOrExample,
  birthOut,
  parseBirth,
  saveBirth,
  savedBirth,
} from "./birth.ts";
import {
  BEHIND,
  Constellations,
  EYE_LIMIT,
  SKY_MAX,
  SkyView,
  type Viewpoint,
  galacticDirection,
} from "./sky.ts";
import {
  LIGHT_YEARS,
  METHOD_COLORS,
  METHOD_NAMES,
  TYPE_COLORS,
  TYPE_NAMES,
  TYPE_ONE,
  inYears,
  lightYears,
  luminosity,
  luminosityText,
  planetsWord,
  starColor,
  temperature,
  yearText,
} from "./words.ts";

const LEVEL = 3;
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const NOW = 1970 + Date.now() / (365.2425 * 864e5);
const YEAR_NOW = new Date().getUTCFullYear();
/** The stars' clock runs a hundred thousand years each way. */
const SPAN = 100000;
const SUN = { magnitude: 4.67, colour: 0.82 };
const PARSEC_M = 3.085677581491367e16;
type Mode = "stars" | "planets";
const MODE_VIEW: Record<Mode, number> = { stars: 260, planets: 5200 };
const SPEEDS: Record<Mode, readonly (readonly [number, string, string])[]> = {
  stars: EN
    ? [
        [0, "❚❚", "Pause (space)"],
        [100, "100 yr/s", "A hundred years per second (2)"],
        [1000, "1,000 yr/s", "A thousand years per second (3)"],
        [10000, "10,000 yr/s", "Ten thousand years per second (4)"],
      ]
    : [
        [0, "❚❚", "Pause (mellomrom)"],
        [100, "100 år/s", "Hundre år per sekund (2)"],
        [1000, "1 000 år/s", "Tusen år per sekund (3)"],
        [10000, "10 000 år/s", "Ti tusen år per sekund (4)"],
      ],
  planets: EN
    ? [
        [0, "❚❚", "Pause (space)"],
        [1, "1 yr/s", "One year per second (2)"],
        [3, "3 yr/s", "Three years per second (3)"],
      ]
    : [
        [0, "❚❚", "Pause (mellomrom)"],
        [1, "1 år/s", "Ett år per sekund (2)"],
        [3, "3 år/s", "Tre år per sekund (3)"],
      ],
};
const RINGS_LY = [10, 50, 100, 200, 326, 1000, 3000, 10000];
const LOCKED = tr("Mål låst", "Target locked");
const SUN_NAME = tr("Sola", "The Sun");
const SUN_WORD = tr("sola", "the Sun");
const SOLAR_MASSES = tr("solmasser", "solar masses");
const FROM_ENGLISH = "fra engelsk Wikipedia";
/** Only an article about a star or a planetary system: a name like Castor or Mira also means
    other things. */
const ABOUT_STARS =
  /stjerne|stjernebilde|dvergstjerne|planet|\bstar\b|stellar|binary|dwarf|giant|exoplanet|system|svart hull|black hole/i;

// ---------- the black holes of the Milky Way (level 5's files) ----------
type HoleKind = NearbyHole["kind"] | "supermassive";
interface Hole extends Omit<NearbyHole, "kind"> {
  kind: HoleKind;
}
const HOLE_KIND: Record<HoleKind, string> = EN
  ? {
      dormant: "Dormant black hole",
      "x-ray": "Black hole in an X-ray binary",
      supermassive: "Supermassive black hole",
    }
  : {
      dormant: "Sovende svart hull",
      "x-ray": "Svart hull i en røntgendobbeltstjerne",
      supermassive: "Supermassivt svart hull",
    };
const HOLE_NOTE: Record<HoleKind, string> = EN
  ? {
      dormant:
        "No gas falls in, so the hole is completely dark. Gaia found it because the companion star wobbles back and forth round something invisible and heavy.",
      "x-ray":
        "The hole tears gas off a companion star. The gas gets so hot before it falls in that it shines in X-rays. BlackCAT has both confirmed black holes and candidates.",
      supermassive:
        "The centre of the Milky Way. The stars round it move in orbits that only such a heavy, small object can hold.",
    }
  : {
      dormant:
        "Ingen gass faller inn, så hullet er helt mørkt. Gaia fant det fordi følgestjernen vugger fram og tilbake rundt noe usynlig og tungt.",
      "x-ray":
        "Hullet river gass av en følgestjerne. Gassen blir så varm før den faller inn at den lyser i røntgen. BlackCAT har både bekreftede svarte hull og kandidater.",
      supermassive:
        "Sentrum av Melkeveien. Stjernene rundt det går i baner som bare et så tungt og lite objekt kan holde.",
    };
async function loadHoles(): Promise<Hole[]> {
  const [nearby, centre] = await Promise.all([
    file<NearbyHole[]>("nearby"),
    file<CentreFile>("centre"),
  ]);
  const holes: Hole[] = nearby ?? [];
  if (centre) {
    const { distance, mass, position } = centre.sagittarius;
    holes.push({
      name: "Sagittarius A*",
      catalogue: null,
      wiki: "Sagittarius A*",
      distance,
      approximate: false,
      mass,
      position,
      source: "Gillessen mfl. 2017",
      kind: "supermassive",
    });
  }
  return holes;
}

type Kind = "sun" | "star" | "system" | "hole";
type Pick = Selection<Kind>;
const SUN_PICK: Pick = { kind: "sun", k: 0 };

/** What a link may ask for, with the Norwegian keys of older links. */
function linkParams(hash: URLSearchParams) {
  const mode = hash.get("mode") ?? (hash.get("modus") === "planeter" ? "planets" : null);
  return {
    mode: (mode === "planets" ? "planets" : "stars") as Mode,
    select: hash.get("select") ?? hash.get("velg"),
    sky: hash.get("sky") ?? hash.get("himmel"),
    holes: (hash.get("holes") ?? hash.get("svarte")) === "1",
    radio: hash.get("radio") === "1",
  };
}
const LEGACY_KEYS = ["velg", "modus", "himmel", "svarte"];
function editHash(change: (h: URLSearchParams) => void) {
  const h = new URLSearchParams(location.hash.slice(1));
  for (const key of LEGACY_KEYS) h.delete(key);
  change(h);
  writeHash(h);
}
const setOrDelete = (h: URLSearchParams, key: string, value: string | null) => {
  if (value === null) h.delete(key);
  else h.set(key, value);
};

const file = <T>(name: string) => getJson<T>(`black-holes/${name}`).catch(() => null);
const bytes = async (name: string) => {
  const r = await fetch(`data/stars/${name}`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.arrayBuffer();
};
const plusSun = (a: Float32Array, size: number, last: ArrayLike<number>) => {
  const out = new Float32Array(a.length + size);
  out.set(a);
  out.set(last, a.length);
  return out;
};
const within = (x: number, r: readonly number[]) => x >= r[0] && x < r[1];
const inBox = (x: number, y: number, b: Rectangle) =>
  x >= Math.min(...b.x) && x <= Math.max(...b.x) && y >= Math.min(...b.y) && y <= Math.max(...b.y);
const span = (r: readonly number[], unit: string, f: Intl.NumberFormat = fmt) =>
  `${f.format(Math.min(...r))}–${f.format(Math.max(...r))}${unit}`;
const asPoint = (p: number[] | null) => (p ? ([p[0], p[1], p[2]] as const) : null);
const liveBox = (labels: readonly string[]) =>
  `<div class="live" id="live">${labels.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;
const english = (title: string | null): StoryTry | null =>
  title ? ["en", title, FROM_ENGLISH] : null;
const norwegian = (title: string | null): StoryTry | null => (title ? ["no", title] : null);
const periodText = (days: number | null) =>
  days === null
    ? "–"
    : days < 1000
      ? `${fmt3.format(days)} d`
      : `${fmt3.format(days / 365.25)} ${tr("år", "yr")}`;
const origin = (_: number, out: number[]) => {
  out.fill(0);
  return true;
};

const factOf = <T>(x: T | null, show: (v: T) => string, label: string, html = false) =>
  x === null || x === 0 || x === "" ? null : ([label, show(x), html] as const);

async function main() {
  if (STILL) document.body.classList.add("still");
  const [meta, named, exoplanets, starBytes, holes] = await Promise.all([
    getJson<StarMeta>("stars/meta"),
    getJson<StarName[]>("stars/names"),
    getJson<Exoplanets>("stars/exoplanets"),
    bytes("stars.bin"),
    loadHoles(),
  ]);
  const link = linkParams(new URLSearchParams(location.hash.slice(1)));
  const F = meta.flags;

  // ---------- the stars and the exoplanets ----------
  const S = unpackStars(meta, starBytes);
  const { n } = S;
  const nameOfStar = new Map(named.map(([i, name, short]) => [i, { name, short }]));
  const Y = exoplanets.systems;
  const nSystems = Y.name.length;
  const P: Planets = { ...exoplanets.planets, n: exoplanets.planets.name.length };
  const { planetsOf, systemOfStar } = linkPlanets(Y, P);
  const methods: Group[] = METHOD_NAMES.map((name, k) => ({ name, color: METHOD_COLORS[k] }));
  const types: Group[] = TYPE_NAMES.map((name, k) => ({ name, color: TYPE_COLORS[k] }));

  // ---------- scene ----------
  const scene = new StarScene(element("#gl"), { still: STILL });
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set(starColor(S.colour[i]), i * 3);
  // One more point after the stars: the Sun, drawn as a star when the sky is seen from another.
  scene.setStars(
    n + 1,
    plusSun(S.position, 3, [0, 0, 0]),
    plusSun(S.velocity, 3, [0, 0, 0]),
    plusSun(S.magnitude, 1, [SUN.magnitude]),
    plusSun(colors, 3, starColor(SUN.colour)),
  );
  scene.setStarOn(n, false);
  // The stars farther out than 100 parsecs that are there only because the eye can see them from
  // the Earth: shown only in the sky seen from a star.
  const skyOnly: number[] = [];
  const skyOnlyMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (S.flags[i] & F.outside && !(S.flags[i] & F.named)) {
      skyOnly.push(i);
      skyOnlyMask[i] = 1;
    }
  }
  scene.setStarsOn(skyOnly, false);
  scene.setGrid(RINGS_LY.map((ly) => ly / LY_PER_PC));
  // Markers: 0 the Sun, 1 the selected star (drawn exactly; its own point is hidden), 2.. the
  // planetary systems.
  const M0 = 2;
  const markerColors = new Float32Array((M0 + nSystems) * 3);
  const markerSizes = new Float32Array(M0 + nSystems);
  markerColors.set(lin("#fff1d6"), 0);
  markerSizes[0] = 7;
  for (let k = 0; k < nSystems; k++)
    markerColors.set(lin(METHOD_COLORS[Y.method[k]]), (M0 + k) * 3);
  scene.setMarkers(markerColors, markerSizes);
  scene.setMarker(0, [0, 0, 0]);
  for (let k = 0; k < nSystems; k++) scene.setMarker(M0 + k, systemAt(Y, k));
  scene.setHoleMarkers(Math.max(1, holes.length), 18);
  holes.forEach((h, k) => scene.setHoleMarker(k, h.position));
  const showHoleMarks = (on: boolean) => {
    if (scene.holeMarks) scene.holeMarks.visible = on;
  };
  showHoleMarks(false);

  // ---------- clocks ----------
  const clocks: Record<Mode, PlayClock> = {
    stars: new PlayClock({ min: NOW - SPAN, max: NOW + SPAN, now: NOW, speedBefore: 1000 }),
    planets: new PlayClock({ min: 1989, max: YEAR_NOW + 0.999, now: YEAR_NOW + 0.999 }),
  };
  const state = {
    mode: "stars" as Mode,
    selection: null as Pick | null,
    following: false,
    filters: {} as Partial<Record<Filter, FilterValue>>,
    hiddenMethods: new Set<number>(),
    holes: false,
    radio: false,
  };
  const clock = () => clocks[state.mode];
  const starYear = () => clocks.stars.value();
  const planetYear = () => clocks.planets.value();
  const year = element<HTMLInputElement>("#year");
  function setSpeed(speed: number) {
    const c = clock();
    // Playing the discoveries from the end starts them from the beginning.
    if (speed > 0 && state.mode === "planets" && c.value() >= c.max - 0.01) c.set(c.min);
    c.setSpeed(speed);
    elements("#warp button[data-w]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.w) === speed)),
    );
  }
  function backToNow() {
    clock().set(clock().now);
    setSpeed(0);
  }
  function showSpeeds() {
    element("#warp").innerHTML =
      SPEEDS[state.mode]
        .map(
          ([w, label, title]) =>
            `<button type="button" data-w="${w}" title="${title}">${label}</button>`,
        )
        .join("") +
      `<button type="button" data-now title="${tr("Tilbake til i dag (N)", "Back to today (N)")}">${tr("I DAG", "TODAY")}</button>`;
    const c = clock();
    year.min = String(c.min);
    year.max = String(c.max);
    year.step = state.mode === "stars" ? "10" : "0.01";
    setSpeed(c.speed);
  }

  // ---------- positions ----------
  const starAt = (i: number, out = [0, 0, 0]) => starAtYear(S, i, starYear() - EPOCH, out);
  function positionOf(sel: Pick, out = [0, 0, 0]): number[] | null {
    if (sel.kind === "sun") return out.fill(0);
    if (sel.kind === "star") return starAt(sel.k, out);
    if (sel.kind === "hole") {
      out.splice(0, 3, ...holes[sel.k].position);
      return out;
    }
    return systemAt(Y, sel.k, out);
  }
  // Every star on the CPU at the year shown, for pointing and clicking.
  const cache = new Float32Array(n * 3);
  let cacheAt = -1;
  let cacheYear = NaN;
  function starCache() {
    const t = starYear() - EPOCH;
    if (performance.now() - cacheAt < 300 && Math.abs(t - cacheYear) < 5) return cache;
    const k = t * KMS_PC_YR;
    for (let i = 0; i < n * 3; i++) cache[i] = S.position[i] + S.velocity[i] * k;
    cacheAt = performance.now();
    cacheYear = t;
    return cache;
  }

  // ---------- filters ----------
  const filter = <T extends FilterValue>(key: Filter) => (state.filters[key] ?? null) as T | null;
  const STAR_FILTERS: Filter[] = ["distance", "hr", "type", "speed"];
  const PLANET_FILTERS: Filter[] = ["years", "massPeriod", "method", "radius"];
  const starFiltered = () => STAR_FILTERS.some((key) => filter(key) !== null);
  function passStar(i: number, except: Filter | null) {
    if (!S.inSample[i]) return !starFiltered();
    const type = filter<number>("type");
    const distance = filter<[number, number]>("distance");
    const speed = filter<[number, number]>("speed");
    const hr = filter<Rectangle>("hr");
    if (except !== "type" && type !== null && S.type[i] !== type) return false;
    if (except !== "distance" && distance && !within(S.distance[i] * LY_PER_PC, distance))
      return false;
    if (except !== "speed" && speed && !within(S.speed[i], speed)) return false;
    if (except !== "hr" && hr && !(S.inHr[i] && inBox(S.colour[i], S.magnitude[i], hr)))
      return false;
    return true;
  }
  function passPlanet(i: number, except: Filter | null) {
    const m = P.method[i];
    const method = filter<number>("method");
    const years = filter<[number, number]>("years");
    const massPeriod = filter<Rectangle>("massPeriod");
    const radius = filter<[number, number]>("radius");
    if (except !== "years" && P.year[i] > planetYear()) return false;
    if (except !== "method" && (state.hiddenMethods.has(m) || (method !== null && m !== method)))
      return false;
    if (except !== "years" && years && (P.year[i] < years[0] || P.year[i] > years[1])) return false;
    if (except !== "massPeriod" && massPeriod) {
      const [period, mass] = [P.period[i], P.mass[i]];
      if (period === null || mass === null || !inBox(period, mass, massPeriod)) return false;
    }
    if (except !== "radius" && radius) {
      const r = P.radius[i];
      if (r === null || !within(r, radius)) return false;
    }
    return true;
  }

  const visible = new Float32Array(n);
  const systemVisible = new Uint8Array(nSystems);
  let charts: StarCharts | null = null;
  let lastPlanetYear = -1;
  const shown = element("#shown");
  function apply() {
    if (state.mode === "stars") {
      let count = 0;
      for (let i = 0; i < n; i++) {
        visible[i] = passStar(i, null) ? 1 : 0;
        if (visible[i] && S.inSample[i]) count++;
      }
      scene.setStarVisible(visible);
      scene.setStarFloor(starFiltered() ? 0.45 : 0.05);
      markerSizes.fill(0, M0);
      shown.innerHTML = `<b>${fmt.format(count)}</b> ${tr("av", "of")} ${fmt.format(meta.inSample)} ${tr("stjerner", "stars")}`;
      const result = charts?.updateStars(S, passStar, types, filter<number>("type"));
      if (result) {
        element("#speed-note").textContent = tr(
          `km/s i forhold til sola, bare de ${fmt.format(result.known)} med kjent fart i alle retninger`,
          `km/s relative to the Sun, only the ${fmt.format(result.known)} with known speed in every direction`,
        );
      }
    } else {
      systemVisible.fill(0);
      let planets = 0;
      for (let i = 0; i < P.n; i++) {
        if (!passPlanet(i, null)) continue;
        systemVisible[P.system[i]] = 1;
        planets++;
      }
      let systems = 0;
      for (let k = 0; k < nSystems; k++) {
        markerSizes[M0 + k] = systemVisible[k] && Y.x[k] !== null ? 5.5 : 0;
        systems += systemVisible[k];
      }
      shown.innerHTML = tr(
        `<b>${fmt.format(planets)}</b> planeter i ${fmt.format(systems)} systemer`,
        `<b>${fmt.format(planets)}</b> planets in ${fmt.format(systems)} systems`,
      );
      const result = charts?.updatePlanets(
        P,
        passPlanet,
        methods,
        filter<number>("method"),
        planetYear(),
        YEAR_NOW,
      );
      if (result) {
        element("#radius-note").textContent = tr(
          `× jorda, bare de ${fmt.format(result.measured)} med målt radius`,
          `× Earth, only the ${fmt.format(result.measured)} with a measured radius`,
        );
      }
      lastPlanetYear = Math.floor(planetYear());
    }
    markSelected();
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
    if (state.mode === "stars") {
      const type = filter<number>("type");
      legend.innerHTML = types
        .map(
          (t, k) =>
            `<button type="button" class="lg" data-type="${k}" aria-pressed="${type === null || type === k}"><i style="background:${t.color}"></i>${escapeHtml(t.name)}<span>${fmt.format(meta.perType[k])}</span></button>`,
        )
        .join("");
    } else {
      const per = methods.map(() => 0);
      for (let i = 0; i < P.n; i++) per[P.method[i]]++;
      legend.innerHTML = methods
        .map(
          (m, k) =>
            `<button type="button" class="lg" data-method="${k}" aria-pressed="${!state.hiddenMethods.has(k)}"><i style="background:${m.color}"></i>${escapeHtml(m.name)}<span>${fmt.format(per[k])}</span></button>`,
        )
        .join("");
    }
  }
  legend.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button");
    if (!button) return;
    if (button.dataset.type) {
      const k = Number(button.dataset.type);
      state.filters.type = filter<number>("type") === k ? null : k;
    } else if (button.dataset.method) {
      const k = Number(button.dataset.method);
      if (state.hiddenMethods.has(k)) state.hiddenMethods.delete(k);
      else state.hiddenMethods.add(k);
    }
    apply();
  });

  const EARTHS = tr(" × jorda", " × Earth");
  const chips = element("#chips");
  function showChips() {
    const list: [Filter | "all", string][] = [];
    const distance = filter<[number, number]>("distance");
    const hr = filter<Rectangle>("hr");
    const type = filter<number>("type");
    const speed = filter<[number, number]>("speed");
    const years = filter<[number, number]>("years");
    const massPeriod = filter<Rectangle>("massPeriod");
    const method = filter<number>("method");
    const radius = filter<[number, number]>("radius");
    if (state.mode === "stars") {
      if (distance)
        list.push([
          "distance",
          `${tr("Avstand", "Distance")} ${span(distance, ` ${LIGHT_YEARS}`)}`,
        ]);
      if (hr) {
        list.push([
          "hr",
          `${tr("Farge", "Colour")} ${span(hr.x, "", fmt1)}, ${tr("lysstyrke", "magnitude")} ${span(hr.y, "", fmt1)}`,
        ]);
      }
      if (type !== null) list.push(["type", `Type: ${TYPE_NAMES[type]}`]);
      if (speed) list.push(["speed", `${tr("Fart", "Speed")} ${span(speed, " km/s")}`]);
    } else {
      if (years) {
        list.push([
          "years",
          `${tr("Funnet", "Found")} ${Math.round(years[0])}–${Math.round(years[1])}`,
        ]);
      }
      if (massPeriod) {
        list.push([
          "massPeriod",
          `${tr("Omløpstid", "Period")} ${span(massPeriod.x, " d", fmt3)}, ${tr("masse", "mass")} ${span(massPeriod.y, EARTHS, fmt3)}`,
        ]);
      }
      if (method !== null)
        list.push(["method", `${tr("Metode", "Method")}: ${methods[method].name}`]);
      if (radius) list.push(["radius", `Radius ${span(radius, EARTHS, fmt1)}`]);
    }
    if (list.length > 1) list.push(["all", tr("Nullstill", "Reset")]);
    chips.innerHTML = list
      .map(([key, text]) =>
        key === "all"
          ? `<button type="button" class="chip ghost" data-clear="all">${text}</button>`
          : `<button type="button" class="chip" data-clear="${key}" title="${tr("Fjern filteret", "Remove the filter")}">${escapeHtml(text)} <span aria-hidden="true">×</span></button>`,
      )
      .join("");
  }
  function clearFilters(keys: readonly Filter[]) {
    for (const key of keys) {
      state.filters[key] = null;
      charts?.clearFilter(key);
    }
  }
  chips.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-clear]");
    if (!button) return;
    const key = button.dataset.clear;
    const all = state.mode === "stars" ? STAR_FILTERS : PLANET_FILTERS;
    clearFilters(key === "all" ? all : all.filter((k) => k === key));
    apply();
  });

  // ---------- modes ----------
  function setMode(mode: Mode, fly = true) {
    state.mode = mode;
    editHash((h) => setOrDelete(h, "mode", mode === "stars" ? null : mode));
    elements("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    scene.setStarDim(mode === "stars" ? 1 : 0.3);
    showSpeeds();
    if (fly && !state.selection) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    showSide();
  }
  element("#mode").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-mode]");
    if (!button || button.dataset.mode === state.mode) return;
    if (sky) exitSky();
    if (state.selection && state.selection.kind !== "sun") select(null);
    setMode(button.dataset.mode as Mode);
  });

  // ---------- names and labels ----------
  const systemName = (k: number) => (Y.iau[k] ? `${Y.iau[k]} (${Y.name[k]})` : Y.name[k]);
  let ids: BigInt64Array | null = null;
  // Well-known stars without an official name, by their Gaia DR3 number.
  const KNOWN = new Map([
    [4270814637616488064n, "Gliese 710"],
    [1926461164913660160n, "Ross 248"],
    [1129149723913123456n, "Gliese 445"],
    [1872046574983497216n, "61 Cygni"],
  ]);
  const starName = (i: number) => {
    const system = systemOfStar.get(i);
    const id = ids?.[i];
    return (
      nameOfStar.get(i)?.name ??
      (system === undefined ? (id === undefined ? null : (KNOWN.get(id) ?? null)) : Y.name[system])
    );
  };
  const idText = (i: number) => {
    const id = ids?.[i];
    if (id === undefined) return tr("Stjerne", "Star");
    return id < 0n ? `HIP ${-id}` : `Gaia DR3 ${id}`;
  };
  async function loadIds() {
    ids ??= new BigInt64Array(await bytes("ids.bin"));
    return ids;
  }
  const nameOf = (sel: Pick) =>
    sel.kind === "sun"
      ? SUN_NAME
      : sel.kind === "hole"
        ? holes[sel.k].name
        : sel.kind === "system"
          ? (Y.iau[sel.k] ?? Y.name[sel.k])
          : (starName(sel.k) ?? idText(sel.k));

  const labeller = new Labeller(scene);
  const sunLabel: Label = { el: labeller.make(tr("Sola", "Sun"), "sun") };
  const starLabels = named.map(([k, name]) => ({
    k,
    label: { el: labeller.make(name, "planet") },
  }));
  const systemLabels: { k: number; label: Label }[] = [];
  for (let k = 0; k < nSystems; k++) {
    const d = Y.distance[k];
    if (Y.iau[k] || (d !== null && d < 15)) {
      systemLabels.push({ k, label: { el: labeller.make(Y.iau[k] ?? Y.name[k], "craft") } });
    }
  }
  const selectedLabel: Label = { el: labeller.make("", "planet") };
  const ringLabels = RINGS_LY.map((ly) => ({
    point: [0, -ly / LY_PER_PC, 0] as const,
    el: labeller.make(
      ly === 326
        ? tr("326 lysår, utvalgets kant", "326 light years, the edge of the sample")
        : `${fmt.format(ly)} ${LIGHT_YEARS}`,
      "dwarf",
    ),
  }));
  const centreLabel: Label = {
    el: labeller.make(
      tr(
        "→ mot sentrum av Melkeveien, 26 000 lysår",
        "→ towards the centre of the Milky Way, 26,000 light years",
      ),
      "dwarf",
    ),
  };
  const holeLabels = holes.map((h, k) => ({ k, label: { el: labeller.make(h.name, "bh") } }));
  const fixedLabels: Label[] = [
    sunLabel,
    ...starLabels.map((l) => l.label),
    ...systemLabels.map((l) => l.label),
    selectedLabel,
    ...ringLabels,
    centreLabel,
    ...holeLabels.map((l) => l.label),
  ];
  let constellations: Constellations | null = null;
  let radio: Radio | null = null;
  const isSelected = (kind: Kind, k: number) =>
    state.selection?.kind === kind && state.selection.k === k;

  function drawLabels() {
    labeller.begin([...fixedLabels, ...(constellations?.list ?? []), ...(radio?.allLabels ?? [])]);
    if (sky) {
      sky.putLabels(labeller, sunLabel, starLabels);
      return;
    }
    const camera = scene.camera.position;
    const view = camera.distanceTo(scene.controls.target);
    if (state.selection) {
      selectedLabel.el.textContent = nameOf(state.selection);
      labeller.put(selectedLabel, asPoint(positionOf(state.selection)), true);
    }
    labeller.put(sunLabel, [0, 0, 0], true);
    if (state.radio && radio) {
      radio.putLabels(
        labeller,
        starYear(),
        state.selection?.kind === "star" ? state.selection.k : -1,
      );
    }
    if (state.holes) {
      for (const { k, label } of holeLabels) {
        if (!isSelected("hole", k)) labeller.put(label, asPoint(holes[k].position), true);
      }
    }
    if (state.mode === "stars") {
      // Named stars, the brightest as seen from the camera first.
      const lit: [number, Label, number[]][] = [];
      for (const { k, label } of starLabels) {
        if (isSelected("star", k) || !visible[k]) continue;
        const p = starAt(k);
        const d = Math.hypot(p[0] - camera.x, p[1] + camera.z, p[2] - camera.y);
        lit.push([S.magnitude[k] + 5 * Math.log10(Math.max(d, 1e-3)) - 5, label, p]);
      }
      lit.sort((a, b) => a[0] - b[0]);
      let count = 0;
      for (const [, label, p] of lit) if (count < 40 && labeller.put(label, asPoint(p))) count++;
    } else {
      const near = systemLabels
        .flatMap(({ k, label }) => {
          const p = systemVisible[k] && !isSelected("system", k) ? systemAt(Y, k) : null;
          return p
            ? [[Math.hypot(p[0] - camera.x, p[1] + camera.z, p[2] - camera.y), label, p] as const]
            : [];
        })
        .sort((a, b) => a[0] - b[0]);
      let count = 0;
      for (const [, label, p] of near) if (count < 30 && labeller.put(label, asPoint(p))) count++;
    }
    for (const r of ringLabels) {
      if (-r.point[1] > view * 0.05 && -r.point[1] < view * 1.6) labeller.put(r, r.point);
    }
    labeller.put(centreLabel, [Math.min(view * 0.7, 9000), 0, 0]);
  }

  // ---------- locking a target ----------
  const panel = element("#side");
  setPartGroups({ tabs: groupTabs(), of: starGroupOf });
  const reticle = element("#reticle");
  const keyOf = (sel: Pick) =>
    sel.kind === "sun"
      ? "Sun"
      : sel.kind === "hole"
        ? `hole:${holes[sel.k].name}`
        : sel.kind === "system"
          ? `system:${Y.name[sel.k]}`
          : (starName(sel.k) ?? `star:${sel.k}`);
  /** A selection from a link, also with the Norwegian keys of older links. */
  function fromKey(key: string | null): Pick | null {
    if (!key) return null;
    if (key === "Sun" || key === "Sola") return SUN_PICK;
    const [prefix, rest] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
    if (prefix === "hole" || prefix === "bh") {
      const k = holes.findIndex((h) => h.name === rest);
      return k >= 0 ? { kind: "hole", k } : null;
    }
    if (prefix === "system" || prefix === "sys") {
      const k = Y.name.indexOf(rest);
      return k >= 0 ? { kind: "system", k } : null;
    }
    if (prefix === "star" || prefix === "stjerne") {
      const k = Number(rest);
      return k >= 0 && k < n ? { kind: "star", k } : null;
    }
    const hit = named.find(([, name]) => name.toLowerCase() === key.toLowerCase());
    return hit ? { kind: "star", k: hit[0] } : null;
  }
  let shownStar = -1;
  function markSelected() {
    if (shownStar >= 0) scene.setStarOn(shownStar, true);
    shownStar = state.selection?.kind === "star" ? state.selection.k : -1;
    if (shownStar >= 0) {
      scene.setStarOn(shownStar, false);
      markerColors.set(colors.subarray(shownStar * 3, shownStar * 3 + 3), 3);
      markerSizes[1] = sky ? 0 : 9;
    } else markerSizes[1] = 0;
    if (sky && sky.viewpoint.i >= 0) scene.setStarOn(sky.viewpoint.i, false);
    markerSizes[0] = sky ? 0 : 7;
    scene.setMarkerColors(markerColors);
    scene.setMarkerSizes(markerSizes);
  }
  const sameOrSun = (a: Pick | null, b: Pick | null) =>
    sameSelection(a, b) || (a?.kind === "sun" && b?.kind === "sun");
  function select(sel: Pick | null, fly = false) {
    if (sky && !sameOrSun(sel, sky.selection)) exitSky(false);
    if (state.following && !sel) toggleFollow(false);
    state.selection = sel;
    editHash((h) => setOrDelete(h, "select", sel ? keyOf(sel) : null));
    reticle.hidden = !sel;
    markSelected();
    if (!sel) {
      showSide();
      return;
    }
    void showDossier(sel);
    const p = positionOf(sel);
    if (fly && p) {
      scene.flyTo(p, viewDistance(sel, p));
      toggleFollow(true);
    }
  }
  /** How close to come: near enough to see the neighbourhood. */
  const viewDistance = (sel: Pick, p: readonly number[]) =>
    sel.kind === "sun"
      ? 6
      : Math.max(
          sel.kind === "system" ? 2 : sel.kind === "hole" ? 8 : 1.2,
          Math.hypot(...p) * 0.06,
        );
  function toggleFollow(on = !state.following) {
    state.following = on && Boolean(state.selection);
    elements('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = followLabel(state.following);
    });
    scene.setPivot(state.following ? { minDistance: 0.002, follow: true } : { minDistance: 0.002 });
  }

  // ---------- the sky seen from a star ----------
  let sky: SkyView<Pick> | null = null;
  let skyLinesOn = true;
  function viewpointOf(sel: Pick | null): Viewpoint | null {
    if (!sel) return null;
    if (sel.kind === "sun") return { i: -1, at: (out) => out.fill(0) };
    const i = sel.kind === "star" ? sel.k : sel.kind === "system" ? Y.star[sel.k] : -2;
    if (i >= 0) return S.distance[i] <= SKY_MAX ? { i, at: (out) => starAt(i, out) } : null;
    const p = sel.kind === "system" ? systemAt(Y, sel.k) : null;
    if (!p || Math.hypot(...p) > SKY_MAX) return null;
    return { i: -2, at: (out) => out.splice(0, 3, ...p) && out };
  }
  const skyButton = (sel: Pick) =>
    viewpointOf(sel)
      ? `<button type="button" class="btn" data-act="sky" title="${tr("Se himmelen slik den ser ut herfra", "See the sky as it looks from here")}">${sel.kind === "sun" ? tr("Himmelen fra jorda", "The sky from the Earth") : tr("Himmelen herfra", "The sky from here")}</button>`
      : "";

  async function enterSky(sel: Pick) {
    const viewpoint = viewpointOf(sel);
    if (!viewpoint) return;
    if (state.mode !== "stars") setMode("stars", false);
    if (!sameOrSun(sel, state.selection)) select(sel);
    toggleFollow(false);
    constellations ??= await Constellations.load(S, labeller);
    if (!scene.skyPositions) scene.setSkyLines(constellations.segments.length / 2);
    await loadIds();
    if (sky) exitSky(false);
    sky = new SkyView({ scene, S, starAt }, constellations, sel, viewpoint, skyLinesOn);
    editHash((h) => {
      h.set("sky", keyOf(sel));
      h.delete("select");
    });
    scene.setSky(true);
    scene.setStarsOn(skyOnly, true);
    scene.setStarOn(n, viewpoint.i !== -1);
    scene.setStarsOn(sky.companions, false);
    showHoleMarks(false);
    document.body.classList.add("sky");
    markSelected();
    // Look towards the Sun; from the Earth, towards Orion.
    const p = viewpoint.at([0, 0, 0]);
    const d = Math.hypot(...p);
    const look =
      viewpoint.i === -1 || d < 1e-6 ? galacticDirection(83.8, -1.2) : p.map((x) => -x / d);
    scene.controls.target.set(p[0], p[2], -p[1]);
    scene.camera.position.set(
      p[0] - look[0] * BEHIND,
      p[2] - look[2] * BEHIND,
      -p[1] + look[1] * BEHIND,
    );
    scene.controls.minDistance = 0;
    showSkyPanel();
    showSkyLive();
  }
  function exitSky(back = true) {
    if (!sky) return;
    const was = sky;
    sky = null;
    scene.setSky(false);
    scene.setStarsOn(skyOnly, false);
    scene.setStarOn(n, false);
    if (was.viewpoint.i >= 0) scene.setStarOn(was.viewpoint.i, true);
    scene.setStarsOn(was.companions, true);
    showHoleMarks(state.holes);
    document.body.classList.remove("sky");
    markSelected();
    editHash((h) => {
      h.delete("sky");
      if (state.selection) h.set("select", keyOf(state.selection));
    });
    if (!back) return;
    // Pull out from the star.
    const p = was.viewpoint.at([0, 0, 0]);
    scene.flyTo(p, state.selection ? viewDistance(state.selection, p) : 6, 2400);
    if (state.selection) {
      toggleFollow(true);
      void showDossier(state.selection);
    } else {
      toggleFollow(false);
      showSide();
    }
  }
  element("#gl").addEventListener(
    "wheel",
    (e) => {
      if (!sky) return;
      e.preventDefault();
      scene.setFov(scene.camera.fov * Math.exp((e.deltaMode === 1 ? 33 : 1) * e.deltaY * 0.0012));
    },
    { passive: false },
  );

  function showSkyPanel() {
    if (!sky) return;
    panel.hidden = false;
    const home = sky.viewpoint.i === -1;
    const title = home
      ? tr("Himmelen fra jorda", "The sky from the Earth")
      : `${tr("Himmelen fra", "The sky from")} ${nameOf(sky.selection)}`;
    const brightest = tr("Klarest", "Brightest");
    const eye = tr("Synlige for øyet", "Visible to the eye");
    panel.innerHTML = `<div class="kicker">${tr("Himmelen herfra", "The sky from here")}</div><h2>${escapeHtml(title)}</h2>
      ${liveBox(home ? [brightest, tr("Nest klarest", "Next brightest"), eye] : [tr("Sola herfra", "The Sun from here"), brightest, eye])}
      <div class="row"><button type="button" class="btn primary" data-act="lines" aria-pressed="${sky.lines}">${tr("Stjernebilder", "Constellations")}</button><button type="button" class="btn ghost" data-act="sky-exit">${tr("Tilbake", "Back")} <kbd>Esc</kbd></button></div>
      <p class="muted">${tr("Dra for å se deg rundt, og rull for å zoome. Spol tiden, så ser du stjernebildene endre seg over hundre tusen år.", "Drag to look round, and scroll to zoom. Run time to watch the constellations change over a hundred thousand years.")}</p>
      ${home ? "" : `<p class="muted">${tr("Strekene er stjernebildene slik vi kjenner dem fra jorda, tegnet mellom de samme stjernene. Jo lenger hjemmefra, jo mer forvridd blir de.", "The lines are the constellations as we know them from the Earth, drawn between the same stars. The farther from home, the more they are bent out of shape.")}</p>`}
      ${sky.companions.size ? `<p class="note">${tr("Utelatt", "Left out")}: ${[...sky.companions].map((i) => escapeHtml(starName(i) ?? idText(i))).join(", ")}. ${tr("Følgestjernen er så nær at avstandene i dataene ikke er presise nok til å vise den riktig herfra.", "The companion is so close that the distances in the data are not precise enough to show it right from here.")}</p>` : ""}
      <p class="note">${tr("Stjerner lenger ute enn 326 lysår er med bare når de er synlige for øyet fra jorda, så herfra kan himmelen være litt tommere enn den egentlig er. Strekene i stjernebildene er fra d3-celestial (Olaf Frohn, BSD-lisens).", "Stars farther out than 326 light years are included only when the eye can see them from the Earth, so from here the sky may be a little emptier than it really is. The constellation lines are from d3-celestial (Olaf Frohn, BSD licence).")}</p>`;
  }
  /** How bright the stars look from here, the brightest, and the Sun among the constellations. */
  const brightStar = ([m, i]: [number, number]) =>
    `${escapeHtml(starName(i) ?? idText(i))} <span class="muted">${fmt1.format(m)}</span>`;
  function showSkyLive() {
    const live = document.querySelector("#live");
    if (!live || !sky) return;
    const { seen: stars, top } = sky.brightest(starCache());
    const q = sky.viewpoint.at([0, 0, 0]);
    const d = Math.hypot(...q);
    const sunMagnitude = d > 0 ? SUN.magnitude + 5 * Math.log10(d) - 5 : -99;
    const home = sky.viewpoint.i === -1;
    const seen = stars + (!home && sunMagnitude < EYE_LIMIT ? 1 : 0);
    const cells: [string, string, boolean?][] = [];
    if (home) {
      cells.push([tr("Klarest", "Brightest"), brightStar(top[0])]);
      cells.push([tr("Nest klarest", "Next brightest"), brightStar(top[1])]);
    } else {
      const constellation = sky.sunIn();
      const where = constellation ? ` ${tr("i", "in")} ${escapeHtml(constellation.name)}` : "";
      const faint =
        sunMagnitude > EYE_LIMIT
          ? ` <span class="muted">${tr("(for svak for øyet)", "(too faint for the eye)")}</span>`
          : "";
      cells.push([
        tr("Sola herfra", "The Sun from here"),
        `${tr("størrelse", "magnitude")} ${fmt1.format(sunMagnitude)}${where}${faint}`,
        true,
      ]);
      cells.push([
        tr("Klarest", "Brightest"),
        sunMagnitude < top[0][0]
          ? `${SUN_NAME} <span class="muted">${fmt1.format(sunMagnitude)}</span>`
          : brightStar(top[0]),
      ]);
    }
    cells.push([tr("Synlige for øyet", "Visible to the eye"), fmt.format(seen)]);
    live.innerHTML = cells
      .map(
        ([k, v, wide]) => `<div${wide ? ' class="wide"' : ""}><span>${k}</span><b>${v}</b></div>`,
      )
      .join("");
  }

  // ---------- who has heard us? ----------
  const radioCounts = () => {
    const r = bubbleRadius(starYear());
    const c = starCache();
    let stars = 0;
    let systems = 0;
    let planets = 0;
    for (let i = 0; i < n; i++) {
      if (S.inSample[i] && c[i * 3] ** 2 + c[i * 3 + 1] ** 2 + c[i * 3 + 2] ** 2 < r * r) stars++;
    }
    for (let k = 0; k < nSystems; k++) {
      const d = Y.distance[k];
      if (d !== null && d < r) {
        systems++;
        planets += planetsOf[k].length;
      }
    }
    return { stars, systems, planets };
  };
  const loadingRadio = Radio.load(S, labeller, starAt).then((loaded) => {
    radio = loaded;
    scene.setRadio(loaded.messages.length);
    scene.showRadio(state.radio);
    return loaded;
  });
  const toggleRadio = element("#toggle-radio");
  async function setRadio(on: boolean) {
    state.radio = on;
    toggleRadio.setAttribute("aria-pressed", String(on));
    editHash((h) => setOrDelete(h, "radio", on ? "1" : null));
    scene.showRadio(on);
    if (on) await loadingRadio;
    if (state.radio !== on) return;
    showSide();
    if (on && !state.selection && !sky) {
      scene.flyTo([0, 0, 0], Math.max(80, bubbleRadius(starYear()) * 4.5));
    }
  }
  toggleRadio.addEventListener("click", () => void setRadio(!state.radio));

  // ---------- the side panel ----------
  let storyFor: Pick | null = null;
  function tell(sel: Pick, tries: readonly (StoryTry | null)[], none: string) {
    storyFor = sel;
    void story(
      tries.filter((t): t is StoryTry => Boolean(t?.[1])),
      none,
      () => sameOrSun(storyFor, state.selection),
      ABOUT_STARS,
    );
  }

  async function showDossier(sel: Pick) {
    if (sky) {
      showSkyPanel();
      return;
    }
    panel.hidden = false;
    if (sel.kind === "hole") {
      const h = holes[sel.k];
      const supermassive = h.kind === "supermassive";
      const mass = h.mass
        ? `${h.mass >= 1e6 ? `${fmt1.format(h.mass / 1e6)} ${tr("millioner", "million")}` : fmt3.format(h.mass)} ${SOLAR_MASSES}`
        : `<span class="muted">${tr("ikke i katalogen", "not in the catalogue")}</span>`;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${escapeHtml(HOLE_KIND[h.kind])}</div><h2>${escapeHtml(h.name)}</h2>
        ${h.catalogue ? `<div class="sub mono">${escapeHtml(h.catalogue)}</div>` : ""}
        ${buttons(state.following, supermassive ? `<button type="button" class="btn bh" data-act="hole-page">${tr("Åpne svarte hull", "Open black holes")}</button>` : "")}
        ${facts([
          [
            tr("Avstand", "Distance"),
            `${h.approximate ? tr("omtrent ", "about ") : ""}${lightYears(h.distance)}`,
          ],
          [tr("Masse", "Mass"), mass, true],
          [tr("Kilde", "Source"), cite(h.source)],
        ])}
        <p class="muted">${escapeHtml(HOLE_NOTE[h.kind])}</p>
        ${supermassive ? `<p class="muted">${tr("Stjernene rundt det og lyset som bøyes, ser du på siden om svarte hull.", "The stars round it and the bending light are on the black holes page.")}</p>` : ""}
        <div id="wiki" class="wiki"></div>`;
      tell(
        sel,
        [norwegian(h.wiki), english(h.wiki)],
        tr(
          "Ingen egen artikkel om dette svarte hullet.",
          "No article of its own about this black hole.",
        ),
      );
      return;
    }
    if (sel.kind === "sun") {
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Stjerne · Gul dverg (G2)", "Star · Yellow dwarf (G2)")}</div><h2>${SUN_NAME}</h2>${buttons(state.following, skyButton(sel))}
        ${facts([
          [tr("Temperatur", "Temperature"), tr("5 772 K", "5,772 K")],
          [tr("Farge (BP−RP)", "Colour (BP−RP)"), tr("0,82", "0.82")],
          [tr("Absolutt størrelse (G)", "Absolute magnitude (G)"), tr("4,67", "4.67")],
          [tr("Alder", "Age"), tr("4,6 milliarder år", "4.6 billion years")],
          [
            tr("Fart rundt Melkeveien", "Speed round the Milky Way"),
            tr(
              "omtrent 230 km/s, mot høyre i bildet",
              "about 230 km/s, towards the right of the picture",
            ),
          ],
        ])}
        <p class="muted">${tr("Alle avstander og farter på dette nivået er målt fra sola.", "Every distance and speed on this level is measured from the Sun.")}</p><div id="wiki" class="wiki"></div>`;
      tell(
        sel,
        [norwegian("Solen"), english("Sun")],
        tr("Fant ingen artikkel.", "No article found."),
      );
      return;
    }
    if (sel.kind === "star") {
      await loadIds();
      if (!sameSelection(state.selection, sel) || sky) return;
      showStar(sel);
      return;
    }
    showSystem(sel);
  }

  function showStar(sel: Pick) {
    const i = sel.k;
    const flags = S.flags[i];
    const proper = nameOfStar.get(i);
    const system = systemOfStar.get(i);
    const temp = temperature(S.colour[i]);
    const closest = closestApproach(S, i);
    const radial = flags & F.radialVelocity;
    const title = starName(i) ?? idText(i);
    const sub = proper
      ? `${escapeHtml(proper.short)} · ${escapeHtml(idText(i))}`
      : title !== idText(i)
        ? escapeHtml(idText(i))
        : "";
    const messages = radio?.messages.filter((m) => m.star === i) ?? [];
    const planetsButton =
      system === undefined
        ? ""
        : `<button type="button" class="btn" data-act="system" data-k="${system}">${tr("Planetene", "The planets")} (${planetsOf[system].length})</button>`;
    const hundred = Math.round(temp.kelvin / 100) * 100;
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${escapeHtml(TYPE_ONE[S.type[i]])}</div><h2>${escapeHtml(title)}</h2>
      ${sub ? `<div class="sub mono">${sub}</div>` : ""}
      ${liveBox([tr("Avstand", "Distance"), tr("Sett herfra", "Seen from here"), tr("Fart", "Speed")])}${buttons(state.following, planetsButton + skyButton(sel))}
      ${facts([
        [
          "Type",
          `${TYPE_NAMES[S.type[i]]} <span class="muted">${tr("(anslått fra farge og lysstyrke)", "(estimated from colour and brightness)")}</span>`,
          true,
        ],
        [
          tr("Temperatur", "Temperature"),
          EN
            ? `${temp.sure ? "about" : "roughly"} ${fmt.format(hundred)} K <span class="muted">(from the colour)</span>`
            : `${temp.sure ? "" : "grovt "}omtrent ${fmt.format(hundred)} K <span class="muted">(fra fargen)</span>`,
          true,
        ],
        [
          tr("Lysstyrke", "Luminosity"),
          `${luminosityText(luminosity(S.magnitude[i], SUN.magnitude))} <span class="muted">${tr("(i Gaias G-bånd)", "(in Gaia&#39;s G band)")}</span>`,
          true,
        ],
        [tr("Absolutt størrelse (G)", "Absolute magnitude (G)"), fmt2.format(S.magnitude[i])],
        [tr("Farge (BP−RP)", "Colour (BP−RP)"), fmt2.format(S.colour[i])],
        closest && radial
          ? [
              tr("Nærmest sola", "Closest to the Sun"),
              `${lightYears(closest.distance)} ${inYears(closest.year - NOW)} <span class="muted">${tr("(rett linje)", "(straight line)")}</span>`,
              true,
            ]
          : null,
        radial
          ? null
          : [
              tr("Bevegelse", "Motion"),
              `<span class="muted">${tr("Bare farten på tvers av synslinja er målt, ikke farten mot eller fra oss.", "Only the speed across the line of sight is measured, not the speed towards or away from us.")}</span>`,
              true,
            ],
        messages.length && radio
          ? [
              tr("Melding fra jorda", "Message from Earth"),
              messages
                .map((m) => `${escapeHtml(m.name)} ${m.sent}, ${radio?.status(m, starYear())}`)
                .join("<br>"),
              true,
            ]
          : null,
        [
          tr("Kilde", "Source"),
          flags & F.hipparcos
            ? `Hipparcos <span class="muted">${tr("(Gaia måler ikke så klare stjerner; farge og lysstyrke er omregnet)", "(Gaia does not measure stars this bright; colour and brightness are converted)")}</span>`
            : "ESA Gaia DR3",
          true,
        ],
        flags & F.outside
          ? [
              tr("Utvalget", "Sample"),
              `<span class="muted">${
                flags & F.named
                  ? tr(
                      "Lenger unna enn 100 parsec. Med fordi den har et offisielt navn, men ikke med i grafene.",
                      "Further away than 100 parsecs. Included because it has an official name, but not in the charts.",
                    )
                  : tr(
                      "Lenger unna enn 100 parsec. Med fordi den er synlig for øyet fra jorda, men bare i himmelen sett fra en stjerne.",
                      "Further away than 100 parsecs. Included because the eye can see it from the Earth, but only in the sky seen from a star.",
                    )
              }</span>`,
              true,
            ]
          : null,
      ])}
      ${parallaxHtml(S.distance[i], parDeg)}
      ${travelBox(S.distance[i] * LY_PER_PC)}
      ${seenHtml(S.distance[i] * LY_PER_PC, NOW)}
      <div id="wiki" class="wiki"></div>`;
    const article = starName(i);
    tell(
      sel,
      article ? [norwegian(article), english(`${article} (star)`), english(article)] : [],
      article
        ? tr("Ingen artikkel om denne.", "No article about this one.")
        : tr(
            "Den har ikke noe navn, bare et nummer i katalogen, og ingen artikkel.",
            "It has no name, only a catalogue number, and no article.",
          ),
    );
  }

  function showSystem(sel: Pick) {
    const k = sel.k;
    const list = [...planetsOf[k]].sort((a, b) => (P.period[a] ?? 1e9) - (P.period[b] ?? 1e9));
    const star = Y.star[k];
    const zone = Y.habitableZone[k];
    const stars = Y.stars[k];
    const rows = list
      .map((i) => {
        const name = P.name[i].replace(Y.name[k], "").trim() || P.name[i];
        const [radius, mass] = [P.radius[i], P.mass[i]];
        return `<tr><td><i style="background:${METHOD_COLORS[P.method[i]]}"></i>${escapeHtml(name)}</td><td>${P.year[i]}</td>
        <td>${periodText(P.period[i])}</td>
        <td>${radius === null ? "–" : fmt3.format(radius)}</td><td>${mass === null ? "–" : `${P.minimumMass[i] ? "≥ " : ""}${fmt3.format(mass)}`}</td></tr>`;
      })
      .join("");
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Planetsystem", "Planetary system")} · ${list.length} ${planetsWord(list.length)}</div><h2>${escapeHtml(Y.iau[k] ?? Y.name[k])}</h2>
      ${Y.iau[k] ? `<div class="sub mono">${escapeHtml(Y.name[k])}</div>` : ""}
      ${liveBox([tr("Avstand", "Distance"), tr("Første funn", "First found"), tr("Stjernen", "The star")])}${buttons(state.following, (star >= 0 ? `<button type="button" class="btn" data-act="star" data-k="${star}">${tr("Stjernen", "The star")}</button>` : "") + skyButton(sel))}
      ${systemDiagram(k, list)}
      <table class="planets"><thead><tr>${tr("<th>Planet</th><th>Funnet</th><th>Omløp</th><th>Radius</th><th>Masse</th>", "<th>Planet</th><th>Found</th><th>Period</th><th>Radius</th><th>Mass</th>")}</tr></thead><tbody>
      ${rows}
      </tbody></table>
      <p class="note">${tr("Radius og masse i forhold til jorda, bare der de er målt. «≥» er minstemasse: metoden ser ikke hvor skrått banen ligger.", "Radius and mass relative to Earth, only where measured. “≥” is a minimum mass: the method cannot see how tilted the orbit is.")}</p>
      ${facts([
        factOf(Y.spectrum[k], (v) => v, tr("Spektraltype", "Spectral type")),
        factOf(
          Y.temperature[k],
          (v) => `${fmt.format(Math.round(v))} K`,
          tr("Temperatur", "Temperature"),
        ),
        factOf(Y.radius[k], (v) => `${fmt3.format(v)} × ${SUN_WORD}`, "Radius"),
        factOf(Y.mass[k], (v) => `${fmt3.format(v)} × ${SUN_WORD}`, tr("Masse", "Mass")),
        zone
          ? [
              tr("Beboelig sone", "Habitable zone"),
              `${fmt3.format(zone[0])}–${fmt3.format(zone[1])} AU <span class="muted">${tr("(omtrentlig: der vann kan være flytende)", "(approximate: where water can be liquid)")}</span>`,
              true,
            ]
          : null,
        stars > 1 ? [tr("Stjerner i systemet", "Stars in the system"), String(stars)] : null,
        [
          tr("Funnet med", "Found by"),
          [...new Set(list.map((i) => methods[P.method[i]].name))].join(", "),
        ],
        [tr("Kilde", "Source"), "NASA Exoplanet Archive"],
      ])}
      ${foundBox(k, list)}
      ${standBox(k, list)}
      ${Y.distance[k] === null ? "" : travelBox(Y.distance[k] * LY_PER_PC)}
      ${Y.distance[k] === null ? "" : seenHtml(Y.distance[k] * LY_PER_PC, NOW)}
      <div id="wiki" class="wiki"></div>`;
    const iau = Y.iau[k];
    tell(
      sel,
      [norwegian(iau), english(iau ? `${iau} (star)` : null), english(Y.name[k])],
      tr("Ingen artikkel om dette systemet.", "No article about this system."),
    );
  }

  // «Stå på en planet»: the planet last picked, if it is in this system, or the innermost.
  let standPick = -1;
  const standCard = (i: number) =>
    standOut(
      {
        a: P.a[i],
        radius: P.radius[i],
        mass: P.mass[i],
        period: P.period[i],
        temperature: P.temperature[i],
      },
      { radius: Y.radius[P.system[i]], temperature: Y.temperature[P.system[i]] },
    );
  function standBox(k: number, list: readonly number[]): string {
    if (!list.length) return "";
    if (!list.includes(standPick)) standPick = list[0];
    const planets = list.map((i) => ({
      i,
      label: escapeHtml(P.name[i].replace(Y.name[k], "").trim() || P.name[i]),
    }));
    return standHtml(planets, standPick, standCard(standPick));
  }
  function stand(i: number) {
    standPick = i;
    const out = panel.querySelector("[data-stand-out]");
    if (out) out.innerHTML = standCard(i);
    panel.querySelectorAll<HTMLElement>('[data-act="stand"]').forEach((b) => {
      const on = Number(b.dataset.i) === i;
      b.classList.toggle("primary", on);
      b.classList.toggle("ghost", !on);
    });
  }
  // «Slik ble den funnet»: the first planet found in the system, as seen by its method.
  function foundBox(k: number, list: readonly number[]): string {
    const first = [...list].sort((a, b) => P.year[a] - P.year[b])[0];
    if (first === undefined) return "";
    return foundHtml({
      name: escapeHtml(P.name[first]),
      how: P.method[first],
      methodName: methods[P.method[first]].name,
      year: P.year[first],
      radius: P.radius[first],
      mass: P.mass[first],
      period: P.period[first],
      a: P.a[first],
      starRadius: Y.radius[k],
      starMass: Y.mass[k],
    });
  }

  /* The system seen from above: orbits as circles (their tilt and shape are left out), the
     habitable zone in green, Earth's orbit dashed for scale. Where each planet is on its orbit
     is not known, so they are spread round evenly. */
  function systemDiagram(k: number, list: readonly number[]): string {
    const starMass = Y.mass[k] || 1;
    const orbits = list.map((i) => {
      const period = P.period[i];
      return P.a[i] ?? (period === null ? null : Math.cbrt(starMass * (period / 365.25) ** 2));
    });
    const known = orbits.filter((x): x is number => x !== null);
    if (!known.length) return "";
    const zone = Y.habitableZone[k];
    const widest = Math.max(...known);
    const outer = Math.max(widest, zone ? Math.min(zone[1], widest * 3) : 0) * 1.12;
    const inner = Math.min(...known);
    // A square-root scale when the orbits span much more than a factor of 30.
    const squareRoot = outer / inner > 30;
    const R = 88;
    const scale = (x: number) => (squareRoot ? Math.sqrt(x / outer) : x / outer) * R;
    const ring = (r: number, className: string) =>
      `<circle cx="100" cy="100" r="${scale(r).toFixed(1)}" class="${className}"/>`;
    let svg = `<svg class="system" viewBox="0 0 200 200" role="img" aria-label="${tr("Banene i systemet sett ovenfra", "The orbits in the system seen from above")}">`;
    if (zone) {
      const [a, b] = [scale(zone[0]), scale(Math.min(zone[1], outer))];
      svg += `<circle cx="100" cy="100" r="${((a + b) / 2).toFixed(1)}" class="hz" stroke-width="${Math.max(1, b - a).toFixed(1)}"/>`;
    }
    if (outer > 1 && inner < 8) svg += ring(1, "earth");
    const kelvin = Y.temperature[k];
    const fill = kelvin
      ? `rgb(${starColor(1.5 - (kelvin - 3000) / 3000)
          .map((v) => Math.round(v ** (1 / 2.2) * 255))
          .join(",")})`
      : "#fff1d6";
    svg += `<circle cx="100" cy="100" r="3" class="star" style="fill:${fill}"/>`;
    list.forEach((i, j) => {
      const a = orbits[j];
      if (a === null) return;
      const angle = j * 2.39996;
      const r = scale(a);
      const radius = P.radius[i];
      const size = radius === null ? 2.6 : Math.max(2, Math.min(6, 1.6 + Math.log2(1 + radius)));
      svg += `${ring(a, "orbit")}<circle cx="${(100 + r * Math.cos(angle)).toFixed(1)}" cy="${(100 + r * Math.sin(angle)).toFixed(1)}" r="${size.toFixed(1)}" style="fill:${METHOD_COLORS[P.method[i]]}"/>`;
    });
    svg += "</svg>";
    const caption = EN
      ? `Seen from above${squareRoot ? ", square-root scale" : ""}. Green: habitable zone. Dashed: Earth&#39;s orbit. Where the planets are on their orbits is not known.`
      : `Sett ovenfra${squareRoot ? ", kvadratrotskala" : ""}. Grønt: beboelig sone. Stiplet: jordas bane. Hvor planetene er i banene sine, er ikke kjent.`;
    return `<figure class="system-fig">${svg}<figcaption>${caption}</figcaption></figure>`;
  }

  function showDossierLive() {
    const live = document.querySelector("#live");
    const sel = state.selection;
    if (!live || !sel || sel.kind === "sun" || sel.kind === "hole") return;
    let cells: [string, string][];
    if (sel.kind === "star") {
      const i = sel.k;
      const d = Math.hypot(...starAt(i));
      const apparent = S.magnitude[i] + 5 * Math.log10(d) - 5;
      const v = Math.hypot(S.velocity[i * 3], S.velocity[i * 3 + 1], S.velocity[i * 3 + 2]);
      cells = [
        [tr("Avstand", "Distance"), lightYears(d)],
        [
          apparent < 6
            ? tr("Synlig for øyet", "Visible to the eye")
            : tr("Sett herfra", "Seen from here"),
          `${tr("størrelse", "magnitude")} ${fmt1.format(apparent)}`,
        ],
        [
          tr("Fart", "Speed"),
          S.flags[i] & F.radialVelocity ? `${fmt1.format(v)} km/s` : `≥ ${fmt1.format(v)} km/s`,
        ],
      ];
    } else {
      const k = sel.k;
      const [d, kelvin] = [Y.distance[k], Y.temperature[k]];
      cells = [
        [tr("Avstand", "Distance"), d === null ? tr("ukjent", "unknown") : lightYears(d)],
        [tr("Første funn", "First found"), String(Y.year[k])],
        [tr("Stjernen", "The star"), kelvin ? `${fmt.format(Math.round(kelvin))} K` : "–"],
      ];
    }
    live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  // ---------- your age in the universe ----------
  let birthIso = savedBirth();
  let allLy: number[] | null = null;
  function birthText(): string {
    const now = new Date();
    const age = ageYears(birthOrExample(birthIso, now), now);
    allLy ??= Array.from({ length: n }, (_, i) => i)
      .filter((i) => S.inSample[i])
      .map((i) => S.distance[i] * LY_PER_PC);
    // Only stars you can see with your eyes, brighter than magnitude 5.
    const eyeStars = [];
    for (let i = 0; i < n; i++) {
      const bright = S.magnitude[i] + 5 * Math.log10(S.distance[i]) - 5 < 5;
      const name = S.inSample[i] && bright ? starName(i) : null;
      if (name) eyeStars.push({ name: escapeHtml(name), ly: S.distance[i] * LY_PER_PC });
    }
    return birthOut(age, birthInfo(age, eyeStars, allLy), !parseBirth(birthIso, now));
  }

  function showSide() {
    if (state.selection || sky) return;
    if (state.radio && radio) {
      panel.hidden = false;
      panel.innerHTML = Radio.panel();
      radio.showLive(starYear(), radioCounts(), true);
      return;
    }
    panel.hidden = false;
    if (state.mode === "stars") {
      const nearest = Array.from({ length: Math.min(12, n) }, (_, i) => i);
      panel.innerHTML = `<div class="kicker">${tr("Nabolaget", "The neighbourhood")}</div><h2>${fmt.format(meta.inSample)} ${tr("stjerner innenfor 326 lysår", "stars within 326 light years")}</h2>
        <p class="muted">${tr("Hver prikk er en ekte stjerne, målt av romteleskopet Gaia. Fargen er stjernens egen. Spol tiden for å se dem bevege seg.", "Every dot is a real star, measured by the Gaia space telescope. The colour is the star&#39;s own. Run time to watch them move.")}</p>
        <div class="kicker spaced">${tr("De nærmeste", "The nearest")}</div>
        <ul class="list">${nearest.map((i) => `<li><button type="button" data-pick="star:${i}"><span>${escapeHtml(starName(i) ?? (ids ? idText(i) : "…"))}</span><small>${lightYears(S.distance[i])}</small></button></li>`).join("")}</ul>
        ${birthHtml(birthIso, birthText())}
        ${encounterBox()}
        ${recordsBox()}
        ${apexBox()}
        ${discoveredHtml(discoveredPick)}
        ${shapeBox()}
        ${lifeHtml(lifeM)}`;
      if (!ids) {
        void loadIds().then(() => {
          if (!state.selection && state.mode === "stars") showSide();
        });
      }
    } else {
      const order = Array.from({ length: nSystems }, (_, k) => k)
        .filter((k) => Y.distance[k] !== null)
        .sort((a, b) => (Y.distance[a] ?? 0) - (Y.distance[b] ?? 0))
        .slice(0, 12);
      panel.innerHTML = `<div class="kicker">${tr("Eksoplanetene", "The exoplanets")}</div><h2>${fmt.format(P.n)} ${tr("kjente planeter rundt andre stjerner", "known planets round other stars")}</h2>
        <p class="muted">${tr("Hvert punkt er en stjerne med planeter, farget etter metoden den første ble funnet med. Spill av funnene fra 1989 til i dag.", "Every point is a star with planets, coloured by the method the first was found with. Play the discoveries from 1989 to today.")}</p>
        <div class="kicker spaced">${tr("De nærmeste systemene", "The nearest systems")}</div>
        <ul class="list">${order.map((k) => `<li><button type="button" data-pick="system:${k}"><span>${escapeHtml(Y.iau[k] ?? Y.name[k])}</span><small>${lightYears(Y.distance[k] ?? 0)} · ${planetsOf[k].length} ${planetsWord(planetsOf[k].length)}</small></button></li>`).join("")}</ul>`;
    }
  }
  // «Stjernebildet er en illusjon»: the chosen constellation's stars, drawn with their lines and
  // the lines of sight from the Sun. Those too far out for the usual view are switched on.
  let shape: { id: string; stars: number[] } | null = null;
  let shapeTimer = 0;
  function drawShape() {
    if (!shape || !constellations) {
      scene.setSketch("shape", null);
      scene.setSketch("shape-sight", null);
      return;
    }
    const pts: number[] = [];
    for (const i of shapeSegments(constellations.segments, shape.stars)) pts.push(...starAt(i));
    scene.setSketch("shape", pts, 0x60a5fa, { pairs: true, opacity: 0.9, onTop: true });
    const sight: number[] = [];
    for (const i of shape.stars) sight.push(0, 0, 0, ...starAt(i));
    scene.setSketch("shape-sight", sight, 0xfcd34d, { pairs: true, opacity: 0.2, onTop: true });
  }
  function viewShape() {
    if (!shape) return;
    const stars = shape.stars;
    window.clearTimeout(shapeTimer);
    const c = [0, 0, 0];
    for (const i of stars) starAt(i).forEach((x, j) => (c[j] += x / stars.length));
    const d = Math.hypot(c[0], c[1], c[2]);
    // From just in front of the Sun, looking out at it, then round to the side.
    scene.flyTo(c, d * 0.98, 1600, [-c[0], -c[1], -c[2]]);
    shapeTimer = window.setTimeout(() => {
      const far = Math.max(...stars.map((i) => Math.hypot(...starAt(i))));
      // Centred halfway out to the farthest star, so the Sun and all of them fit.
      const half = (far / d) * 0.5;
      scene.flyTo([c[0] * half, c[1] * half, c[2] * half], far * 1.5, 4500, sideOf(c));
    }, 3200);
  }
  async function setShape(id: string | null) {
    window.clearTimeout(shapeTimer);
    if (shape && !sky)
      scene.setStarsOn(
        shape.stars.filter((i) => skyOnlyMask[i]),
        false,
      );
    shape = null;
    if (id) {
      constellations ??= await Constellations.load(S, labeller);
      await loadIds();
      const c = constellations.list.find((x) => x.id === id);
      if (c) shape = { id, stars: c.stars };
    }
    drawShape();
    if (!shape) apply();
    else {
      // Only the constellation's own stars stay bright; the rest fade.
      const mask = new Float32Array(n);
      for (const i of shape.stars) mask[i] = 1;
      scene.setStarVisible(mask);
      scene.setStarFloor(0.04);
      scene.setStarsOn(shape.stars, true);
      if (state.following) toggleFollow(false);
      viewShape();
    }
    showSide();
  }
  function shapeBox() {
    const rows = shape
      ? [...shape.stars]
          .sort((a, b) => S.distance[a] - S.distance[b])
          .map((i) => ({
            pick: `star:${i}`,
            name: escapeHtml(starName(i) ?? idText(i)),
            ly: S.distance[i] * LY_PER_PC,
            distance: lightYears(S.distance[i]),
          }))
      : [];
    return illusionHtml(shape?.id ?? null, rows);
  }
  // «Sola på reise»: the Sun's motion from the average of its neighbours, and the constellation
  // it points at once the lines are loaded.
  let apexMotion: ReturnType<typeof solarMotion> | null = null;
  let apexWhere: string | null = null;
  let apexOn = false;
  function apexBox() {
    apexMotion ??= solarMotion(S, F.radialVelocity);
    const motion = apexMotion;
    if (apexWhere === null) {
      void (
        constellations ? Promise.resolve(constellations) : Constellations.load(S, labeller)
      ).then((c) => {
        constellations ??= c;
        const kms = Math.hypot(motion.v[0], motion.v[1], motion.v[2]);
        apexWhere = constellations.of(motion.v.map((x) => x / kms))?.name ?? "";
        if (!state.selection && state.mode === "stars") showSide();
      });
      apexWhere = "";
    }
    return apexHtml(motion, apexWhere || null, apexOn);
  }
  function toggleApex() {
    apexOn = !apexOn;
    apexMotion ??= solarMotion(S, F.radialVelocity);
    const v = apexMotion.v;
    if (apexOn) {
      // Five million years of the way ahead, and the way behind fainter.
      const ahead = v.map((x) => x * KMS_PC_YR * 5e6);
      scene.setSketch("apex", [0, 0, 0, ...ahead], 0xfcd34d, { opacity: 0.95, onTop: true });
      scene.setSketch("antapex", [0, 0, 0, ...ahead.map((x) => -x)], 0x64748b, { opacity: 0.6 });
      if (state.following) toggleFollow(false);
      scene.flyTo([0, 0, 0], 90, 2200, sideOf(v));
      setSpeed(10000);
    } else {
      scene.setSketch("apex", null);
      scene.setSketch("antapex", null);
      setSpeed(0);
    }
    showSide();
  }
  // «Rekordene blant naboene»: worked out once.
  let recs: ReturnType<typeof neighbourRecords> | null = null;
  function recordsBox() {
    recs ??= neighbourRecords(S);
    const r = recs;
    const bright = (i: number) => luminosityText(luminosity(S.magnitude[i], SUN.magnitude));
    const kelvin = (i: number) =>
      `${tr("grovt", "roughly")} ${fmt.format(Math.round(temperature(S.colour[i]).kelvin / 100) * 100)} K`;
    const far = (i: number) => lightYears(S.distance[i]);
    const list: [number, string, (i: number) => string][] = [
      [r.brightest, tr("Lysest", "Brightest"), bright],
      [r.faintest, tr("Svakest", "Faintest"), bright],
      [
        r.acrossSky,
        tr("Raskest over himmelen", "Fastest across the sky"),
        (i) => `${fmt2.format(properMotion(S, i))}″ ${tr("i året", "a year")}`,
      ],
      [r.coolest, tr("Rødest og kaldest", "Reddest and coolest"), kelvin],
      [r.whiteDwarf, tr("Nærmeste hvite dverg", "Nearest white dwarf"), far],
      [r.giant, tr("Nærmeste kjempe", "Nearest giant"), far],
    ];
    const rows = list
      .filter(([i]) => i >= 0)
      .map(([i, title, value]) => ({
        pick: `star:${i}`,
        title,
        name: listName(i),
        value: value(i),
      }));
    let most = 0;
    for (let k = 1; k < nSystems; k++) if (planetsOf[k].length > planetsOf[most].length) most = k;
    rows.push({
      pick: `system:${most}`,
      title: tr("Flest kjente planeter", "Most known planets"),
      name: escapeHtml(Y.iau[most] ?? Y.name[most]),
      value: `${planetsOf[most].length} ${planetsWord(planetsOf[most].length)}`,
    });
    return neighbourRecordsHtml(rows);
  }
  // «Naboene i den rekkefølgen vi fant dem»: an event's star or system, if it is in the data.
  function discoveredPick(t: Parameters<Parameters<typeof discoveredHtml>[0]>[0]): string | null {
    if (!t) return null;
    if ("system" in t) {
      const k = Y.name.indexOf(t.system);
      return k >= 0 ? `system:${k}` : null;
    }
    if ("star" in t) {
      for (const [i, v] of nameOfStar) if (v.name === t.star) return `star:${i}`;
      return null;
    }
    // By place: the star nearest to where it should be, within a fifth of a parsec.
    const g = galacticDirection(t.ra, t.dec).map((x) => x * t.pc);
    let best = -1;
    let nearest = 0.2;
    for (let i = 0; i < n && S.distance[i] < t.pc + 1; i++) {
      const d = Math.hypot(
        S.position[i * 3] - g[0],
        S.position[i * 3 + 1] - g[1],
        S.position[i * 3 + 2] - g[2],
      );
      if (d < nearest) [nearest, best] = [d, i];
    }
    return best >= 0 ? `star:${best}` : null;
  }
  // «Reis hit»: the ship's slider, and how far the locked star is.
  let shipV = 700;
  let shipLy = 0;
  function travelBox(ly: number) {
    shipLy = ly;
    return travelHtml(ly, shipV);
  }
  // «Parallaksen»: where the Earth is on its slider.
  let parDeg = 0;
  // «Livet til en stjerne»: the mass on the slider, kept when the panel is drawn again.
  let lifeM = 1;
  function showLife(m: number, slider: boolean) {
    lifeM = m;
    const out = panel.querySelector("[data-life-out]");
    if (out) out.innerHTML = lifeOut(m);
    const input = panel.querySelector<HTMLInputElement>("input[data-life]");
    if (slider && input) input.value = String(sliderOf(m));
  }
  // «Hvem kommer nær sola?»: worked out once, on first showing.
  let passes: ReturnType<typeof closePasses> | null = null;
  let line: ReturnType<typeof neighbours> | null = null;
  const listName = (i: number) => escapeHtml(starName(i) ?? (ids ? idText(i) : "…"));
  function encounterBox() {
    passes ??= closePasses(S, F.radialVelocity, NOW);
    line ??= neighbours(S, F.radialVelocity, NOW - SPAN, NOW + SPAN);
    return encountersHtml(passes, line, listName, NOW, SPAN);
  }
  const actions: Record<string, (button: HTMLElement) => void> = {
    // Wind the stars' clock to the year (if it is within reach) and lock on the star.
    encounter: (b) => {
      const y = Number(b.dataset.y);
      if (state.mode !== "stars") setMode("stars", false);
      if (Math.abs(y - NOW) <= SPAN) {
        setSpeed(0);
        clocks.stars.set(y);
      }
      goTo({ kind: "star", k: Number(b.dataset.k) });
    },
    life: (b) => showLife(Number(b.dataset.m), true),
    shape: (b) => void setShape(b.dataset.id ?? null),
    "shape-view": () => viewShape(),
    apex: () => toggleApex(),
    stand: (b) => stand(Number(b.dataset.i)),
    "shape-off": () => void setShape(null),
    follow: () => toggleFollow(),
    release: () => select(null),
    system: (b) => goTo({ kind: "system", k: Number(b.dataset.k) }),
    star: (b) => goTo({ kind: "star", k: Number(b.dataset.k) }),
    "hole-page": () => warpTo(5, LEVEL, "#select=Sgr%20A*"),
    sky: () => {
      if (state.selection) void enterSky(state.selection);
    },
    "sky-exit": () => exitSky(),
    lines: (b) => {
      if (!sky) return;
      sky.lines = !sky.lines;
      skyLinesOn = sky.lines;
      scene.showSkyLines(sky.lines);
      b.setAttribute("aria-pressed", String(sky.lines));
    },
  };
  panel.addEventListener("click", (e) => {
    const from = e.target as Element;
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
    if (input.matches("input[data-birth]")) {
      birthIso = input.value;
      if (parseBirth(birthIso, new Date())) saveBirth(birthIso);
      const out = panel.querySelector("[data-birth-out]");
      if (out) out.innerHTML = birthText();
    }
    if (input.matches("input[data-life]")) showLife(massOf(Number(input.value)), false);
    if (input.matches("input[data-ship]")) {
      shipV = Number(input.value);
      const out = panel.querySelector("[data-ship-out]");
      if (out) out.innerHTML = shipOut(shipLy, betaOf(shipV));
    }
    if (input.matches("input[data-par]")) {
      parDeg = Number(input.value);
      const out = panel.querySelector("[data-par-out]");
      if (out) out.innerHTML = parallaxSvg(parDeg);
    }
  });
  const toggleHoles = element("#toggle-bh");
  function setHoles(on: boolean) {
    state.holes = on;
    showHoleMarks(on);
    toggleHoles.setAttribute("aria-pressed", String(on));
    editHash((h) => setOrDelete(h, "holes", on ? "1" : null));
    if (!on && state.selection?.kind === "hole") select(null);
  }
  toggleHoles.addEventListener("click", () => setHoles(!state.holes));

  // ---------- the pointer ----------
  function pick(x: number, y: number, radius: number): Pick | null {
    if (state.holes && !sky) {
      const hole = scene.nearest(
        x,
        y,
        holes.length,
        (k: number, out: number[]) => {
          out.splice(0, 3, ...holes[k].position);
          return true;
        },
        radius + 4,
      );
      if (hole.k >= 0) return { kind: "hole", k: hole.k };
    }
    const sun =
      sky?.viewpoint.i === -1
        ? { k: -1, d2: Infinity }
        : scene.nearest(x, y, 1, origin, radius + 2);
    if (state.mode === "planets") {
      const system = scene.nearest(
        x,
        y,
        nSystems,
        (k: number, out: number[]) => Boolean(systemVisible[k] && systemAt(Y, k, out)),
        radius + 2,
      );
      if (system.k >= 0 && (sun.k < 0 || system.d2 < sun.d2))
        return { kind: "system", k: system.k };
      return sun.k >= 0 ? SUN_PICK : null;
    }
    const c = starCache();
    const star = scene.nearest(
      x,
      y,
      n,
      (i: number, out: number[]) => {
        if (!visible[i] || (sky ? sky.here(i) : skyOnlyMask[i])) return false;
        out[0] = c[i * 3];
        out[1] = c[i * 3 + 1];
        out[2] = c[i * 3 + 2];
        return true;
      },
      radius,
    );
    if (sun.k >= 0 && (star.k < 0 || sun.d2 <= star.d2)) return SUN_PICK;
    return star.k >= 0 ? { kind: "star", k: star.k } : null;
  }
  function tipOf(sel: Pick): readonly [string, string] {
    const title =
      sel.kind === "star" && !starName(sel.k)
        ? tr("Stjerne uten navn", "Unnamed star")
        : nameOf(sel);
    const own = tr("Vår egen stjerne", "Our own star");
    if (sky) {
      const from = sky.viewpoint.at([0, 0, 0]);
      const p = sel.kind === "sun" ? [0, 0, 0] : starAt(sel.k);
      const away = lightYears(Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]));
      return [title, `${sel.kind === "sun" ? own : TYPE_ONE[S.type[sel.k]]} · ${away}`];
    }
    if (sel.kind === "sun") return [title, own];
    if (sel.kind === "hole") {
      return [title, `${HOLE_KIND[holes[sel.k].kind]} · ${lightYears(holes[sel.k].distance)}`];
    }
    if (sel.kind === "system") {
      const count = planetsOf[sel.k].length;
      const d = Y.distance[sel.k];
      return [title, `${count} ${planetsWord(count)} · ${d === null ? "" : lightYears(d)}`];
    }
    return [title, `${TYPE_ONE[S.type[sel.k]]} · ${lightYears(Math.hypot(...starAt(sel.k)))}`];
  }
  const hover = setupPointer({ pick, tipOf, select, state, clickable: () => !sky });

  // ---------- search ----------
  const entries: SearchEntry<Pick>[] = [
    {
      selection: SUN_PICK,
      text: "sola solen sun",
      label: tr("Sola", "Sun"),
      sub: tr("Vår egen stjerne", "Our own star"),
    },
    ...named.map(([k, name, short]) => ({
      selection: { kind: "star", k } as Pick,
      text: `${name} ${short}`.toLowerCase(),
      label: name,
      sub: `${short} · ${lightYears(S.distance[k])}`,
    })),
    ...Y.name.map((name, k) => {
      const count = planetsOf[k].length;
      const d = Y.distance[k];
      return {
        selection: { kind: "system", k } as Pick,
        text: `${name} ${Y.iau[k] ?? ""}`.toLowerCase(),
        label: systemName(k),
        sub: `${tr("Planetsystem", "Planetary system")} · ${count} ${planetsWord(count)}${d === null ? "" : ` · ${lightYears(d)}`}`,
      };
    }),
    ...holes.map((h, k) => ({
      selection: { kind: "hole", k } as Pick,
      text: `${h.name} ${h.catalogue ?? ""} svart hull black hole`.toLowerCase(),
      label: h.name,
      sub: `${HOLE_KIND[h.kind]} · ${lightYears(h.distance)}`,
    })),
    ...P.name.map((name, i) => ({
      selection: { kind: "system", k: P.system[i] } as Pick,
      text: name.toLowerCase(),
      label: name,
      sub: `Planet · ${tr("funnet", "found")} ${P.year[i]}`,
    })),
  ];
  const suggest = [
    "Proxima Centauri",
    "Sirius",
    "Betelgeuse",
    "Polaris",
    "Vega",
    ...["TRAPPIST-1", "51 Peg"].flatMap((host) => {
      const k = Y.name.indexOf(host);
      return k >= 0 ? [systemName(k)] : [];
    }),
  ];
  function goTo(sel: Pick) {
    if (sel.kind === "hole") {
      setHoles(true);
      select(sel, true);
      return;
    }
    const mode: Mode =
      sel.kind === "system" ? "planets" : sel.kind === "star" ? "stars" : state.mode;
    if (mode !== state.mode) {
      state.selection = null;
      setMode(mode, false);
    }
    if (sel.kind === "star" && !visible[sel.k]) {
      clearFilters(STAR_FILTERS);
      apply();
    }
    if (sel.kind === "system" && !systemVisible[sel.k]) {
      clearFilters(PLANET_FILTERS);
      state.hiddenMethods.clear();
      clocks.planets.set(clocks.planets.max);
      apply();
    }
    select(sel, true);
  }
  const search = setupSearch(entries, suggest, goTo);

  // ---------- time controls and keys ----------
  element("#warp").addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button");
    if (!button) return;
    if (button.dataset.now !== undefined) backToNow();
    else setSpeed(Number(button.dataset.w));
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
    } else if (key === "f" && state.selection && !sky) toggleFollow();
    else if (key === "n") backToNow();
    else if (key === "b") setHoles(!state.holes);
    else if (key === "r") void setRadio(!state.radio);
    else if (e.key === "Escape") {
      if (!about.hidden) about.hidden = true;
      else if (sky) exitSky();
      else if (state.selection) select(null);
      else scene.flyTo([0, 0, 0], MODE_VIEW[state.mode]);
    }
  });
  setupPanels(() => charts);

  // ---------- about ----------
  element("#data-date").textContent = new Date(meta.fetched).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const counts: [string, number][] = [
    ["about-stars", meta.inSample],
    ["about-hip", meta.fromHipparcos],
    ["about-far", meta.namedFar],
    ["about-named", meta.named],
    ["about-visible", meta.visibleFar],
    ["about-rv", meta.withRadialVelocity],
    ["about-planets", meta.planets],
    ["about-systems", meta.systems],
  ];
  for (const [id, v] of counts) element(`#${id}`).textContent = fmt.format(v);

  // ---------- start ----------
  charts = new StarCharts(element("#analysis"), (key, value) => {
    if (key === "type" || key === "method") {
      state.filters[key] = filter<number>(key) === value ? null : value;
    } else state.filters[key] = value;
    applySoon();
  });
  setMode(link.mode, false);
  scene.camera.position.set(0, 140, 230);
  scene.setPivot({ minDistance: 0.002 });
  // Arriving from the solar system: start at its edge, close to the Sun, and pull out. From the
  // galaxies: start at the edge of this level and fly in.
  const arrived = arrival(LEVEL);
  if (arrived && !STILL) {
    scene.camera.position.setLength(
      arrived.dir === "out" ? 0.0045 : scene.controls.maxDistance * 0.9,
    );
  }
  setupNav(LEVEL);
  const viewDistanceNow = () => scene.camera.position.distanceTo(scene.controls.target);
  edges({
    scene,
    level: LEVEL,
    unit: PARSEC_M,
    out: { to: 4, at: () => !sky && viewDistanceNow() >= scene.controls.maxDistance * 0.95 },
    inn: { to: 2, at: () => !sky && scene.camera.position.length() <= 0.006 },
  });

  // ---------- the frame ----------
  const clockText = element("#clock");
  const status = element("#status");
  const yearLabel = element("#year-label");
  let tick = 0;
  let lastLive = 0;
  let lastRadio = 0;
  document.body.classList.add("loaded");
  function frame(now: number) {
    const c = clock();
    const v = c.value();
    if ((v >= c.max && c.speed > 0) || (v <= c.min && c.speed < 0)) setSpeed(0);
    scene.setTime(starYear() - EPOCH);
    if (state.mode === "planets" && Math.floor(planetYear()) !== lastPlanetYear) apply();
    const selected = state.selection ? positionOf(state.selection) : null;
    if (shownStar >= 0) scene.setMarker(1, selected);
    if (selected && state.following) scene.track(selected);
    if (sky) {
      scene.track(sky.viewpoint.at([0, 0, 0]));
      sky.drawLines();
    }
    if (state.radio && radio) scene.updateRadio(bubbleRadius(starYear()), radio.beams(starYear()));
    if (shape && c.speed !== 0 && tick % 6 === 3) drawShape();
    scene.frame(now);
    if (state.radio && radio && !state.selection && !sky && now - lastRadio > 1000) {
      radio.showLive(starYear(), radioCounts());
      lastRadio = now;
    }
    if (sky) {
      reticle.hidden = true;
      if (now - lastLive > 1000) {
        showSkyLive();
        lastLive = now;
      }
    } else if (state.selection) {
      const s = selected && scene.screen(selected);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (now - lastLive > 250) {
        showDossierLive();
        lastLive = now;
      }
    }
    if (tick % 2 === 0) drawLabels();
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      const y = starYear();
      if (state.mode === "stars") {
        const today = Math.abs(y - NOW) < 1;
        clockText.textContent = yearText(y);
        yearLabel.textContent = today ? tr("i dag", "today") : inYears(y - NOW);
        status.textContent =
          c.speed === 0 ? (today ? tr("I DAG", "TODAY") : "PAUSE") : tr("SIMULERT", "SIMULATED");
        status.dataset.state = c.speed === 0 ? (today ? "live" : "pause") : "sim";
      } else {
        const found = Math.floor(planetYear());
        const today = found >= YEAR_NOW;
        clockText.textContent = `${tr("funnet til og med", "found up to")} ${found}`;
        yearLabel.textContent = String(found);
        status.textContent =
          c.speed === 0 ? (today ? tr("I DAG", "TODAY") : "PAUSE") : tr("SPILLER", "PLAYING");
        status.dataset.state = c.speed === 0 ? (today ? "live" : "pause") : "sim";
      }
      if (!dragging) year.value = String(v);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Links: #mode=planets, #select=Sirius | system:TRAPPIST-1 | Sun, #sky=…, #holes=1, #radio=1.
  if (!STILL && !link.select) scene.flyTo([0, 0, 0], MODE_VIEW[state.mode], arrived ? 4200 : 2400);
  warpReady();
  setupTour(LEVEL, {
    home() {
      if (state.selection) select(null);
      if (state.mode !== "stars") setMode("stars", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.stars, 4200);
    },
    proxima: () => {
      const sel = fromKey("Proxima Centauri");
      if (sel) goTo(sel);
    },
    trappist: () => {
      const sel = fromKey("system:TRAPPIST-1");
      if (sel) goTo(sel);
    },
  });
  if (link.holes) setHoles(true);
  if (link.radio) void setRadio(true);
  const wanted = fromKey(link.select);
  const skyWanted = fromKey(link.sky);
  if (skyWanted) void enterSky(skyWanted);
  else if (wanted) goTo(wanted);
  window.__stars = {
    scene,
    state,
    S,
    systems: Y,
    planets: P,
    select,
    setMode,
    setSpeed,
    clocks,
    named,
    apply,
    starAt,
    enterSky,
    exitSky,
    sky: () => sky,
  };
}

declare global {
  interface Window {
    __stars?: unknown;
  }
}

main().catch((error: Error) => {
  console.error(error);
  element("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${escapeHtml(error.message)}</p>`;
});

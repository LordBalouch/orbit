/* ORBIT, level 1: Earth. Wires the data, the scene, the worker, the HUD and the charts. */

import * as echarts from "echarts";
import * as THREE from "three";
import { OrbitScene, lonLat, sunDirection, moonDirection, type EarthLayer } from "./scene.ts";
import { Charts } from "./charts.ts";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { Tonight, candidates, compass, planetName, type Planet, type Sky } from "./tonight.ts";
import { SpaceWeather, kpText, kpColor, sunHeight } from "./space-weather.ts";
import { Traffic, KINDS, delayText, vehicleName, type Kind } from "./traffic.ts";
import {
  type WeatherLayer,
  Weather,
  WeatherCharts,
  SPEEDUP,
  TEMP_STOPS,
  RAIN_STOPS,
  fromDir,
  fmtT,
  fmtWind,
  fmtRain,
  fmtLat,
} from "./weather.ts";
import { Collision, HEIGHTS, PARENTS, tOf, xOf, duration } from "./what-if.ts";
import * as E from "./eclipses.ts";
import {
  loadPlaces,
  countryAt,
  countryName,
  flag,
  nearestCity,
  zoneFor,
  sunTimes,
  CountryOutline,
  lonLatAt,
  GroundTrack,
  CityLabels,
  placesReady,
  type Country,
} from "./places.ts";
import {
  Quakes,
  Events,
  EVENT_KINDS as EV_KINDS,
  DEPTHS,
  depthColor,
  type EarthEvent,
  type EventKind as NowKind,
} from "./now.ts";
import { tr, EN, LOCALE, WIKI } from "../shared/language.ts";
import {
  $,
  $$,
  closest,
  STILL,
  esc,
  nf,
  nf1,
  hex,
  longDate,
  clockTime,
  dayTime,
  period,
} from "./format.ts";
import { MODES, legacyHash, hashGet, hashSet, hashParams, type Mode } from "./links.ts";
import type {
  Catalogue,
  EarthMeta,
  History,
  Launch,
  Objects,
  TimeMachineMeta,
  WikiRow,
} from "./data.ts";
import type { LaunchRow } from "../../../pipeline/earth.ts";
import type { Box, FilterKey, FilterValue } from "./charts.ts";
import type { NowInfo, Pass, VisiblePass } from "./worker.ts";
import type { Approaches, Encounter, Falling, Side } from "../../../pipeline/encounters.ts";
import {
  GROUPS,
  EVENTS,
  EVENT_WORDS,
  ownerNames,
  familyName,
  GROUP_COLORS,
  FAMS,
  GEO_COLOR,
  MEET_A,
  MEET_B,
  EVENT_COLORS,
  DIM,
  NOR_COLOR,
  TYPE_NAMES,
  ORBIT_NAMES,
  FAMILY_WIKI,
  EVENT_WIKI,
  OSLO,
  WARPS,
  type EventKey,
  type Observer,
} from "./words.ts";
import { epicDay, crewPhotos, photosNote, type EpicPicture } from "./pictures.ts";
import { Ocean, SEA_STOPS, ANOMALY_STOPS, ICE_STOPS, type SeaLayer } from "./sea.ts";
import {
  Twilight,
  RINGS,
  SEASON_NAMES,
  under,
  moonPhase,
  phaseName,
  nextSeason,
  dayLength,
} from "./light.ts";

/** The close calls: the file, which one is shown and its two objects (indices in D). */
interface Meetings {
  data: (Approaches & { fetched: string; falling: Falling[] }) | null;
  loading: Promise<void> | null;
  err: string | null;
  k: number;
  ia: number;
  ib: number;
  t: number;
  tick: number;
  min: number;
}
type FamRow = [k: number, name: string, color: string, owner: string, what: string];
/** An eclipse chosen: which kind, and the row from eclipses.json. */
type EclipseChoice = { kind: "solar"; e: E.SolarEclipse } | { kind: "lunar"; e: E.LunarEclipse };
interface EclipseState {
  data: E.EclipseData | null;
  earth: { name: string; elements: number[] } | null;
  sel: EclipseChoice | null;
  loading: Promise<void> | null;
  showers: ReturnType<typeof E.nextShowers>;
}

/** What the page shows and which filters are on. */
interface State {
  mode: Mode;
  hidden: Set<number>;
  owner: string | null;
  alt: [number, number] | null;
  box: Box | null;
  years: [number, number] | null;
  event: EventKey | null;
  selected: number;
  following: boolean;
  observer: Observer;
}
/** The time machine: the year shown, the one compared with, and the playback. */
interface TimeMachine {
  loaded: Promise<{
    n: number;
    life: Float32Array;
    type: Float32Array;
    meta: TimeMachineMeta;
  }> | null;
  year: number;
  compare: number | null;
  playing: boolean;
  counts: number[] | null;
  prevMode: Mode;
  playYear: number;
  playFrom: number;
}

/** What the worker sends back (see worker.ts). */
interface TickReply {
  type: "tick";
  t: number;
  pos: Float32Array;
  vel: Float32Array;
  gmst: number;
}
interface Reply {
  type: string;
  i?: number;
  t?: number;
  pts?: Float32Array | null;
  now?: number;
  list?: unknown;
  info?: NowInfo | null;
}
/** Where the Earth's lines are: the coasts, Norway's and the borders. */
interface Outlines {
  coast: number[][];
  norway: number[][];
  borders: number[][];
}

async function load<T>(name: string): Promise<T> {
  const r = await fetch(`data/earth/${name}.json`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}

async function main() {
  if (STILL) document.body.classList.add("still");
  legacyHash();
  const [meta, obj, history, launchSnap, outlines] = await Promise.all([
    load<EarthMeta>("meta"),
    load<Objects>("objects"),
    load<History>("history"),
    load<Launch[]>("launches"),
    load<Outlines>("lines"),
  ]);
  const owners = ownerNames(meta.owners);
  const n = obj.norad.length;
  const D: Catalogue = {
    ...obj,
    n,
    history,
    year: obj.launch.map((s) => (s ? Number(s.slice(0, 4)) : 0)),
  };
  const active: number[] = [];
  for (let i = 0; i < n; i++) if (!D.event[i]) active.push(i);

  // ---------- scene and worker ----------
  const scene = new OrbitScene($("#gl"), { still: STILL });
  scene.setCoast(outlines.coast, outlines.norway, outlines.borders);
  const colors = new Float32Array(n * 3),
    sizes = new Float32Array(n);
  scene.setObjects(n, colors, sizes);
  if (!STILL) scene.camera.position.set(2, 6, 22);
  // Arriving from the solar system: start close in, where its zoom left off, and pull back.
  const arrived = W.arrival(1);
  if (arrived && !STILL) scene.camera.position.setLength(12);
  W.setupNav(1);
  W.edges({
    scene,
    level: 1,
    unit: 6378137,
    out: {
      to: 2,
      at: () =>
        scene.camera.position.distanceTo(scene.controls.target) >=
        scene.controls.maxDistance * 0.95,
    },
  });

  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  worker.postMessage({ type: "init", l1: obj.l1, l2: obj.l2 });

  // Simulated time: real time times the warp, from the moment the warp was last changed.
  const clock = { base: Date.now(), perf: performance.now(), warp: 1, before: 1 };
  const simNow = () => clock.base + (performance.now() - clock.perf) * clock.warp;
  function setWarp(w: number) {
    clock.base = simNow();
    clock.perf = performance.now();
    if (w === 0 && clock.warp !== 0) clock.before = clock.warp;
    clock.warp = w;
    $$("#warp button[data-w]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)),
    );
    tickSoon();
  }
  function backToNow() {
    clock.base = Date.now();
    clock.perf = performance.now();
    setWarp(1);
  }

  let last: TickReply | null = null,
    inflight = false,
    ready = false,
    tickHook: ((m: TickReply) => void) | null = null;
  function tickSoon() {
    if (!inflight && ready) {
      inflight = true;
      worker.postMessage({ type: "tick", t: simNow() });
    }
  }
  const pending: Record<string, (m: Reply) => void> = {};
  worker.addEventListener("message", (e: MessageEvent<Reply>) => {
    const m = e.data;
    if (m.type === "ready") {
      ready = true;
      tickSoon();
      overheadLoop(); // a page opened straight into Norway mode asked before the worker was ready
    } else if (m.type === "tick") {
      last = m as TickReply;
      inflight = false;
      tickHook?.(last);
      if (!firstFrame) {
        firstFrame = true;
        document.body.classList.add("loaded");
        // The weather panel says whether it is dark where you are: redraw once the Earth has turned.
        window.setTimeout(() => weatherRefresh(true), 100);
        if (state.mode === "norway") {
          // A link straight to Norway: fly there once the Earth has turned to the right time.
          window.setTimeout(
            () => scene.flyTo(scene.earth.localToWorld(lonLat(14, 64)), 1.75, 2600),
            60,
          );
        } else if (state.mode === "eclipses") {
          // A link straight to an eclipse: fly there once the scene runs (or when it has loaded).
          if (eo.sel) window.setTimeout(() => eclShow(eo.sel, true), 60);
        } else if (!STILL) scene.flyTo(new THREE.Vector3(), 4.3, 2600);
        else scene.camera.position.set(1.2, 1.6, 3.9);
        W.warpReady();
        T.setupTour(1, {
          home() {
            if (state.mode !== "active") setMode("active");
            select(-1);
            scene.flyTo(new THREE.Vector3(), 4.3, 2400);
            return tr(
              `Jorda akkurat nå, med ${nf.format(meta.active)} aktive satellitter i bane rundt den. Skyene er slik satellittene så dem i går.`,
              `The Earth right now, with ${nf.format(meta.active)} active satellites in orbit round it. The clouds are as the satellites saw them yesterday.`,
            );
          },
          iss() {
            const i = D.norad.indexOf(25544);
            if (i >= 0) select(i, true);
          },
          history() {
            setMode("history").then(() => {
              tm.year = tm.playYear = 1957;
              tm.playFrom = performance.now();
              tm.playing = true;
              historyPanel();
            });
          },
        });
      }
      window.setTimeout(tickSoon, clock.warp === 0 ? 250 : 30);
    } else pending[m.type]?.(m);
  });
  let firstFrame = false;

  // ---------- filters ----------
  const state: State = {
    mode: "active",
    hidden: new Set(),
    owner: null,
    alt: null,
    box: null,
    years: null,
    event: null,
    selected: -1,
    following: false,
    observer: OSLO,
  };
  // Close calls: the approach shown (an index in moter.json) and its two objects in D.
  const mt: Meetings = {
    data: null,
    loading: null,
    err: null,
    k: -1,
    ia: -1,
    ib: -1,
    t: 0,
    tick: 0,
    min: Infinity,
  };
  const inMeet = (i: number) => i >= 0 && (i === mt.ia || i === mt.ib);
  const inMode = (i: number) =>
    state.mode === "debris"
      ? !!D.event[i]
      : state.mode === "encounters"
        ? !D.event[i] || inMeet(i)
        : !D.event[i];
  // Which constellation each object belongs to: an index in FAMS, FAMS.length for the rest of
  // the geostationary belt, or -1.
  const famOf = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const k = FAMS.findIndex((f) => f[0] === D.family[i]);
    famOf[i] = k >= 0 ? k : D.class[i] === "GEO" ? FAMS.length : -1;
  }
  const famHidden = new Set<number>();
  function pass(i: number, except?: string) {
    if (!inMode(i)) return false;
    if (state.mode === "norway" && D.owner[i] !== "NOR") return false;
    if (state.mode === "active" && except !== "group" && state.hidden.has(D.group[i])) return false;
    if (state.mode === "constellations" && except !== "group" && famHidden.has(famOf[i]))
      return false;
    if (state.mode === "debris" && except !== "group" && state.event && D.event[i] !== state.event)
      return false;
    if (except !== "owner" && state.owner && D.owner[i] !== state.owner) return false;
    const h = D.height[i];
    if (except !== "alt" && state.alt && (h < state.alt[0] || h >= state.alt[1])) return false;
    if (except !== "box" && state.box) {
      const b = state.box;
      if (
        D.inclination[i] < b.incl[0] ||
        D.inclination[i] > b.incl[1] ||
        h < b.alt[0] ||
        h > b.alt[1]
      )
        return false;
    }
    if (
      except !== "years" &&
      state.years &&
      (D.year[i] < state.years[0] || D.year[i] > state.years[1])
    )
      return false;
    return true;
  }
  function seriesSpec() {
    if (state.mode === "debris") {
      return {
        series: EVENTS.map((k) => ({ name: EVENT_WORDS[k].name, color: EVENT_COLORS[k] })),
        seriesOf: (i: number) => (D.event[i] ? EVENTS.indexOf(D.event[i] as EventKey) : -1),
      };
    }
    if (state.mode === "constellations") {
      return {
        series: [
          ...FAMS.map(([name, color]) => ({ name, color })),
          { name: tr("Geostasjonære", "Geostationary"), color: GEO_COLOR },
        ],
        seriesOf: (i: number) => (D.event[i] ? -1 : famOf[i]),
      };
    }
    return {
      series: GROUPS.map((g, k) => ({
        name: g,
        color: state.mode === "norway" ? NOR_COLOR : GROUP_COLORS[k],
      })),
      seriesOf: (i: number) =>
        D.event[i]
          ? -1
          : state.mode === "norway"
            ? D.owner[i] === "NOR"
              ? D.group[i]
              : -1
            : D.group[i],
    };
  }

  function paint() {
    for (let i = 0; i < n; i++) {
      let c, s;
      if (state.mode === "debris") {
        c = D.event[i] ? EVENT_COLORS[D.event[i] as EventKey] : DIM;
        s = D.event[i] ? 3.4 : 1.8;
      } else if (state.mode === "norway") {
        c = D.event[i] ? DIM : D.owner[i] === "NOR" ? NOR_COLOR : GROUP_COLORS[D.group[i]];
        s = D.event[i] ? 0 : D.owner[i] === "NOR" ? 8 : 2.2;
      } else if (state.mode === "constellations") {
        const k = famOf[i];
        c = D.event[i] ? DIM : k < 0 ? "#334155" : k === FAMS.length ? GEO_COLOR : FAMS[k][1];
        s = D.event[i] ? 0 : k < 0 ? 1.4 : k === 0 ? 2.2 : 4.4;
      } else if (state.mode === "encounters") {
        c = i === mt.ia ? MEET_A : i === mt.ib ? MEET_B : "#64748b";
        s = inMeet(i) ? 9 : D.event[i] ? 0 : 1.3;
      } else if (state.mode === "weather" || state.mode === "whatif") {
        c = state.mode === "whatif" ? "#64748b" : "#94a3b8";
        s = D.event[i] ? 0 : 1.3;
      } else {
        c = D.event[i] ? DIM : GROUP_COLORS[D.group[i]];
        s = D.event[i] ? 0 : D.group[i] === 0 ? 2.6 : 3.4;
      }
      const [r, g, b] = hex(c);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      sizes[i] = s;
    }
    scene.setColors(colors);
    scene.setSizes(sizes);
    scene.showNorway(state.mode === "norway");
  }

  const vis = new Float32Array(n);
  let charts: Charts | null = null;
  function apply() {
    let shown = 0;
    for (let i = 0; i < n; i++) {
      vis[i] = pass(i) ? 1 : 0;
      shown += vis[i];
    }
    scene.setVisible(vis);
    const total =
      state.mode === "debris"
        ? n - active.length
        : state.mode === "norway"
          ? active.filter((i) => D.owner[i] === "NOR").length
          : active.length;
    $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(total)}`;
    legend();
    chips();
    charts?.update({ ...seriesSpec(), pass, owner: state.owner, ownerNames: owners });
  }
  let applyTimer = 0;
  const applySoon = () => {
    window.clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };

  function setFilter(key: FilterKey, value: FilterValue) {
    const now = state[key];
    (state as unknown as Record<FilterKey, FilterValue>)[key] =
      now && value && key === "owner" && state.owner === value ? null : value;
    applySoon();
  }

  function legend() {
    const box = $("#legend");
    if (state.mode === "debris") {
      box.innerHTML = EVENTS.map((k) => {
        const e = meta.events[k];
        return `<button type="button" class="lg" data-event="${k}" aria-pressed="${!state.event || state.event === k}"><i style="background:${EVENT_COLORS[k]}"></i>${esc(EVENT_WORDS[k].name)}<span>${nf.format(e.shown)}</span></button>`;
      }).join("");
    } else if (state.mode === "constellations") {
      box.innerHTML = [
        ...FAMS.map(([name, color], k): [number, string, string] => [k, name, color]),
        [FAMS.length, tr("Geostasjonære", "Geostationary"), GEO_COLOR] as [number, string, string],
      ]
        .map(
          ([k, name, color]) =>
            `<button type="button" class="lg" data-fam="${k}" aria-pressed="${!famHidden.has(k)}"><i style="background:${color}"></i>${esc(name)}<span>${nf.format(famCount[k])}</span></button>`,
        )
        .join("");
    } else if (state.mode === "weather") {
      box.innerHTML = weatherLegend();
    } else if (state.mode === "whatif") {
      box.innerHTML = crashLegend();
    } else if (state.mode === "norway") {
      const nor = active.filter((i) => D.owner[i] === "NOR").length;
      box.innerHTML =
        `<div class="lg"><i style="background:${NOR_COLOR}"></i>${tr("Norskeide satellitter", "Norwegian-owned satellites")}<span>${nf.format(nor)}</span></div>` +
        (Object.keys(KINDS) as Kind[])
          .map(
            (k) =>
              `<button type="button" class="lg" data-traffic="${k}" aria-pressed="${traffic.show[k]}"><i style="background:${KINDS[k].color}"></i>${k === "rail" ? tr("Tog nå", "Trains now") : tr("Ferjer nå", "Ferries now")}<span>${traffic.when ? nf.format(traffic.count(k)) : "…"}</span></button>`,
          )
          .join("");
    } else {
      const count = [0, 0, 0, 0];
      for (const i of active) count[D.group[i]]++;
      box.innerHTML = GROUPS.map(
        (g, k) =>
          `<button type="button" class="lg" data-group="${k}" aria-pressed="${!state.hidden.has(k)}"><i style="background:${GROUP_COLORS[k]}"></i>${esc(g)}<span>${nf.format(count[k])}</span></button>`,
      ).join("");
    }
  }
  $("#legend").addEventListener("click", (e) => {
    const b = closest(e, "button");
    if (!b) return;
    if (b.dataset.aurora != null) {
      space.toggle();
    } else if (b.dataset.traffic) {
      traffic.toggle(b.dataset.traffic as Kind);
    } else if (b.dataset.wlayer) {
      weather.setLayer(
        weather.layer === b.dataset.wlayer ? "none" : (b.dataset.wlayer as WeatherLayer),
      );
      if (weather.layer !== "none") ocean.setLayer("none");
    } else if (b.dataset.olayer) {
      setOcean(b.dataset.olayer as SeaLayer);
    } else if (b.dataset.wind != null) {
      weather.setWind(!weather.wind);
    } else if (b.dataset.group) {
      const k = Number(b.dataset.group);
      if (state.hidden.has(k)) state.hidden.delete(k);
      else state.hidden.add(k);
    } else if (b.dataset.fam != null) {
      const k = Number(b.dataset.fam);
      if (famHidden.has(k)) famHidden.delete(k);
      else famHidden.add(k);
      if (state.mode === "constellations" && state.selected < 0) famPanel();
    } else if (b.dataset.event) {
      state.event = state.event === b.dataset.event ? null : (b.dataset.event as EventKey);
      side();
    }
    apply();
  });

  function chips() {
    const c = [];
    if (state.alt)
      c.push([
        "alt",
        `${tr("Høyde", "Height")} ${nf.format(Math.round(state.alt[0]))}–${nf.format(Math.round(state.alt[1]))} km`,
      ]);
    if (state.box)
      c.push([
        "box",
        `${tr("Helning", "Inclination")} ${Math.round(state.box.incl[0])}–${Math.round(state.box.incl[1])}°, ${tr("høyde", "height")} ${nf.format(Math.round(state.box.alt[0]))}–${nf.format(Math.round(state.box.alt[1]))} km`,
      ]);
    if (state.owner)
      c.push(["owner", `${tr("Eier", "Owner")}: ${owners[state.owner] || state.owner}`]);
    if (state.years)
      c.push(["years", `${tr("Skutt opp", "Launched")} ${state.years[0]}–${state.years[1]}`]);
    $("#chips").innerHTML =
      c
        .map(
          ([k, t]) =>
            `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`,
        )
        .join("") +
      (c.length > 1
        ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Clear all")}</button>`
        : "");
    $("#years-note").hidden = !state.years;
  }
  $("#chips").addEventListener("click", (e) => {
    const b = closest(e, "[data-clear]");
    if (!b) return;
    const keys = (
      b.dataset.clear === "all" ? ["alt", "box", "owner", "years"] : [b.dataset.clear]
    ) as FilterKey[];
    for (const k of keys) {
      (state as unknown as Record<FilterKey, null>)[k] = null;
      charts?.clearBrush(k);
    }
    apply();
  });

  async function setMode(mode: Mode): Promise<void> {
    if (mode === "history") return enterHistory();
    if (state.mode === "history") leaveHistory();
    if (state.mode === "whatif" && mode !== "whatif") leaveCrash();
    if (state.mode === "eclipses" && mode !== "eclipses") leaveEclipses();
    if (state.mode === "encounters" && mode !== "encounters") meetLeave();
    if (!PLACE_MODES.has(mode)) closePlace();
    state.mode = mode;
    state.event = null;
    hashSet("mode", mode === "active" ? null : mode);
    state.owner = null;
    $$("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    weather.setVisible(mode === "weather");
    ocean.setVisible(mode === "weather");
    scene.setWeatherLines(mode === "weather" || mode === "now");
    traffic.setVisible(mode === "norway");
    space.setVisible(mode === "weather");
    crash.setVisible(mode === "whatif");
    ecl.setVisible(mode === "eclipses");
    twilight.setVisible(mode === "light");
    geoRing.visible = mode === "constellations";
    nowFilter();
    if (mode === "now" || mode === "light") scene.points.visible = false;
    paint();
    apply();
    if (state.selected < 0) side();
    if (mode === "norway") {
      scene.setMarker(state.observer.lon, state.observer.lat);
      // The middle of Norway, close enough to see the trains and ferries.
      scene.flyTo(scene.earth.localToWorld(lonLat(14, 64)), 1.75);
      overheadLoop();
    } else if (mode === "weather") {
      scene.setMarker(state.observer.lon, state.observer.lat);
      enterWeather();
    } else if (mode === "whatif") {
      scene.setMarker(null);
      enterCrash();
    } else if (mode === "eclipses") {
      scene.setMarker(state.observer.lon, state.observer.lat);
      enterEclipses();
    } else if (mode === "now") {
      scene.setMarker(null);
      enterNow();
    } else if (mode === "encounters") {
      scene.setMarker(null);
      enterMeet();
    } else if (mode === "constellations") {
      scene.setMarker(null);
      // Far enough out to see the navigation satellites and the geostationary ring, a little above the equator.
      scene.flyTo(new THREE.Vector3(0.25, 0.42, 1).normalize(), 17, 1800);
    } else if (mode === "light") {
      scene.setMarker(state.observer.lon, state.observer.lat);
      loadPlaces().then(
        () => state.mode === "light" && state.selected < 0 && lightPanel(),
        () => {},
      );
      // Over where you are, far enough out to see the rings sweep across.
      scene.flyTo(
        scene.earth.localToWorld(
          lonLat(state.observer.lon, Math.max(-50, Math.min(50, state.observer.lat))),
        ),
        2.4,
      );
    } else {
      scene.setMarker(null);
    }
  }
  $("#mode").addEventListener("click", (e) => {
    const b = closest(e, "button[data-mode]");
    if (b) setMode(b.dataset.mode as Mode);
  });

  // ---------- the time machine ----------
  /* Everything that has been in orbit, year by year since Sputnik, from the whole catalogue. The
     catalogue has each object's height and tilt (its last orbit), but not where on the orbit it
     was, so that is spread at random: the picture is right in numbers and in where things are
     crowded, not in where each one was. */
  const TM_COLORS = ["#22d3ee", "#f59e0b", "#fb7185", "#64748b"];
  const TM_ONE = ["payloads", "rocketBodies", "debris", "unknown"];
  const TM_LABEL = EN
    ? ["Satellites", "Rocket bodies", "Debris", "Unknown"]
    : ["Satellitter", "Rakettrinn", "Rusk", "Ukjent"];
  const MILESTONES: [number, string][] = EN
    ? [
        [1957, "Sputnik 1, the first satellite, 4 October."],
        [1958, "Vanguard 1. It is still in orbit, the oldest satellite up there."],
        [1961, "Yuri Gagarin, the first person in space."],
        [1963, "Syncom 2, the first satellite to go round as fast as the Earth turns."],
        [1965, "Early Bird, the first commercial communications satellite in geostationary orbit."],
        [1969, "Apollo 11 lands on the Moon."],
        [1973, "Skylab, the first American space station."],
        [1978, "The first GPS satellite."],
        [1986, "Building of the Mir space station begins."],
        [1990, "The Hubble telescope."],
        [1998, "The first part of the International Space Station."],
        [
          2007,
          "China shoots down its own weather satellite Fengyun-1C: over 3,000 tracked pieces of debris.",
        ],
        [2009, "Iridium 33 and Kosmos 2251 collide."],
        [2019, "The first Starlink satellites."],
        [2021, "Russia shoots down Kosmos 1408."],
      ]
    : [
        [1957, "Sputnik 1, den første satellitten, 4. oktober."],
        [1958, "Vanguard 1. Den er fortsatt i bane, den eldste satellitten der oppe."],
        [1961, "Jurij Gagarin, det første mennesket i rommet."],
        [1963, "Syncom 2, den første satellitten som går rundt like fort som jorda snurrer."],
        [
          1965,
          "Early Bird, den første kommersielle kommunikasjonssatellitten i geostasjonær bane.",
        ],
        [1969, "Apollo 11 lander på månen."],
        [1973, "Skylab, USAs første romstasjon."],
        [1978, "Den første GPS-satellitten."],
        [1986, "Romstasjonen Mir begynner å bygges."],
        [1990, "Hubble-teleskopet."],
        [1998, "Den første delen av den internasjonale romstasjonen."],
        [2007, "Kina skyter ned sin egen værsatellitt Fengyun-1C: over 3 000 sporede biter rusk."],
        [2009, "Iridium 33 og Kosmos 2251 kolliderer."],
        [2019, "De første Starlink-satellittene."],
        [2021, "Russland skyter ned Kosmos 1408."],
      ];
  const tm: TimeMachine = {
    loaded: null,
    year: new Date().getUTCFullYear(),
    compare: null,
    playing: false,
    counts: null,
    prevMode: "active",
    playYear: 1957,
    playFrom: 0,
  };
  const tmNow = () => new Date().getUTCFullYear();
  // The year chosen means the end of that year, like the chart.
  const tmT = (y: number) =>
    Math.min(y + 1, (Date.now() - Date.UTC(1957, 0, 1)) / (365.2425 * 864e5) + 1957) - 1957;
  async function loadHistory() {
    if (tm.loaded) return tm.loaded;
    tm.loaded = (async () => {
      const [m, buf] = await Promise.all([
        fetch("data/earth/time-machine.json").then((r) => r.json() as Promise<TimeMachineMeta>),
        fetch("data/earth/time-machine.bin").then((r) => r.arrayBuffer()),
      ]);
      const count = m.n,
        col = (k: number) => new Uint16Array(buf, k * 2 * count, count);
      const up = col(0),
        down = col(1),
        inc = col(2),
        apo = col(3),
        peri = col(4),
        kind = new Uint8Array(buf, 10 * count, count);
      const orb = new Float32Array(count * 4),
        ang = new Float32Array(count * 3),
        life = new Float32Array(count * 2),
        type = new Float32Array(count);
      const RE = 6378.137,
        MU = 398600.4418;
      let seed = 12345;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < count; i++) {
        const ra = RE + apo[i] * 10,
          rp = RE + Math.max(peri[i] * 10, 100);
        const a = (ra + rp) / 2;
        orb.set(
          [
            a / RE,
            Math.min(0.97, (ra - rp) / (ra + rp)),
            (inc[i] / 100) * (Math.PI / 180),
            Math.sqrt(MU / (a * a * a)),
          ],
          i * 4,
        );
        ang.set([rnd() * 6.2832, rnd() * 6.2832, rnd() * 6.2832], i * 3);
        life[i * 2] = up[i] / 365.2425;
        life[i * 2 + 1] = down[i] === 65535 ? 1e4 : down[i] / 365.2425;
        type[i] = kind[i];
      }
      scene.setHistory(count, orb, ang, life, type, TM_COLORS.map(hex));
      return { n: count, life, type, meta: m };
    })();
    return tm.loaded;
  }
  // How many were up at the end of the year (the catalogue's own count: the chart's numbers).
  const countsOf = (y: number) => {
    const k = history.years.indexOf(y);
    return TM_ONE.map((t) => (k >= 0 ? history.inOrbit[t][k] : 0));
  };
  async function enterHistory() {
    if (state.selected >= 0) select(-1);
    tm.prevMode = state.mode === "history" ? tm.prevMode : state.mode;
    state.mode = "history";
    hashSet("mode", "history");
    $$("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === "history")),
    );
    document.body.dataset.mode = "history";
    scene.setMarker(null);
    scene.showNorway(false);
    weather.setVisible(false);
    traffic.setVisible(false);
    space.setVisible(false);
    scene.setVisible(new Float32Array(n));
    scene.points.visible = false;
    $("#legend").innerHTML = TM_LABEL.slice(0, 3)
      .map((t, k) => `<div class="lg"><i style="background:${TM_COLORS[k]}"></i>${t}</div>`)
      .join("");
    historyPanel(true);
    await loadHistory();
    if (state.mode !== "history") return;
    if (scene.hist) scene.hist.visible = true;
    setYear(Number(hashGet("year")) || tm.year);
    if (!STILL) scene.flyTo(new THREE.Vector3(), 5.2, 1600);
  }
  function leaveHistory() {
    tm.playing = false;
    if (scene.hist) scene.hist.visible = false;
    scene.points.visible = true;
    charts?.markYear(null);
    hashSet("year", null);
  }
  function setYear(y: number, fromPlay = false) {
    tm.year = Math.max(1957, Math.min(tmNow(), y));
    if (!fromPlay) tm.playing = false;
    hashSet("year", Math.round(tm.year) === tmNow() ? null : Math.round(tm.year));
    charts?.markYear(Math.floor(tm.year), tm.compare);
    historyPanel();
  }
  function historyPanel(loading = false) {
    panel.hidden = false;
    const y = Math.floor(tm.year),
      c = countsOf(Math.min(y, tmNow())),
      now = countsOf(tmNow());
    const total = c.reduce((a, b) => a + b, 0),
      totalNow = now.reduce((a, b) => a + b, 0);
    const max = Math.max(...now, 1);
    // oxlint-disable-next-line unicorn/prefer-array-find -- findLast is not in Chrome 90
    const ms = MILESTONES.filter(([my]) => my <= y).pop();
    const cmp = tm.compare != null ? countsOf(tm.compare).reduce((a, b) => a + b, 0) : null;
    panel.innerHTML = `<div class="tm"><div class="kicker">${tr("Tidsmaskin · alt i bane rundt jorda", "Time machine · everything in orbit round the Earth")}</div>
      <div class="tm-year">${y}</div>
      <div class="tm-sub">${loading ? tr("Laster hele katalogen …", "Loading the whole catalogue …") : tr(`${nf.format(total)} sporede objekter i bane ved utgangen av året${y < tmNow() ? `, mot ${nf.format(totalNow)} nå` : ""}`, `${nf.format(total)} tracked objects in orbit at the end of the year${y < tmNow() ? `, against ${nf.format(totalNow)} now` : ""}`)}</div>
      <input type="range" id="tm-year" min="1957" max="${tmNow()}" step="1" value="${y}" aria-label="${tr("År", "Year")}">
      <div class="ticks"><span>1957</span><span>1975</span><span>1990</span><span>2007</span><span>${tmNow()}</span></div>
      <div class="row">
        <button type="button" class="btn primary" data-tm="play">${tm.playing ? "❚❚ Pause" : tr("▶ Spill av fra 1957", "▶ Play from 1957")}</button>
        <button type="button" class="btn" data-tm="1973">1973</button><button type="button" class="btn" data-tm="2000">2000</button>
        <button type="button" class="btn" data-tm="now">${tr("I dag", "Today")}</button>
      </div>
      <div class="row"><button type="button" class="btn${tm.compare != null ? " primary" : ""}" data-tm="compare" aria-pressed="${tm.compare != null}">${tm.compare != null ? `${tr("Sammenligner med", "Comparing with")} ${tm.compare}` : `${tr("Sammenlign med", "Compare with")} ${y === tmNow() ? 1973 : tmNow()}`}</button></div>
      ${tm.compare != null ? `<p class="note">${tr(`Grått: det som var i bane i ${tm.compare}, men ikke i ${y}`, `Grey: what was in orbit in ${tm.compare} but not in ${y}`)}${cmp != null ? ` (${nf.format(cmp)} ${tr("i", "in")} ${tm.compare})` : ""}.</p>` : ""}
      <div class="counts">${c.map((v, k) => (k < 3 || v ? `<div><span>${TM_LABEL[k]}</span><i style="width:${Math.max(0.5, (v / max) * 100)}%;background:${TM_COLORS[k]}"></i><b>${nf.format(v)}</b></div>` : "")).join("")}</div>
      ${ms ? `<div class="then"><time>${ms[0]}</time>${esc(ms[1])}</div>` : ""}
      <p class="note">${tr("Tallene er hele katalogen, også det som har falt ned siden. Høyden og helningen til hver prikk er fra katalogen, men hvor på banen den var, vet vi ikke, så det er spredt tilfeldig. For det som har falt ned, er banen den siste før det falt, så noe vises lavere enn det gikk det meste av tiden. Små biter under omtrent 10 cm er aldri sporet.", "The numbers are the whole catalogue, including what has since fallen down. The height and inclination of each dot come from the catalogue, but where on its orbit it was, we do not know, so that is spread at random. For what has fallen down, the orbit is the last one before it fell, so some show lower than they flew most of the time. Small pieces under about 10 cm have never been tracked.")}</p></div>`;
  }
  $("#side").addEventListener("input", (e) => {
    if ((e.target as HTMLInputElement).id === "tm-year") {
      tm.year = Number((e.target as HTMLInputElement).value);
      tm.playing = false;
      charts?.markYear(tm.year, tm.compare);
      // Redraw the panel only when the slider is let go, so dragging stays smooth.
      const head = panel.querySelector(".tm-year");
      if (head) head.textContent = String(tm.year);
    }
  });
  $("#side").addEventListener(
    "change",
    (e) =>
      (e.target as HTMLInputElement).id === "tm-year" &&
      setYear(Number((e.target as HTMLInputElement).value)),
  );
  $("#side").addEventListener("click", (e) => {
    const b = closest(e, "[data-tm]");
    if (!b) return;
    const w = b.dataset.tm;
    if (w === "play") {
      tm.playing = !tm.playing;
      if (tm.playing && tm.year >= tmNow()) tm.year = 1957;
      tm.playFrom = performance.now();
      tm.playYear = tm.year;
      historyPanel();
    } else if (w === "compare") {
      tm.compare = tm.compare != null ? null : Math.floor(tm.year) === tmNow() ? 1973 : tmNow();
      setYear(tm.year);
    } else setYear(w === "now" ? tmNow() : Number(w));
  });
  // Called every frame: the year moves while playing (three years a second), and the points move.
  function historyFrame(now: number) {
    if (state.mode !== "history" || !tm.loaded) return;
    if (tm.playing) {
      const y = tm.playYear + ((now - tm.playFrom) / 1000) * 3;
      if (y >= tmNow()) {
        tm.playing = false;
        setYear(tmNow());
      } else if (Math.floor(y) !== Math.floor(tm.year)) {
        tm.year = y;
        setYear(y, true);
      } else tm.year = y;
    }
    scene.setHistoryTime(
      tmT(tm.year),
      tm.compare != null ? tmT(tm.compare) : null,
      (simNow() - tmStart) / 1000,
    );
  }
  const tmStart = Date.now();

  // ---------- «Hva om?»: a collision in orbit ----------
  /* A spent rocket stage and a satellite hit each other over Norway. The pieces come from NASA's
     standard breakup model, the orbits turn with J2 and fall with the air (see kessler.js). The
     collision has its own clock, from ten seconds to two hundred years after, on a log scale. */
  const crash = new Collision(scene);
  const ks: {
    x: number;
    playing: boolean;
    playFrom: number;
    playX: number;
    chart: echarts.ECharts | null;
    drawn: number;
  } = {
    x: xOf(600),
    playing: false,
    playFrom: 0,
    playX: 0,
    chart: null,
    drawn: 0,
  };
  const KS_JUMPS: [number, string][] = [
    [600, tr("10 min", "10 min")],
    [86400, tr("1 døgn", "1 day")],
    [365.25 * 86400, tr("1 år", "1 year")],
    [10 * 365.25 * 86400, tr("10 år", "10 years")],
    [100 * 365.25 * 86400, tr("100 år", "100 years")],
  ];
  const PARENT_NAME = [tr("Rakettrinnet", "The rocket stage"), tr("Satellitten", "The satellite")];
  function enterCrash() {
    const h = Number(hashGet("height"));
    const height = HEIGHTS.includes(h) ? h : crash.h;
    if (!crash.f || crash.h !== height) crash.setup(height, scene.earth.rotation.y);
    crash.setTime(tOf(ks.x));
    crashHash();
    if (!ks.chart) {
      const chart = echarts.init($("#c-crash"), null, { renderer: "canvas" });
      ks.chart = chart;
      window.addEventListener("resize", () => chart.resize());
      window.setTimeout(() => chart.resize(), 50);
    }
    if (ks.chart) crash.draw(ks.chart);
    legend();
    if (state.selected < 0) crashPanel();
    if (!STILL)
      scene.flyTo(
        ks.x < xOf(7200) ? crash.where() : new THREE.Vector3(),
        ks.x < xOf(7200) ? 2.2 : 4.6,
        1600,
      );
  }
  function leaveCrash() {
    ks.playing = false;
    hashSet("height", null);
  }
  function crashHash() {
    hashSet("height", crash.h);
  }
  function crashLegend() {
    const up = [0, 0];
    if (crash.f)
      for (let k = 0; k < crash.f.n; k++) if (crash.f.life[k] > crash.t) up[crash.f.parent[k]]++;
    return (
      PARENTS.map(
        (p, j) =>
          `<div class="lg"><i style="background:${p.color}"></i>${tr(`Biter fra ${j ? "satellitten" : "rakettrinnet"}`, `Pieces from the ${j ? "satellite" : "rocket stage"}`)}<span>${nf.format(up[j])}</span></div>`,
      ).join("") +
      `<div class="lg"><i style="background:#64748b"></i>${tr("Aktive satellitter", "Active satellites")}<span>${nf.format(active.length)}</span></div>`
    );
  }
  function crashPhase(t: number) {
    if (t < 3600)
      return tr(
        "Bitene flyr fra hverandre med opptil noen hundre meter i sekundet, men følger ennå banene til de to objektene. Skyen er to tette klumper som går rundt jorda på halvannen time.",
        "The pieces fly apart at up to a few hundred metres a second, but still follow the orbits of the two objects. The cloud is two tight clumps that go round the Earth in an hour and a half.",
      );
    if (t < 3 * 86400)
      return tr(
        "Bitene som fikk et dytt framover, kom i en høyere bane og bruker lengre tid rundt jorda. De som ble bremset, går lavere og fortere. Skyen strekker seg ut langs banene, og etter et døgn eller to er den blitt to ringer rundt hele jorda.",
        "The pieces that were pushed forward went into a higher orbit and take longer round the Earth. Those that were slowed go lower and faster. The cloud stretches out along the orbits, and after a day or two it has become two rings round the whole Earth.",
      );
    if (t < 2 * 365.25 * 86400)
      return tr(
        "Jorda er flattrykt, og den ekstra massen ved ekvator vrir banene sakte rundt jordaksen (J2). Hver bit fikk en litt annen bane, så de vris litt ulikt, og ringene brer seg ut sideveis.",
        "The Earth is flattened, and the extra mass at the equator slowly turns the orbits round the Earth's axis (J2). Each piece got a slightly different orbit, so they turn a little differently, and the rings spread out sideways.",
      );
    return tr(
      "Nå ligger bitene i et skall rundt hele jorda, på kryss og tvers av banene til tusenvis av satellitter. Luftmotstanden henter de letteste først. Jo høyere, jo lenger blir de: ved 550 km er de fleste borte på noen år, ved 840 km tar det tiår, ved 1 200 km århundrer.",
      "Now the pieces lie in a shell round the whole Earth, criss-crossing the orbits of thousands of satellites. Air drag takes the lightest first. The higher, the longer they stay: at 550 km most are gone in a few years, at 840 km it takes decades, at 1,200 km centuries.",
    );
  }
  function crashPanel() {
    panel.hidden = false;
    const ev = meta.events.collision,
      t = tOf(ks.x),
      f = crash.f;
    panel.innerHTML = `<div class="tm ks"><div class="kicker">${tr("Hva om? · en kollisjon i bane", "What if? · a collision in orbit")}</div>
      <h2>${tr("Et utbrent rakettrinn og en satellitt kolliderer over Trøndelag", "A spent rocket stage and a satellite collide over central Norway")}</h2>
      <div class="tm-year" id="ks-t">${duration(t)}</div>
      <div class="tm-sub">${tr("etter kollisjonen", "after the collision")}</div>
      <input type="range" id="ks-x" min="0" max="1000" step="1" value="${Math.round(ks.x * 1000)}" aria-label="${tr("Tid etter kollisjonen", "Time after the collision")}">
      <div class="row">
        <button type="button" class="btn primary" data-ks="play">${ks.playing ? "❚❚ Pause" : tr("▶ Spill av", "▶ Play")}</button>
        ${KS_JUMPS.map(([s, label]) => `<button type="button" class="btn" data-ks="${s}">${label}</button>`).join("")}
      </div>
      <div class="kicker" style="margin-top:14px">${tr("Høyde", "Height")}</div>
      <div class="seg" role="group">${HEIGHTS.map((h) => `<button type="button" data-ks-h="${h}" aria-pressed="${h === crash.h}">${nf.format(h)} km</button>`).join("")}</div>
      <div class="live" style="margin-top:12px">
        <div><span>${tr("Biter i bane", "Pieces in orbit")}</span><b id="ks-up">${f ? nf.format(crash.up) : "–"}</b></div>
        <div><span>${tr("Av i alt", "Out of")}</span><b>${f ? nf.format(f.n) : "–"}</b></div>
        <div><span>${tr("Fart i sammenstøtet", "Impact speed")}</span><b>${f ? `${nf1.format(f.speed)} km/s` : "–"}</b></div>
        <div class="wide"><span>${tr("Spredt rundt jorda", "Spread round the Earth")}</span><b id="ks-spread">${crashSpread()}</b></div></div>
      <p id="ks-phase">${crashPhase(t)}</p>
      <div class="kicker" style="margin-top:16px">${tr("Kessler-syndromet", "The Kessler syndrome")}</div>
      <p class="muted">${tr("Hver bit kan selv treffe noe og lage nye biter. Skjer det fortere enn lufta rydder, vokser ruskmengden av seg selv, selv om ingen skyter opp noe mer. Donald Kessler og Burton Cour-Palais beskrev det i 1978, og høyden rundt 800 km er der det er nærmest.", "Each piece can hit something itself and make new pieces. If that happens faster than the air clears them, the debris grows by itself, even if nothing more is launched. Donald Kessler and Burton Cour-Palais described it in 1978, and the heights round 800 km are where it is closest.")}
        <a href="https://${WIKI}.wikipedia.org/wiki/${EN ? "Kessler_syndrome" : "Kessler-syndromet"}" target="_blank" rel="noopener">Wikipedia ↗</a></p>
      <button type="button" class="event" data-ks="debris"><span class="ev-head"><i style="background:${EVENT_COLORS.collision}"></i>${tr("Det har skjedd", "It has happened")}<time>${longDate(ev.date)}</time></span>
        <span class="ev-text">${tr(`Iridium 33 og Kosmos 2251 traff hverandre omtrent 790 km over Sibir. ${nf.format(ev.inCatalogue)} biter kom i katalogen, og ${nf.format(ev.inOrbit)} er fortsatt i bane. Klikk for å se dem.`, `Iridium 33 and Kosmos 2251 hit each other about 790 km above Siberia. ${nf.format(ev.inCatalogue)} pieces entered the catalogue, and ${nf.format(ev.inOrbit)} are still in orbit. Click to see them.`)}</span></button>
      <p class="note">${tr("Dette er en modell, ikke en hendelse. Objektene og stedet er tenkt, men begge slags finnes i disse høydene. Antall biter over 10 cm, størrelsen og farten de får, er fra NASAs standard bruddmodell. Banene vris av J2 og senkes av luftmotstand i en enkel atmosfære. Luftmotstanden er justert så modellen stemmer med kollisjonen i 2009: 30 % av bitene igjen etter 18 år. Sola kan likevel gjøre levetidene dobbelt så lange eller korte. Bitene treffer ikke noe her, så kaskaden er ikke med.", "This is a model, not an event. The objects and the place are made up, but both kinds are found at these heights. The number of pieces over 10 cm, their size and the speed they get are from NASA's standard breakup model. The orbits are turned by J2 and lowered by air drag in a simple atmosphere. The drag is adjusted so the model matches the 2009 collision: 30% of the pieces left after 18 years. Even so, the Sun can make the lifetimes twice as long or short. The pieces do not hit anything here, so the cascade is not shown.")}</p></div>`;
  }
  function crashSpread() {
    if (!crash.f) return "–";
    return (
      PARENTS.map(
        (p, j) =>
          `<em style="color:${p.color}">${PARENT_NAME[j]} ${Math.round(crash.spread(j))}°</em>`,
      ).join(" · ") + ` ${tr("av 360°", "of 360°")}`
    );
  }
  // Only the numbers, so dragging the slider and playing stay smooth.
  function crashLive() {
    const t = tOf(ks.x),
      el = <T extends HTMLElement = HTMLElement>(id: string) => $<T>(`#${id}`, panel);
    if (!el("ks-t")) return;
    el("ks-t").textContent = duration(t);
    el("ks-up").textContent = nf.format(crash.up);
    el("ks-spread").innerHTML = crashSpread();
    el("ks-phase").textContent = crashPhase(t);
    if (ks.playing) el<HTMLInputElement>("ks-x").value = String(Math.round(ks.x * 1000));
    legend();
  }
  function crashTo(x: number, fromPlay = false) {
    ks.x = Math.max(0, Math.min(1, x));
    if (!fromPlay) ks.playing = false;
    crash.setTime(tOf(ks.x));
    crashLive();
    // The chart is redrawn at most a few times a second.
    if (ks.chart && performance.now() - ks.drawn > 250) {
      ks.drawn = performance.now();
      if (ks.chart) crash.draw(ks.chart);
    }
  }
  $("#side").addEventListener(
    "input",
    (e) =>
      (e.target as HTMLInputElement).id === "ks-x" &&
      crashTo(Number((e.target as HTMLInputElement).value) / 1000),
  );
  $("#side").addEventListener("change", (e) => {
    if ((e.target as HTMLInputElement).id !== "ks-x") return;
    if (ks.chart) crash.draw(ks.chart);
  });
  $("#side").addEventListener("click", (e) => {
    const hb = closest(e, "[data-ks-h]");
    if (hb) {
      crash.setup(Number(hb.dataset.ksH), scene.earth.rotation.y);
      crash.setTime(tOf(ks.x));
      crashHash();
      crashPanel();
      if (ks.chart) crash.draw(ks.chart);
      legend();
      return;
    }
    const b = closest(e, "[data-ks]");
    if (!b) return;
    const w = b.dataset.ks;
    if (w === "debris") {
      setMode("debris");
      state.event = "collision";
      side();
      apply();
    } else if (w === "play") {
      ks.playing = !ks.playing;
      if (ks.playing && ks.x >= 1) ks.x = 0;
      ks.playFrom = performance.now();
      ks.playX = ks.x;
      crashPanel();
    } else {
      crashTo(xOf(Number(w)));
      if (ks.chart) crash.draw(ks.chart);
      crashPanel();
    }
  });
  // Playing runs the whole span in 40 seconds: each tenfold step in time takes about five.
  function crashFrame(now: number) {
    if (state.mode !== "whatif" || !ks.playing) return;
    const x = ks.playX + (now - ks.playFrom) / 40000;
    if (x >= 1) {
      ks.playing = false;
      crashTo(1);
      if (ks.chart) crash.draw(ks.chart);
      crashPanel();
    } else crashTo(x, true);
  }

  // ---------- the side panel: dossier, events, Norway, launch ----------
  const panel = $("#side");
  function side() {
    if (state.selected >= 0) return;
    if (state.mode === "history") return historyPanel();
    if (state.mode === "debris") return eventsPanel();
    if (state.mode === "norway") return norwayPanel();
    if (state.mode === "weather") return weatherPanel();
    if (state.mode === "whatif") return crashPanel();
    if (state.mode === "eclipses") return eclPanel();
    if (state.mode === "now") return nowPanel();
    if (state.mode === "light") return lightPanel();
    if (state.mode === "constellations") return famPanel();
    if (state.mode === "encounters") return meetPanel();
    panel.hidden = true;
  }

  // ---------- constellations ----------
  const famCount: number[] = Array.from({ length: FAMS.length + 1 }, () => 0),
    famHeights: number[][] = Array.from({ length: FAMS.length + 1 }, () => []);
  for (let i = 0; i < n; i++) {
    if (famOf[i] < 0 || D.event[i]) continue;
    famCount[famOf[i]]++;
    famHeights[famOf[i]].push(D.height[i]);
  }
  const famHeight = famHeights.map(
    (h) => (h.sort((a, b) => a - b), h.length ? h[h.length >> 1] : 0),
  );
  function famPanel() {
    panel.hidden = false;
    const rows = [
      ...FAMS.map(([name, color, owner, what], k): FamRow => [k, name, color, owner, tr(...what)]),
      [
        FAMS.length,
        tr("Det geostasjonære beltet", "The geostationary belt"),
        GEO_COLOR,
        tr("mange land", "many countries"),
        tr(
          "35 786 km over ekvator går de rundt like fort som jorda snurrer og står stille på himmelen: TV, vær og kommunikasjon.",
          "At 35,786 km above the equator they go round as fast as the Earth turns and stand still in the sky: TV, weather and communications.",
        ),
      ] as FamRow,
    ];
    panel.innerHTML = `<div class="kicker">${tr("Svermer i bane", "Constellations in orbit")}</div><h2>${tr("Hvem som har hva, og hvor høyt", "Who has what, and how high")}</h2>
      <p class="muted">${tr("Hver sverm har sin farge, resten er dempet. Klikk en for å vise bare den, klikk igjen for alle. Navigasjonssatellittene går rundt 20 000 km opp, så kloden er langt unna.", "Each constellation has its colour, the rest are dimmed. Click one to show only it, again for all. The navigation satellites go round some 20,000 km up, so the globe is far away.")}</p>
      <div class="fams">${rows
        .map(
          ([
            k,
            name,
            color,
            owner,
            what,
          ]) => `<button type="button" class="fam${famHidden.has(k) ? " off" : ""}" data-fam-solo="${k}">
        <i style="background:${color}"></i><b>${esc(name)}</b><span class="mono">${nf.format(famCount[k])}</span>
        <small>${esc(owner)} · ${tr("rundt", "about")} ${nf.format(Math.round(famHeight[k] / 10) * 10)} km</small><small class="muted">${esc(what)}</small></button>`,
        )
        .join("")}</div>
      <p class="note">${tr("Antallet er aktive satellitter i katalogen fra CelesTrak nå. Høyden er midtverdien for svermen.", "The counts are active satellites in the CelesTrak catalogue now. The height is the median for the constellation.")}</p>`;
  }
  function famSolo(k: number) {
    // Showing only one hides the others and the satellites outside the constellations (-1).
    const all = FAMS.length + 1,
      solo = famHidden.size === all && !famHidden.has(k);
    famHidden.clear();
    if (!solo) for (let j = -1; j < all; j++) if (j !== k) famHidden.add(j);
    famPanel();
    apply();
  }
  // The geostationary belt as a faint ring, 6.62 Earth radii out in the plane of the equator.
  const geoRing = (() => {
    const pts = [];
    for (let k = 0; k <= 256; k++) {
      const f = (k / 256) * 2 * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(f) * 6.618, 0, Math.sin(f) * 6.618));
    }
    const l = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: GEO_COLOR,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    l.visible = false;
    scene.scene.add(l);
    return l;
  })();

  function eventsPanel() {
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Rusk i bane", "Debris in orbit")}</div><h2>${tr("Tre hendelser som fylte banene med rusk", "Three events that filled the orbits with debris")}</h2>
      <p class="muted">${tr("Bitene vises i fargen til hendelsen. Aktive satellitter er dempet. Klikk en hendelse for å vise bare den.", "The pieces show in the colour of their event. Active satellites are dimmed. Click an event to show only that one.")}</p>
      ${EVENTS.map((k) => {
        const e = meta.events[k],
          words = EVENT_WORDS[k];
        return `<button type="button" class="event${state.event === k ? " on" : ""}" data-event="${k}">
          <span class="ev-head"><i style="background:${EVENT_COLORS[k]}"></i>${esc(words.name)}<time>${longDate(e.date)}</time></span>
          <span class="ev-text">${esc(words.text)}</span>
          <span class="ev-stats"><span><b>${nf.format(e.inCatalogue)}</b> ${tr("i katalogen", "in the catalogue")}</span><span><b>${nf.format(e.inOrbit)}</b> ${tr("fortsatt i bane", "still in orbit")}</span><span><b>${nf.format(e.shown)}</b> ${tr("med banedata her", "with orbital data here")}</span></span>
        </button>`;
      }).join("")}
      <p class="note">${tr("«I katalogen» er alle bitene som er sporet fra hendelsen. «Med banedata her» er dem CelesTrak publiserer ferske banedata for nå, og det er dem kloden viser. Noen biter som fortsatt regnes som i bane, mangler det. Små biter under omtrent 10 cm spores ikke og er ikke med.", "«In the catalogue» is every piece tracked from the event. «With orbital data here» is those CelesTrak publishes fresh orbital data for now, and those are what the globe shows. Some pieces still counted as in orbit lack it. Small pieces under about 10 cm are not tracked and are not included.")}</p>`;
  }
  panel.addEventListener("click", (e) => {
    const ev = closest(e, "button.event");
    if (ev) {
      state.event =
        state.event === ev.dataset.event ? null : ((ev.dataset.event ?? null) as EventKey | null);
      eventsPanel();
      apply();
      return;
    }
    const fam = closest(e, "[data-fam-solo]");
    if (fam) return famSolo(Number(fam.dataset.famSolo));
    const pick = closest(e, "[data-pick]");
    if (pick) select(Number(pick.dataset.pick), true);
    const wx = closest(e, "[data-wx]");
    if (wx) weatherFly(wx.dataset.wx as "here" | "hot" | "cold" | "wind" | "rain");
    const ol = closest(e, "[data-olayer]");
    if (ol) return setOcean(ol.dataset.olayer as SeaLayer);
    const veh = closest(e, "[data-veh]");
    const vehicle = veh ? traffic.byId.get(veh.dataset.veh ?? "") : undefined;
    if (vehicle) {
      const [lon, lat] = traffic.where(vehicle);
      scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.25);
    }
    const act = closest(e, "[data-act]");
    if (act) actions[act.dataset.act as keyof typeof actions]?.();
  });

  // ---------- close calls (SOCRATES) and what falls down soon ----------
  /* The closest approaches over the next week and the objects about to come down, from CelesTrak
     (moter.json, fetched by the data job). Choosing an approach runs the clock to a minute before
     it and follows the one object while the other comes towards it. */
  const byNorad = new Map<number, number>();
  for (let i = 0; i < n; i++) byNorad.set(D.norad[i], i);
  const meetMarks = ["a", "b"].map((k) => {
    const el = document.createElement("div");
    el.className = `meet-mark ${k}`;
    el.hidden = true;
    el.innerHTML = "<i></i><span></span>";
    document.body.append(el);
    return el;
  });
  function meetLoad() {
    mt.loading ||= fetch("data/earth/encounters.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(
        (d) => {
          mt.data = d;
        },
        (err) => {
          mt.err = err;
          mt.loading = null;
        },
      );
    return mt.loading;
  }
  function enterMeet() {
    meetPanel();
    if (!STILL) scene.flyTo(new THREE.Vector3(), 4.3, 1600);
    meetLoad().then(() => {
      if (state.mode !== "encounters") return;
      const want = hashGet("encounter");
      const k =
        want && mt.data
          ? mt.data.encounters.findIndex((m: Encounter) => `${m.a.norad}-${m.b.norad}` === want)
          : -1;
      if (k >= 0) meetShow(k);
      else if (state.selected < 0) meetPanel();
    });
  }
  const meetName = (o: Side) => {
    const i = byNorad.get(o.norad);
    return esc(i != null ? nice(i) : o.name);
  };
  const meetDist = (km: number) =>
    km < 1 ? `${nf.format(Math.round(km * 1000))} m` : `${nf1.format(km)} km`;
  // SOCRATES's largest possible probability: it does not know how well each orbit is known.
  const meetProb = (p: number) =>
    p >= 0.995
      ? tr("svært høy", "very high")
      : p >= 0.01
        ? `${nf.format(Math.round(p * 1000) / 10)} %`
        : `${tr("1 av", "1 in")} ${nf.format(Math.round(1 / p / (p < 1e-4 ? 1000 : 10)) * (p < 1e-4 ? 1000 : 10))}`;
  const meetWhen = (ms: number) =>
    new Date(ms).toLocaleString(LOCALE, {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  const meetSpan = (s: number) => {
    s = Math.abs(s);
    return s < 90
      ? `${Math.round(s)} s`
      : s < 5400
        ? `${Math.round(s / 60)} min`
        : s < 172800
          ? `${Math.round(s / 3600)} ${tr("t", "h")}`
          : `${Math.round(s / 86400)} ${tr("døgn", "days")}`;
  };
  function meetPanel() {
    panel.hidden = false;
    const d = mt.data;
    const head = `<div class="kicker">${tr("Nære møter i bane", "Close calls in orbit")}</div>`;
    if (!d) {
      panel.innerHTML = `${head}<p class="muted">${mt.err ? tr("Kunne ikke hente møtene.", "Could not fetch the close calls.") : tr("Henter …", "Loading …")}</p>`;
      return;
    }
    const age = (Date.now() - Date.parse(d.fetched)) / 864e5;
    const pct = Math.round((100 * d.withStarlink) / Math.max(1, d.under1km));
    const rows = d.encounters
      .map((m, k): [Encounter, number] => [m, k])
      .filter(([m, k]) => k === mt.k || Date.parse(m.time) > Date.now())
      .slice(0, 12);
    const shown = mt.k >= 0 ? d.encounters[mt.k] : null;
    const now = shown
      ? `<div class="meet-now"><p><b class="ma">${meetName(shown.a)}</b> ${tr("og", "and")} <b class="mb">${meetName(shown.b)}</b> ${tr("passerer hverandre", "pass each other")} ${esc(meetWhen(mt.t))}: ${tr("nærmest", "closest")} ${meetDist(shown.km)} ${tr("i", "at")} ${nf1.format(shown.kms)} km/s. ${tr("Sannsynlighet for å treffe", "Chance of a hit")}: ${meetProb(shown.probability)}.</p>
        <p class="mono" id="meet-live">&nbsp;</p>
        ${mt.ia < 0 || mt.ib < 0 ? `<p class="note">${tr("Bare den ene er i kartet vårt; den andre er rusk vi ikke viser.", "Only one of them is in our map; the other is debris we do not show.")}</p>` : ""}
        <div class="row"><button type="button" class="btn" data-meet="${mt.k}">${tr("Se igjen", "Watch again")}</button><button type="button" class="btn ghost" data-meet-off>${tr("Tilbake til nå", "Back to now")}</button></div></div>`
      : "";
    const falls = d.falling
      .slice(0, 8)
      .map((o) => {
        const left = o.days - age,
          i = byNorad.get(o.norad) ?? -1;
        const when =
          left < 1
            ? tr("innen et døgn", "within a day")
            : `${tr("om ca.", "in about")} ${nf.format(Math.round(left))} ${tr("døgn", "days")}`;
        const inner = `<b>${i >= 0 ? esc(nice(i)) : esc(o.name)}</b><span class="mono">${when}</span><small>${nf.format(o.perigee)}–${nf.format(o.apogee)} km · ${esc(o.cospar)}</small>`;
        return i >= 0
          ? `<button type="button" class="meet" data-pick="${i}">${inner}</button>`
          : `<div class="meet off">${inner}</div>`;
      })
      .join("");
    panel.innerHTML = `${head}<h2>${tr(`${nf.format(d.under1km)} passeringer nærmere enn 1 km den neste uka`, `${nf.format(d.under1km)} passes closer than 1 km in the next week`)}</h2>
      <p class="muted">${tr(`${nf.format(d.under100m)} av dem nærmere enn 100 m, og i ${pct} % er en Starlink-satellitt med. Operatørene flytter satellittene unna når faren blir for stor (Starlink gjør titusenvis av slike manøvrer i året), og det vet ikke beregningen om.`, `${nf.format(d.under100m)} of them closer than 100 m, and ${pct} % involve a Starlink satellite. Operators move their satellites out of the way when the risk gets too high (Starlink makes tens of thousands of such manoeuvres a year), which the calculation does not know.`)}</p>
      ${now}
      <h3>${tr("De nærmeste", "The closest")}</h3>
      <p class="muted">${tr("Klikk ett for å se det skje: klokka spoles til et minutt før.", "Click one to watch it happen: the clock runs to a minute before.")}</p>
      <div class="meets">${rows
        .map(([m, k]) => {
          const can = byNorad.has(m.a.norad) || byNorad.has(m.b.norad);
          return `<button type="button" class="meet${k === mt.k ? " on" : ""}" data-meet="${k}"${can ? "" : " disabled"}><b>${meetName(m.a)} ↔ ${meetName(m.b)}</b><span class="mono">${meetDist(m.km)}</span><small>${esc(meetWhen(Date.parse(m.time)))} · ${nf1.format(m.kms)} km/s · ${meetProb(m.probability)}</small></button>`;
        })
        .join("")}</div>
      <h3>${tr("Faller ned snart", "Falling down soon")}</h3>
      <p class="muted">${tr("Lavest og raskest synkende. De fleste brenner opp i lufta; Starlink-satellittene senkes med vilje når de er utbrukt.", "The lowest and fastest sinking. Most burn up in the air; Starlink satellites are lowered on purpose when they are worn out.")}</p>
      <div class="meets">${falls}</div>
      <p class="note">${tr(`Fra CelesTrak: SOCRATES (alle møter innen 5 km de neste sju dagene) og listen over objekter som faller, hentet for ${meetSpan(age * 86400)} siden. Når de faller er et grovt anslag ut fra hvor fort banen krymper; solas aktivitet endrer lufta fra dag til dag. Prikkene møtes ikke på meteren her: banene regnes fram fra målinger som er opptil et døgn gamle, og bommer med noen km eller mer, mest jo lenger fram møtet er.`, `From CelesTrak: SOCRATES (every approach within 5 km over the next seven days) and the list of decaying objects, fetched ${meetSpan(age * 86400)} ago. When they fall is a rough estimate from how fast the orbit shrinks; the Sun's activity changes the air from day to day. The dots do not meet to the metre here: the orbits are worked forward from measurements up to a day old and miss by a few km or more, the more the further ahead the approach is.`)}</p>`;
  }
  function meetShow(k: number) {
    const m = mt.data?.encounters[k];
    if (!m) return;
    const ia = byNorad.get(m.a.norad) ?? -1,
      ib = byNorad.get(m.b.norad) ?? -1;
    if (ia < 0 && ib < 0) return;
    if (state.selected >= 0) select(-1);
    Object.assign(mt, { k, ia, ib, t: Date.parse(m.time), min: Infinity });
    $("span", meetMarks[0]).textContent = ia >= 0 ? nice(ia) : m.a.name;
    $("span", meetMarks[1]).textContent = ib >= 0 ? nice(ib) : m.b.name;
    hashSet("encounter", `${m.a.norad}-${m.b.norad}`);
    paint();
    apply();
    // A minute before, then follow the one (once the worker has positions for that time).
    const lead = ia >= 0 ? ia : ib,
      start = mt.t - 60e3;
    scene.follow(-1);
    tickHook = (tk) => {
      if (Math.abs(tk.t - start) > 30e3 || mt.k !== k) return;
      tickHook = null;
      requestAnimationFrame(() => {
        scene.follow(lead);
        // Closer than the usual follow: about 1,500 km off, so the other one shows as it comes.
        const c = scene.camera.position,
          tg = scene.controls.target;
        c.sub(tg).multiplyScalar(0.55).add(tg);
      });
    };
    clock.base = start;
    clock.perf = performance.now();
    setWarp(1);
    meetPanel();
  }
  function meetLeave(home = false) {
    if (mt.k < 0) return;
    Object.assign(mt, { k: -1, ia: -1, ib: -1 });
    tickHook = null;
    meetMarks.forEach((el) => (el.hidden = true));
    scene.follow(-1);
    backToNow();
    hashSet("encounter", null);
    if (home) {
      paint();
      apply();
      scene.flyTo(new THREE.Vector3(), 4.3, 1400);
      meetPanel();
    }
  }
  function meetFrame() {
    const on = mt.k >= 0 && state.mode === "encounters";
    [mt.ia, mt.ib].forEach((i, k) => {
      const s = on && i >= 0 ? scene.screen(i) : null;
      meetMarks[k].hidden = !s;
      if (s) meetMarks[k].style.transform = `translate(${s.x}px, ${s.y}px)`;
    });
    if (!on || ++mt.tick % 6) return;
    const live = $("#meet-live");
    if (!live) return;
    const dt = (mt.t - simNow()) / 1000;
    let txt =
      dt > 0
        ? tr(`Om ${meetSpan(dt)}`, `In ${meetSpan(dt)}`)
        : tr(`For ${meetSpan(dt)} siden`, `${meetSpan(dt)} ago`);
    if (mt.ia >= 0 && mt.ib >= 0) {
      const km = scene.point(mt.ia).distanceTo(scene.point(mt.ib)) * 6378.137,
        f = (v: number) => (v < 100 ? nf1.format(v) : nf.format(Math.round(v)));
      if (Math.abs(dt) < 120) mt.min = Math.min(mt.min, km);
      txt += ` · ${tr("avstand her nå", "distance here now")}: ${f(km)} km`;
      if (dt < -5 && isFinite(mt.min))
        txt += ` · ${tr("nærmest her", "closest here")}: ${f(mt.min)} km`;
    }
    live.textContent = txt;
  }
  panel.addEventListener("click", (e) => {
    if (state.mode !== "encounters") return;
    const b = closest(e, "[data-meet]");
    if (b) return meetShow(Number(b.dataset.meet));
    if (closest(e, "[data-meet-off]")) meetLeave(true);
  });

  // ---------- eclipses and meteor showers ----------
  /* The coming eclipses (NASA) and meteor showers (IMO), see earth/eclipses.ts. While one is shown, the
     globe runs on the eclipse's own clock and the satellites are hidden. */
  const ecl = new E.Eclipses(scene);
  const eo: EclipseState = { data: null, earth: null, sel: null, loading: null, showers: [] };
  function eclLoad() {
    eo.loading ??= Promise.all([
      fetch("data/earth/eclipses.json").then((r) => r.json() as Promise<E.EclipseData>),
      fetch("data/solar-system/planets.json").then(
        (r) => r.json() as Promise<{ name: string; elements: number[] }[]>,
      ),
    ]).then(([d, planets]) => {
      eo.data = d;
      eo.earth = planets.find((p) => p.name === "Earth") ?? null;
    });
    return eo.loading;
  }
  const eclKey = (sel: EclipseChoice) => `${sel.kind}-${sel.e.time.slice(0, 10)}`;
  function eclFind(key: string | null): EclipseChoice | null {
    if (!key || !eo.data) return null;
    const [given, date] = key.split(/-(.+)/);
    const kind = ({ sol: "solar", maane: "lunar" } as Record<string, string>)[given] ?? given;
    if (kind !== "solar" && kind !== "lunar") return null;
    const list: (E.SolarEclipse | E.LunarEclipse)[] = eo.data[kind];
    const e = list.find((x) => x.time.slice(0, 10) === date);
    return e ? ({ kind, e } as EclipseChoice) : null;
  }
  // The next solar eclipse with a path, or the next lunar one if that comes first and is total.
  function eclDefault(): EclipseChoice | null {
    if (!eo.data) return null;
    const now = Date.now(),
      solar = eo.data.solar.find((e) => Date.parse(e.time) > now && e.path.length);
    if (solar) return { kind: "solar", e: solar };
    const lunar = eo.data.lunar.find((e) => Date.parse(e.time) > now);
    return lunar ? { kind: "lunar", e: lunar } : null;
  }
  async function enterEclipses() {
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Formørkelser og stjerneskudd", "Eclipses and shooting stars")}</div><p class="muted">${tr("Laster …", "Loading …")}</p>`;
    await eclLoad();
    if (state.mode !== "eclipses") return;
    if (eo.earth) eo.showers = E.nextShowers(eo.earth, Date.now(), 10);
    eclShow(eclFind(hashGet("eclipse")) || eclDefault(), firstFrame);
  }
  function leaveEclipses() {
    eo.sel = null;
    hashSet("eclipse", null);
  }
  // Where to look from: over the greatest eclipse (solar), or the point under the Moon (lunar).
  function eclWhere(sel: EclipseChoice): E.LonLat {
    const t = Date.parse(sel.e.time);
    if (sel.kind === "lunar") return E.underMoon(t);
    const path = E.pathOf(sel.e);
    if (!path.length) return [state.observer.lon, state.observer.lat];
    return path.reduce((a, b) => (Math.abs(b.ms - t) < Math.abs(a.ms - t) ? b : a)).c;
  }
  function eclShow(sel: EclipseChoice | null, fly = false) {
    if (!sel) return;
    eo.sel = sel;
    ecl.show(sel.e, sel.kind);
    hashSet("eclipse", eclKey(sel));
    if (fly) {
      const t = Date.parse(sel.e.time),
        at = eclWhere(sel);
      scene.setTime(t, E.gmstOf(t));
      scene.earth.updateMatrixWorld(true);
      scene.flyTo(scene.earth.localToWorld(lonLat(at[0], at[1])), 2.6, 1800);
      ecl.t0 = performance.now() - 7000 * (sel.kind === "lunar" ? 1 : 0);
    }
    eclPanel();
  }
  // What it looks like from where you are.
  function eclHere(sel: EclipseChoice) {
    const o = state.observer,
      where: E.LonLat = [o.lon, o.lat],
      name = esc(o.name);
    if (sel.kind === "lunar") {
      const up = E.distanceKm(E.underMoon(Date.parse(sel.e.time)), where) < (Math.PI / 2) * 6378;
      return up
        ? tr(
            `Månen er oppe i ${name} når formørkelsen er størst.`,
            `The Moon is up in ${name} when the eclipse is greatest.`,
          )
        : tr(
            `Månen er under horisonten i ${name} når formørkelsen er størst.`,
            `The Moon is below the horizon in ${name} when the eclipse is greatest.`,
          );
    }
    const path = E.pathOf(sel.e);
    if (!path.length)
      return tr(
        "Ingen steder ser den helt dekket: Månens skygge bommer på jorda.",
        "Nowhere sees it fully covered: the Moon's shadow misses the Earth.",
      );
    const p = E.inPath(path, where);
    if (!p) return "";
    if (p.inside) return tr(`${name} ligger i stripen!`, `${name} is inside the path!`);
    return tr(
      `${name} er ${nf.format(Math.round(p.d / 10) * 10)} km fra midten av stripen.`,
      `${name} is ${nf.format(Math.round(p.d / 10) * 10)} km from the middle of the path.`,
    );
  }
  function eclPanel() {
    const sel = eo.sel;
    if (!eo.data || !sel || state.mode !== "eclipses") return;
    const now = Date.now(),
      e = sel.e,
      sun = sel.kind === "solar" ? sel.e : null,
      t = Date.parse(e.time),
      solar = sel.kind === "solar";
    const what = solar
      ? e.type === "T"
        ? tr("Total solformørkelse", "Total solar eclipse")
        : e.type === "A"
          ? tr("Ringformet solformørkelse", "Annular solar eclipse")
          : e.type === "H"
            ? tr("Hybrid solformørkelse", "Hybrid solar eclipse")
            : tr("Delvis solformørkelse", "Partial solar eclipse")
      : e.type === "T"
        ? tr("Total måneformørkelse", "Total lunar eclipse")
        : e.type === "P"
          ? tr("Delvis måneformørkelse", "Partial lunar eclipse")
          : tr("Halvskyggeformørkelse av Månen", "Penumbral lunar eclipse");
    const explain = solar
      ? {
          T: tr(
            "Månen dekker hele sola. I den smale stripen blir det mørkt midt på dagen, og koronaen kommer fram.",
            "The Moon covers the whole Sun. In the narrow path it goes dark in the middle of the day, and the corona comes out.",
          ),
          A: tr(
            "Månen er for langt unna til å dekke hele sola, så en ring av sollys er igjen rundt den.",
            "The Moon is too far away to cover the whole Sun, so a ring of sunlight is left round it.",
          ),
          H: tr(
            "Ringformet i hver ende av stripen og total på midten, fordi jorda er rund.",
            "Annular at each end of the path and total in the middle, because the Earth is round.",
          ),
          P: tr(
            "Bare halvskyggen treffer jorda: ingen steder ser sola helt dekket.",
            "Only the outer shadow touches the Earth: nowhere sees the Sun fully covered.",
          ),
        }[e.type]
      : {
          T: tr(
            "Hele Månen går inn i jordskyggen og blir kobberrød av sollys som er bøyd gjennom jordas atmosfære.",
            "The whole Moon goes into the Earth's shadow and turns copper red from sunlight bent through the Earth's air.",
          ),
          P: tr(
            "En del av Månen går inn i jordskyggen.",
            "Part of the Moon goes into the Earth's shadow.",
          ),
          N: tr(
            "Månen går bare gjennom halvskyggen og blir litt mørkere. Det er lett å ikke legge merke til.",
            "The Moon only passes through the outer shadow and darkens a little. It is easy to miss.",
          ),
        }[e.type];
    const sols = eo.data.solar.filter((x) => Date.parse(x.time) > now - 86400e3).slice(0, 10),
      moons = eo.data.lunar.filter((x) => Date.parse(x.time) > now - 86400e3).slice(0, 8);
    const item = (kind: E.EclipseKind, x: E.SolarEclipse | E.LunarEclipse) => {
      const on = sel.e === x;
      const ty = kind === "solar" ? E.SOLAR_TYPE[x.type] : E.LUNAR_TYPE[x.type];
      const where = E.places(("central" in x && x.central) || x.seen);
      return `<li><button type="button" data-ecl="${kind}-${x.time.slice(0, 10)}" aria-pressed="${on}"><span>${E.dateText(Date.parse(x.time))} <em class="muted">${esc(ty)}</em></span><small>${esc(where)}</small></button></li>`;
    };
    const lit = (l: number) =>
      l > 0.7
        ? tr("sterkt måneskinn", "bright moonlight")
        : l > 0.35
          ? tr("halvmåne", "half moon")
          : tr("lite måne", "little moonlight");
    const showers = eo.showers
      .map(
        (s) =>
          `<li><div class="li"><span>${esc(s.name)} <em class="muted">${E.dateText(s.peak)}</em></span><small>${tr(`opptil ${nf.format(s.zhr)} i timen`, `up to ${nf.format(s.zhr)} an hour`)} · ${lit(s.lit)} (${Math.round(s.lit * 100)} %) · ${tr("fra", "from")} ${esc(s.parent)}</small></div></li>`,
      )
      .join("");
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Formørkelser og stjerneskudd", "Eclipses and shooting stars")}</div><h2>${what}</h2>
      <div class="live"><div><span>${tr("Dato", "Date")}</span><b>${E.dateText(t)}</b></div><div><span>${tr("Størst", "Greatest")}</span><b>${e.time.slice(11, 16)} UTC</b></div><div><span>${solar ? tr("Lengst", "Longest") : "Magnitude"}</span><b>${solar ? (sun?.duration ? sun?.duration.replace(/^0/, "") : "–") : new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(e.magnitude)}</b></div></div>
      <p>${esc(explain)} <b>${eclHere(sel)}</b></p>
      <p class="muted">${solar ? (sun?.central ? `${tr("Stripen går over", "The path crosses")} ${esc(E.places(sun?.central))}. ` : "") + `${tr("Delvis sett fra", "Partly seen from")} ${esc(E.places(e.seen))}.` : `${tr("Synlig fra", "Visible from")} ${esc(E.places(e.seen))}.`}</p>
      <div class="kicker" style="margin-top:12px">${tr("Solformørkelser", "Solar eclipses")}</div>
      <ul class="list stack">${sols.map((x) => item("solar", x)).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Måneformørkelser", "Lunar eclipses")}</div>
      <ul class="list stack">${moons.map((x) => item("lunar", x)).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Stjerneskudd: de neste meteorsvermene", "Shooting stars: the next meteor showers")}</div>
      <ul class="list stack">${showers}</ul>
      <p class="note">${tr("Formørkelsene er fra NASA (Fred Espenak). Kloden går på formørkelsens egen klokke, og den svake skiven rundt skyggen er omtrent der sola er delvis dekket. Meteorsvermene er fra International Meteor Organization; tallet i timen er under en mørk himmel med radianten rett over deg, så regn med færre. Månen tar de svake.", "The eclipses are from NASA (Fred Espenak). The globe runs on the eclipse's own clock, and the faint disc round the shadow is roughly where the Sun is partly covered. The meteor showers are from the International Meteor Organization; the hourly number is for a dark sky with the radiant straight overhead, so expect fewer. The Moon washes out the faint ones.")}</p>`;
  }
  panel.addEventListener("click", (e) => {
    const b = closest(e, "[data-ecl]");
    if (b && state.mode === "eclipses") eclShow(eclFind(b.dataset.ecl ?? null), true);
  });

  // ---------- the Earth now: earthquakes (USGS) ----------
  const quakes = new Quakes(scene);
  const events = new Events(scene);
  const quakeSt: {
    sel: number;
    ev: number;
    err: string | null;
    loading: Promise<void> | null;
    evErr: string | null;
    show: string;
  } = { sel: -1, ev: -1, err: null, loading: null, evErr: null, show: "all" };
  {
    const v = hashGet("show");
    if (v && (v === "quakes" || EV_KINDS[v])) quakeSt.show = v;
  }
  function enterNow() {
    if (!quakes.when || Date.now() - quakes.when > 5 * 60e3) nowLoad();
    nowPanel();
  }
  function nowLoad() {
    if (!events.when || Date.now() - events.when > 30 * 60e3) {
      events
        .load()
        .then(
          () => (quakeSt.evErr = null),
          (e) => (quakeSt.evErr = e.message),
        )
        .finally(() => state.mode === "now" && state.selected < 0 && nowPanel());
    }
    quakeSt.loading ??= quakes
      .load()
      .then(
        () => (quakeSt.err = null),
        (e) => (quakeSt.err = e.message),
      )
      .finally(() => {
        quakeSt.loading = null;
        quakeSt.sel = -1;
        quakeSt.ev = -1;
        if (state.mode === "now" && state.selected < 0) nowPanel();
      });
  }
  window.setInterval(() => state.mode === "now" && !document.hidden && nowLoad(), 5 * 60e3);
  const ago = (t: number) => {
    const m = Math.max(0, (Date.now() - t) / 60e3);
    return m < 60
      ? tr(`for ${Math.round(m)} min siden`, `${Math.round(m)} min ago`)
      : m < 48 * 60
        ? tr(`for ${Math.round(m / 60)} t siden`, `${Math.round(m / 60)} h ago`)
        : tr(`for ${Math.round(m / 1440)} døgn siden`, `${Math.round(m / 1440)} days ago`);
  };
  const mag = (m: number) => `M ${nf1.format(m)}`;
  function quakeRow(k: number) {
    const q = quakes.list[k];
    return `<li><button type="button" data-quake="${k}" aria-pressed="${k === quakeSt.sel}"><span><i class="qdot" style="background:${depthColor(q.depth)}"></i><b>${mag(q.m)}</b> ${esc(q.place)}</span><small>${ago(q.t)}</small></button></li>`;
  }
  function quakeCard(k: number) {
    const q = quakes.list[k];
    const when = new Date(q.t).toLocaleString(LOCALE, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `<div class="site-card"><div class="kicker">${tr("Jordskjelv", "Earthquake")} · ${ago(q.t)}</div><h3>${mag(q.m)} · ${esc(q.place)}</h3>
      <dl class="facts"><dt>${tr("Tid", "Time")}</dt><dd>${esc(when)}</dd><dt>${tr("Dybde", "Depth")}</dt><dd>${nf.format(Math.round(q.depth))} km</dd>
      <dt>${tr("Sted", "Location")}</dt><dd>${nf1.format(Math.abs(q.lat))}° ${q.lat >= 0 ? "N" : "S"}, ${nf1.format(Math.abs(q.lon))}° ${q.lon >= 0 ? tr("Ø", "E") : tr("V", "W")}</dd>
      ${q.felt ? `<dt>${tr("Kjent av", "Felt by")}</dt><dd>${nf.format(q.felt)} ${tr("som har meldt fra", "who reported it")}</dd>` : ""}
      ${q.tsunami ? `<dt>${tr("Tsunami", "Tsunami")}</dt><dd>${tr("Skjelvet var i havet. USGS viser om det ble sendt tsunamivarsel.", "The quake was at sea. The USGS shows whether a tsunami warning was issued.")}</dd>` : ""}</dl>
      <div class="row"><a class="btn ghost" href="${esc(q.url)}" target="_blank" rel="noopener">USGS ↗</a></div></div>`;
  }
  const evKind = (e: EarthEvent) => (EN ? e.kind.en : e.kind.no);
  const evMag = (e: EarthEvent) =>
    e.mag == null
      ? ""
      : e.unit === "kts"
        ? `${nf.format(Math.round(e.mag * 1.852))} km/t ${tr("vind", "wind")}`
        : e.unit === "acres"
          ? `${nf.format(Math.round(e.mag * 0.004047))} km² ${tr("brent", "burnt")}`
          : e.unit === "NM^2"
            ? `${nf.format(Math.round(e.mag * 3.43))} km²`
            : `${nf.format(e.mag)} ${esc(e.unit)}`;
  const evIcon = (e: EarthEvent) =>
    `<i class="evi k${e.kind.k}" style="color:${e.kind.color}"></i>`;
  function eventRow(k: number) {
    const e = events.list[k];
    return `<li><button type="button" data-event="${k}" aria-pressed="${k === quakeSt.ev}"><span>${evIcon(e)}${esc(e.title)}</span><small>${ago(e.t)}</small></button></li>`;
  }
  function eventCard(k: number) {
    const e = events.list[k];
    const day = (t: number) =>
      new Date(t).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
    return `<div class="site-card"><div class="kicker">${evIcon(e)}${evKind(e)} · NASA EONET</div><h3>${esc(e.title)}</h3>
      <dl class="facts"><dt>${tr("Sist meldt", "Last reported")}</dt><dd>${esc(day(e.t))} (${ago(e.t)})</dd>
      ${e.track.length > 1 ? `<dt>${tr("Fulgt siden", "Tracked since")}</dt><dd>${esc(day(e.start))}, ${nf.format(e.track.length)} ${tr("posisjoner", "positions")}</dd>` : ""}
      ${evMag(e) ? `<dt>${tr("Størrelse", "Size")}</dt><dd>${evMag(e)}</dd>` : ""}
      <dt>${tr("Sted", "Location")}</dt><dd>${nf1.format(Math.abs(e.lat))}° ${e.lat >= 0 ? "N" : "S"}, ${nf1.format(Math.abs(e.lon))}° ${e.lon >= 0 ? tr("Ø", "E") : tr("V", "W")}</dd></dl>
      ${e.src ? `<div class="row"><a class="btn ghost" href="${esc(e.src)}" target="_blank" rel="noopener">${tr("Kilden", "Source")} ↗</a></div>` : ""}</div>`;
  }
  /* The tabs: everything, the earthquakes, or one kind of event. They choose what the globe
     shows as well as the panel. */
  const showsQuakes = () => quakeSt.show === "all" || quakeSt.show === "quakes";
  function nowFilter() {
    const on = state.mode === "now";
    quakes.setVisible(on && showsQuakes());
    events.setVisible(on && quakeSt.show !== "quakes");
    events.setKinds(quakeSt.show === "all" ? null : EV_KINDS[quakeSt.show] || null);
  }
  function nowTabs() {
    const E2 = events.list;
    const tab = (id: string, icon: string, label: string, count?: number) =>
      `<button type="button" class="nowtab" data-show="${id}" aria-pressed="${quakeSt.show === id}">${icon}${label}${count != null ? ` <small>${nf.format(count)}</small>` : ""}</button>`;
    return `<div class="nowtabs">${tab("all", "", tr("Alle", "All"))}${tab("quakes", `<i class="qdot" style="background:#fb7185"></i>`, tr("Jordskjelv", "Earthquakes"), quakes.list.length)}${Object.entries(
      EV_KINDS,
    )
      .map(([id, K]): [string, NowKind, number] => [id, K, E2.filter((e) => e.kind === K).length])
      .filter(([, , c]) => c)
      .map(([id, K, c]) =>
        tab(
          id,
          `<i class="evi k${K.k}" style="color:${K.color}"></i>`,
          EN ? K.tab[1] : K.tab[0],
          c,
        ),
      )
      .join("")}</div>`;
  }
  function quakesSection(withHead: boolean) {
    const L = quakes.list;
    if (!L.length)
      return `<p class="muted">${quakeSt.err ? tr(`Fikk ikke hentet jordskjelvene fra USGS (${esc(quakeSt.err)}). Prøver igjen om fem minutter.`, `Could not fetch the earthquakes from the USGS (${esc(quakeSt.err)}). Trying again in five minutes.`) : tr("Henter jordskjelvene fra USGS …", "Fetching the earthquakes from the USGS …")}</p>`;
    const order = L.map((q, k) => k);
    const biggest = [...order].sort((a, b) => L[b].m - L[a].m).slice(0, withHead ? 5 : 8);
    const newest = [...order].sort((a, b) => L[b].t - L[a].t).slice(0, withHead ? 4 : 6);
    return `${withHead ? `<h3 class="nowhead"><i class="qdot" style="background:#fb7185"></i>${tr("Jordskjelv", "Earthquakes")} <span class="muted">· USGS · ${tr("siste sju døgn", "last seven days")}</span></h3>` : ""}
      <div class="qlegend">${DEPTHS.map((d) => `<span><i class="qdot" style="background:${d.color}"></i>${EN ? d.en : d.no}</span>`).join("")}<span class="muted">${tr("Større prikk er sterkere skjelv. Ringene: siste døgn og M 6 eller mer.", "A bigger dot is a stronger quake. Rings: the last day and M 6 or more.")}</span></div>
      <div class="kicker" style="margin-top:10px">${tr("De største", "The largest")}</div><ul class="list quakes">${biggest.map(quakeRow).join("")}</ul>
      <div class="kicker" style="margin-top:10px">${tr("De nyeste", "The newest")}</div><ul class="list quakes">${newest.map(quakeRow).join("")}</ul>`;
  }
  function eventsSection(K: NowKind | null, withHead: boolean) {
    const E2 = events.list;
    if (!E2.length)
      return quakeSt.evErr
        ? `<p class="muted small">${tr("Fikk ikke hentet hendelsene fra NASA EONET.", "Could not fetch the events from NASA EONET.")}</p>`
        : "";
    const kinds = K ? [K] : Object.values(EV_KINDS);
    return kinds
      .map((K2) => {
        const rows = E2.map((e, k) => k)
          .filter((k) => E2[k].kind === K2)
          .sort((a, b) => E2[b].t - E2[a].t);
        if (!rows.length) return "";
        return `${withHead ? `<h3 class="nowhead"><i class="evi k${K2.k}" style="color:${K2.color}"></i>${EN ? K2.tab[1] : K2.tab[0]} <span class="muted">· NASA EONET · ${nf.format(rows.length)}</span></h3>` : ""}
        <ul class="list quakes">${rows.map(eventRow).join("")}</ul>`;
      })
      .join("");
  }
  const NOW_TITLE: Record<string, [string, string]> = {
    all: ["Jorda akkurat nå", "The Earth right now"],
    quakes: ["Jordskjelv siste sju døgn", "Earthquakes in the last seven days"],
    wildfires: ["Skogbranner som brenner nå", "Wildfires burning now"],
    volcanoes: ["Vulkaner i utbrudd", "Volcanoes erupting"],
    severeStorms: ["Tropiske stormer nå", "Tropical storms now"],
    seaLakeIce: ["Store isfjell som driver", "Large icebergs adrift"],
  };
  function nowPanel() {
    panel.hidden = false;
    const L = quakes.list,
      E2 = events.list,
      show = quakeSt.show,
      K = EV_KINDS[show];
    const title = NOW_TITLE[show] ?? NOW_TITLE.all;
    const src = show === "quakes" ? "USGS" : K ? "NASA EONET" : "USGS · NASA EONET";
    let live;
    if (show === "quakes" && L.length) {
      const day = L.filter((q) => Date.now() - q.t < 864e5).length,
        top = Math.max(...L.map((q) => q.m));
      live = [
        [tr("Siste 7 døgn", "Last 7 days"), nf.format(L.length)],
        [tr("Siste døgn", "Last day"), nf.format(day)],
        [tr("Størst", "Largest"), mag(top)],
      ];
    } else if (K) {
      const mine = E2.filter((e) => e.kind === K),
        newest = Math.max(...mine.map((e) => e.t));
      live = [
        [tr("Åpne nå", "Open now"), nf.format(mine.length)],
        [tr("Sist meldt", "Last report"), mine.length ? ago(newest) : "–"],
      ];
    } else
      live = [
        [tr("Jordskjelv", "Earthquakes"), nf.format(L.length)],
        [
          tr("Branner, vulkaner, stormer, is", "Fires, volcanoes, storms, ice"),
          nf.format(E2.length),
        ],
      ];
    const body =
      show === "quakes"
        ? quakesSection(false)
        : K
          ? eventsSection(K, false)
          : quakesSection(true) + eventsSection(null, true);
    const note =
      show === "quakes" || show === "all"
        ? tr(
            "Jordskjelvene er fra U.S. Geological Survey: alle fra M 2,5 over hele verden, oppdatert hvert femte minutt her. Hvert trinn opp på skalaen er omtrent 32 ganger mer energi. Stedsnavnene er USGS sine, på engelsk. ",
            "The earthquakes are from the U.S. Geological Survey: every one from M 2.5 worldwide, refreshed here every five minutes. Each step up the scale is about 32 times more energy. ",
          )
        : "";
    const note2 =
      show !== "quakes"
        ? tr(
            "Hendelsene er dem NASA følger i EONET og som fortsatt er åpne fra de siste 30 dagene.",
            "The events are the ones NASA tracks in EONET that are still open from the last 30 days.",
          ) +
          (show === "wildfires" || show === "all"
            ? tr(
                " «Prescribed fire» er planlagt brenning for å hindre større branner.",
                " A prescribed fire is a planned burn to prevent bigger fires.",
              )
            : "")
        : "";
    panel.innerHTML = `<div class="kicker">${tr("Jorda nå", "The Earth now")} · ${src}</div><h2>${tr(...title)}</h2>
      ${nowTabs()}
      <div class="live">${live.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
      <div id="quake">${quakeSt.sel >= 0 ? quakeCard(quakeSt.sel) : quakeSt.ev >= 0 ? eventCard(quakeSt.ev) : ""}</div>
      ${body}
      <p class="note">${note}${note2}</p>`;
  }
  // ---------- light and seasons ----------
  const twilight = new Twilight(scene);
  const latText = (lat: number) => `${nf1.format(Math.abs(lat))}° ${lat >= 0 ? "N" : "S"}`;
  const lonText = (lon: number) =>
    `${nf1.format(Math.abs(lon))}° ${lon >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
  const hm = (h: number) =>
    `${Math.floor(h)} ${tr("t", "h")} ${String(Math.round((h % 1) * 60)).padStart(2, "0")} min`;
  const overWhat = ([lon, lat]: E.LonLat) => {
    const c = countryAt(lon, lat);
    return c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("havet", "the sea");
  };
  function lightPanel() {
    panel.hidden = false;
    const t = simNow(),
      sunPt = under(sunDirection(t), t),
      moonPt = under(moonDirection(t), t),
      dec = sunPt[1];
    const ph = moonPhase(t),
      next = nextSeason(t),
      days = Math.ceil((next.t - t) / 864e5);
    const o = state.observer,
      len = dayLength(o.lat, dec),
      tomorrow = dayLength(o.lat, under(sunDirection(t + 864e5), t + 864e5)[1]);
    const diff = Math.round((tomorrow - len) * 60);
    const st = sunTimes(o.lon, o.lat, t);
    const hhmm = (ms: number) =>
      new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
    const north = dec < 0;
    const polar =
      Math.abs(dec) > 0.9
        ? `<p>${tr("<b>Mørketid</b> (sola står ikke opp i dag)", "<b>Polar night</b> (the Sun does not rise today)")}: ${north ? tr("nord", "north") : tr("sør", "south")} ${tr("for", "of")} ${latText((north ? 1 : -1) * (90 - Math.abs(dec) + 0.833))} <i class="lkey" style="background:#60a5fa"></i><br>
        ${tr("<b>Midnattssol</b> (sola går ikke ned)", "<b>Midnight sun</b> (the Sun does not set)")}: ${north ? tr("sør", "south") : tr("nord", "north")} ${tr("for", "of")} ${latText((north ? -1 : 1) * (90 - Math.abs(dec) - 0.833))} <i class="lkey" style="background:#fde68a"></i></p>`
        : `<p>${tr("Nær jevndøgn: dag og natt er omtrent like lange over hele jorda, og ingen steder har midnattssol eller mørketid.", "Close to the equinox: day and night are about as long everywhere, and nowhere has midnight sun or polar night.")}</p>`;
    const here =
      len >= 24
        ? tr("Sola går ikke ned i dag.", "The Sun does not set today.")
        : len <= 0
          ? tr("Sola står ikke opp i dag.", "The Sun does not rise today.")
          : `${tr("Dagen er", "The day is")} <b>${hm(len)}</b> ${tr("lang", "long")} (${diff === 0 ? tr("like lang i morgen", "the same tomorrow") : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} min ${tr("i morgen", "tomorrow")}`}).${st.rise && st.set ? ` ${tr("Sola står opp", "Sunrise")} ${hhmm(st.rise)}, ${tr("går ned", "sunset")} ${hhmm(st.set)}.` : ""}`;
    panel.innerHTML = `<div class="kicker">${tr("Lys og årstider", "Light and seasons")}</div><h2>${tr("Dag, natt og skumring", "Day, night and twilight")}</h2>
      <div class="live"><div><span>${tr("Sola står rett over", "Sun overhead")}</span><b>${latText(sunPt[1])}, ${lonText(sunPt[0])}</b></div>
        <div><span>${tr("Månen står rett over", "Moon overhead")}</span><b>${latText(moonPt[1])}, ${lonText(moonPt[0])}</b></div>
        </div>
      <p>${tr("Sola står rett over", "The Sun is straight above")} ${overWhat(sunPt)}, ${tr("Månen over", "the Moon above")} ${overWhat(moonPt)}. ${tr("Månefase", "Moon phase")}: ${phaseName(ph)}, ${Math.round(ph.lit * 100)} % ${tr("opplyst", "lit")}.</p>
      <div class="kicker" style="margin-top:12px">${tr("Ringene på kloden", "The rings on the globe")}</div>
      <ul class="lrings">${RINGS.map(([, c, name, what]) => `<li><i class="lkey" style="background:${c}"></i><b>${tr(...name)}</b> <span class="muted">${tr(...what)}</span></li>`).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Midnattssol og mørketid", "Midnight sun and polar night")}</div>
      ${polar}
      <div class="kicker" style="margin-top:12px">${tr("Der du er", "Where you are")} · ${esc(o.name)}</div>
      <p>${here}</p>
      <div class="kicker" style="margin-top:12px">${tr("Neste", "Next")}: ${tr(...SEASON_NAMES[next.k])}</div>
      <p>${new Date(next.t).toLocaleString(LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}, ${tr("om", "in")} ${nf.format(days)} ${days === 1 ? tr("dag", "day") : tr("dager", "days")}. ${tr("Sola står da rett over", "The Sun is then straight above")} ${[tr("ekvator", "the equator"), tr("Krepsens vendekrets (23,4° N)", "the Tropic of Cancer (23.4° N)"), tr("ekvator", "the equator"), tr("Steinbukkens vendekrets (23,4° S)", "the Tropic of Capricorn (23.4° S)")][next.k]}.</p>
      <p class="note" id="light-note">${tr("Alt her er regnet ut i nettleseren fra klokka: sola med en formel som er riktig til en brøkdel av en grad, Månen til omtrent en halv grad. Spol tiden (×1000) for å se skumringen gli over kloden.", "Everything here is worked out in the browser from the clock: the Sun to a fraction of a degree, the Moon to about half a degree. Speed up time (×1000) to watch the twilight sweep across the globe.")}</p>`;
    panel.appendChild(epicBox);
    epicLoad();
  }

  window.setInterval(
    () => state.mode === "light" && state.selected < 0 && !document.hidden && lightPanel(),
    2000,
  );
  /* The whole Earth from DSCOVR (NASA EPIC), under the light panel. The box is kept between the
     panel's redraws so the picture does not load again every two seconds. */
  const epicBox = document.createElement("div");
  epicBox.className = "epic";
  const ep: { list: EpicPicture[] | null; i: number; loading: boolean } = {
    list: null,
    i: -1,
    loading: false,
  };
  function epicLoad() {
    if (ep.loading || ep.list) return;
    ep.loading = true;
    epicBox.innerHTML = `<p class="muted small">${tr("Henter bildet av hele jorda …", "Fetching the picture of the whole Earth …")}</p>`;
    epicDay()
      .then(
        (list) => {
          ep.list = list;
          // The picture that looks down nearest where you are.
          const d = (e: EpicPicture) => Math.abs(((e.lon - state.observer.lon + 540) % 360) - 180);
          ep.i = list.reduce((b, e, k) => (d(e) < d(list[b]) ? k : b), 0);
          epicShow();
        },
        () =>
          (epicBox.innerHTML = `<p class="muted small">${tr("Fikk ikke hentet bildet fra NASA EPIC nå.", "Could not fetch the picture from NASA EPIC just now.")}</p>`),
      )
      .finally(() => (ep.loading = false));
  }
  function epicShow() {
    const list = ep.list ?? [],
      e = list[ep.i];
    if (!e) return;
    const when = new Date(e.t).toLocaleString(LOCALE, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    epicBox.innerHTML = `<div class="kicker" style="margin-top:12px">${tr("Hele jorda fra DSCOVR", "The whole Earth from DSCOVR")}</div>
      <a href="${esc(e.url)}" target="_blank" rel="noopener"><img src="${esc(e.url)}" alt="${tr("Jorda fra DSCOVR", "The Earth from DSCOVR")}"></a>
      <div class="row epic-nav"><button type="button" class="btn small" data-epic="-1" ${ep.i ? "" : "disabled"} aria-label="${tr("Forrige", "Previous")}">◀</button><span>${when} · ${ep.i + 1}/${list.length}</span><button type="button" class="btn small" data-epic="1" ${ep.i < list.length - 1 ? "" : "disabled"} aria-label="${tr("Neste", "Next")}">▶</button></div>
      <p class="note">${tr(`NASAs EPIC-kamera på DSCOVR, ${e.km ? `${nf.format(Math.round(e.km / 1e4) * 1e4)} km` : "1,5 millioner km"} unna mot sola, ser alltid hele dagsiden. Bildet ser ned på ${latText(e.lat)}, ${lonText(e.lon)}. Bla gjennom dagen for å se jorda snurre; de nyeste bildene kommer noen dager etter.`, `NASA's EPIC camera on DSCOVR, ${e.km ? `${nf.format(Math.round(e.km / 1e4) * 1e4)} km` : "1.5 million km"} away towards the Sun, always sees the whole day side. This one looks down on ${latText(e.lat)}, ${lonText(e.lon)}. Step through the day to watch the Earth turn; the newest pictures arrive a few days later.`)}</p>`;
  }
  epicBox.addEventListener("click", (e) => {
    const b = closest(e, "[data-epic]");
    if (!b || !ep.list) return;
    ep.i = Math.max(0, Math.min(ep.list.length - 1, ep.i + Number(b.dataset.epic)));
    epicShow();
  });

  function setShow(id: string) {
    quakeSt.show = id;
    if (quakeSt.sel >= 0 && !showsQuakes()) {
      quakeSt.sel = -1;
      quakes.select(-1);
    }
    if (
      quakeSt.ev >= 0 &&
      (id === "quakes" || (EV_KINDS[id] && events.list[quakeSt.ev].kind !== EV_KINDS[id]))
    ) {
      quakeSt.ev = -1;
      events.select(-1);
    }
    hashSet("show", id === "all" ? null : id);
    nowFilter();
    nowPanel();
    // Turn the globe towards the events of that kind (the middle of them).
    const K = EV_KINDS[id],
      mine = K ? events.list.filter((e) => e.kind === K) : [];
    if (mine.length) {
      const c = new THREE.Vector3();
      for (const e of mine) c.add(lonLat(e.lon, e.lat));
      if (c.length() > 0.2 * mine.length)
        scene.flyTo(scene.earth.localToWorld(c.normalize()), mine.length === 1 ? 2.2 : 3.4, 1600);
    }
  }
  function showEvent(k: number) {
    const e = events.list[k];
    if (!e) return;
    quakeSt.ev = k;
    quakeSt.sel = -1;
    quakes.select(-1);
    events.select(k);
    nowPanel();
    $("#quake")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    scene.flyTo(scene.earth.localToWorld(lonLat(e.lon, e.lat)), 2.2, 1800);
  }
  function showQuake(k: number, fly = true) {
    const q = quakes.list[k];
    if (!q) return;
    quakeSt.sel = k;
    quakeSt.ev = -1;
    events.select(-1);
    quakes.select(k);
    nowPanel();
    if (fly) scene.flyTo(scene.earth.localToWorld(lonLat(q.lon, q.lat)), 2.2, 1800);
  }
  panel.addEventListener("click", (e) => {
    const b = closest(e, "[data-quake]");
    if (b && state.mode === "now") showQuake(Number(b.dataset.quake));
    const ev = closest(e, "[data-event]");
    if (ev && state.mode === "now") showEvent(Number(ev.dataset.event));
    const t = closest(e, "[data-show]");
    if (t && state.mode === "now") setShow(t.dataset.show ?? "all");
  });

  // ---------- in the sky tonight ----------
  const night: {
    sky: Sky | null;
    passes: VisiblePass[] | null;
    key: string;
    when: number;
    tonight: Tonight | null;
    cand: ReturnType<typeof candidates> | null;
  } = { sky: null, passes: null, key: "", when: 0, tonight: null, cand: null };
  async function tonightLoad(force = false) {
    if (state.mode !== "norway" || !ready) return;
    const o = state.observer,
      t = simNow(),
      key = `${o.lat},${o.lon}`;
    if (!force && key === night.key && Math.abs(t - night.when) < 10 * 60e3) return;
    night.key = key;
    night.when = t;
    try {
      night.tonight ??= new Tonight(
        await fetch("data/solar-system/planets.json").then((r) => r.json() as Promise<Planet[]>),
      );
      night.sky = night.tonight.sky(t, o.lat, o.lon);
    } catch {
      night.sky = null;
    }
    const c = (night.cand ??= candidates(D, active));
    pending.visible = (m) => {
      night.passes = m.list as VisiblePass[];
      if (state.mode === "norway" && state.selected < 0) norwayPanel();
    };
    worker.postMessage({ type: "visible", ids: c.ids, t, lat: o.lat, lon: o.lon, hours: 24 });
  }
  window.setInterval(() => tonightLoad(), 60e3);
  function tonightSection() {
    const o = state.observer,
      s = night.sky;
    const where =
      o.name === tr("deg", "you")
        ? tr("der du er", "where you are")
        : tr(`i ${esc(o.name)}`, `in ${esc(o.name)}`);
    const head = `<div class="kicker">${tr(`På himmelen i kveld, ${where}`, `In the sky tonight, ${where}`)}</div>`;
    if (!s) return `${head}<p class="muted">${tr("Regner ut …", "Working it out …")}</p>`;
    if (!s.night)
      return `${head}<p class="muted">${tr("Det blir ikke mørkt det neste døgnet (midnattssol eller lyse netter).", "It does not get dark in the next day (midnight sun or light nights).")}</p>`;
    const night0 = s.night;
    const today = new Date(simNow()).toDateString();
    const at = (ms: number) =>
      new Date(ms).toDateString() === today
        ? clockTime(ms)
        : `${new Date(ms).toLocaleDateString(LOCALE, { weekday: "short" })} ${clockTime(ms)}`;
    // "now–08:23" when it is up already, "until 22:30" when it is about to go.
    const span = (a: number, b: number) =>
      a - simNow() < 11 * 60e3
        ? b - a < 11 * 60e3
          ? `${tr("til", "until")} ${at(b + 10 * 60e3)}`
          : `${tr("nå", "now")}–${at(b)}`
        : `${at(a)}–${at(b)}`;
    const way = (a: number, b: number) =>
      compass(a) === compass(b)
        ? `${tr("i", "in the")} ${compass(a)}`
        : `${tr("fra", "from")} ${compass(a)} ${tr("mot", "to")} ${compass(b)}`;
    const rows = [];
    for (const p of s.planets)
      rows.push(
        `<li><div class="li"><span>${esc(planetName(p.name))}</span><small>${span(p.from, p.to)} · ${tr("høyest", "highest")} ${Math.round(p.alt)}° ${tr("i", "in the")} ${compass(p.az)}</small></div></li>`,
      );
    if (s.moon)
      rows.push(
        `<li><div class="li"><span>${tr("Månen", "The Moon")}</span><small>${tr(`${Math.round((s.moon.lit ?? 0) * 100)} % opplyst`, `${Math.round((s.moon.lit ?? 0) * 100)}% lit`)} · ${span(s.moon.from, s.moon.to)}</small></div></li>`,
      );
    const passes = (night.passes || [])
      .filter((p) => p.from < night0[1] + 3600e3 && p.max >= 20 && p.to - p.from >= 60e3)
      .slice(0, 10);
    const sat = passes.map((p) => {
      const tr0 = night.cand?.trains.get(p.i);
      const name = tr0
        ? tr(`Starlink-tog (${tr0.n} satellitter)`, `Starlink train (${tr0.n} satellites)`)
        : nice(p.i);
      return `<li><button type="button" data-pick="${p.i}"><span>${esc(name)}</span><small>${at(p.from)}–${clockTime(p.to)} · ${way(p.fromAz, p.toAz)}, ${tr("høyest", "highest")} ${Math.round(p.max)}°</small></button></li>`;
    });
    const darkNow = s.night[0] - simNow() < 11 * 60e3;
    return `${head}<h3>${darkNow ? tr(`Mørkt nå, til ${at(s.night[1])}`, `Dark now, until ${at(s.night[1])}`) : tr(`Mørkt fra ${at(s.night[0])} til ${at(s.night[1])}`, `Dark from ${at(s.night[0])} to ${at(s.night[1])}`)}</h3>
      <ul class="list">${rows.join("")}</ul>
      <div class="muted small" style="margin-top:10px">${tr("Satellitter du kan se med øynene", "Satellites you can see with your eyes")}</div>
      <ul class="list stack">${night.passes == null ? `<li><div class="li"><span class="muted">${tr("Regner ut …", "Working it out …")}</span></div></li>` : sat.join("") || `<li><div class="li"><span class="muted">${tr("Ingen synlige passeringer i natt.", "No visible passes tonight.")}</span></div></li>`}</ul>
      <p class="note">${tr("Planetene og månen er med når de er mer enn 10° over horisonten mens det er mørkt (sola mer enn 6° under). En satellitt er synlig når den er over 10°, i sollys, og himmelen din er mørk: den lyser fordi sola treffer den høyt der oppe. Romstasjonene, Hubble, de største satellittene og ferske Starlink-tog er med. Lysstyrken er ikke regnet ut.", "The planets and the Moon are listed when they are more than 10° above the horizon while it is dark (the Sun more than 6° below). A satellite is visible when it is above 10°, in sunlight, and your sky is dark: it shines because the Sun reaches it high up there. The space stations, Hubble, the largest satellites and fresh Starlink trains are included. The brightness is not worked out.")}</p>`;
  }

  let overheadList: [number, number][] = [];
  function norwayPanel() {
    panel.hidden = false;
    const nor = active
      .filter((i) => D.owner[i] === "NOR")
      .sort((a, b) => D.name[a].localeCompare(D.name[b]));
    const over = overheadList.slice(0, 10);
    tonightLoad();
    panel.innerHTML = `${tonightSection()}<div class="kicker" style="margin-top:18px">${tr("Norge i rommet", "Norway in space")}</div><h2>${tr(`${nf.format(nor.length)} aktive satellitter eid fra Norge`, `${nf.format(nor.length)} active satellites owned from Norway`)}</h2>
      <ul class="list">${nor.map((i) => `<li><button type="button" data-pick="${i}"><span>${esc(nice(i))}</span><small>${esc(TYPE_NAMES[D.type[i]] || "")} · ${nf.format(D.height[i])} km</small></button></li>`).join("")}</ul>
      <div class="kicker" style="margin-top:18px">${tr(`Over ${esc(state.observer.name)} nå`, `Over ${esc(state.observer.name)} now`)}</div>
      <h3>${overheadList.length ? tr(`${nf.format(overheadList.length)} aktive objekter er mer enn 10° over horisonten`, `${nf.format(overheadList.length)} active objects are more than 10° above the horizon`) : tr("Regner ut …", "Working it out …")}</h3>
      <ul class="list">${over.map(([i, el]) => `<li><button type="button" data-pick="${i}"><span>${esc(nice(i))}</span><small>${el}° ${tr("over horisonten", "above the horizon")}</small></button></li>`).join("")}</ul>
      <div class="row"><button type="button" class="btn" data-act="locate">${tr("Bruk min posisjon", "Use my location")}</button></div>
      <p class="note">${tr("Posisjonen brukes bare i nettleseren din og sendes ingen steder.", "Your location is used only in your browser and is sent nowhere.")}</p>
      ${trafficSection()}`;
  }
  function trafficSection() {
    const head = `<div class="kicker" style="margin-top:18px">${tr("Tog og ferjer i Norge nå", "Trains and ferries in Norway now")}</div>`;
    if (!traffic.when)
      return `${head}<h3>${traffic.error ? tr("Fikk ikke kontakt med Entur", "Could not reach Entur") : tr("Henter …", "Fetching …")}</h3>`;
    const late = traffic.list
      .filter((x) => x.kind === "rail" && (x.delay ?? 0) > 60)
      .sort((a, b) => (b.delay ?? 0) - (a.delay ?? 0))
      .slice(0, 6);
    const secs = Math.round((Date.now() - traffic.when) / 1000);
    return `${head}<h3>${tr(`${nf.format(traffic.count("rail"))} tog og ${nf.format(traffic.count("ferry"))} ferjer`, `${nf.format(traffic.count("rail"))} trains and ${nf.format(traffic.count("ferry"))} ferries`)}</h3>
      ${late.length ? `<div class="muted small">${tr("Mest forsinket", "Most delayed")}</div><ul class="list">${late.map((x) => `<li><button type="button" data-veh="${esc(x.id)}"><span>${esc(vehicleName(x))}</span><small>${esc(delayText(x.delay))}</small></button></li>`).join("")}</ul>` : `<p class="muted">${tr("Ingen tog er mer enn ett minutt forsinket.", "No train is more than a minute late.")}</p>`}
      <p class="note">${tr(`Fra Entur (NLOD), hentet for ${secs} s siden og på nytt hvert 20. sekund. Prikkene glir mellom posisjonene og ligger rundt et halvt minutt etter. Tog og ferjer vises bare i sanntid, ikke når du spoler.`, `From Entur (NLOD), fetched ${secs} s ago and again every 20 seconds. The dots glide between positions and are about half a minute behind. Trains and ferries show only in real time, not when you run the clock.`)}${traffic.error ? ` ${tr("Siste henting feilet.", "The last fetch failed.")}` : ""}</p>`;
  }
  let overheadTimer = 0;
  function overheadLoop() {
    window.clearTimeout(overheadTimer);
    if (state.mode !== "norway" || !ready) return;
    pending.overhead = (m) => {
      overheadList = m.list as [number, number][];
      if (state.mode === "norway" && state.selected < 0) norwayPanel();
      overheadTimer = window.setTimeout(overheadLoop, 4000);
    };
    worker.postMessage({
      type: "overhead",
      t: simNow(),
      lat: state.observer.lat,
      lon: state.observer.lon,
      only: active,
    });
  }
  // ---------- the weather ----------
  const weather = new Weather(scene, { still: STILL });
  // The sea (hav.js): one of its layers instead of the weather's temperature or rain.
  const ocean = new Ocean(scene);
  function setOcean(k: SeaLayer) {
    ocean.setLayer(ocean.layer === k ? "none" : k);
    if (ocean.layer !== "none") weather.setLayer("none");
    legend();
    if (state.mode === "weather" && state.selected < 0) weatherPanel();
  }
  const traffic = new Traffic(scene);
  const space = new SpaceWeather(scene);
  let kpChart: echarts.ECharts | null = null;
  space.onUpdate(() => {
    if (state.mode !== "weather") return;
    legend();
    weatherRefresh(true);
  });
  traffic.onUpdate(() => {
    if (state.mode !== "norway") return;
    legend();
    if (state.selected < 0) norwayPanel();
  });
  let wcharts: WeatherCharts | null = null,
    wxError: string | null = null,
    wxDrawn: { t: number; lat: number | null; lon: number | null; real: number } = {
      t: 0,
      lat: null,
      lon: null,
      real: 0,
    };
  const wxWhen = (ms: number) =>
    new Date(ms).toLocaleString(LOCALE, {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  const fmtLon = (v: number) => `${Math.abs(v)}° ${v >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
  async function enterWeather() {
    ocean.load().then(
      () => state.mode === "weather" && state.selected < 0 && weatherPanel(),
      () => {},
    );
    try {
      await weather.load();
    } catch (err) {
      wxError = (err as Error).message;
    }
    if (state.mode !== "weather") return;
    weather.setVisible(true);
    legend();
    if (!wcharts && weather.meta) {
      wcharts = new WeatherCharts($("#analysis"));
      const wc = wcharts,
        kp = echarts.init($("#c-kp"), null, { renderer: "canvas" });
      kpChart = kp;
      window.addEventListener("resize", () => kp.resize());
      window.setTimeout(() => {
        wc.resize();
        kp.resize();
      }, 50);
    }
    weatherRefresh(true);
  }
  function weatherLegend() {
    const scale = (stops: readonly (readonly [number, string])[], unit: string) =>
      `<div class="wx-scale"><i style="background:linear-gradient(90deg,${stops.map((st) => st[1]).join(",")})"></i><span>${nf.format(stops[0][0])}${unit}</span><span>${nf.format(stops[stops.length - 1][0])}${unit}</span></div>`;
    return `<button type="button" class="lg" data-wlayer="temperature" aria-pressed="${weather.layer === "temperature"}"><i style="background:#f97316"></i>${tr("Temperatur", "Temperature")}</button>
      <button type="button" class="lg" data-wlayer="rain" aria-pressed="${weather.layer === "rain"}"><i style="background:#3b82f6"></i>${tr("Regn", "Rain")}</button>
      <button type="button" class="lg" data-wind aria-pressed="${weather.wind}"><i style="background:#bfeaff"></i>${tr("Vind", "Wind")}</button>
      <button type="button" class="lg" data-aurora aria-pressed="${space.show}"><i style="background:#34d399"></i>${tr("Nordlys", "Aurora")}${space.ovation ? `<span>Kp ${space.kpNow().last?.kp.toFixed(1) ?? "–"}</span>` : ""}</button>
      ${weather.layer === "temperature" ? scale(TEMP_STOPS, " °C") : weather.layer === "rain" ? scale(RAIN_STOPS, tr(" mm/t", " mm/h")) : ""}
      ${ocean.layer === "temperature" ? scale(SEA_STOPS, " °C") : ocean.layer === "anomaly" ? scale(ANOMALY_STOPS, " °C") : ocean.layer === "ice" ? scale(ICE_STOPS, " %") : ""}`;
  }
  function weatherPanel() {
    panel.hidden = false;
    const head = `<div class="kicker">${tr("Været på jorda · GFS-modellen", "The weather on Earth · the GFS model")}</div>`;
    if (!weather.meta) {
      panel.innerHTML = `${head}<h2>${wxError ? tr("Fikk ikke lastet været", "Could not load the weather") : tr("Laster været …", "Loading the weather …")}</h2>`;
      return;
    }
    const t = simNow(),
      [t0, t1] = weather.range,
      o = state.observer;
    const x = weather.sample(o.lon, o.lat, t),
      e = weather.extremes(t);
    const where =
      o.name === tr("deg", "you")
        ? tr("Der du er", "Where you are")
        : `${tr("I", "In")} ${esc(o.name)}`;
    const place = (p: { lat: number; lon: number }) =>
      `${fmtLat(Math.round(p.lat))}, ${fmtLon(Math.round(p.lon))}`;
    const ext: ["hot" | "cold" | "wind" | "rain", string, string][] = [
      ["hot", tr("Varmest", "Warmest"), fmtT(e.hot.value)],
      ["cold", tr("Kaldest", "Coldest"), fmtT(e.cold.value)],
      ["wind", tr("Mest vind", "Windiest"), fmtWind(e.wind.value)],
      ["rain", tr("Mest regn", "Wettest"), fmtRain(e.rain.value)],
    ];
    const outside = t < t0 - 5400e3 || t > t1 + 5400e3;
    const age = (Date.now() - Date.parse(weather.meta.fetched)) / 864e5;
    panel.innerHTML = `${head}<h2>${esc(wxWhen(Math.max(t0, Math.min(t1, t))))}</h2>
      <div class="kicker" style="margin-top:12px">${where}</div>
      <div class="live"><div><span>${tr("Temperatur", "Temperature")}</span><b>${fmtT(x.T)}</b></div><div><span>${tr("Vind", "Wind")}</span><b>${fmtWind(Math.hypot(x.u, x.v))} ${fromDir(x.u, x.v)}</b></div><div><span>${tr("Regn", "Rain")}</span><b>${fmtRain(x.rain)}</b></div></div>
      <div class="row"><button type="button" class="btn" data-act="locate">${tr("Bruk min posisjon", "Use my location")}</button><button type="button" class="btn" data-wx="here">${tr("Fly hit", "Fly here")}</button></div>
      ${spaceSection()}
      ${oceanSection()}
      <div class="kicker" style="margin-top:16px">${tr("Ytterpunktene på jorda nå", "The extremes on Earth now")}</div>
      <ul class="list">${ext.map(([k, name, v]) => `<li><button type="button" data-wx="${k}"><span>${name} · <b>${v}</b></span><small>${place(e[k])}</small></button></li>`).join("")}</ul>
      ${outside ? `<p class="note warn">${tr("Tiden du ser, er utenfor varselet. Været vises slik det er ved nærmeste ende.", "The time shown is outside the forecast. The weather is shown as at the nearest end.")}</p>` : ""}
      ${age >= 2 ? `<p class="note warn">${tr(`Værdataene er ${Math.floor(age)} dager gamle.`, `The weather data is ${Math.floor(age)} days old.`)}</p>` : ""}
      <p class="note">${tr(`Varselet går fra ${esc(wxWhen(t0))} til ${esc(wxWhen(t1))}, i steg på tre timer. Tidsknappene øverst spoler været også: med ×1000 går døgnet på halvannet minutt.`, `The forecast runs from ${esc(wxWhen(t0))} to ${esc(wxWhen(t1))}, in steps of three hours. The time buttons at the top run the weather too: at ×1000 the day passes in a minute and a half.`)}</p>
      <p class="note">${tr(`Strømmene er vinden 10 meter over bakken. De går ${nf.format(SPEEDUP)} ganger fortere enn lufta, så mønsteret synes, men retningen og forskjellene i fart er modellens. Rutenettet er 1,5 grader, rundt 170 km, så byger og vind i fjordene kommer ikke med. Satellittene er dempet.`, `The streams are the wind 10 metres above the ground. They move ${nf.format(SPEEDUP)} times faster than the air, so the pattern shows, but the direction and the differences in speed are the model's. The grid is 1.5 degrees, about 170 km, so showers and wind in the fjords are not in it. The satellites are dimmed.`)}</p>`;
  }
  function oceanSection() {
    const m = ocean.meta;
    if (!m) return "";
    const day = new Date(`${m.day}T12:00:00Z`).toLocaleDateString(LOCALE, {
      day: "numeric",
      month: "long",
    });
    const sign = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf1.format(Math.abs(v))}`;
    const btn = (k: SeaLayer, no: string, en: string) =>
      `<button type="button" class="btn small" data-olayer="${k}" aria-pressed="${ocean.layer === k}">${tr(no, en)}</button>`;
    return `<div class="kicker" style="margin-top:16px">${tr("Havet", "The sea")} · ${esc(day)}</div>
      <div class="live"><div><span>${tr("Havflaten i snitt", "Sea surface, average")}</span><b>${nf1.format(m.meanC)} °C</b></div>
        <div><span>${tr("Mot normalen", "Against normal")}</span><b>${sign(m.anomalyC)} °C</b></div>
        <div><span>${tr("Varmest", "Warmest")}</span><b>${nf1.format(m.warmest.c)} °C</b></div></div>
      <p>${tr("Havisen dekker", "The sea ice covers")} <b>${nf1.format(m.iceNorthMkm2)}</b> ${tr("millioner km² i nord og", "million km² in the north and")} <b>${nf1.format(m.iceSouthMkm2)}</b> ${tr("i sør.", "in the south.")}</p>
      <div class="row">${btn("temperature", "Havtemperatur", "Sea temperature")}${btn("anomaly", "Mot normalen", "Against normal")}${btn("ice", "Sjøis", "Sea ice")}</div>
      <p class="note">${tr("Fra NOAA Coral Reef Watch, satellittmålinger hver dag, 5 km. «Mot normalen» er avviket fra snittet for årstiden 1985–2012; rødt er hav som er varmere enn vanlig. Havisen er arealet med minst 15 % is, regnet på et rutenett på en halv grad, så tallet blir litt lavere enn NSIDC sitt.", "From NOAA Coral Reef Watch, satellite measurements every day, 5 km. «Against normal» is the difference from the average for the time of year 1985–2012; red is sea warmer than usual. The sea ice is the area with at least 15 % ice, counted on a half-degree grid, so the figure comes out a little lower than NSIDC's.")}</p>`;
  }
  function spaceSection() {
    const head = `<div class="kicker" style="margin-top:16px">${tr("Romvær og nordlys nå", "Space weather and aurora now")}</div>`;
    if (!space.when)
      return `${head}<p class="muted">${tr("Henter fra NOAA …", "Fetching from NOAA …")}</p>`;
    if (!space.ovation && !space.kp.length)
      return `${head}<p class="muted">${tr("Fikk ikke kontakt med NOAA.", "Could not reach NOAA.")}</p>`;
    const o = state.observer,
      { last: kpLast, max } = space.kpNow();
    const over = space.at(o.lon, o.lat),
      north = space.nearPole(o.lon, o.lat);
    const sun = sunHeight(scene, o.lon, o.lat),
      dark = sun < -6;
    const chance =
      north == null
        ? "–"
        : north >= 30
          ? tr("god", "good")
          : north >= 10
            ? tr("mulig", "possible")
            : tr("liten", "low");
    const scale = (k: string) => {
      const v = space.scales?.[k];
      return typeof v === "object" ? v.Scale : null;
    };
    const g = scale("G"),
      s = scale("S"),
      r = scale("R");
    return `${head}
      <div class="live"><div><span>Kp</span><b style="color:${kpLast ? kpColor(kpLast.kp) : "inherit"}">${kpLast ? `${kpLast.kp.toFixed(1)} ${kpText(kpLast.kp)}` : "–"}</b></div>
        <div><span>${tr("Solvind", "Solar wind")}</span><b>${space.wind ? `${nf.format(Number(space.wind.proton_speed))} km/s` : "–"}</b></div>
        <div><span>Bz</span><b>${space.mag ? `${Number(space.mag.bz_gsm) > 0 ? "+" : ""}${space.mag.bz_gsm} nT` : "–"}</b></div>
        <div class="wide"><span>${tr("Nordlys", "Aurora")} · ${o.name === tr("deg", "you") ? tr("der du er", "where you are") : esc(o.name)}</span><b>${tr(`Sjanse ${chance}`, `Chance ${chance}`)} · ${over ?? "–"} % ${tr("rett over", "overhead")}, ${north ?? "–"} % ${tr("mot polen", "towards the pole")} · ${dark ? tr("mørkt nå", "dark now") : tr("for lyst nå", "too light now")}</b></div></div>
      <p class="note">${tr(`Høyeste Kp varslet neste døgn: ${max != null ? max.toFixed(1) : "–"}. NOAAs skalaer nå: geomagnetisk storm G${g ?? 0}, strålingsstorm S${s ?? 0}, radioforstyrrelser R${r ?? 0}. Nordlyset er NOAAs OVATION-modell for den neste timen: prosent sjanse for nordlys rett over. Nordlys høyt over et sted rundt 1 000 km mot polen kan ses lavt på himmelen derfra. Kp 5 eller mer er en geomagnetisk storm.`, `Highest Kp forecast for the next day: ${max != null ? max.toFixed(1) : "–"}. NOAA's scales now: geomagnetic storm G${g ?? 0}, radiation storm S${s ?? 0}, radio blackout R${r ?? 0}. The aurora is NOAA's OVATION model for the next hour: per cent chance of aurora overhead. Aurora high over a place some 1,000 km towards the pole can be seen low in the sky from there. Kp 5 or more is a geomagnetic storm.`)}</p>`;
  }
  // The panel and the charts follow the clock: redrawn when the time on the page has moved
  // a quarter of an hour, or the place has changed.
  function weatherRefresh(force = false) {
    if (state.mode !== "weather" || !weather.meta) return;
    const t = simNow(),
      o = state.observer;
    if (
      !force &&
      Math.abs(t - wxDrawn.t) < 900e3 &&
      Date.now() - wxDrawn.real < 60e3 &&
      o.lat === wxDrawn.lat &&
      o.lon === wxDrawn.lon
    )
      return;
    wxDrawn = { t, lat: o.lat, lon: o.lon, real: Date.now() };
    if (state.selected < 0) weatherPanel();
    wcharts?.draw(weather, { name: o.name, lat: o.lat, lon: o.lon }, t);
    if (kpChart && space.kp.length) space.drawKp(kpChart);
  }
  window.setInterval(() => weatherRefresh(), 1000);
  function weatherFly(kind: "here" | "hot" | "cold" | "wind" | "rain") {
    if (!weather.meta) return;
    const p = kind === "here" ? state.observer : weather.extremes(simNow())[kind];
    if (!p) return;
    scene.flyTo(scene.earth.localToWorld(lonLat(p.lon, p.lat)), 2.2);
  }

  const actions = {
    locate() {
      navigator.geolocation?.getCurrentPosition((p) => {
        state.observer = {
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          name: tr("deg", "you"),
        };
        scene.setMarker(state.observer.lon, state.observer.lat);
        overheadLoop();
        if (state.mode === "weather") weatherRefresh(true);
        if (state.mode === "norway") tonightLoad(true);
      });
    },
    follow() {
      toggleFollow();
    },
    release() {
      select(-1);
    },
    flyhere() {
      if (state.selected >= 0) scene.flyTo(scene.point(state.selected), 0.9);
    },
    ride() {
      rideStart("ahead");
    },
  };

  // ---------- riding along ----------
  /* «Sitt på»: the camera rides on the locked object, looking ahead along the way it goes or
     straight down, with a bar that says where it is. Esc or «Gå av» gets off. */
  const rideEl = $("#ride");
  const riding = () => scene.rideIndex >= 0;
  function rideStart(look: "ahead" | "down") {
    const i = state.selected;
    if (i < 0) return;
    if (state.following) {
      state.following = false;
      scene.follow(-1);
      $$('[data-act="follow"]').forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
    scene.fly = null;
    scene.ride(i, look);
    loadPlaces().then(rideHud, () => {});
    document.body.classList.add("riding");
    rideEl.hidden = false;
    rideHud();
  }
  function rideStop() {
    if (!riding()) return;
    scene.ride(-1);
    document.body.classList.remove("riding");
    rideEl.hidden = true;
    if (state.selected >= 0) {
      const p = scene.point(state.selected);
      if (isFinite(p.x)) scene.flyTo(p.clone().normalize().multiplyScalar(2.6), 2.6, 900);
    }
  }
  function rideHud() {
    if (!riding()) return;
    const i = scene.rideIndex,
      info = liveInfo;
    let over = "–";
    if (info) {
      const c = countryAt(info.lon, info.lat);
      over = c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("havet", "the sea");
    }
    const look = scene.rideLook;
    rideEl.innerHTML = `<div class="kicker">${tr("Du sitter på", "You are riding")}</div>
      <b class="ride-name">${esc(nice(i))}</b>
      <div class="ride-live"><div><span>${tr("Høyde", "Height")}</span><b>${info ? `${nf.format(Math.round(info.height))} km` : "–"}</b></div>
        <div><span>${tr("Fart", "Speed")}</span><b>${info ? `${nf.format(Math.round(info.speed * 3600))} ${tr("km/t", "km/h")}` : "–"}</b></div>
        <div><span>${tr("Over", "Over")}</span><b>${over}</b></div></div>
      <div class="row"><button type="button" class="btn" data-look="ahead" aria-pressed="${look === "ahead"}">${tr("Fremover", "Ahead")}</button><button type="button" class="btn" data-look="down" aria-pressed="${look === "down"}">${tr("Rett ned", "Straight down")}</button><button type="button" class="btn ghost" data-look="off">${tr("Gå av", "Get off")} <kbd>Esc</kbd></button></div>`;
  }
  rideEl.addEventListener("click", (e) => {
    const b = closest(e, "[data-look]");
    if (!b) return;
    if (b.dataset.look === "off") rideStop();
    else rideStart(b.dataset.look === "down" ? "down" : "ahead");
  });

  // ---------- what is where: the country under the pointer and the place card ----------
  const PLACE_MODES = new Set<Mode>([
    "active",
    "debris",
    "norway",
    "weather",
    "now",
    "light",
    "constellations",
  ]);
  const outline = new CountryOutline(scene);
  const track = new GroundTrack(scene);
  const cities = new CityLabels(scene, $("#cities"));
  const placeEl = $("#place"),
    pinEl = $("#place-pin");
  const place: { at: E.LonLat | null; c: Country | null } = { at: null, c: null };
  // Hovering over the Earth (nothing else under the pointer): the country lights up, with its name.
  function placeHover(x: number, y: number) {
    if (!PLACE_MODES.has(state.mode) || !layers.countries) return false;
    const ll = lonLatAt(scene, x, y);
    if (!ll) {
      outline.show(place.c);
      return false;
    }
    loadPlaces().catch(() => {});
    const c = countryAt(ll[0], ll[1]);
    outline.mat.resolution.set(scene.width, scene.height);
    outline.show(c || place.c);
    if (!c) return false;
    tip.hidden = false;
    tip.style.transform = `translate(${(hoverXY?.x ?? 0) + 14}px, ${(hoverXY?.y ?? 0) + 12}px)`;
    tip.innerHTML = `<b>${flag(c.iso)} ${esc(countryName(c))}</b><span>${tr("Klikk for mer om stedet", "Click for more about the place")}</span>`;
    return true;
  }
  const deg = (v: number, pos: string, neg: string) =>
    `${nf1.format(Math.abs(v))}° ${v >= 0 ? pos : neg}`;
  async function openPlace(lon: number, lat: number) {
    place.at = [lon, lat];
    placeEl.hidden = false;
    placeEl.innerHTML = `<p class="muted">${tr("Slår opp stedet …", "Looking up the place …")}</p>`;
    try {
      await loadPlaces();
    } catch {
      placeEl.innerHTML = `<p class="muted">${tr("Fikk ikke hentet land og byer.", "Could not fetch the countries and cities.")}</p>`;
      return;
    }
    if (place.at?.[0] !== lon || place.at?.[1] !== lat) return;
    const c = countryAt(lon, lat),
      city = nearestCity(lon, lat),
      tz = zoneFor(city, c);
    place.c = c;
    outline.show(c);
    const t = Date.now();
    const localClock = (ms: number) =>
      new Date(ms).toLocaleTimeString(LOCALE, {
        hour: "2-digit",
        minute: "2-digit",
        ...(tz ? { timeZone: tz } : { timeZone: "UTC" }),
      });
    // Without a time zone: solar time, the UTC offset the longitude gives (15° an hour).
    const solar = tz ? 0 : Math.round(lon / 15) * 3600e3;
    const day = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: tz || "UTC" });
    const sun = sunTimes(lon, lat, t);
    const sunLine =
      sun.rise == null && sun.set == null
        ? sun.now > 0
          ? tr(
              "Midnattssol: sola går ikke ned de neste to døgnene",
              "Midnight sun: the Sun does not set in the next two days",
            )
          : tr(
              "Mørketid: sola står ikke opp de neste to døgnene",
              "Polar night: the Sun does not rise in the next two days",
            )
        : [
            [sun.rise, tr("opp", "rises")],
            [sun.set, tr("ned", "sets")],
          ]
            .filter((row): row is [number, string] => row[0] != null)
            .sort((a, b) => a[0] - b[0])
            .map(
              ([ms, what]) =>
                `${what} ${localClock(ms + solar)}${day(ms + solar) !== day(t + solar) ? ` ${tr("i morgen", "tomorrow")}` : ""}`,
            )
            .join(" · ");
    const nearCity =
      city && city.km < 3000
        ? `${tr("Nærmeste by", "Nearest city")}: <b>${esc(city.name)}</b>${city.capital ? ` <span class="muted">(${tr("hovedstad", "capital")})</span>` : ""}, ${nf.format(Math.round(city.km))} km${city.big && city.big.km < 1500 ? ` · ${tr("nærmeste storby", "nearest big city")} ${esc(city.big.name)}, ${nf.format(Math.round(city.big.km))} km` : ""}`
        : "";
    let wx = "";
    try {
      await weather.load();
      const w = weather.sample(
        lon,
        lat,
        Math.max(weather.range[0], Math.min(weather.range[1], simNow())),
      );
      wx = `${fmtT(w.T)} · ${tr("vind", "wind")} ${fmtWind(Math.hypot(w.u, w.v))}${w.rain >= 0.1 ? ` · ${fmtRain(w.rain)}` : ""}`;
    } catch {
      /* no weather: leave it out */
    }
    let sea = null;
    try {
      await ocean.load();
      sea = ocean.at(lon, lat);
    } catch {
      /* no sea data: leave it out */
    }
    if (place.at?.[0] !== lon || place.at?.[1] !== lat) return;
    const seaLine = sea
      ? `${nf1.format(sea.c)} °C${sea.anomaly != null ? ` (${sea.anomaly > 0 ? "+" : sea.anomaly < 0 ? "−" : ""}${nf1.format(Math.abs(sea.anomaly))} ${tr("mot normalen", "against normal")})` : ""}${sea.ice >= 15 ? ` · ${nf.format(sea.ice)} % ${tr("is", "ice")}` : ""}`
      : "";
    placeEl.innerHTML = `<button type="button" class="close" data-place="close" aria-label="${tr("Lukk", "Close")}">×</button>
      <div class="kicker">${tr("Stedet", "The place")} · ${deg(lat, "N", "S")}, ${deg(lon, tr("Ø", "E"), tr("V", "W"))}</div>
      <h3>${c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("Havet", "The sea")}</h3>
      ${nearCity ? `<p>${nearCity}</p>` : ""}
      <dl class="facts">
        <dt>${tr("Klokka der", "Local time")}</dt><dd>${localClock(t + solar)}${tz ? ` <span class="muted">${esc(tz.replace(/_/g, " "))}</span>` : ` <span class="muted">${tr("omtrent, etter sola", "roughly, by the Sun")}</span>`}</dd>
        <dt>${tr("Sola nå", "The Sun now")}</dt><dd>${sun.now > -0.833 ? tr(`oppe, ${nf.format(Math.round(sun.now))}° over horisonten`, `up, ${nf.format(Math.round(sun.now))}° above the horizon`) : tr(`nede, ${nf.format(Math.round(-sun.now))}° under horisonten`, `down, ${nf.format(Math.round(-sun.now))}° below the horizon`)}</dd>
        <dt>${tr("Sola neste døgn", "The Sun next")}</dt><dd>${sunLine}</dd>
        ${wx ? `<dt>${tr("Været nå", "Weather now")}</dt><dd>${wx} <span class="muted">GFS</span></dd>` : ""}
        ${seaLine ? `<dt>${tr("Havet", "The sea")}</dt><dd>${seaLine} <span class="muted">NOAA</span></dd>` : ""}
      </dl>
      <div class="row"><button type="button" class="btn" data-place="observer">${tr("Bruk som min posisjon", "Use as my location")}</button><button type="button" class="btn ghost" data-place="fly">${tr("Fly hit", "Fly here")}</button></div>
      ${c?.name ? `<div id="place-photos" class="photos"></div>` : ""}`;
    if (c?.name) placePhotos(c.name, lon, lat);
  }
  // Astronauts' photos of the country, under the place card (see bilder.js).
  async function placePhotos(name: string, lon: number, lat: number) {
    const box = $("#place-photos");
    box.innerHTML = `<p class="muted small">${tr("Ser etter bilder fra astronautene …", "Looking for photos from astronauts …")}</p>`;
    const list = await crewPhotos(name);
    if (place.at?.[0] !== lon || place.at?.[1] !== lat || !box.isConnected) return;
    if (!list.length) return box.remove();
    box.innerHTML = `<div class="kicker">${tr("Sett fra rommet", "Seen from space")}</div>
      <div class="thumbs">${list.map((p) => `<a href="${esc(p.page)}" target="_blank" rel="noopener" title="${esc(p.title)}"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy"><span>${esc(p.year)}</span></a>`).join("")}</div>
      <p class="note">${photosNote()}</p>`;
  }
  function closePlace() {
    place.at = place.c = null;
    placeEl.hidden = pinEl.hidden = true;
    outline.show(null);
  }
  placeEl.addEventListener("click", (e) => {
    const b = closest(e, "[data-place]");
    if (!b || !place.at) return;
    const [lon, lat] = place.at;
    if (b.dataset.place === "close") return closePlace();
    if (b.dataset.place === "fly")
      return scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.9, 1800);
    if (b.dataset.place === "observer") {
      const city = nearestCity(lon, lat);
      state.observer = {
        lat,
        lon,
        name:
          city && city.km < 60
            ? city.name
            : `${deg(lat, "N", "S")}, ${deg(lon, tr("Ø", "E"), tr("V", "W"))}`,
      };
      scene.setMarker(lon, lat);
      overheadLoop();
      if (state.mode === "weather") weatherRefresh(true);
      if (state.mode === "norway") tonightLoad(true);
      b.textContent = tr("Er nå din posisjon", "Now your location");
      (b as HTMLButtonElement).disabled = true;
    }
  });
  // The pin on the place, placed each frame; hidden behind the Earth.
  const pinV = new THREE.Vector3(),
    pinC = new THREE.Vector3();
  function drawPin() {
    if (!place.at || placeEl.hidden) return;
    pinV.copy(lonLat(place.at[0], place.at[1], 1.006));
    scene.earth.localToWorld(pinV);
    pinC.copy(scene.camera.position).sub(pinV);
    const front = pinC.dot(pinV) > 0;
    pinV.project(scene.camera);
    pinEl.hidden = !front;
    if (front)
      pinEl.style.transform = `translate(${((pinV.x + 1) / 2) * scene.width}px, ${((1 - pinV.y) / 2) * scene.height}px)`;
  }

  const nice = (i: number) => {
    const w = D.wiki[i] >= 0 ? meta.wiki[D.wiki[i]] : null;
    return (EN ? w?.nameEn : w?.nameNo || w?.nameEn) || D.name[i];
  };

  // ---------- locking a target ----------
  let liveInfo: NowInfo | null = null,
    passList: Pass[] | null = null;
  function select(i: number, fly = false) {
    state.selected = i;
    hashSet("select", i >= 0 ? D.norad[i] : null);
    scene.setSelected(i);
    if (state.following && i < 0) toggleFollow(false);
    if (riding() && scene.rideIndex !== i) rideStop();
    liveInfo = null;
    passList = null;
    $("#reticle").hidden = i < 0;
    if (i < 0) {
      scene.setOrbit(null);
      track.hide();
      side();
      return;
    }
    track.hide();
    requestOrbit();
    requestGround();
    requestNow();
    pending.passes = (m) => {
      if (m.i === state.selected) {
        passList = m.list as Pass[];
        dossierLive();
      }
    };
    worker.postMessage({
      type: "passes",
      i,
      t: simNow(),
      lat: state.observer.lat,
      lon: state.observer.lon,
    });
    dossier(i);
    if (fly && !state.following) {
      const p = scene.point(i);
      if (isFinite(p.x)) scene.flyTo(p, Math.max(1.3, p.length() * 0.45));
    }
  }
  function requestOrbit() {
    const i = state.selected;
    if (i < 0) return;
    pending.orbit = (m) => {
      if (m.i === state.selected) scene.setOrbit(m.pts ?? null);
    };
    worker.postMessage({ type: "orbit", i, t: simNow() });
  }
  // The ground track: where it passes over, a quarter turn back and three turns ahead.
  function requestGround() {
    const i = state.selected;
    if (i < 0) return;
    pending.ground = (m) => {
      if (m.i === state.selected) track.setTrack(m.pts ?? null, m.now ?? 0);
    };
    worker.postMessage({ type: "ground", i, t: simNow() });
  }
  function requestNow() {
    const i = state.selected;
    if (i < 0) return;
    pending.now = (m) => {
      if (m.i === state.selected) {
        liveInfo = m.info ?? null;
        dossierLive();
        rideHud();
      }
    };
    worker.postMessage({ type: "now", i, t: simNow() });
  }
  window.setInterval(requestNow, 500);
  window.setInterval(() => (clock.warp > 1 ? (requestOrbit(), requestGround()) : null), 1500);
  window.setInterval(() => (requestOrbit(), requestGround()), 20000);

  function toggleFollow(on = !state.following) {
    if (on && riding()) rideStop();
    state.following = on && state.selected >= 0;
    scene.follow(state.following ? state.selected : -1);
    if (!state.following) scene.flyTo(new THREE.Vector3(), 4.3, 1200);
    $$('[data-act="follow"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(state.following)),
    );
  }

  const wikiCache = new Map();
  async function wiki(lang: string, title: string) {
    const key = `${lang}:${title}`;
    if (!wikiCache.has(key)) {
      wikiCache.set(
        key,
        fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${title}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      );
    }
    return wikiCache.get(key);
  }

  function dossier(i: number) {
    panel.hidden = false;
    const w = D.wiki[i] >= 0 ? meta.wiki[D.wiki[i]] : null;
    const owner = owners[D.owner[i]] || D.owner[i] || tr("Ukjent", "Unknown");
    const site = meta.sites[D.site[i]] || D.site[i];
    const years = D.launch[i] ? (Date.now() - Date.parse(D.launch[i])) / (365.25 * 864e5) : null;
    const evKey = D.event[i] as EventKey | "";
    const ev = evKey ? EVENT_WORDS[evKey] : null;
    const rows = (
      [
        ["Type", TYPE_NAMES[D.type[i]] || D.type[i]],
        [
          tr("Eier", "Owner"),
          `${owner}${D.owner[i] ? ` <span class="code">${esc(D.owner[i])}</span>` : ""}`,
          true,
        ],
        w?.operator ? [tr("Operatør", "Operator"), w.operator] : null,
        D.family[i] ? [tr("Familie", "Family"), familyName(D.family[i])] : null,
        [
          tr("Skutt opp", "Launched"),
          D.launch[i]
            ? `${longDate(D.launch[i])}${site ? `<br><span class="muted">${esc(site)}</span>` : ""}`
            : tr("Ukjent", "Unknown"),
          true,
        ],
        years != null
          ? [tr("I bane i", "In orbit for"), `${nf.format(Math.floor(years))} ${tr("år", "years")}`]
          : null,
        [tr("Bane", "Orbit"), ORBIT_NAMES[D.class[i]]],
        [tr("Høyde", "Height"), `${nf.format(D.perigee[i])}–${nf.format(D.apogee[i])} km`],
        [tr("Helning", "Inclination"), `${nf1.format(D.inclination[i])}°`],
        [tr("Omløpstid", "Period"), period(D.period[i])],
        D.rcs[i] != null
          ? [tr("Radartverrsnitt", "Radar cross-section"), `${nf1.format(D.rcs[i])} m²`]
          : null,
        [
          tr("Banedata fra", "Orbital data from"),
          new Date(D.epoch[i] * 1000).toLocaleString(LOCALE, {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC",
          }) + " UTC",
        ],
      ] as ([string, string, boolean?] | null)[]
    ).filter((r): r is [string, string, boolean?] => r != null);
    panel.innerHTML = `<div class="kicker">${tr("Mål låst", "Target locked")} · <span class="mono">NORAD ${D.norad[i]}</span>${D.cospar[i] ? ` · <span class="mono">${esc(D.cospar[i])}</span>` : ""}</div>
      <h2>${esc(nice(i))}</h2>
      ${nice(i) !== D.name[i] ? `<div class="muted mono small">${esc(D.name[i])}</div>` : ""}
      <div class="live" id="live"><div><span>${tr("Høyde nå", "Height now")}</span><b>–</b></div><div><span>${tr("Fart", "Speed")}</span><b>–</b></div><div><span>${tr("Over", "Over")}</span><b>–</b></div></div>
      <div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}">${tr("Følg", "Follow")} <kbd>F</kbd></button><button type="button" class="btn" data-act="flyhere">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn" data-act="ride">${tr("Sitt på", "Ride along")}</button><button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Let go")} <kbd>Esc</kbd></button></div>
      <dl class="facts">${rows.map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>
      <div class="kicker" style="margin-top:14px">${tr("Neste passeringer over", "Next passes over")} ${esc(state.observer.name)}</div>
      <div id="passes" class="passes muted">${tr("Regner ut …", "Working it out …")}</div>
      ${ev ? `<div class="kicker" style="margin-top:14px">${tr("Hendelsen", "The event")}</div><p class="ev-text">${esc(ev.text)}</p>` : ""}
      <div id="wiki" class="wiki"></div>`;
    story(i, w, evKey);
  }

  async function story(i: number, w: WikiRow | null, ev: EventKey | "") {
    const box = $("#wiki");
    const tries: [string, string, string][] = [];
    if (w?.wikiNo && WIKI === "no") tries.push(["no", w.wikiNo, ""]);
    if (w?.wikiEn) tries.push(["en", w.wikiEn, tr("fra engelsk Wikipedia", "")]);
    if (D.family[i] && FAMILY_WIKI[D.family[i]])
      tries.push([
        "en",
        FAMILY_WIKI[D.family[i]],
        tr(`om ${D.family[i]}-familien, fra engelsk Wikipedia`, `about the ${D.family[i]} family`),
      ]);
    if (ev)
      tries.push([
        "en",
        EVENT_WIKI[ev],
        tr("om hendelsen, fra engelsk Wikipedia", "about the event"),
      ]);
    for (const [lang, title, note] of tries) {
      // One at a time on purpose: the first that has a story wins.
      // oxlint-disable-next-line no-await-in-loop
      const s = await wiki(lang, title);
      if (state.selected !== i) return;
      if (s && s.extract) {
        const img = s.thumbnail?.source;
        box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
          <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
          <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the whole article ↗")}</a>
          <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
        return;
      }
    }
    box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${tr("Ingen Wikipedia-artikkel om dette objektet. Det gjelder de fleste: katalogen har tusenvis av satellitter, rakettrinn og biter uten egen artikkel.", "No Wikipedia article about this object. That goes for most: the catalogue has thousands of satellites, rocket bodies and pieces without an article of their own.")}</p>`;
  }

  function dossierLive() {
    const live = $("#live");
    // The ground it can see: out to its horizon, the angle acos(R / (R + h)) from the Earth's centre.
    if (liveInfo)
      track.setSeen(
        liveInfo.lon,
        liveInfo.lat,
        Math.acos(6371 / (6371 + Math.max(0, liveInfo.height))) / (Math.PI / 180),
      );
    if (live && liveInfo) {
      const ns = liveInfo.lat >= 0 ? "N" : "S",
        ew = liveInfo.lon >= 0 ? tr("Ø", "E") : tr("V", "W");
      live.innerHTML = `<div><span>${tr("Høyde nå", "Height now")}</span><b>${nf.format(Math.round(liveInfo.height))} km</b></div>
        <div><span>${tr("Fart", "Speed")}</span><b>${nf1.format(liveInfo.speed)} km/s</b></div>
        <div><span>Over</span><b>${nf1.format(Math.abs(liveInfo.lat))}° ${ns} ${nf1.format(Math.abs(liveInfo.lon))}° ${ew}</b></div>`;
    }
    const box = $("#passes");
    if (box && passList) {
      box.innerHTML = passList.length
        ? `<ul>${passList.map((p) => `<li><b>${dayTime(p.rise ?? 0)}</b>–${clockTime(p.set ?? 0)} · ${tr("høyest", "highest")} ${Math.round(p.max)}°</li>`).join("")}</ul><div class="note">${tr("Over 10° over horisonten, beregnet fra banedataene. Klokkeslett i din tidssone, og de følger simulert tid.", "More than 10° above the horizon, worked out from the orbital data. Times are in your time zone and follow the simulated time.")}</div>`
        : tr(
            "Ingen passering over 10° de neste to døgnene.",
            "No pass above 10° in the next two days.",
          );
    }
  }

  // ---------- pointer: hover and click ----------
  const canvas = $("#gl"),
    tip = $("#tip");
  let down: { x: number; y: number } | null = null,
    hoverXY: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
    outline.show(place.c);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    if (state.mode === "now") {
      const ev = events.pick(e.clientX - r.left, e.clientY - r.top);
      if (ev >= 0) return showEvent(ev);
      const k = quakes.pick(e.clientX - r.left, e.clientY - r.top);
      if (k >= 0) return showQuake(k);
      const ll = lonLatAt(scene, e.clientX - r.left, e.clientY - r.top);
      if (ll) openPlace(ll[0], ll[1]);
      return;
    }
    // Hidden satellites (in «Lys», or turned off under «Lag») cannot be clicked.
    const i = scene.points.visible ? scene.pick(e.clientX - r.left, e.clientY - r.top, 12) : -1;
    if (i >= 0) return select(i, false);
    if (state.selected >= 0 && !state.following) select(-1);
    const ll =
      PLACE_MODES.has(state.mode) &&
      state.selected < 0 &&
      lonLatAt(scene, e.clientX - r.left, e.clientY - r.top);
    if (ll) openPlace(ll[0], ll[1]);
  });
  function hover() {
    if (!hoverXY || !last) return;
    const r = canvas.getBoundingClientRect();
    const veh =
      state.mode === "norway" ? traffic.pick(hoverXY.x - r.left, hoverXY.y - r.top) : null;
    if (veh) {
      canvas.style.cursor = "default";
      tip.hidden = false;
      tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
      const what = veh.kind === "rail" ? tr("Tog", "Train") : tr("Ferje", "Ferry");
      tip.innerHTML = `<b>${esc(vehicleName(veh))}</b><span>${what}${veh.to ? ` ${tr("mot", "to")} ${esc(veh.to)}` : ""}${veh.delay != null ? ` · ${esc(delayText(veh.delay))}` : ""}${veh.op ? ` · ${esc(veh.op)}` : ""}</span>`;
      return;
    }
    if (state.mode === "now") {
      const ev = events.pick(hoverXY.x - r.left, hoverXY.y - r.top);
      if (ev >= 0) {
        const e = events.list[ev];
        canvas.style.cursor = "pointer";
        tip.hidden = false;
        tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
        tip.innerHTML = `<b>${esc(e.title)}</b><span>${evKind(e)} · ${ago(e.t)}${evMag(e) ? ` · ${evMag(e)}` : ""}</span>`;
        return;
      }
      const k = quakes.pick(hoverXY.x - r.left, hoverXY.y - r.top);
      canvas.style.cursor = k >= 0 ? "pointer" : "grab";
      tip.hidden = k < 0;
      if (k < 0 && placeHover(hoverXY.x - r.left, hoverXY.y - r.top))
        canvas.style.cursor = "pointer";
      if (k >= 0) {
        const q = quakes.list[k];
        tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
        tip.innerHTML = `<b>${mag(q.m)} · ${esc(q.place)}</b><span>${ago(q.t)} · ${tr("dybde", "depth")} ${nf.format(Math.round(q.depth))} km</span>`;
      }
      return;
    }
    const i = scene.points.visible ? scene.pick(hoverXY.x - r.left, hoverXY.y - r.top, 10) : -1;
    canvas.style.cursor = i >= 0 ? "pointer" : "grab";
    if (i < 0) {
      tip.hidden = true;
      if (placeHover(hoverXY.x - r.left, hoverXY.y - r.top)) canvas.style.cursor = "pointer";
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    tip.innerHTML = `<b>${esc(nice(i))}</b><span>${esc(TYPE_NAMES[D.type[i]] || "")} · ${esc(owners[D.owner[i]] || D.owner[i])} · ${nf.format(D.height[i])} km</span>`;
  }

  // ---------- search ----------
  const search = $("#search"),
    input = $("#search input") as HTMLInputElement,
    results = $("#search ul");
  const labels = Array.from({ length: n }, (_, i) =>
    `${D.name[i]} ${nice(i)} ${D.family[i]}`.toLowerCase(),
  );
  let hits: number[] = [],
    cursor = 0;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  function closeSearch() {
    search.hidden = true;
  }
  function find(q: string) {
    q = q.trim().toLowerCase();
    hits = [];
    if (q) {
      const num = /^\d+$/.test(q) ? Number(q) : null;
      for (let i = 0; i < n && hits.length < 400; i++) {
        if ((num && D.norad[i] === num) || labels[i].includes(q)) hits.push(i);
      }
      const score = (i: number) =>
        (D.norad[i] === num
          ? -2
          : nice(i).toLowerCase().startsWith(q) || D.name[i].toLowerCase().startsWith(q)
            ? -1
            : 0) + (D.wiki[i] >= 0 ? -0.5 : 0);
      hits.sort((a, b) => score(a) - score(b));
      hits = hits.slice(0, 10);
    } else {
      hits = ["ISS (ZARYA)", "HST", "CSS (TIANHE)", "NOAA 19"]
        .map((s) => D.name.indexOf(s))
        .filter((i) => i >= 0);
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits
          .map(
            (i, k) =>
              `<li><button type="button" data-i="${i}" aria-selected="${k === cursor}"><span>${esc(nice(i))}</span><small>${esc(TYPE_NAMES[D.type[i]] || "")} · ${esc(owners[D.owner[i]] || D.owner[i])} · NORAD ${D.norad[i]}</small></button></li>`,
          )
          .join("")
      : `<li class="muted empty">${tr("Ingen treff.", "No matches.")}</li>`;
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) =>
        b.setAttribute("aria-selected", String(k === cursor)),
      );
    } else if (e.key === "Enter" && hits[cursor] != null) {
      goTo(hits[cursor]);
    }
  });
  results.addEventListener("click", (e) => {
    const b = closest(e, "button[data-i]");
    if (b) goTo(Number(b.dataset.i));
  });
  search.addEventListener("click", (e) => e.target === search && closeSearch());
  function goTo(i: number) {
    closeSearch();
    if (!inMode(i)) setMode(D.event[i] ? "debris" : "active");
    select(i, true);
  }

  // ---------- next launch ----------
  let launches = launchSnap;
  async function liveLaunches(): Promise<Launch[] | null> {
    try {
      const cached = JSON.parse(localStorage.getItem("orbit-launches") || "null");
      if (cached && Date.now() - cached.t < 3600e3) return cached.data;
      const r = await fetch("https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=12");
      if (!r.ok) return null;
      const rows: LaunchRow[] = (await r.json()).results;
      const data: Launch[] = rows.map((x) => ({
        name: x.name ?? null,
        time: x.net ?? null,
        status: x.status?.abbrev ?? null,
        rocket: x.rocket?.configuration?.full_name ?? null,
        provider: x.launch_service_provider?.name ?? null,
        pad: x.pad?.name ?? null,
        area: x.pad?.location?.name ?? null,
        lat: Number(x.pad?.latitude),
        lon: Number(x.pad?.longitude),
        mission: x.mission?.name ?? null,
        orbit: x.mission?.orbit?.name ?? null,
        about: (x.mission?.description || "").slice(0, 400),
        image: x.image ?? null,
        url: x.url ?? null,
      }));
      localStorage.setItem("orbit-launches", JSON.stringify({ t: Date.now(), data }));
      return data;
    } catch {
      return null;
    }
  }
  const nextLaunch = () =>
    launches
      .filter((l) => Date.parse(l.time ?? "") > Date.now() - 600e3)
      .sort((a, b) => Date.parse(a.time ?? "") - Date.parse(b.time ?? ""))[0];
  function countdown() {
    const l = nextLaunch();
    const box = $("#launch");
    if (!l) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    let s = Math.round((Date.parse(l.time ?? "") - Date.now()) / 1000);
    const sign = s < 0 ? "+" : "–";
    s = Math.abs(s);
    const d = Math.floor(s / 86400),
      h = Math.floor((s % 86400) / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    const pad = (x: number) => String(x).padStart(2, "0");
    $("#t-minus").textContent = `T${sign} ${d ? `${d}d ` : ""}${pad(h)}:${pad(m)}:${pad(ss)}`;
    $("#launch-what").textContent = `${l.rocket || ""} · ${l.mission || l.name} · ${l.area || ""}`;
  }
  $("#launch").addEventListener("click", () => {
    const l = nextLaunch();
    if (!l) return;
    select(-1);
    panel.hidden = false;
    const when = new Date(l.time ?? "").toLocaleString(LOCALE, {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
    panel.innerHTML = `<div class="kicker">${tr("Neste oppskyting", "Next launch")}</div><h2>${esc(l.mission || l.name)}</h2>
      ${l.image ? `<img class="hero" src="${esc(l.image)}" alt="" loading="lazy">` : ""}
      <dl class="facts"><dt>${tr("Når", "When")}</dt><dd>${esc(when)}</dd><dt>${tr("Rakett", "Rocket")}</dt><dd>${esc(l.rocket || "–")}</dd><dt>${tr("Hvem", "Who")}</dt><dd>${esc(l.provider || "–")}</dd>
      <dt>${tr("Fra", "From")}</dt><dd>${esc(l.pad || "")}<br><span class="muted">${esc(l.area || "")}</span></dd>${l.orbit ? `<dt>${tr("Til", "To")}</dt><dd>${esc(l.orbit)}</dd>` : ""}<dt>Status</dt><dd>${esc(l.status || "–")}</dd></dl>
      ${l.about ? `<p>${esc(l.about)}</p>` : ""}
      <div class="note">${tr("Fra Launch Library 2 (The Space Devs). Tidspunktet kan flytte seg.", "From Launch Library 2 (The Space Devs). The time may change.")}</div>`;
    const { lat, lon } = l;
    if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
      scene.setMarker(lon, lat, 0xfb7185);
      scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.8);
    }
  });
  liveLaunches().then((d) => {
    if (d && d.length) launches = d;
    countdown();
  });
  window.setInterval(countdown, 1000);
  countdown();

  // ---------- time controls and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = closest(e, "button");
    if (!b) return;
    if (b.dataset.now != null) backToNow();
    else setWarp(Number(b.dataset.w));
  });
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (search.hidden) openSearch();
      else closeSearch();
      return;
    }
    if (closest(e, "input, textarea")) {
      if (e.key === "Escape") closeSearch();
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clock.warp === 0 ? clock.before || 1 : 0);
    } else if (["1", "2", "3", "4"].includes(e.key)) {
      setWarp(WARPS[Number(e.key)]);
    } else if (e.key.toLowerCase() === "f" && state.selected >= 0) {
      toggleFollow();
    } else if (e.key.toLowerCase() === "n") {
      backToNow();
    } else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
      else if (riding()) rideStop();
      else select(-1);
    }
  });
  $("#open-search").addEventListener("click", openSearch);
  $("#open-about").addEventListener("click", () => ($("#about").hidden = false));
  $("#about").addEventListener(
    "click",
    (e) =>
      ((e.target as HTMLInputElement).id === "about" || closest(e, "[data-close]")) &&
      ($("#about").hidden = true),
  );
  // «Kart»: the globe without clouds, evenly lit. The choice is remembered.
  const mapBtn = $("#toggle-map");
  const setMap = (on: boolean) => {
    scene.setMapMode(on);
    mapBtn.setAttribute("aria-pressed", String(on));
    try {
      localStorage.setItem("orbit-map", on ? "1" : "0");
    } catch {}
  };
  try {
    if ((localStorage.getItem("orbit-map") ?? localStorage.getItem("orbit-kart")) === "1")
      setMap(true);
  } catch {}
  mapBtn.addEventListener("click", () => {
    setMap(!scene.mapMode);
    layersMenu();
  });
  /* «Lag»: one menu for what is drawn: the satellites, the lines, the clouds, the lights at night,
     the air, the stars, the countries under the pointer, and the map look. Remembered. */
  const LAYERS = [
    ["sat", "Satellitter", "Satellites"],
    ["borders", "Landegrenser", "Borders"],
    ["coast", "Kystlinjer", "Coastlines"],
    ["countries", "Landnavn under musa", "Country under the pointer"],
    ["clouds", "Gårsdagens skyer", "Yesterday's clouds"],
    ["lights", "Bylys om natten", "City lights at night"],
    ["atmosphere", "Atmosfæren", "The atmosphere"],
    ["stars", "Stjernene", "The stars"],
    ["cities", "Bynavn når du er nær", "City names up close"],
  ];
  // The names the layers had before (kept in visitors' browsers as "orbit-lag").
  const OLD_LAYERS: Record<string, string> = {
    grenser: "borders",
    kyst: "coast",
    land: "countries",
    skyer: "clouds",
    lys: "lights",
    atmosfaere: "atmosphere",
    stjerner: "stars",
    byer: "cities",
  };
  const layers: Record<string, boolean> = Object.fromEntries(LAYERS.map(([k]) => [k, true]));
  try {
    const old = JSON.parse(localStorage.getItem("orbit-lag") || "{}");
    for (const [k, on] of Object.entries(old)) layers[OLD_LAYERS[k] || k] = Boolean(on);
    Object.assign(layers, JSON.parse(localStorage.getItem("orbit-layers") || "{}"));
  } catch {}
  const layersEl = $("#layers"),
    layersBtn = $("#toggle-layers");
  function setLayer(k: string, on: boolean) {
    layers[k] = on;
    if (k === "sat")
      scene.points.visible = on && !["eclipses", "now", "history", "light"].includes(state.mode);
    else if (k === "countries") outline.show(on ? place.c : null);
    else if (k === "cities") {
      cities.on = on;
      if (!on) cities.hide();
    } else scene.setLayer(k as EarthLayer, on);
    try {
      localStorage.setItem("orbit-layers", JSON.stringify(layers));
    } catch {}
  }
  for (const [k] of LAYERS) if (!layers[k]) setLayer(k, false);
  function layersMenu() {
    layersEl.innerHTML = `<div class="kicker">${tr("Lag", "Layers")}</div>${LAYERS.map(([k, no, en]) => `<label class="switch"><input type="checkbox" data-layer="${k}"${layers[k] ? " checked" : ""}><span>${tr(no, en)}</span></label>`).join("")}
      <label class="switch"><input type="checkbox" data-layer="map"${scene.mapMode ? " checked" : ""}><span>${tr("Kart: uten skyer, jevnt lys", "Map: no clouds, even light")}</span></label>
      <button type="button" class="btn ghost small" data-layer-reset>${tr("Vis alt", "Show all")}</button>
      <div class="kicker" style="margin-top:12px">${tr("Utsikt", "View")}</div>
      <div class="views">${VIEWS.map(([k, no, en]) => `<button type="button" class="btn small" data-view="${k}">${tr(no, en)}</button>`).join("")}</div>`;
  }
  /* Where to look from: the whole globe, over Norway, over the North Pole, from the Sun (the
     day side, full) or from the Moon (the side the Moon sees now). */
  const VIEWS = [
    ["hele", "Hele kloden", "Whole globe"],
    ["norway", "Over Norge", "Over Norway"],
    ["nordpol", "Over Nordpolen", "Over the North Pole"],
    ["sola", "Fra sola", "From the Sun"],
    ["maanen", "Fra Månen", "From the Moon"],
  ];
  function view(k: string) {
    if (riding()) rideStop();
    if (state.following) {
      state.following = false;
      scene.follow(-1);
      $$('[data-act="follow"]').forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
    const t = simNow();
    if (k === "norway") scene.flyTo(scene.earth.localToWorld(lonLat(13, 64)), 1.3, 1600);
    else if (k === "nordpol") scene.flyTo(new THREE.Vector3(0, 1, 0), 2.2, 1600);
    else if (k === "sola") scene.flyTo(sunDirection(t), 3.3, 1600);
    else if (k === "maanen") scene.flyTo(moonDirection(t), 3.3, 1600);
    else scene.flyTo(new THREE.Vector3(), 4.3, 1600);
  }
  layersBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    layersEl.hidden = !layersEl.hidden;
    layersBtn.setAttribute("aria-expanded", String(!layersEl.hidden));
    if (layersEl.hidden) return;
    layersMenu();
    const r = layersBtn.getBoundingClientRect();
    Object.assign(layersEl.style, {
      top: `${r.bottom + 8}px`,
      right: `${Math.max(8, window.innerWidth - r.right)}px`,
    });
  });
  layersEl.addEventListener("change", (e) => {
    const k = (e.target as HTMLInputElement).dataset.layer;
    if (k === "map") setMap((e.target as HTMLInputElement).checked);
    else if (k) setLayer(k, (e.target as HTMLInputElement).checked);
  });
  layersEl.addEventListener("click", (e) => {
    const v = closest(e, "[data-view]");
    if (v) return view(v.dataset.view ?? "");
    if (!closest(e, "[data-layer-reset]")) return;
    for (const [k] of LAYERS) setLayer(k, true);
    setMap(false);
    layersMenu();
  });
  document.addEventListener("click", (e) => {
    if (!layersEl.hidden && !layersEl.contains(e.target as Node) && e.target !== layersBtn) {
      layersEl.hidden = true;
      layersBtn.setAttribute("aria-expanded", "false");
    }
  });
  $("#toggle-analysis").addEventListener("click", () => {
    const open = document.body.classList.toggle("no-analysis");
    $("#toggle-analysis").setAttribute("aria-pressed", String(!open));
    window.setTimeout(() => {
      charts?.resize();
      wcharts?.resize();
      kpChart?.resize();
    }, 50);
  });

  // ---------- about ----------
  fetch("data/earth/yesterday.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (j)
        $("#earth-date").textContent =
          ` · ${tr("Jorda fra", "The Earth from")} ${new Date(`${j.date}T12:00:00Z`).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })} (${j.satellite})`;
    })
    .catch(() => {});
  const fetched = new Date(meta.fetched);
  $("#data-date").textContent = fetched.toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  // The data is refreshed twice a day. If it is days old, the refresh has stopped, and the
  // positions drift: say so instead of showing them as if they were exact.
  const ageDays = (Date.now() - fetched.getTime()) / 86400000;
  if (ageDays >= 3) {
    const old = $("#data-old");
    old.hidden = false;
    old.textContent = tr(
      `Banedataene er ${Math.floor(ageDays)} dager gamle, så posisjonene kan være merkbart feil.`,
      `The orbital data is ${Math.floor(ageDays)} days old, so the positions may be noticeably off.`,
    );
  }
  $("#about-date").textContent = fetched.toLocaleString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  $("#about-count").textContent = nf.format(meta.count);
  $("#about-active").textContent = nf.format(meta.active);

  // ---------- charts ----------
  charts = new Charts($("#analysis"), D, (key, value) => {
    if (key === "owner") setFilter("owner", value);
    else {
      (state as unknown as Record<FilterKey, FilterValue>)[key] = value;
      applySoon();
    }
  });
  charts.drawHistory(history, meta.events);
  paint();
  apply();

  // ---------- the frame ----------
  const clockEl = $("#clock"),
    statusEl = $("#status"),
    reticle = $("#reticle");
  let hoverTick = 0,
    prevFrame = 0;
  function frame(now: number) {
    const t = simNow();
    weather.frame(t, prevFrame ? (now - prevFrame) / 1000 : 0, clock.warp !== 0);
    traffic.frame(Math.abs(t - Date.now()) < 60000);
    space.frame(Math.abs(t - Date.now()) < 3 * 3600e3);
    prevFrame = now;
    if (last) {
      const dt = (t - last.t) / 1000;
      const p = last.pos,
        v = last.vel,
        out = scene.pos;
      scene.vel = v;
      for (let k = 0; k < p.length; k++) out[k] = p[k] + v[k] * dt;
      scene.setTime(t, last.gmst + 7.2921159e-5 * dt);
    }
    historyFrame(now);
    crashFrame(now);
    const eclT = state.mode === "eclipses" ? ecl.frame(now) : null;
    quakes.frame(now);
    drawPin();
    if (!layers.sat) scene.points.visible = false;
    events.frame(now);
    twilight.frame(t);
    meetFrame();
    scene.frame(now);
    // The cities are fetched the first time you come close enough to see names.
    if (layers.cities && !placesReady() && scene.camera.position.length() < 3.2)
      loadPlaces().catch(() => {});
    cities.frame();
    if (state.selected >= 0) {
      const s = riding() ? null : scene.screen(state.selected);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (++hoverTick % 3 === 0) hover();
    const d = new Date(eclT ?? t);
    clockEl.textContent = d.toISOString().replace("T", " ").slice(0, 19) + " UTC";
    const live = clock.warp === 1 && Math.abs(t - Date.now()) < 3000;
    statusEl.textContent =
      clock.warp === 0
        ? "PAUSE"
        : live
          ? "LIVE"
          : `${tr("SIMULERT", "SIMULATED")} ×${nf.format(clock.warp)}`;
    statusEl.dataset.state = clock.warp === 0 ? "pause" : live ? "live" : "sim";
    if (eclT != null) {
      statusEl.textContent = tr("FORMØRKELSE", "ECLIPSE");
      statusEl.dataset.state = "sim";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setWarp(1);

  // Links: #mode=debris, #select=25544 (NORAD number). The address follows what is locked.
  const params = hashParams();
  const startMode = params.get("mode") as Mode | null;
  if (startMode && MODES.includes(startMode)) setMode(startMode);
  const want = D.norad.indexOf(Number(params.get("select")));
  if (want >= 0) {
    const go = () => (last ? goTo(want) : window.setTimeout(go, 100));
    go();
  }
  (window as unknown as { __orbit: unknown }).__orbit = {
    scene,
    state,
    D,
    select,
    setMode,
    setWarp,
    weather,
    traffic,
    space,
    crash,
    ecl,
    eo,
  };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

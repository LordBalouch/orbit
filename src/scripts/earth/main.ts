/* ORBIT, level 1: Earth. Loads the data, makes the scene, the worker and the clock, and wires
   the parts together: one for each mode in modes/, and the rest of the page in ui/. They share
   one App (see app.ts). */

import * as THREE from "three";
import { OrbitScene, lonLat } from "./scene.ts";
import { Charts } from "./charts.ts";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { loadPlaces, placesReady } from "./places.ts";
import { tr, EN } from "../shared/language.ts";
import { $, $$, closest, STILL, esc, nf } from "./format.ts";
import { MODES, legacyHash, hashSet, hashParams, type Mode } from "./links.ts";
import type { Catalogue, EarthMeta, History, Launch, Objects } from "./data.ts";
import type { FilterKey, FilterValue } from "./charts.ts";
import { ownerNames, OSLO, WARPS, type Observer } from "./words.ts";
import {
  load,
  type App,
  type Clock,
  type Reply,
  type State,
  type TickReply,
  type Ticks,
} from "./app.ts";
import { createFilters } from "./ui/filters.ts";
import { createDossier } from "./ui/dossier.ts";
import { createRide } from "./ui/ride.ts";
import { createPlace } from "./ui/place.ts";
import { createPointer } from "./ui/pointer.ts";
import { createSearch } from "./ui/search.ts";
import { createLaunch } from "./ui/launch.ts";
import { createLayers } from "./ui/layers.ts";
import { showDates } from "./ui/about.ts";
import { createHistory } from "./modes/history.ts";
import { createCrash } from "./modes/crash.ts";
import { createDebris } from "./modes/debris.ts";
import { createConstellations } from "./modes/constellations.ts";
import { createEncounters } from "./modes/encounters.ts";
import { createEclipses } from "./modes/eclipses.ts";
import { createNow } from "./modes/now.ts";
import { createLight } from "./modes/light.ts";
import { createNorway } from "./modes/norway.ts";
import { createWeather } from "./modes/weather.ts";
import { createPlates } from "./modes/plates.ts";
import { createMagnetic } from "./modes/magnetic.ts";
import { createGeoid } from "./modes/geoid.ts";
import { createClimate } from "./modes/climate.ts";
import type { SeaLayer } from "./sea.ts";

/** Where the Earth's lines are: the coasts, Norway's and the borders. */
interface Outlines {
  coast: number[][];
  norway: number[][];
  borders: number[][];
}

async function main() {
  if (STILL) document.body.classList.add("still");
  legacyHash();
  const [meta, obj, history, launches, outlines] = await Promise.all([
    load<EarthMeta>("meta"),
    load<Objects>("objects"),
    load<History>("history"),
    load<Launch[]>("launches"),
    load<Outlines>("lines"),
  ]);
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

  const clock: Clock = { base: Date.now(), perf: performance.now(), warp: 1, before: 1 };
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

  const ticks: Ticks = { last: null, ready: false, first: false, hook: null };
  let inflight = false;
  function tickSoon() {
    if (!inflight && ticks.ready) {
      inflight = true;
      worker.postMessage({ type: "tick", t: simNow() });
    }
  }
  const pending: Record<string, (m: Reply) => void> = {};
  worker.addEventListener("message", (e: MessageEvent<Reply>) => {
    const m = e.data;
    if (m.type === "ready") {
      ticks.ready = true;
      tickSoon();
      app.norway.overheadLoop(); // a page opened straight into Norway mode asked before the worker was ready
    } else if (m.type === "tick") {
      ticks.last = m as TickReply;
      inflight = false;
      ticks.hook?.(ticks.last);
      if (!ticks.first) firstTick();
      window.setTimeout(tickSoon, clock.warp === 0 ? 250 : 30);
    } else pending[m.type]?.(m);
  });
  // The first positions: show the page and fly in, or to where the link points.
  function firstTick() {
    ticks.first = true;
    document.body.classList.add("loaded");
    // The weather panel says whether it is dark where you are: redraw once the Earth has turned.
    window.setTimeout(() => app.wx.refresh(true), 100);
    if (state.mode === "norway") {
      // A link straight to Norway: fly there once the Earth has turned to the right time.
      window.setTimeout(
        () => scene.flyTo(scene.earth.localToWorld(lonLat(14, 64)), 1.75, 2600),
        60,
      );
    } else if (state.mode === "eclipses") {
      // A link straight to an eclipse: fly there once the scene runs (or when it has loaded).
      const sel = app.ecl.eo.sel;
      if (sel) window.setTimeout(() => app.ecl.show(sel, true), 60);
    } else if (!STILL) scene.flyTo(new THREE.Vector3(), 4.3, 2600);
    else scene.camera.position.set(1.2, 1.6, 3.9);
    W.warpReady();
    T.setupTour(1, {
      home() {
        if (state.mode !== "active") setMode("active");
        app.select(-1);
        scene.flyTo(new THREE.Vector3(), 4.3, 2400);
        return tr(
          `Jorda akkurat nå, med ${nf.format(meta.active)} aktive satellitter i bane rundt den. Skyene er slik satellittene så dem i går.`,
          `The Earth right now, with ${nf.format(meta.active)} active satellites in orbit round it. The clouds are as the satellites saw them yesterday.`,
        );
      },
      iss() {
        const i = D.norad.indexOf(25544);
        if (i >= 0) app.select(i, true);
      },
      history() {
        setMode("history").then(() => {
          const tm = app.tm.tm;
          tm.year = tm.playYear = 1957;
          tm.playFrom = performance.now();
          tm.playing = true;
          app.tm.panel();
        });
      },
    });
  }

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
  const panel = $("#side");

  const app = {
    meta,
    D,
    n,
    active,
    owners: ownerNames(meta.owners),
    history,
    launches,
    scene,
    worker,
    pending,
    ticks,
    clock,
    state,
    panel,
    charts: null,
    simNow,
    setWarp,
    backToNow,
    setMode,
    side,
    nice(i: number) {
      const w = D.wiki[i] >= 0 ? meta.wiki[D.wiki[i]] : null;
      return (EN ? w?.nameEn : w?.nameNo || w?.nameEn) || D.name[i];
    },
    setObserver,
    select: (i: number, fly?: boolean) => app.dossier.select(i, fly),
  } as Partial<App> as App;
  // The parts. Some listen on the side panel, and the order they are made in is the order
  // they hear a click.
  app.filters = createFilters(app);
  app.fam = createConstellations(app);
  app.tm = createHistory(app);
  app.crash = createCrash(app);
  app.debris = createDebris(app);
  panel.addEventListener("click", panelClick);
  app.meet = createEncounters(app);
  app.ecl = createEclipses(app);
  app.now = createNow(app);
  app.light = createLight(app);
  app.norway = createNorway(app);
  app.wx = createWeather(app);
  app.plates = createPlates(app);
  app.magnetic = createMagnetic(app);
  app.geoid = createGeoid(app);
  app.climate = createClimate(app);
  app.ride = createRide(app);
  app.place = createPlace(app);
  app.dossier = createDossier(app);
  app.pointer = createPointer(app);
  app.search = createSearch(app);
  app.layers = createLayers(app);
  createLaunch(app);
  showDates(meta);

  // ---------- the side panel ----------
  function side() {
    if (state.selected >= 0) return;
    const draw = {
      history: app.tm.panel,
      debris: app.debris.panel,
      norway: app.norway.panel,
      weather: app.wx.panel,
      whatif: app.crash.panel,
      eclipses: app.ecl.panel,
      now: app.now.panel,
      light: app.light.panel,
      constellations: app.fam.panel,
      encounters: app.meet.panel,
      plates: app.plates.panel,
      magnetic: app.magnetic.panel,
      geoid: app.geoid.panel,
      climate: app.climate.panel,
    }[state.mode as Exclude<Mode, "active">];
    if (draw) draw();
    else panel.hidden = true;
  }
  // Clicks in the side panel that several modes share.
  function panelClick(e: MouseEvent) {
    const ev = closest(e, "button.event[data-event]");
    if (ev) {
      state.event = state.event === ev.dataset.event ? null : (ev.dataset.event as State["event"]);
      app.debris.panel();
      app.filters.apply();
      return;
    }
    const fam = closest(e, "[data-fam-solo]");
    if (fam) return app.fam.solo(Number(fam.dataset.famSolo));
    const pick = closest(e, "[data-pick]");
    if (pick) app.select(Number(pick.dataset.pick), true);
    const wx = closest(e, "[data-wx]");
    if (wx) app.wx.fly(wx.dataset.wx as "here" | "hot" | "cold" | "wind" | "rain" | "wave");
    const si = closest(e, "[data-sunimg]");
    if (si) return app.wx.sunPicture(si.dataset.sunimg as "spots" | "corona");
    const ol = closest(e, "[data-olayer]");
    if (ol) return app.wx.setOcean(ol.dataset.olayer as SeaLayer | "waves" | "currents");
    const act = closest(e, "[data-act]")?.dataset.act;
    if (act === "locate") {
      navigator.geolocation?.getCurrentPosition((p) =>
        setObserver({ lat: p.coords.latitude, lon: p.coords.longitude, name: tr("deg", "you") }),
      );
    } else if (act === "follow") app.dossier.toggleFollow();
    else if (act === "release") app.select(-1);
    else if (act === "flyhere") {
      if (state.selected >= 0) scene.flyTo(scene.point(state.selected), 0.9);
    } else if (act === "ride") app.ride.start("ahead");
  }
  // Where you are: from the browser, or a place clicked on the globe.
  function setObserver(o: Observer) {
    state.observer = o;
    scene.setMarker(o.lon, o.lat);
    app.norway.overheadLoop();
    if (state.mode === "weather") app.wx.refresh(true);
    if (state.mode === "norway") app.norway.tonightLoad(true);
  }

  // ---------- modes ----------
  async function setMode(mode: Mode): Promise<void> {
    if (mode === "history") return app.tm.enter();
    if (state.mode === "history") app.tm.leave();
    if (state.mode === "whatif" && mode !== "whatif") app.crash.leave();
    if (state.mode === "eclipses" && mode !== "eclipses") app.ecl.leave();
    if (state.mode === "encounters" && mode !== "encounters") app.meet.leave();
    if (!app.place.MODES.has(mode)) app.place.close();
    state.mode = mode;
    state.event = null;
    hashSet("mode", mode === "active" ? null : mode);
    state.owner = null;
    $$("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    document.body.dataset.mode = mode;
    app.wx.setVisible(mode === "weather");
    scene.setWeatherLines(["weather", "now", "magnetic", "geoid", "climate"].includes(mode));
    app.norway.setVisible(mode === "norway");
    app.crash.setVisible(mode === "whatif");
    app.ecl.setVisible(mode === "eclipses");
    // Both hide today's coasts and put them back when hidden, so the one being hidden goes
    // first and the one being shown has the last word.
    if (mode === "geoid") {
      app.plates.setVisible(false);
      app.geoid.setVisible(true);
    } else {
      app.geoid.setVisible(false);
      app.plates.setVisible(mode === "plates");
    }
    app.magnetic.setVisible(mode === "magnetic");
    app.light.setVisible(mode === "light");
    app.climate.setVisible(mode === "climate");
    app.fam.setVisible(mode === "constellations");
    app.now.filter();
    if (["now", "light", "plates", "magnetic", "geoid", "climate"].includes(mode))
      scene.points.visible = false;
    app.filters.paint();
    app.filters.apply();
    if (state.selected < 0) side();
    const here = () => scene.setMarker(state.observer.lon, state.observer.lat);
    if (mode === "norway") {
      here();
      // The middle of Norway, close enough to see the trains and ferries.
      scene.flyTo(scene.earth.localToWorld(lonLat(14, 64)), 1.75);
      app.norway.overheadLoop();
    } else if (mode === "weather") {
      here();
      app.wx.enter();
    } else if (mode === "eclipses") {
      here();
      app.ecl.enter();
    } else if (mode === "light") {
      here();
      loadPlaces().then(
        () => state.mode === "light" && state.selected < 0 && app.light.panel(),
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
      if (mode === "whatif") app.crash.enter();
      else if (mode === "now") app.now.enter();
      else if (mode === "encounters") app.meet.enter();
      else if (mode === "plates") app.plates.enter();
      else if (mode === "magnetic") app.magnetic.enter();
      else if (mode === "geoid") app.geoid.enter();
      else if (mode === "climate") app.climate.enter();
      // Far enough out to see the navigation satellites and the geostationary ring, a little
      // above the equator.
      else if (mode === "constellations")
        scene.flyTo(new THREE.Vector3(0.25, 0.42, 1).normalize(), 17, 1800);
    }
  }
  $("#mode").addEventListener("click", (e) => {
    const b = closest(e, "button[data-mode]");
    if (b) setMode(b.dataset.mode as Mode);
  });

  // ---------- time controls and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = closest(e, "button");
    if (!b) return;
    if (b.dataset.now != null) backToNow();
    else setWarp(Number(b.dataset.w));
  });
  window.addEventListener("keydown", (e) => {
    const search = app.search;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (search.isOpen()) search.close();
      else search.open();
      return;
    }
    if (closest(e, "input, textarea")) {
      if (e.key === "Escape") search.close();
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      search.open();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clock.warp === 0 ? clock.before || 1 : 0);
    } else if (["1", "2", "3", "4"].includes(e.key)) {
      setWarp(WARPS[Number(e.key)]);
    } else if (e.key.toLowerCase() === "f" && state.selected >= 0) {
      app.dossier.toggleFollow();
    } else if (e.key.toLowerCase() === "n") {
      backToNow();
    } else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
      else if (app.ride.riding()) app.ride.stop();
      else app.select(-1);
    }
  });
  $("#open-search").addEventListener("click", () => app.search.open());
  $("#open-about").addEventListener("click", () => ($("#about").hidden = false));
  $("#about").addEventListener(
    "click",
    (e) =>
      ((e.target as HTMLElement).id === "about" || closest(e, "[data-close]")) &&
      ($("#about").hidden = true),
  );
  $("#toggle-analysis").addEventListener("click", () => {
    const open = document.body.classList.toggle("no-analysis");
    $("#toggle-analysis").setAttribute("aria-pressed", String(!open));
    window.setTimeout(() => {
      app.charts?.resize();
      app.wx.resize();
    }, 50);
  });

  // ---------- charts ----------
  const charts = new Charts($("#analysis"), D, (key: FilterKey, value: FilterValue) => {
    if (key === "owner") app.filters.setFilter("owner", value);
    else {
      (state as unknown as Record<FilterKey, FilterValue>)[key] = value;
      app.filters.applySoon();
    }
  });
  app.charts = charts;
  charts.drawHistory(history, meta.events);
  app.filters.paint();
  app.filters.apply();

  // ---------- the frame ----------
  const clockEl = $("#clock"),
    statusEl = $("#status"),
    reticle = $("#reticle");
  let hoverTick = 0,
    prevFrame = 0;
  function frame(now: number) {
    const t = simNow(),
      last = ticks.last;
    app.wx.frame(t, prevFrame ? (now - prevFrame) / 1000 : 0, clock.warp !== 0);
    app.norway.frame(t);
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
    app.tm.frame(now);
    app.crash.frame(now);
    const eclT = state.mode === "eclipses" ? app.ecl.frame(now) : null;
    app.now.frame(now);
    app.place.frame();
    if (!app.layers.on.sat) scene.points.visible = false;
    app.light.frame(t);
    app.plates.frame(now);
    app.magnetic.frame(now);
    app.geoid.frame(now);
    app.climate.frame(now);
    app.fam.frame();
    app.meet.frame();
    scene.frame(now);
    // The cities are fetched the first time you come close enough to see names.
    if (app.layers.on.cities && !placesReady() && scene.camera.position.length() < 3.2)
      loadPlaces().catch(() => {});
    if (state.selected >= 0) {
      const s = app.ride.riding() ? null : scene.screen(state.selected);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (++hoverTick % 3 === 0) app.pointer.hover();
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
    const go = () => (ticks.last ? app.search.goTo(want) : window.setTimeout(go, 100));
    go();
  }
  (window as unknown as { __orbit: unknown }).__orbit = {
    scene,
    state,
    D,
    select: app.select,
    setMode,
    setWarp,
    weather: app.wx.weather,
    traffic: app.norway.traffic,
    space: app.wx.space,
    crash: app.crash.crash,
    ecl: app.ecl.ecl,
    eo: app.ecl.eo,
  };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML =
    `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

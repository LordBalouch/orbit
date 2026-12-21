/* The time machine: everything that has been in orbit, year by year since Sputnik. */

import * as THREE from "three";
import { tr, EN } from "../../shared/language.ts";
import { $, $$, closest, STILL, esc, nf, hex } from "../format.ts";
import { hashGet, hashSet, type Mode } from "../links.ts";
import type { TimeMachineMeta } from "../data.ts";
import type { App } from "../app.ts";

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

const tmNow = () => new Date().getUTCFullYear();

const tmT = (y: number) =>
  Math.min(y + 1, (Date.now() - Date.UTC(1957, 0, 1)) / (365.2425 * 864e5) + 1957) - 1957;

export function createHistory(app: App) {
  const { scene, state, n, panel, history } = app;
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
  // The year chosen means the end of that year, like the chart.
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
    if (state.selected >= 0) app.select(-1);
    tm.prevMode = state.mode === "history" ? tm.prevMode : state.mode;
    state.mode = "history";
    hashSet("mode", "history");
    $$("#mode button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === "history")),
    );
    document.body.dataset.mode = "history";
    scene.setMarker(null);
    scene.showNorway(false);
    app.wx.setVisible(false);
    app.norway.setVisible(false);
    app.plates.setVisible(false);
    app.magnetic.setVisible(false);
    app.geoid.setVisible(false);
    app.fam.setVisible(false);
    app.climate.setVisible(false);
    app.light.setVisible(false);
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
    app.charts?.markYear(null);
    hashSet("year", null);
  }
  function setYear(y: number, fromPlay = false) {
    tm.year = Math.max(1957, Math.min(tmNow(), y));
    if (!fromPlay) tm.playing = false;
    hashSet("year", Math.round(tm.year) === tmNow() ? null : Math.round(tm.year));
    app.charts?.markYear(Math.floor(tm.year), tm.compare);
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
        <button type="button" class="btn primary" data-tm="play" data-dock>${tm.playing ? "❚❚ Pause" : tr("▶ Spill av fra 1957", "▶ Play from 1957")}</button>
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
      app.charts?.markYear(tm.year, tm.compare);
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
      (app.simNow() - tmStart) / 1000,
    );
  }
  const tmStart = Date.now();
  return {
    tm,
    enter: enterHistory,
    leave: leaveHistory,
    panel: historyPanel,
    frame: historyFrame,
  };
}

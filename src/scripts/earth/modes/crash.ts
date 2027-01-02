/* «Hva om?»: a collision in orbit, and the debris it leaves (the model is in what-if.ts). */

import * as echarts from "../../shared/echarts";
import * as THREE from "three";
import { Collision, HEIGHTS, PARENTS, tOf, xOf, duration } from "../what-if.ts";
import { tr, EN, WIKI } from "../../shared/language.ts";
import { $, find, closest, STILL, nf, nf1, longDate } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import { EVENT_COLORS } from "../words.ts";
import type { App } from "../app.ts";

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

export function createCrash(app: App) {
  const { scene, state, meta, panel, active } = app;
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
    app.filters.legend();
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
        <button type="button" class="btn primary" data-ks="play" data-dock>${ks.playing ? "❚❚ Pause" : tr("▶ Spill av", "▶ Play")}</button>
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
  const el = <T extends HTMLElement = HTMLElement>(id: string) => $<T>(`#${id}`, panel);
  // Only the numbers, so dragging the slider and playing stay smooth.
  function crashLive() {
    const t = tOf(ks.x);
    if (!find("#ks-t", panel)) return;
    el("ks-t").textContent = duration(t);
    el("ks-up").textContent = nf.format(crash.up);
    el("ks-spread").innerHTML = crashSpread();
    el("ks-phase").textContent = crashPhase(t);
    if (ks.playing) el<HTMLInputElement>("ks-x").value = String(Math.round(ks.x * 1000));
    app.filters.legend();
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
      app.filters.legend();
      return;
    }
    const b = closest(e, "[data-ks]");
    if (!b) return;
    const w = b.dataset.ks;
    if (w === "debris") {
      app.setMode("debris");
      state.event = "collision";
      app.side();
      app.filters.apply();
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
  return {
    crash,
    setVisible: (on: boolean) => crash.setVisible(on),
    enter: enterCrash,
    leave: leaveCrash,
    legend: crashLegend,
    panel: crashPanel,
    frame: crashFrame,
  };
}

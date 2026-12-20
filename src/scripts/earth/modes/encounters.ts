/* Close calls (SOCRATES) and what falls down soon. */

import * as THREE from "three";
import { tr, LOCALE } from "../../shared/language.ts";
import { $, find, closest, STILL, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { Approaches, Encounter, Falling, Side } from "../../../../pipeline/encounters.ts";
import type { App } from "../app.ts";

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

// A distance in km: one decimal under 100.
const kmFigure = (v: number) => (v < 100 ? nf1.format(v) : nf.format(Math.round(v)));

export function createEncounters(app: App) {
  const { scene, state, D, n, panel, clock } = app;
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
    return esc(i != null ? app.nice(i) : o.name);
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
        const inner = `<b>${i >= 0 ? esc(app.nice(i)) : esc(o.name)}</b><span class="mono">${when}</span><small>${nf.format(o.perigee)}–${nf.format(o.apogee)} km · ${esc(o.cospar)}</small>`;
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
    if (state.selected >= 0) app.select(-1);
    Object.assign(mt, { k, ia, ib, t: Date.parse(m.time), min: Infinity });
    $("span", meetMarks[0]).textContent = ia >= 0 ? app.nice(ia) : m.a.name;
    $("span", meetMarks[1]).textContent = ib >= 0 ? app.nice(ib) : m.b.name;
    hashSet("encounter", `${m.a.norad}-${m.b.norad}`);
    app.filters.paint();
    app.filters.apply();
    // A minute before, then follow the one (once the worker has positions for that time).
    const lead = ia >= 0 ? ia : ib,
      start = mt.t - 60e3;
    scene.follow(-1);
    app.ticks.hook = (tk) => {
      if (Math.abs(tk.t - start) > 30e3 || mt.k !== k) return;
      app.ticks.hook = null;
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
    app.setWarp(1);
    meetPanel();
  }
  function meetLeave(home = false) {
    if (mt.k < 0) return;
    Object.assign(mt, { k: -1, ia: -1, ib: -1 });
    app.ticks.hook = null;
    meetMarks.forEach((el) => (el.hidden = true));
    scene.follow(-1);
    app.backToNow();
    hashSet("encounter", null);
    if (home) {
      app.filters.paint();
      app.filters.apply();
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
    const live = find("#meet-live");
    if (!live) return;
    const dt = (mt.t - app.simNow()) / 1000;
    let txt =
      dt > 0
        ? tr(`Om ${meetSpan(dt)}`, `In ${meetSpan(dt)}`)
        : tr(`For ${meetSpan(dt)} siden`, `${meetSpan(dt)} ago`);
    if (mt.ia >= 0 && mt.ib >= 0) {
      const km = scene.point(mt.ia).distanceTo(scene.point(mt.ib)) * 6378.137,
        f = kmFigure;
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
  return {
    mt,
    inMeet,
    enter: enterMeet,
    leave: meetLeave,
    panel: meetPanel,
    frame: meetFrame,
  };
}

/* ORBIT, the black holes. Two views:
   - Sagittarius A*: the black hole at the centre of the Milky Way, with the stars that go round
     it on their measured orbits, and the light of the stars behind it bent round it.
   - Collisions: black holes that merged, as measured by their gravitational waves. The one
     chosen spirals in and merges in slow motion, the waves ripple out, and you can hear it.
   Same controls and look as the levels. */

import { HoleScene } from "./scene.js";
import { lin } from "../sol/scene.js";
import { HoleCharts, STAR_COLORS, TYPE_COLORS, TYPE_NAMES } from "./charts.js";
import * as F from "./fysikk.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { tr, EN, LOCALE } from "../shared/language.ts";
import * as L from "../shared/sound.ts";

const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const nf2s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const AU_M = 1.495978707e11, AU_KM = 1.495978707e8, LY_PC = 3.261563777, C_KMS = 299792.458;
const LIGHT_MIN_PER_AU = 8.316746;
const NOW = 1970 + Date.now() / (365.2425 * 864e5);
const PLUTO_AU = 39.5;
const RINGS_AU = [PLUTO_AU, 100, 1000, 10000];
const MODE_VIEW = { sentrum: 4200 };
const WARPS = {
  sentrum: EN ? [[0, "❚❚", "Pause (space)"], [1, "1 yr/s", "One year per second (2)"], [5, "5 yr/s", "Five years per second (3)"], [25, "25 yr/s", "Twenty-five years per second (4)"]]
    : [[0, "❚❚", "Pause (mellomrom)"], [1, "1 år/s", "Ett år per sekund (2)"], [5, "5 år/s", "Fem år per sekund (3)"], [25, "25 år/s", "Tjuefem år per sekund (4)"]],
  kollisjoner: EN ? [[0, "❚❚", "Pause (space)"], [1, "▶ Slow motion", "Play (2)"], [4, "▶▶", "Four times faster (3)"]]
    : [[0, "❚❚", "Pause (mellomrom)"], [1, "▶ Sakte film", "Spill av (2)"], [4, "▶▶", "Fire ganger raskere (3)"]],
};
// The view from the merger: the inspiral from twice the innermost stable orbit, in INSPIRAL
// seconds of slow motion, then the merged hole for AFTER seconds.
const INSPIRAL = 9, AFTER = 3.5, A0 = 12;
// Well-known mergers: name, why.
const FAMOUS = EN ? [["GW150914", "the first ever measured, 14 September 2015"], ["GW170817", "two neutron stars, also seen in light"],
  ["GW190521", "a hole of 150 solar masses was born"], ["GW231123_135430", "the heaviest so far"], ["GW250114_082203", "the clearest signal so far"],
  ["GW230529_181500", "a light hole or a heavy neutron star"]] : [["GW150914", "den første som ble målt, 14. september 2015"], ["GW170817", "to nøytronstjerner, også sett i lys"],
  ["GW190521", "et hull på 150 solmasser ble til"], ["GW231123_135430", "den tyngste hittil"], ["GW250114_082203", "det klareste signalet hittil"],
  ["GW230529_181500", "et lett hull eller en tung nøytronstjerne"]];
const WIKI_EVENT = { GW150914: "First observation of gravitational waves", GW170817: "GW170817", GW190521: "GW190521", GW231123_135430: "GW231123", GW250114_082203: "GW250114" };
// What was happening on Earth when the waves set out (million years ago).
const EVENTS = EN ? [[0.3, "the first modern humans lived"], [2.5, "the genus Homo appeared"], [66, "the dinosaurs died out"], [233, "the first dinosaurs lived"],
  [470, "the first plants grew on land"], [539, "animal life took off in the Cambrian explosion"], [1000, "life on Earth was mostly single-celled"],
  [2400, "oxygen began to fill the air"], [4570, "the Sun and Earth formed"]] : [[0.3, "de første moderne menneskene levde"], [2.5, "slekten Homo oppsto"], [66, "dinosaurene døde ut"], [233, "de første dinosaurene levde"],
  [470, "de første plantene vokste på land"], [539, "dyrelivet tok fart i den kambriske eksplosjonen"], [1000, "livet på jorda stort sett var encellet"],
  [2400, "oksygenet begynte å fylle lufta"], [4570, "sola og jorda ble dannet"]];

const myrText = (myr) => (myr < 1000 ? `${nf.format(Math.round(myr))} ${tr("millioner år", "million years")}` : `${nf1.format(myr / 1000)} ${tr("milliarder år", "billion years")}`);
const eventAt = (myr) => {
  const [t, what] = EVENTS.reduce((a, b) => (Math.abs(Math.log(b[0] / myr)) < Math.abs(Math.log(a[0] / myr)) ? b : a));
  if (Math.abs(myr - t) <= 0.15 * Math.max(myr, t)) return `${tr("omtrent da", "about when")} ${what}`;
  return myr > t ? `${myrText(myr - t)} ${tr("før", "before")} ${what}` : `${myrText(t - myr)} ${tr("etter at", "after")} ${what}`;
};
const lyFromMpc = (mpc) => (mpc * LY_PC < 1000 ? `${nf.format(Math.round(mpc * LY_PC))} ${tr("millioner lysår", "million light years")}` : `${nf1.format((mpc * LY_PC) / 1000)} ${tr("milliarder lysår", "billion light years")}`);
const SOLM = tr("solmasser", "solar masses"), YRS = tr("år", "years");
const dateText = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const yearDate = (y) => {
  const yr = Math.floor(y), m = Math.floor((y - yr) * 12);
  return `${(EN ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] : ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"])[m]} ${yr}`;
};

async function main() {
  if (STILL) document.body.classList.add("still");
  const get = async (name) => {
    const r = await fetch(`data/svarte_hull/${name}.json`);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r.json();
  };
  const [meta, SC, E] = await Promise.all(["meta", "sentrum", "kollisjoner"].map(get));
  const params = new URLSearchParams(location.hash.slice(1));
  const stars = SC.stjerner, sgr = SC.sgr, RS = sgr.Rs_AU, NS = stars.length, NE = E.navn.length;
  const s2 = Math.max(0, stars.findIndex((s) => s.navn === "S2"));
  const evIndex = (name) => E.navn.indexOf(name);

  // ---------- scene ----------
  const scene = new HoleScene($("#gl"), { still: STILL });
  const mColors = new Float32Array(NS * 3), mSizes = new Float32Array(NS);
  stars.forEach((s, k) => {
    mColors.set(lin(STAR_COLORS[s.type]), k * 3);
    mSizes[k] = 7;
  });
  scene.setMarkers(mColors, mSizes);
  scene.setOrbits(stars.map((s) => {
    const pts = new Float32Array(360 * 3), p = [0, 0, 0];
    for (let j = 0; j < 360; j++) pts.set(F.sStar(s, s.Tp + (j / 360) * s.P, p), j * 3);
    return pts;
  }), 0x7c93b5);
  scene.setRings(RINGS_AU);
  scene.setHoleMarkers(1);
  scene.setTrails(500, [TYPE_COLORS.BBH, "#fde68a"]);
  scene.setNeutronStars(3);

  // ---------- clocks ----------
  const clocks = {
    sentrum: { base: NOW, perf: performance.now(), warp: STILL ? 0 : 1, before: 1, min: 1900, max: 2200, now: NOW },
    kollisjoner: { base: 0, perf: performance.now(), warp: STILL ? 0 : 1, before: 1, min: 0, max: INSPIRAL + AFTER, now: INSPIRAL - 0.6, loop: true },
  };
  const state = { mode: "sentrum", sel: null, following: false, star: s2, ev: Math.max(0, evIndex("GW150914")), disk: params.get("skive") === "1" };
  const clk = () => clocks[state.mode];
  const valueOf = (c) => {
    const v = c.base + ((performance.now() - c.perf) / 1000) * c.warp;
    if (c.loop) return v >= c.max ? ((c.base = 0), (c.perf = performance.now()), 0) : v;
    return Math.min(c.max, Math.max(c.min, v));
  };
  function setTime(v, c = clk()) {
    c.base = Math.min(c.max, Math.max(c.min, v));
    c.perf = performance.now();
  }
  function setWarp(w) {
    const c = clk();
    setTime(valueOf(c), c);
    if (w === 0 && c.warp !== 0) c.before = c.warp;
    c.warp = w;
    $$("#warp button[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)));
  }
  function warpButtons() {
    $("#warp").innerHTML = WARPS[state.mode].map(([w, label, title]) => `<button type="button" data-w="${w}" title="${title}">${label}</button>`).join("") +
      (state.mode === "sentrum" ? `<button type="button" data-now title="${tr("Tilbake til i dag (N)", "Back to today (N)")}">${tr("I DAG", "TODAY")}</button>` : `<button type="button" data-now title="${tr("Start på nytt (N)", "Start again (N)")}">START</button>`);
    const c = clk(), year = $("#year");
    year.min = c.min;
    year.max = c.max;
    year.step = state.mode === "sentrum" ? 0.05 : 0.01;
    setWarp(c.warp);
  }

  // ---------- the merger being shown ----------
  let M = null;
  function setEvent(k) {
    state.ev = k;
    const m1 = E.m1[k], m2 = E.m2[k], mt = m1 + m2, mf = E.mf[k] || 0.95 * mt, mc = F.chirpMass(m1, m2);
    const tIsco = F.tauOf(F.fIsco(mt), mc);
    const a0 = A0 * mt * F.G_KM, tau0 = F.tauOf(F.fIsco(mt) / Math.pow(A0 / 6, 1.5), mc);
    const rd = F.ringdown(mf);
    M = { k, m1, m2, mt, mf, mc, tIsco, tau0, a0, rd, slow: INSPIRAL / (tau0 - tIsco), radius: 260 * mt * F.G_KM };
    scene.setRipples(M.radius);
    const u = scene.ripple.material.uniforms;
    u.uMc.value = mc;
    u.uTisco.value = tIsco;
    u.uFring.value = rd.f;
    u.uTring.value = rd.tau;
    u.uHeight.value = 0.045 * M.radius;
    u.uR.value = M.radius;
    u.uM1.value = m1;
    u.uM2.value = m2;
    u.uWell.value = (0.0024 * M.radius * M.radius) / mt;
    scene.pushTrails([null, null], true);
    setTime(0, clocks.kollisjoner);
    scene.showRipples(state.mode === "kollisjoner");
    const h = new URLSearchParams(location.hash.slice(1));
    if (state.mode === "kollisjoner") {
      h.set("velg", E.navn[k]);
      window.history.replaceState(null, "", `#${h}`);
    }
  }
  // Positions (galactic km) of the two holes, the time left (real seconds) and the separation, at
  // the time t on the slow-motion clock.
  const P1 = [0, 0, 0], P2 = [0, 0, 0];
  function merger(t) {
    const tau = M.tau0 - t / M.slow;
    if (tau > M.tIsco) {
      const a = F.separation(tau, M.m1, M.m2), th = -Math.pow(tau / (5 * F.G_S * M.mc), 0.625);
      const c = Math.cos(th), s = Math.sin(th);
      P1[0] = (a * M.m2 / M.mt) * c; P1[1] = (a * M.m2 / M.mt) * s;
      P2[0] = -(a * M.m1 / M.mt) * c; P2[1] = -(a * M.m1 / M.mt) * s;
      return { tau, a, th, f: F.freqAt(tau, M.mc), merged: false };
    }
    return { tau, a: 0, th: -Math.pow(M.tIsco / (5 * F.G_S * M.mc), 0.625), f: M.rd.f, merged: true };
  }

  // ---------- modes ----------
  function setMode(mode, fly = true) {
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    mode === "sentrum" ? h.delete("modus") : h.set("modus", mode);
    if (mode === "kollisjoner") h.set("velg", E.navn[state.ev]);
    else if (state.sel?.kind !== "star") h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    const s = mode === "sentrum";
    scene.markers.visible = s;
    scene.showOrbits(s);
    scene.showRings(s);
    scene.holeMarks.visible = s;
    scene.showTrails(!s);
    scene.ns.visible = !s;
    if (!s && !M) setEvent(state.ev);
    scene.showRipples(!s);
    scene.controls.maxDistance = s ? 60000 : 1e5;
    scene.setPivot({ minDistance: s ? RS * 4 : 1 });
    warpButtons();
    if (s) {
      $("#shown").innerHTML = `<b>${NS}</b> ${tr("stjerner rundt", "stars round")} Sagittarius A*`;
      if (fly && !state.sel) scene.flyTo([0, 0, 0], MODE_VIEW.sentrum);
    } else {
      $("#shown").innerHTML = `<b>${nf.format(NE)}</b> ${tr("kollisjoner målt med gravitasjonsbølger", "mergers measured with gravitational waves")}`;
      if (state.sel) select(null);
      if (fly) scene.flyTo([0, 0, 0], M.a0 * 3.2);
    }
    legend();
    updateCharts();
    setTimeout(() => charts?.resize(), 30);
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b && b.dataset.mode !== state.mode) setMode(b.dataset.mode);
  });
  function legend() {
    const box = $("#legend");
    if (state.mode === "sentrum") {
      const per = { tidlig: 0, sen: 0, "": 0 };
      for (const s of stars) per[s.type]++;
      box.innerHTML = [["tidlig", tr("Unge, varme stjerner", "Young, hot stars")], ["sen", tr("Eldre, kalde stjerner", "Older, cool stars")], ["", tr("Ukjent type", "Unknown type")]].filter(([t]) => per[t])
        .map(([t, name]) => `<span class="lg"><i style="background:${STAR_COLORS[t]}"></i>${name}<span>${per[t]}</span></span>`).join("");
    } else {
      box.innerHTML = Object.keys(TYPE_NAMES).map((t) => `<span class="lg"><i style="background:${TYPE_COLORS[t]}"></i>${TYPE_NAMES[t]}<span>${meta.per_type[t]}</span></span>`).join("");
    }
  }

  // ---------- charts ----------
  let charts = null;
  function updateCharts() {
    if (!charts) return;
    if (state.mode === "sentrum") charts.updateStars({ stars, mass: sgr.masse, sel: state.star, year: valueOf(clocks.sentrum) });
    else charts.updateEvents({ E, sel: state.ev });
  }

  // ---------- labels ----------
  const labelBox = $("#labels");
  const mkLabel = (text, cls) => {
    const el = document.createElement("span");
    el.className = `label ${cls}`;
    el.textContent = text;
    labelBox.appendChild(el);
    return el;
  };
  const holeLabel = { el: mkLabel("Sagittarius A*", "bh") };
  const starLabels = stars.map((s, k) => ({ k, el: mkLabel(s.navn, "planet") }));
  const ringLabels = RINGS_AU.map((r) => ({ p: [0, -r, 0], el: mkLabel(r === PLUTO_AU ? tr("39,5 AU: Plutos avstand fra sola", "39.5 AU: Pluto's distance from the Sun") : `${nf.format(r)} AU`, "dwarf") }));
  const sunLabel = { el: mkLabel(tr("→ mot sola og jorda, 27 000 lysår", "→ towards the Sun and Earth, 27,000 light years"), "dwarf") };
  const mLabels = [{ el: mkLabel("", "bh") }, { el: mkLabel("", "bh") }];
  const allLabels = [holeLabel, ...starLabels, ...ringLabels, sunLabel, ...mLabels];
  const sp = [0, 0, 0];
  function drawLabels(year, mm) {
    for (const l of allLabels) l.el.hidden = true;
    const placed = [];
    const put = (l, p, important = false) => {
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) return false;
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      const box = [[12, -8], [12, 8], [-w - 12, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find((b) => important || free(b));
      if (!box) return false;
      placed.push(box);
      l.el.hidden = false;
      l.el.style.transform = `translate(${box.x}px, ${box.y}px)`;
      return true;
    };
    const viewD = scene.camera.position.distanceTo(scene.controls.target);
    if (state.mode === "sentrum") {
      put(holeLabel, [0, 0, 0], true);
      const sel = state.sel?.kind === "star" ? state.sel.k : -1;
      if (sel >= 0) put(starLabels[sel], F.sStar(stars[sel], year, sp), true);
      // The nearest to the camera first.
      const cam = scene.camera.position;
      const order = stars.map((s, k) => {
        const p = F.sStar(s, year, [0, 0, 0]);
        return [Math.hypot(p[0] - cam.x, p[1] + cam.z, p[2] - cam.y), k, p];
      }).sort((a, b) => a[0] - b[0]);
      let shown = 0;
      for (const [, k, p] of order) if (k !== sel && shown < 18 && put(starLabels[k], p)) shown++;
      for (const r of ringLabels) if (-r.p[1] > viewD * 0.04 && -r.p[1] < viewD * 1.6) put(r, r.p);
      put(sunLabel, [-Math.min(viewD * 0.7, 40000), 0, 0]);
    } else if (mm) {
      if (!mm.merged) {
        mLabels[0].el.textContent = `${nfs.format(M.m1)} ${SOLM}${M.m1 < 3 ? tr(", nøytronstjerne", ", neutron star") : ""}`;
        mLabels[1].el.textContent = `${nfs.format(M.m2)} ${SOLM}${M.m2 < 3 ? tr(", nøytronstjerne", ", neutron star") : ""}`;
        put(mLabels[0], P1, true);
        put(mLabels[1], P2, true);
      } else {
        mLabels[0].el.textContent = E.type[M.k] === "BNS" ? tr("rester, usikkert hva", "remnant, uncertain what") : `${nfs.format(M.mf)} ${SOLM}`;
        put(mLabels[0], [0, 0, 0], true);
      }
    }
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;
  const posOf = (sel, year, out = [0, 0, 0]) => (sel?.kind === "star" ? F.sStar(stars[sel.k], year, out) : sel?.kind === "hole" ? ((out[0] = out[1] = out[2] = 0), out) : null);
  function select(sel, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", sel.kind === "hole" ? "Sgr A*" : stars[sel.k].navn) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    if (sel?.kind === "star") {
      state.star = sel.k;
      scene.highlightOrbit(sel.k);
    } else scene.highlightOrbit(-1);
    updateCharts();
    if (!sel) return side();
    dossier(sel);
    const p = posOf(sel, valueOf(clocks.sentrum));
    if (fly && p) {
      scene.flyTo(p, sel.kind === "hole" ? 1.6 : 120);
      toggleFollow(sel.kind === "star");
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
    });
    scene.setPivot(state.following ? { minDistance: state.sel?.kind === "hole" ? RS * 4 : 0.5, follow: true } : { minDistance: RS * 4 });
  }

  const wikiCache = new Map();
  function wiki(lang, title) {
    const key = `${lang}:${title}`;
    if (!wikiCache.has(key)) {
      wikiCache.set(key, fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
        .then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    return wikiCache.get(key);
  }
  const ABOUT = /svart hull|black hole|gravitasjonsbølge|gravitational|nøytronstjerne|neutron star|star|stjerne|Sagittarius/i;
  async function story(token, tries, none) {
    const box = $("#wiki");
    if (EN) tries = tries.filter((t) => t[0] === "en").map(([l, t]) => [l, t]);
    for (const [lang, title, note] of tries) {
      if (!title) continue;
      const s = await wiki(lang, title);
      if (story.token !== token) return;
      if (s && s.extract && s.type !== "disambiguation" && ABOUT.test(`${s.description || ""} ${s.extract}`)) {
        const img = s.thumbnail?.source;
        box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
          <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
          <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the full article ↗")}</a>
          <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
        return;
      }
    }
    box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${esc(none)}</p>`;
  }
  const tell = (tries, none) => story((story.token = {}), tries, none);

  const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>`;
  const buttons = (extra = "") => `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}" title="${tr("Kameraet følger målet (F)", "The camera follows the target (F)")}">${state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera")}</button>${extra}<button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Release")} <kbd>Esc</kbd></button></div>`;
  const liveBox = (cells) => `<div class="live" id="live">${cells.map((c) => `<div><span>${c}</span><b>–</b></div>`).join("")}</div>`;
  const auText = (au) => (au < 1 ? `${nf.format(Math.round(au * AU_KM / 1e5) / 10)} ${tr("millioner km", "million km")}` : `${nf.format(Math.round(au))} AU`);
  const lightTime = (au) => {
    const min = au * LIGHT_MIN_PER_AU;
    return min < 120 ? `${nf.format(Math.round(min))} ${tr("lysminutter", "light minutes")}` : min < 2880 ? `${nf1.format(min / 60)} ${tr("lystimer", "light hours")}` : `${nf1.format(min / 1440)} ${tr("lysdøgn", "light days")}`;
  };
  const rsKm = RS * AU_KM;

  function holeFacts() {
    return facts([
      [tr("Masse", "Mass"), `${nf1.format(sgr.masse / 1e6)} ${tr("millioner", "million")} ${SOLM}`],
      [tr("Avstand", "Distance"), `${nf.format(Math.round((sgr.R0 * LY_PC) / 100) * 100)} ${tr("lysår, i stjernebildet Skytten", "light years, in the constellation Sagittarius")}`],
      ["Schwarzschild-radius", `${nf1.format(rsKm / 1e6)} ${tr("millioner km", "million km")} <span class="muted">(${nf.format(Math.round(rsKm / 696000))} ${tr("ganger solas radius", "times the Sun&#39;s radius")})</span>`, true],
      [tr("Skyggen", "The shadow"), `${nf1.format((F.SHADOW * rsKm) / 1e6)} ${tr("millioner km i radius", "million km in radius")}, ${nf2s.format(F.SHADOW * RS)} AU`],
      [tr("Avbildet", "Imaged"), tr("Event Horizon Telescope, 2022", "Event Horizon Telescope, 2022")],
      [tr("Kilde", "Source"), tr("Gillessen mfl. 2017 (masse og avstand fra banene)", "Gillessen et al. 2017 (mass and distance from the orbits)")],
    ]);
  }

  async function dossier(sel) {
    panel.hidden = false;
    const year = valueOf(clocks.sentrum);
    if (sel.kind === "hole") {
      panel.innerHTML = `<div class="kicker">${tr("Mål låst · Supermassivt svart hull", "Target locked · Supermassive black hole")}</div><h2>Sagittarius A*</h2>
        ${buttons(diskButton())}${holeFacts()}
        <p class="muted">${tr("Ingen stjerne i banene kommer nær nok til å bli revet i stykker. Lys som passerer nærmere enn skyggen, kommer aldri ut igjen.", "No star in these orbits comes close enough to be torn apart. Light that passes closer than the shadow never comes out again.")}</p>
        ${diskNote()}
        <div id="wiki" class="wiki"></div>`;
      tell([["no", "Sagittarius A*"], ["en", "Sagittarius A*", "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."));
      return;
    }
    const s = stars[sel.k], next = F.nextPericentre(s, year);
    panel.innerHTML = `<div class="kicker">${tr("Mål låst · Stjerne rundt", "Target locked · Star round")} Sagittarius A*</div><h2>${esc(s.navn)}</h2>
      ${liveBox([tr("Fra hullet", "From the hole"), tr("Fart", "Speed"), tr("Lyset til hullet", "Light to the hole")])}${buttons(`<button type="button" class="btn" data-act="hole">${tr("Hullet", "The hole")} <kbd>H</kbd></button>`)}
      ${facts([
        [tr("Rundt hullet på", "Round the hole in"), `${nfs.format(s.P)} ${YRS}`],
        [tr("Nærmest", "Closest"), `${auText(s.rp)} <span class="muted">(${nf1.format(s.rp / PLUTO_AU)} ${tr("ganger Plutos avstand fra sola", "times Pluto&#39;s distance from the Sun")})</span>`, true],
        [tr("Lengst unna", "Furthest"), auText(s.a * (1 + s.e))],
        [tr("Toppfart", "Top speed"), `${nf.format(Math.round(s.vmax))} km/s, ${nf1.format((s.vmax / C_KMS) * 100)} % ${tr("av lysfarten", "of the speed of light")}`],
        [tr("Nærmest neste gang", "Closest next time"), yearDate(next)],
        [tr("Banen", "The orbit"), `${tr("eksentrisitet", "eccentricity")} ${nf.format(s.e)}, ${tr("helning", "inclination")} ${nf.format(Math.round(s.i))}°`],
        s.type ? ["Type", s.type === "tidlig" ? tr("Ung, varm stjerne (B-type)", "Young, hot star (B type)") : tr("Eldre, kald stjerne", "Older, cool star")] : null,
        s.K != null ? [tr("Lysstyrke", "Brightness"), `${nf1.format(s.K)} ${tr("i infrarødt (K)", "in the infrared (K)")}`] : null,
        [tr("Kilde", "Source"), tr("Gillessen mfl. 2017", "Gillessen et al. 2017")],
      ])}
      <div id="wiki" class="wiki"></div>`;
    tell(s.navn === "S2" ? [["en", "S2 (star)", "fra engelsk Wikipedia"]] : s.navn === "S4716" ? [["en", "S4716", "fra engelsk Wikipedia"]] : [],
      s.navn === "S2" ? tr("Fant ingen artikkel.", "No article found.") : tr("Ingen egen artikkel om denne stjernen. Den er en av stjernene som viser at det er et svart hull i sentrum.", "No article of its own about this star. It is one of the stars that show there is a black hole at the centre."));
  }

  // The merger panel: always shown in the collisions view.
  function eventPanel() {
    const k = state.ev, z = E.z[k], t = z != null ? F.lookbackMyr(z) : null;
    const rad = E.type[k] === "BBH" ? F.radiated(E.m1[k], E.m2[k], E.mf[k]) : null;
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Kollisjon", "Merger")} · ${esc(TYPE_NAMES[E.type[k]])}</div><h2>${esc(E.navn[k])}</h2>
      <div class="sub mono">${dateText(E.dato[k])} · ${esc(E.katalog[k])}</div>
      ${liveBox([tr("Avstand mellom", "Separation"), tr("Bølgene", "The waves"), tr("Fart rundt", "Orbital speed")])}
      <div class="sound"><div class="kicker">${tr("Hør signalet", "Hear the signal")}</div>
        <div class="row"><button type="button" class="btn primary" data-act="play" data-shift="1">${tr("▶ Ekte tone", "▶ Real pitch")}</button><button type="button" class="btn" data-act="play" data-shift="4">${tr("▶ To oktaver opp", "▶ Two octaves up")}</button></div>
        <canvas id="wave" aria-label="${tr("Bølgeformen", "The waveform")}"></canvas><div class="note" id="wave-note"></div></div>
      ${facts([
        [tr("Massene", "The masses"), `${nfs.format(E.m1[k])} ${tr("og", "and")} ${nfs.format(E.m2[k])} ${SOLM}`],
        E.mf[k] && E.type[k] !== "BNS" ? [tr("Ble til", "Became"), `${nfs.format(E.mf[k])} ${SOLM}`] : null,
        rad && rad.dm > 0 ? [tr("Ble til bølger", "Became waves"), tr(`${nf1.format(rad.dm)} solmasser, like mye energi som sola stråler ut på ${nf2s.format(rad.sunYears / 1e12)} billioner år`, `${nf1.format(rad.dm)} solar masses, as much energy as the Sun gives off in ${nf2s.format(rad.sunYears / 1e12)} trillion years`)] : null,
        E.type[k] !== "BBH" ? [tr("Nøytronstjerner", "Neutron stars"), E.type[k] === "BNS" ? tr("Begge er nøytronstjerner. Hva som ble igjen, en tung nøytronstjerne eller et lite svart hull, er usikkert.", "Both are neutron stars. What was left, a heavy neutron star or a small black hole, is uncertain.") : tr("Den letteste er en nøytronstjerne.", "The lighter one is a neutron star.")] : null,
        [tr("Avstand", "Distance"), lyFromMpc(E.d[k])],
        t ? [tr("Bølgene reiste", "The waves travelled"), `${myrText(t)}, ${eventAt(t)}`] : null,
        [tr("Styrke", "Strength"), `${tr("signal/støy", "signal-to-noise")} ${nf1.format(E.snr[k])}`],
        [tr("Kilde", "Source"), tr("LIGO, Virgo og KAGRA (GWOSC)", "LIGO, Virgo and KAGRA (GWOSC)")],
      ])}
      <p class="note">${tr("Avstanden er fra hvor sterkt signalet var. Retningen er bare et stort område på himmelen, så kollisjonen står ikke på kartet.", "The distance comes from how strong the signal was. The direction is only a large patch of sky, so the merger is not on the map.")}</p>
      <div class="kicker" style="margin-top:12px">${tr("Kjente kollisjoner", "Famous mergers")}</div>
      <ul class="list">${FAMOUS.filter(([n]) => evIndex(n) >= 0).map(([n, why]) => `<li><button type="button" data-ev="${evIndex(n)}" aria-current="${evIndex(n) === k}"><span>${esc(n)}</span><small>${esc(why)}</small></button></li>`).join("")}</ul>
      <div id="wiki" class="wiki"></div>`;
    drawWave(k);
    const title = WIKI_EVENT[E.navn[k]];
    tell(title ? [["en", title, "fra engelsk Wikipedia"]] : [], tr("Ingen egen artikkel om denne kollisjonen. Den er en av hundrevis som er målt siden 2015.", "No article of its own about this merger. It is one of hundreds measured since 2015."));
  }

  function side() {
    if (state.mode === "kollisjoner") return eventPanel();
    if (state.sel) return dossier(state.sel);
    panel.hidden = false;
    const order = stars.map((s, k) => k).sort((a, b) => stars[a].rp - stars[b].rp).slice(0, 10);
    panel.innerHTML = `<div class="kicker">${tr("Sentrum av Melkeveien", "The centre of the Milky Way")}</div><h2>Sagittarius A*</h2>
      <p class="muted">${tr("Et svart hull på fire millioner solmasser. Vi ser det ikke, men stjernene rundt det går i baner som bare et så tungt og lite objekt kan holde. Det ga Nobelprisen i fysikk i 2020.", "A black hole of four million solar masses. We cannot see it, but the stars round it move in orbits that only such a heavy, small object can hold. It earned the Nobel Prize in Physics in 2020.")}</p>
      <div class="row"><button type="button" class="btn primary" data-act="hole">${tr("Fly inn til hullet", "Fly in to the hole")} <kbd>H</kbd></button>${diskButton()}</div>
      ${holeFacts()}${diskNote()}
      <div class="kicker" style="margin-top:12px">${tr("Kommer nærmest", "Come closest")}</div>
      <ul class="list">${order.map((k) => `<li><button type="button" data-pick="${k}"><span>${esc(stars[k].navn)}</span><small>${auText(stars[k].rp)} · ${nfs.format(stars[k].P)} ${YRS}</small></button></li>`).join("")}</ul>`;
  }
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) select({ kind: "star", k: Number(pick.dataset.pick) }, true);
    const ev = e.target.closest("[data-ev]");
    if (ev) goEvent(Number(ev.dataset.ev));
    const act = e.target.closest("[data-act]");
    if (act) actions[act.dataset.act]?.(act);
  });
  /* Close in, every pixel follows its ray exactly through the curved space round the hole. The
     glowing disk is an illustration of what that bending does: Sagittarius A* has only a faint,
     hot flow of gas, seen by the Event Horizon Telescope as a ring. */
  const diskButton = () => `<button type="button" class="btn" data-act="disk" aria-pressed="${state.disk}" title="${tr("En glødende skive rundt hullet, som illustrasjon", "A glowing disk round the hole, as an illustration")}">${tr("Glødende skive", "Glowing disk")}</button>`;
  const diskNote = () => `<p class="note">${tr("Nær hullet følger hver piksel lysstrålen sin nøyaktig gjennom det krumme rommet, også stråler som går rundt hullet og kommer tilbake. Skiven er en illustrasjon: Sagittarius A* har bare en svak, varm gasstrøm, som Event Horizon Telescope så som en ring. Men bøyningen er ekte: baksiden av skiven løftes over hullet, og siden som kommer mot deg, lyser sterkest.", "Close to the hole, every pixel follows its ray of light exactly through the curved space, also rays that go round the hole and come back. The disk is an illustration: Sagittarius A* has only a faint, hot flow of gas, seen by the Event Horizon Telescope as a ring. But the bending is real: the far side of the disk is lifted over the hole, and the side coming towards you shines brightest.")}</p>`;
  function setDisk(on) {
    state.disk = on;
    scene.setDisk(on);
    $$('[data-act="disk"]').forEach((b) => b.setAttribute("aria-pressed", String(on)));
    const h = new URLSearchParams(location.hash.slice(1));
    on ? h.set("skive", "1") : h.delete("skive");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
  }
  const actions = {
    disk: () => setDisk(!state.disk),
    follow: () => toggleFollow(),
    release: () => select(null),
    hole: () => select({ kind: "hole" }, true),
    play: (b) => play(Number(b.dataset.shift)),
  };

  function dossierLive(year, mm) {
    const live = $("#live");
    if (!live) return;
    let cells = null;
    if (state.mode === "sentrum" && state.sel?.kind === "star") {
      const s = stars[state.sel.k], r = Math.hypot(...F.sStar(s, year, sp)), v = F.orbitSpeed(sgr.masse, s.a, r);
      cells = [[tr("Fra hullet", "From the hole"), auText(r)], [tr("Fart", "Speed"), `${nf.format(Math.round(v))} km/s`], [tr("Lyset til hullet", "Light to the hole"), lightTime(r)]];
    } else if (state.mode === "kollisjoner" && mm) {
      if (mm.merged) cells = [[tr("Avstand mellom", "Separation"), tr("smeltet sammen", "merged")], [tr("Bølgene", "The waves"), `${nf.format(Math.round(M.rd.f))} Hz, ${tr("dør ut", "fading")}`], [tr("Fart rundt", "Orbital speed"), "–"]];
      else {
        const v = Math.PI * mm.f * mm.a;
        cells = [[tr("Avstand mellom", "Separation"), `${nf.format(Math.round(mm.a))} km`], [tr("Bølgene", "The waves"), `${nf.format(Math.round(mm.f))} Hz`], [tr("Fart rundt", "Orbital speed"), `${nf.format(Math.round((v / C_KMS) * 100))} % ${tr("av lysfarten", "of the speed of light")}`]];
      }
    }
    if (cells) live.innerHTML = cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  // ---------- the sound ----------
  let audio = null, source = null;
  function sound(k, shift) {
    return F.chirpSound(E.m1[k], E.m2[k], E.mf[k], E.z[k], 44100, shift, 4, E.type[k] === "BBH");
  }
  function drawWave(k) {
    const c = $("#wave");
    if (!c) return;
    const s = sound(k, 1), r = Math.min(devicePixelRatio, 2);
    c.width = c.clientWidth * r;
    c.height = c.clientHeight * r;
    const g = c.getContext("2d"), w = c.width, h = c.height, n = s.samples.length;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#fb923c";
    g.lineWidth = r;
    g.beginPath();
    for (let x = 0; x < w; x++) {
      let lo = 0, hi = 0;
      for (let i = Math.floor((x / w) * n); i < Math.floor(((x + 1) / w) * n); i++) {
        lo = Math.min(lo, s.samples[i]);
        hi = Math.max(hi, s.samples[i]);
      }
      g.moveTo(x + 0.5, h / 2 - hi * h * 0.45);
      g.lineTo(x + 0.5, h / 2 - lo * h * 0.45);
    }
    g.stroke();
    $("#wave-note").textContent = EN ? `${s.capped ? "The last " : ""}${nf1.format(s.seconds)} seconds, from ${nf.format(Math.round(s.fStart))} to ${nf.format(Math.round(s.fEnd))} Hz, ` +
      (s.fRing ? `then the new hole rings at ${nf.format(Math.round(s.fRing))} Hz.` : "then it stops: neutron stars are torn apart, and the end is simplified here.")
      : `${s.capped ? "De siste " : ""}${nf1.format(s.seconds)} sekunder, fra ${nf.format(Math.round(s.fStart))} til ${nf.format(Math.round(s.fEnd))} Hz, ` +
      (s.fRing ? `så ringer det nye hullet på ${nf.format(Math.round(s.fRing))} Hz.` : "så slutter det: nøytronstjerner blir revet i stykker, og slutten er forenklet her.");
  }
  function play(shift) {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    source?.stop();
    const s = sound(state.ev, shift);
    const buf = audio.createBuffer(1, s.samples.length, 44100);
    buf.copyToChannel(s.samples, 0);
    source = audio.createBufferSource();
    source.buffer = buf;
    const gain = audio.createGain();
    gain.gain.value = 0.8;
    source.connect(gain).connect(audio.destination);
    source.start();
    L.duck(buf.duration + 0.5);
  }

  // ---------- pointer ----------
  const canvas = $("#gl"), tip = $("#tip");
  function pickAt(x, y, radius) {
    if (state.mode !== "sentrum") return null;
    const year = valueOf(clocks.sentrum);
    const h = scene.nearest(x, y, 1, (k, out) => ((out[0] = out[1] = out[2] = 0), true), radius + 4);
    const s = scene.nearest(x, y, NS, (k, out) => (F.sStar(stars[k], year, out), true), radius);
    if (h.k >= 0 && (s.k < 0 || h.d2 <= s.d2)) return { kind: "hole" };
    return s.k >= 0 ? { kind: "star", k: s.k } : null;
  }
  let down = null, hoverXY = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(e.clientX - r.left, e.clientY - r.top, 9);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sel = pickAt(hoverXY.x - r.left, hoverXY.y - r.top, 7);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    tip.innerHTML = sel.kind === "hole" ? `<b>Sagittarius A*</b><span>${tr("Svart hull, 4,3 millioner solmasser", "Black hole, 4.3 million solar masses")}</span>`
      : `<b>${esc(stars[sel.k].navn)}</b><span>${tr("Rundt på", "Round in")} ${nfs.format(stars[sel.k].P)} ${YRS} · ${tr("nærmest", "closest")} ${auText(stars[sel.k].rp)}</span>`;
  }

  // ---------- search ----------
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  const entries = [{ go: () => goHole(), text: "sagittarius a* sgr a* svart hull sentrum", label: "Sagittarius A*", sub: tr("Det svarte hullet i sentrum av Melkeveien", "The black hole at the centre of the Milky Way") },
    ...stars.map((s, k) => ({ go: () => goStar(k), text: s.navn.toLowerCase(), label: s.navn, sub: `${tr("Stjerne · rundt på", "Star · round in")} ${nfs.format(s.P)} ${YRS}` })),
    ...E.navn.map((n, k) => ({ go: () => goEvent(k), text: `${n} ${E.dato[k]}`.toLowerCase(), label: n, sub: `${TYPE_NAMES[E.type[k]]} · ${nfs.format(E.m1[k])} + ${nfs.format(E.m2[k])} ${SOLM}` }))];
  let hits = [], cursor = 0;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  const closeSearch = () => (search.hidden = true);
  function find(q) {
    q = q.trim().toLowerCase();
    hits = q ? entries.filter((e) => e.text.includes(q)).sort((a, b) => b.text.startsWith(q) - a.text.startsWith(q)).slice(0, 10)
      : [entries[0], ...["S2", "S38", "S55"].map((n) => entries.find((e) => e.label === n)), ...FAMOUS.map(([n]) => entries.find((e) => e.label === n))].filter(Boolean);
    cursor = 0;
    results.innerHTML = hits.length
      ? hits.map((e, k) => `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(e.label)}</span><small>${esc(e.sub)}</small></button></li>`).join("")
      : tr(`<li class="muted empty">Ingen treff blant de ${NS} stjernene og ${NE} kollisjonene.</li>`, `<li class="muted empty">No match among the ${NS} stars and ${NE} mergers.</li>`);
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) => b.setAttribute("aria-selected", String(k === cursor)));
    } else if (e.key === "Enter" && hits[cursor]) {
      closeSearch();
      hits[cursor].go();
    }
  });
  results.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) {
      closeSearch();
      hits[Number(b.dataset.k)].go();
    }
  });
  search.addEventListener("click", (e) => e.target === search && closeSearch());
  function goHole() {
    if (state.mode !== "sentrum") setMode("sentrum", false);
    select({ kind: "hole" }, true);
  }
  function goStar(k) {
    if (state.mode !== "sentrum") setMode("sentrum", false);
    select({ kind: "star", k }, true);
  }
  function goEvent(k) {
    setEvent(k);
    if (state.mode !== "kollisjoner") setMode("kollisjoner");
    else {
      scene.flyTo([0, 0, 0], M.a0 * 3.2);
      updateCharts();
      side();
    }
  }

  // ---------- time controls and keys ----------
  $("#warp").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.now != null) {
      setTime(clk().now ?? 0);
      if (state.mode === "kollisjoner") setTime(0);
      setWarp(state.mode === "sentrum" ? 0 : clk().warp || 1);
    } else setWarp(Number(b.dataset.w));
  });
  const year = $("#year");
  let dragging = false;
  year.addEventListener("input", () => {
    dragging = true;
    setTime(Number(year.value));
  });
  year.addEventListener("change", () => (dragging = false));
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      search.hidden ? openSearch() : closeSearch();
      return;
    }
    if (e.target.closest("input[type=search], textarea")) {
      if (e.key === "Escape") closeSearch();
      return;
    }
    const w = WARPS[state.mode];
    if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === " ") {
      e.preventDefault();
      setWarp(clk().warp === 0 ? clk().before || w[1][0] : 0);
    } else if (["1", "2", "3", "4"].includes(e.key) && w[Number(e.key) - 1]) {
      setWarp(w[Number(e.key) - 1][0]);
    } else if (e.key.toLowerCase() === "f" && state.sel) {
      toggleFollow();
    } else if (e.key.toLowerCase() === "h") {
      goHole();
    } else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
      else if (state.sel) select(null);
      else if (state.mode === "sentrum") scene.flyTo([0, 0, 0], MODE_VIEW.sentrum);
    }
  });
  $("#open-search").addEventListener("click", openSearch);
  $("#open-about").addEventListener("click", () => ($("#about").hidden = false));
  $("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
  $("#toggle-analysis").addEventListener("click", () => {
    const open = document.body.classList.toggle("no-analysis");
    $("#toggle-analysis").setAttribute("aria-pressed", String(!open));
    setTimeout(() => charts?.resize(), 50);
  });
  for (const [id, v] of [["about-stars", NS], ["about-events", NE], ["about-near", meta.naer], ["about-far", meta.galakser]]) $(`#${id}`).textContent = nf.format(v);

  // ---------- start ----------
  charts = new HoleCharts($("#analysis"), (sel) => (sel.kind === "star" ? goStar(sel.k) : goEvent(sel.k)));
  const wantEv = evIndex(params.get("velg") || "");
  if (wantEv >= 0) state.ev = wantEv;
  setMode(params.get("modus") === "kollisjoner" || wantEv >= 0 ? "kollisjoner" : "sentrum", false);
  scene.camera.position.set(0, 1800, 3600);
  const arrived = W.arrival(5);
  if (arrived && !STILL) scene.camera.position.setLength(state.mode === "sentrum" ? 50000 : 1e5 * 0.9);
  W.setupNav(5);
  W.edges({ scene, level: 5, unit: () => (state.mode === "sentrum" ? AU_M : 1000) });

  const clockEl = $("#clock"), statusEl = $("#status"), reticle = $("#reticle"), yearLabel = $("#year-label");
  let tick = 0, lastLive = 0, lastChart = 0, wasMerged = false, flash = 0;
  document.body.classList.add("loaded");
  function frame(now) {
    const c = clk(), v = valueOf(c);
    let mm = null;
    if (state.mode === "sentrum") {
      if (v >= c.max && c.warp > 0) setWarp(0);
      for (let k = 0; k < NS; k++) scene.setMarker(k, F.sStar(stars[k], v, sp));
      scene.setHoles([{ p: [0, 0, 0], rs: RS }]);
      scene.setExact(true);
      scene.setGlow(0.6);
      scene.setHoleMarker(0, scene.pixels([0, 0, 0], F.SHADOW * RS) < 3 ? [0, 0, 0] : null);
      const selP = state.sel ? posOf(state.sel, v, [0, 0, 0]) : null;
      if (selP && state.following) scene.track(selP);
      if (now - lastChart > 2000) {
        updateCharts();
        lastChart = now;
      }
    } else {
      mm = merger(v);
      if (v < 0.05) scene.pushTrails([null, null], true);
      const u = scene.ripple.material.uniforms;
      u.uTau.value = mm.tau;
      u.uPhiRef.value = mm.th;
      const holes = [];
      if (!mm.merged) {
        if (M.m1 >= 3) holes.push({ p: P1, rs: F.RS_KM * M.m1 });
        if (M.m2 >= 3) holes.push({ p: P2, rs: F.RS_KM * M.m2 });
        scene.setHoles(holes);
        scene.setExact(false);
        scene.placeNeutronStar(0, M.m1 < 3 ? P1 : null);
        scene.placeNeutronStar(1, M.m2 < 3 ? P2 : null);
        scene.placeNeutronStar(2, null);
        scene.pushTrails([P1, P2]);
        u.uP1.value.set(P1[0], 0, -P1[1]);
        u.uP2.value.set(P2[0], 0, -P2[1]);
        flash = 0;
      } else {
        if (!wasMerged) flash = 1;
        // Two neutron stars: what was left is uncertain, so it is drawn as a glowing remnant.
        const bns = E.type[M.k] === "BNS";
        scene.setHoles(bns ? [] : [{ p: [0, 0, 0], rs: F.RS_KM * M.mf }]);
        scene.setExact(false);
        scene.placeNeutronStar(0, null);
        scene.placeNeutronStar(1, null);
        scene.placeNeutronStar(2, bns ? [0, 0, 0] : null);
        u.uP1.value.set(0, 0, 0);
        u.uP2.value.set(0, 0, 0);
        u.uM1.value = M.mf;
        u.uM2.value = 0;
      }
      if (!mm.merged && wasMerged) {
        u.uM1.value = M.m1;
        u.uM2.value = M.m2;
      }
      wasMerged = mm.merged;
      flash *= 0.94;
      scene.setGlow(0.6 + flash * 6);
    }
    scene.frame(now);
    if (state.sel && state.mode === "sentrum") {
      const p = posOf(state.sel, v, [0, 0, 0]), s = p && scene.screen(p);
      reticle.hidden = !s || (state.sel.kind === "hole" && scene.pixels([0, 0, 0], F.SHADOW * RS) > 10);
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (now - lastLive > 200) {
      dossierLive(v, mm);
      lastLive = now;
    }
    if (tick % 2 === 0) drawLabels(v, mm);
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      if (state.mode === "sentrum") {
        clockEl.textContent = yearDate(v);
        yearLabel.textContent = Math.abs(v - NOW) < 0.1 ? tr("i dag", "today") : String(Math.floor(v));
        statusEl.textContent = c.warp === 0 ? (Math.abs(v - NOW) < 0.1 ? tr("I DAG", "TODAY") : "PAUSE") : tr("SIMULERT", "SIMULATED");
        statusEl.dataset.state = c.warp === 0 ? (Math.abs(v - NOW) < 0.1 ? "live" : "pause") : "sim";
      } else {
        const ms = mm.tau * 1000;
        clockEl.textContent = mm.merged ? (ms > -50 ? tr("SAMMENSMELTING", "MERGER") : `${nf1.format(-ms)} ms ${tr("etter", "after")}`) : `${nf.format(Math.round(ms))} ms ${tr("før sammensmeltingen", "before the merger")}`;
        yearLabel.textContent = tr(`sakte film, ${nf.format(Math.round(M.slow * c.warp || M.slow))} ganger langsommere`, `slow motion, ${nf.format(Math.round(M.slow * c.warp || M.slow))} times slower`);
        statusEl.textContent = c.warp === 0 ? "PAUSE" : tr("SAKTE FILM", "SLOW MOTION");
        statusEl.dataset.state = c.warp === 0 ? "pause" : "sim";
      }
      if (!dragging) year.value = v;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (state.mode === "sentrum") {
    const want = params.get("velg");
    const k = stars.findIndex((s) => s.navn === want);
    if (want === "Sgr A*") select({ kind: "hole" }, true);
    else if (k >= 0) select({ kind: "star", k }, true);
    else if (!STILL) scene.flyTo([0, 0, 0], MODE_VIEW.sentrum, arrived ? 4200 : 2400);
  } else if (!STILL) scene.flyTo([0, 0, 0], M.a0 * 3.2, arrived ? 4200 : 2400);
  else scene.camera.position.set(0, M.a0, M.a0 * 2.6);
  W.warpReady();
  T.setupTour(5, {
    home() {
      if (state.mode !== "sentrum") setMode("sentrum", false);
      if (state.sel) select(null);
      setWarp(5);
      scene.flyTo([0, 0, 0], MODE_VIEW.sentrum, 3600);
    },
    hole: () => select({ kind: "hole" }, true),
    merger: () => goEvent(evIndex("GW150914")),
  });
  setDisk(state.disk);
  window.__bh = { scene, state, stars, E, select, setMode, setEvent, setWarp, setTime, F, merger: () => M };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

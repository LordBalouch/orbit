/* ORBIT, level 5: the galaxy clusters. Two views: the clusters with measured masses (X-rays and
   Planck) and the optical Abell clusters, and the superclusters they gather in. The galaxies of
   level 4 are in the background. The clock is the light's journey, as on level 4. */

import { KosmosScene } from "./scene.js";
import { lin } from "../sol/scene.js";
import { HoperCharts } from "./charts.js";
import * as K from "./kosmologi.js";
import * as U from "./felles.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { tr, EN } from "../shared/language.ts";

const { $, $$, esc, nf, nf1, nfs, same } = U;
const LEVEL = 6; // the key in warp.js; on the page it is "Nivå 5"
const KATS = [{ name: tr("Røntgen (MCXC)", "X-ray (MCXC)"), one: tr("Galaksehop funnet i røntgen", "Galaxy cluster found in X-rays"), color: "#a78bfa" },
  { name: "Planck (PSZ2)", one: tr("Galaksehop funnet av Planck", "Galaxy cluster found by Planck"), color: "#22d3ee" },
  { name: tr("Abell (optisk)", "Abell (optical)"), one: tr("Abell-hop", "Abell cluster"), color: "#94a3b8" }];
const LOCKED = tr("Mål låst", "Target locked");
const SUPERW = tr("Superhop", "Supercluster"), CLW = tr("hoper", "clusters");
const MODE_VIEW = { hoper: 2600, superhoper: 900 };
const RINGS_MLY = [100, 300, 1000, 3000, 10000];
const SUPER_COLOR = "#fde68a";
const mass = (m) => `${nfs.format(m * 100)} ${TRILL}`;
const TRILL = tr("billioner solmasser", "trillion solar masses");
const comma = (s) => (EN ? s : s.replace(".", ","));
// R500 from M500: the radius inside which the mean density is 500 times the critical density
// (taken at today's value, which is close enough for a drawing).
const RHO_C = 1.27e11; // solar masses per Mpc^3 for H0 = 67.7
const r500 = (m14) => Math.cbrt((3 * m14 * 1e14) / (4 * Math.PI * 500 * RHO_C));

async function main() {
  if (U.STILL) document.body.classList.add("still");
  const get = async (path) => {
    const r = await fetch(`data/${path}.json`);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json();
  };
  const [meta, C, S, B] = await Promise.all(["kosmos/meta", "kosmos/hoper", "kosmos/superhoper", "galakser/store"].map(get));
  const params = new URLSearchParams(location.hash.slice(1));

  // ---------- data ----------
  const n = C.x.length;
  C.t = new Float32Array(n);
  C.d = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    C.t[i] = K.lookback(C.rs[i]);
    C.d[i] = Math.hypot(C.x[i], C.y[i], C.z[i]);
  }
  const byAco = new Map();
  for (let i = 0; i < n; i++) if (C.aco[i] && !byAco.has(C.aco[i])) byAco.set(C.aco[i], i);
  const superOf = new Map();
  S.forEach((s, j) => {
    s.t = K.lookback(s.rs);
    s.d = Math.hypot(...s.c);
    s.size = (s.dmax || 0) * K.MLY;
    for (const m of s.hoper) superOf.set(m.slice(0, 5), j);
  });
  const NS = S.length;
  // The galaxies of level 4, moved to the distances of this universe.
  const nB = B.x.length, gal = new Float32Array(nB * 3), galAge = new Float32Array(nB);
  for (let i = 0; i < nB; i++) {
    const r = Math.hypot(B.x[i], B.y[i], B.z[i]) || 1, z = B.cz[i] / K.C_KMS, d = K.comoving(z);
    gal[i * 3] = (B.x[i] / r) * d; gal[i * 3 + 1] = (B.y[i] / r) * d; gal[i * 3 + 2] = (B.z[i] / r) * d;
    galAge[i] = K.lookback(z);
  }

  // ---------- scene ----------
  const scene = new KosmosScene($("#gl"), { still: U.STILL, maxDistance: 12000 });
  scene.setGrid(RINGS_MLY.map((v) => v / K.MLY));
  scene.setGalaxies("gal", nB, gal, new Float32Array(nB), new Float32Array(nB * 3).fill(0.32), new Float32Array(nB).fill(1.1), galAge);
  {
    const pos = new Float32Array(n * 3), rad = new Float32Array(n), col = new Float32Array(n * 3), min = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([C.x[i], C.y[i], C.z[i]], i * 3);
      rad[i] = C.M[i] != null ? r500(C.M[i]) : 0.9;
      col.set(lin(KATS[C.kat[i]].color), i * 3);
      min[i] = C.M[i] != null ? Math.max(1.8, Math.min(7.5, 2.2 + Math.log10(C.M[i] / 0.1) * 2)) : 1.6;
    }
    scene.setGalaxies("hop", n, pos, rad, col, min, C.t);
  }
  // Superclusters: a line from each member to the centre.
  {
    const seg = [];
    for (const s of S) for (const m of s.m) seg.push(...m, ...s.c);
    scene.setLines("super", new Float32Array(seg), SUPER_COLOR, 0.28);
  }
  // Markers: 0 the selected cluster, then the supercluster centres.
  const mColors = new Float32Array((1 + NS) * 3), mSizes = new Float32Array(1 + NS);
  S.forEach((s, j) => mColors.set(lin(SUPER_COLOR), (1 + j) * 3));
  scene.setMarkers(mColors, mSizes);
  S.forEach((s, j) => scene.setMarker(1 + j, s.c));

  // ---------- the light's journey ----------
  const U_MAX = Math.log10(Math.max(...C.t) * 1.02);
  const clock = U.lightClock(-2, U_MAX);

  // ---------- filters ----------
  const state = { mode: "hoper", sel: null, following: false, kat: null, mz: null, mass: null, time: null, srich: null, ssize: null };
  function pass(i, except) {
    if (except !== "kat" && state.kat != null && C.kat[i] !== state.kat) return false;
    if (except !== "mass" && state.mass && !(C.M[i] != null && C.M[i] >= state.mass[0] && C.M[i] < state.mass[1])) return false;
    if (except !== "time" && state.time && !(C.t[i] >= state.time[0] && C.t[i] < state.time[1])) return false;
    if (except !== "mz" && state.mz) {
      const r = state.mz;
      if (C.M[i] == null || C.t[i] < r.t[0] || C.t[i] > r.t[1] || C.M[i] < Math.min(...r.m) || C.M[i] > Math.max(...r.m)) return false;
    }
    return true;
  }
  function passS(j, except) {
    const s = S[j];
    if (except !== "srich" && state.srich && !(s.n >= state.srich[0] && s.n < state.srich[1])) return false;
    if (except !== "ssize" && state.ssize) {
      const r = state.ssize;
      if (s.t < r.t[0] || s.t > r.t[1] || s.size < Math.min(...r.d) || s.size > Math.max(...r.d)) return false;
    }
    return true;
  }
  const vis = new Float32Array(n), visS = new Uint8Array(NS);
  let charts = null;
  function apply() {
    if (state.mode === "hoper") {
      let shown = 0;
      for (let i = 0; i < n; i++) shown += vis[i] = pass(i, null) ? 1 : 0;
      scene.setGalaxyVisible("hop", vis);
      $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(n)} ${tr("galaksehoper", "galaxy clusters")}`;
      charts?.updateClusters({ C, n, pass, groups: KATS, kat: state.kat });
    } else {
      let shown = 0;
      for (let j = 0; j < NS; j++) shown += visS[j] = passS(j, null) ? 1 : 0;
      for (let j = 0; j < NS; j++) mSizes[1 + j] = visS[j] ? Math.min(14, 4 + S[j].n * 0.35) : 0;
      scene.setMarkerSizes(mSizes);
      $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(NS)} ${tr("superhoper", "superclusters")}`;
      charts?.updateSuper({ S, pass: passS });
    }
    legend();
    chips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(apply, 30);
  };
  function legend() {
    if (state.mode !== "hoper") {
      $("#legend").innerHTML = `<button type="button" class="lg" aria-pressed="true"><i style="background:${SUPER_COLOR}"></i>${tr("Superhoper", "Superclusters")}<span>${nf.format(NS)}</span></button>`;
      return;
    }
    $("#legend").innerHTML = KATS.map((g, k) => `<button type="button" class="lg" data-type="${k}" aria-pressed="${state.kat == null || state.kat === k}"><i style="background:${g.color}"></i>${esc(g.name)}<span>${nf.format(meta.per_kat[k])}</span></button>`).join("");
  }
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-type]");
    if (!b) return;
    const k = Number(b.dataset.type);
    state.kat = state.kat === k ? null : k;
    apply();
  });
  const FILTERS = { hoper: ["mz", "mass", "time", "kat"], superhoper: ["srich", "ssize"] };
  function chips() {
    const c = [], r2 = (a) => `${nf1.format(a[0])}–${nf1.format(a[1])}`;
    if (state.mode === "hoper") {
      if (state.mz) c.push(["mz", tr("Utsnitt av masse og avstand", "Selection of mass and distance")]);
      if (state.mass) c.push(["mass", `${tr("Masse", "Mass")} ${nfs.format(state.mass[0] * 100)}–${nfs.format(state.mass[1] * 100)} ${TRILL}`]);
      if (state.time) c.push(["time", `${tr("Lyset brukte", "Light took")} ${r2(state.time)} ${tr("mrd. år", "billion years")}`]);
      if (state.kat != null) c.push(["kat", KATS[state.kat].name]);
    } else {
      if (state.srich) c.push(["srich", `${nf.format(state.srich[0])}–${nf.format(state.srich[1])} hoper`]);
      if (state.ssize) c.push(["ssize", tr("Utsnitt av størrelse og avstand", "Selection of size and distance")]);
    }
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`).join("") +
      (c.length > 1 ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Reset")}</button>` : "");
  }
  function clearFilters(keys) {
    for (const k of keys) {
      state[k] = null;
      charts?.clearBrush(k);
    }
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (!b) return;
    clearFilters(b.dataset.clear === "all" ? FILTERS[state.mode] : [b.dataset.clear]);
    apply();
  });

  // ---------- modes ----------
  function setMode(mode, fly = true) {
    state.mode = mode;
    const h = new URLSearchParams(location.hash.slice(1));
    mode === "hoper" ? h.delete("modus") : h.set("modus", mode);
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    document.body.dataset.mode = mode;
    scene.setGalaxyDim("hop", mode === "hoper" ? 0.9 : 0.35);
    scene.setLinesAlpha("super", mode === "superhoper" ? 1 : 0);
    if (mode === "hoper") {
      for (let j = 0; j < NS; j++) mSizes[1 + j] = 0;
      scene.setMarkerSizes(mSizes);
    }
    if (fly && !state.sel) scene.flyTo([0, 0, 0], MODE_VIEW[mode]);
    apply();
    setTimeout(() => charts?.resize(), 30);
    side();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b && b.dataset.mode !== state.mode) {
      if (state.sel) select(null);
      setMode(b.dataset.mode);
    }
  });

  // ---------- names and labels ----------
  // Display names: the data's names are Norwegian and are the keys in links.
  const hName = (i) => (EN && C.en[i] ? C.en[i] : C.navn[i]);
  const sName = (j) => (EN && S[j].en ? S[j].en : S[j].navn);
  const nameOf = (sel) => (sel.kind === "super" ? sName(sel.k) || `${SUPERW} MSCC ${S[sel.k].nr}` : hName(sel.k) || C.id[sel.k]);
  function posOf(sel, out = [0, 0, 0]) {
    if (sel.kind === "super") {
      const c = S[sel.k].c;
      out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    } else {
      out[0] = C.x[sel.k]; out[1] = C.y[sel.k]; out[2] = C.z[sel.k];
    }
    return out;
  }
  const L = U.labeller(scene);
  const famous = [];
  for (let i = 0; i < n; i++) if (C.en[i]) famous.push(i);
  const heavy = [];
  for (let i = 0; i < n; i++) if (!C.en[i] && C.M[i] != null && C.navn[i]) heavy.push(i);
  heavy.sort((a, b) => C.M[b] - C.M[a]);
  const hopLabels = [...famous, ...heavy.slice(0, 60)].map((i) => ({ sel: { kind: "hop", k: i }, el: L.mk(hName(i), famous.includes(i) ? "sun" : "planet") }));
  const superOrder = S.map((s, j) => j).sort((a, b) => !!S[b].navn - !!S[a].navn || S[b].n - S[a].n);
  const superLabels = superOrder.slice(0, 40).map((j) => ({ sel: { kind: "super", k: j }, el: L.mk(sName(j) || `MSCC ${S[j].nr}`, S[j].navn ? "sun" : "planet") }));
  const ringLabels = RINGS_MLY.map((v) => ({ p: [0, -v / K.MLY, 0], el: L.mk(v < 1000 ? `${nf.format(v)} ${tr("millioner lysår", "million light years")}` : `${nf.format(v / 1000)} ${tr("milliarder lysår", "billion light years")}`, "dwarf") }));
  const home = { el: L.mk(tr("Melkeveien", "Milky Way"), "sun") };
  const lani = { el: L.mk(tr("Laniakea, vår superhop", "Laniakea, our supercluster"), "dwarf") };
  const selLabel = { el: L.mk("", "planet") };
  function drawLabels() {
    L.begin([...hopLabels, ...superLabels, ...ringLabels, home, lani, selLabel]);
    const viewD = scene.camera.position.distanceTo(scene.controls.target);
    if (state.sel) {
      selLabel.el.textContent = nameOf(state.sel);
      L.put(selLabel, posOf(state.sel), true);
    }
    L.put(home, [0, 0, 0], true);
    // The Great Attractor, roughly the middle of Laniakea, towards the Norma cluster.
    if (viewD < 1500) L.put(lani, [43, -57, 11]);
    let shown = 0;
    for (const l of state.mode === "hoper" ? hopLabels : superLabels) {
      if (shown > 30) break;
      if (same(l.sel, state.sel)) continue;
      if (l.sel.kind === "hop" && !vis[l.sel.k]) continue;
      if (l.sel.kind === "super" && !visS[l.sel.k]) continue;
      if (L.put(l, posOf(l.sel))) shown++;
    }
    for (const r of ringLabels) if (-r.p[1] > viewD * 0.04 && -r.p[1] < viewD * 1.6) L.put(r, r.p);
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const keyOf = (sel) => (sel.kind === "super" ? `super:${S[sel.k].navn || S[sel.k].nr}` : C.navn[sel.k] || C.id[sel.k]);
  function fromKey(key) {
    if (!key) return null;
    if (key.startsWith("super:")) {
      const v = key.slice(6), j = S.findIndex((s) => s.navn === v || String(s.nr) === v);
      return j >= 0 ? { kind: "super", k: j } : null;
    }
    const lk = key.toLowerCase();
    for (let i = 0; i < n; i++) if ((C.navn[i] || "").toLowerCase() === lk || C.id[i].toLowerCase() === lk) return { kind: "hop", k: i };
    return null;
  }
  function select(sel, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    const own = sel?.kind === "hop";
    mSizes[0] = own ? 7 : 0;
    if (own) mColors.set(lin(KATS[C.kat[sel.k]].color), 0);
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
    scene.setMarker(0, own ? posOf(sel) : null);
    if (!sel) return side();
    dossier(sel);
    if (fly) {
      const p = posOf(sel);
      scene.flyTo(p, sel.kind === "super" ? Math.max(60, (S[sel.k].dmax || 40) * 2.2) : Math.max(14, C.d[sel.k] * 0.03));
      toggleFollow(true);
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel;
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
    });
    scene.setPivot(state.following ? { minDistance: 1e-3, follow: true } : { minDistance: 1e-3 });
  }
  const lightNote = (t) => {
    const e = K.historyAt(t);
    return tr(`Lyset vi ser fra den nå, dro for ${K.gyrText(t)} siden, da universet var ${K.ageThen(t)} gammelt${e ? `, ${e}` : ""}.`,
      `The light we see from it now set out ${K.gyrText(t)} ago, when the universe was ${K.ageThen(t)} old${e ? `, ${e}` : ""}.`);
  };
  function dossier(sel) {
    panel.hidden = false;
    const still = () => same(state.sel, sel);
    if (sel.kind === "super") {
      const s = S[sel.k];
      const members = s.hoper.map((a) => byAco.get(a.slice(0, 5))).filter((i) => i != null);
      const named = members.filter((i) => C.navn[i]).slice(0, 14);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${SUPERW}</div><h2>${esc(nameOf(sel))}</h2>
        ${s.navn ? `<div class="sub mono">MSCC ${s.nr}</div>` : ""}
        ${U.cells([[tr("Avstand", "Distance"), K.mpcText(s.d)], [tr("Hoper", "Clusters"), nf.format(s.n)], [tr("Lengde", "Length"), `${nf.format(Math.round(s.size))} ${tr("millioner lysår", "million light years")}`]])}${U.buttons(state.following)}
        <p class="muted">${esc(lightNote(s.t))}</p>
        ${U.facts([
          [tr("Rødforskyvning", "Redshift"), `z = ${comma(s.rs.toFixed(3))}`],
          [tr("Lengde", "Length"), tr(`${nf.format(Math.round(s.size))} millioner lysår mellom de to hopene som er lengst fra hverandre`, `${nf.format(Math.round(s.size))} million light years between the two clusters furthest apart`)],
          [tr("Kilde", "Source"), tr("Main SuperCluster Catalogue (Chow-Martínez mfl. 2014)", "Main SuperCluster Catalogue (Chow-Martínez et al. 2014)")],
        ])}
        ${named.length ? `<div class="kicker" style="margin-top:12px">${tr("Hoper i den", "Clusters in it")}</div><ul class="list">${named.map((i) => `<li><button type="button" data-pick="hop:${i}"><span>${esc(hName(i))}</span><small>${C.M[i] != null ? mass(C.M[i]) : "Abell"}</small></button></li>`).join("")}</ul>` : ""}
        <div id="wiki" class="wiki"></div>`;
      U.story(s.en ? [["no", s.en], ["en", s.en, "fra engelsk Wikipedia"]] : [], s.navn ? tr("Fant ingen artikkel.", "No article found.") : tr("Denne superhopen har ikke noe eget navn, bare et nummer i katalogen.", "This supercluster has no name of its own, only a catalogue number."), still);
      return;
    }
    const i = sel.k, t = C.t[i], m = C.M[i], sj = C.aco[i] ? superOf.get(C.aco[i]) : undefined;
    const how = (EN ? ["The mass is computed from how brightly the hot gas shines in X-rays.", "The mass is computed from the shadow the cluster casts in the background radiation.", "Found by counting galaxies on photographs. The mass is not measured."]
      : ["Massen er regnet fra hvor sterkt den varme gassen lyser i røntgen.", "Massen er regnet fra skyggen hopen kaster i bakgrunnsstrålingen.", "Funnet ved å telle galakser på fotografier. Massen er ikke målt."])[C.kat[i]];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${esc(KATS[C.kat[i]].one)}</div><h2>${esc(nameOf(sel))}</h2>
      ${C.navn[i] ? `<div class="sub mono">${esc(C.id[i])}</div>` : ""}
      ${U.cells([[tr("Avstand", "Distance"), K.mpcText(C.d[i])], [tr("Lyset bruker", "Light takes"), K.gyrText(t)], [tr("Solmasser", "Solar masses"), m != null ? `${nfs.format(m * 100)} ${tr("bill.", "trillion")}` : "–"]])}${U.buttons(state.following, sj != null ? `<button type="button" class="btn" data-act="super">${tr("Superhopen", "The supercluster")}</button>` : "")}
      <p class="muted">${esc(lightNote(t))}</p>
      ${U.facts([
        m != null ? [tr("Masse", "Mass"), `${mass(m)} <span class="muted">(${nf.format(Math.round((m * 1e14) / 1.2e12))} ${tr("ganger Melkeveien med mørk materie", "times the Milky Way with its dark matter")})</span>`, true] : null,
        [tr("Rødforskyvning", "Redshift"), `z = ${comma(C.rs[i].toFixed(4))}`],
        [tr("Hvordan", "How"), how],
        sj != null ? [tr("Superhop", "Supercluster"), sName(sj) || `MSCC ${S[sj].nr}`] : null,
        [tr("Kilde", "Source"), [tr("MCXC (Piffaretti mfl. 2011)", "MCXC (Piffaretti et al. 2011)"), "Planck PSZ2 (2016)", tr("Abell-katalogen, via MSCC (2014)", "The Abell catalogue, via MSCC (2014)")][C.kat[i]]],
      ])}
      <div id="wiki" class="wiki"></div>`;
    const aco = C.aco[i];
    U.story(C.en[i] ? [["no", C.en[i]], ["en", C.en[i], "fra engelsk Wikipedia"]] : aco ? [["en", `Abell ${Number(aco.slice(1))}`, "fra engelsk Wikipedia"]] : [],
      tr("Ingen artikkel om denne hopen.", "No article about this cluster."), still);
  }
  function side() {
    if (state.sel) return;
    panel.hidden = false;
    if (state.mode === "hoper") {
      const list = famous.slice().sort((a, b) => C.d[a] - C.d[b]);
      panel.innerHTML = `<div class="kicker">${tr("Galaksehopene", "The galaxy clusters")}</div><h2>${nf.format(n)} ${tr("hoper ut til", "clusters out to")} ${nf1.format((Math.max(...C.d) * K.MLY) / 1000)} ${tr("milliarder lysår", "billion light years")}</h2>
        <p class="muted">${tr("En galaksehop er hundrevis eller tusenvis av galakser som holdes sammen av tyngdekraften, i en sky av glovarm gass. Det meste av massen er mørk materie. Størrelsen på prikkene følger massen.", "A galaxy cluster is hundreds or thousands of galaxies held together by gravity, in a cloud of searing hot gas. Most of the mass is dark matter. The size of the dots follows the mass.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("Kjente hoper", "Well-known clusters")}</div>
        <ul class="list">${list.map((i) => `<li><button type="button" data-pick="hop:${i}"><span>${esc(hName(i))}</span><small>${K.mpcText(C.d[i])}</small></button></li>`).join("")}</ul>`;
    } else {
      const list = S.map((s, j) => j).filter((j) => S[j].navn).sort((a, b) => S[a].d - S[b].d);
      panel.innerHTML = `<div class="kicker">${tr("Superhopene", "The superclusters")}</div><h2>${nf.format(NS)} ${tr("superhoper ut til 2 milliarder lysår", "superclusters out to 2 billion light years")}</h2>
        <p class="muted">${tr("Hopene samler seg i superhoper, de største strukturene i universet. De er ikke bundet sammen: universet utvider seg raskere enn tyngdekraften rekker å trekke dem sammen. Linjene går fra hver hop inn til midten av superhopen sin.", "Clusters gather in superclusters, the largest structures in the universe. They are not bound: the universe expands faster than gravity can pull them together. The lines run from each cluster in to the middle of its supercluster.")}</p>
        <p class="muted">${tr("Vi bor i <b>Laniakea</b>, en superhop på 520 millioner lysår med 100 000 galakser. Grensen er funnet fra hvordan galaksene beveger seg, og den er ikke i katalogen her.", "We live in <b>Laniakea</b>, a supercluster 520 million light years across with 100,000 galaxies. Its border is found from how the galaxies move, and it is not in the catalogue here.")}</p>
        <div class="kicker" style="margin-top:12px">${tr("Navngitte superhoper", "Named superclusters")}</div>
        <ul class="list">${list.map((j) => `<li><button type="button" data-pick="super:${j}"><span>${esc(sName(j))}</span><small>${nf.format(S[j].n)} ${CLW} · ${K.mpcText(S[j].d)}</small></button></li>`).join("")}</ul>`;
    }
  }
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      goTo({ kind, k: Number(k) });
    }
    const act = e.target.closest("[data-act]");
    if (act) {
      ({
        follow: () => toggleFollow(),
        release: () => select(null),
        super: () => goTo({ kind: "super", k: superOf.get(C.aco[state.sel.k]) }),
      })[act.dataset.act]?.();
    }
  });
  function goTo(sel) {
    const mode = sel.kind === "super" ? "superhoper" : "hoper";
    if (mode !== state.mode) {
      state.sel = null;
      setMode(mode, false);
    }
    clearFilters(FILTERS[mode]);
    if (mode === "hoper") state.kat = null;
    apply();
    select(sel, true);
  }

  // ---------- pointer, search, keys ----------
  const hover = U.setupPointer({
    state, select,
    pick(x, y, radius) {
      if (state.mode === "superhoper") {
        const s = scene.nearest(x, y, NS, (j, out) => (visS[j] ? (posOf({ kind: "super", k: j }, out), true) : false), radius + 4);
        return s.k >= 0 ? { kind: "super", k: s.k } : null;
      }
      const s = scene.nearest(x, y, n, (i, out) => (vis[i] ? (posOf({ kind: "hop", k: i }, out), true) : false), radius + 2);
      return s.k >= 0 ? { kind: "hop", k: s.k } : null;
    },
    tipOf: (sel) => (sel.kind === "super" ? [nameOf(sel), `${SUPERW} · ${nf.format(S[sel.k].n)} ${CLW} · ${K.mpcText(S[sel.k].d)}`]
      : [nameOf(sel), `${C.M[sel.k] != null ? mass(C.M[sel.k]) + " · " : ""}${K.mpcText(C.d[sel.k])}`]),
  });
  const entries = [];
  for (let i = 0; i < n; i++) {
    entries.push({ sel: { kind: "hop", k: i }, text: `${C.navn[i]} ${C.id[i]} ${C.en[i]} ${C.aco[i]}`.toLowerCase(), label: hName(i) || C.id[i],
      sub: `${KATS[C.kat[i]].one} · ${K.mpcText(C.d[i])}` });
  }
  S.forEach((s, j) => entries.push({ sel: { kind: "super", k: j }, text: `superhop supercluster ${s.navn} ${s.en} mscc ${s.nr}`.toLowerCase(), label: sName(j) || `${SUPERW} MSCC ${s.nr}`,
    sub: `${SUPERW} · ${nf.format(s.n)} ${CLW} · ${K.mpcText(s.d)}` }));
  const search = U.setupSearch(entries, (EN ? ["Coma Cluster", "Virgo Cluster", "Perseus Cluster", "Bullet Cluster", "Abell 1689", "Shapley Supercluster", "Hercules Supercluster"]
    : ["Comahopen", "Virgohopen", "Perseushopen", "Kulehopen", "Abell 1689", "Shapley-superhopen", "Herkules-superhopen"]), goTo);
  U.setupKeys({
    search, clock,
    follow: () => state.sel && toggleFollow(),
    escape: () => (state.sel ? select(null) : scene.flyTo([0, 0, 0], MODE_VIEW[state.mode])),
  });
  U.setupPanels(() => charts);
  $("#about-n").textContent = nf.format(n);
  $("#about-m").textContent = nf.format(meta.med_masse);
  $("#about-s").textContent = nf.format(NS);

  // ---------- charts ----------
  charts = new HoperCharts($("#analysis"), (key, value) => {
    if (key === "kat") state.kat = state.kat === value ? null : value;
    else state[key] = value;
    applySoon();
  });
  setMode(params.get("modus") === "superhoper" ? "superhoper" : "hoper", false);
  scene.camera.position.set(0, 400, 800);
  scene.setPivot({ minDistance: 1e-3 });
  const arrived = W.arrival(LEVEL);
  if (arrived && !U.STILL) scene.camera.position.setLength(arrived.dir === "out" ? 120 : 11000);
  W.setupNav(LEVEL);
  const viewD = () => scene.camera.position.distanceTo(scene.controls.target);
  W.edges({ scene, level: LEVEL, unit: 3.0856775814913673e22,
    out: { to: 7, at: () => viewD() >= scene.controls.maxDistance * 0.95 },
    inn: { to: 4, at: () => scene.camera.position.length() <= 40 } });

  // ---------- the frame ----------
  const clockEl = $("#clock"), statusEl = $("#status"), reticle = $("#reticle"), yearLabel = $("#year-label"), year = $("#year");
  let tick = 0;
  document.body.classList.add("loaded");
  function frame(now) {
    const u = clock.now();
    if (u >= U_MAX && clock.warp > 0) clock.setWarp(0);
    const t = Math.pow(10, u), all = clock.all();
    scene.setAge(all ? 1e9 : t);
    scene.setLightSphere(all ? 0 : K.comovingAtLookback(t));
    // The galaxies: a faint haze from afar, clear round a cluster up close.
    const vd = scene.camera.position.distanceTo(scene.controls.target);
    scene.setGalaxyDim("gal", Math.max(state.mode === "hoper" ? 0.1 : 0.16, Math.min(0.6, 0.6 - (Math.log10(vd) - 1.5) * 0.4)));
    const selP = state.sel ? posOf(state.sel) : null;
    if (selP && state.following) scene.track(selP);
    scene.frame(now);
    if (state.sel) {
      const s = selP && scene.screen(selP);
      reticle.hidden = !s;
      if (s) reticle.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
    if (tick % 2 === 0) drawLabels();
    if (++tick % 4 === 0) hover();
    if (tick % 6 === 0) {
      if (all) {
        clockEl.textContent = tr("alt lys som har nådd oss", "all the light that has reached us");
        yearLabel.textContent = tr("i dag", "today");
      } else {
        clockEl.textContent = `${tr("lys som har reist i", "light that has travelled for")} ${K.gyrText(t)}`;
        yearLabel.textContent = K.historyAt(t) || K.gyrText(t);
      }
      statusEl.textContent = clock.warp > 0 ? tr("LYSET REISER", "LIGHT TRAVELLING") : all ? tr("I DAG", "TODAY") : "PAUSE";
      statusEl.dataset.state = clock.warp > 0 ? "sim" : all ? "live" : "pause";
      if (!clock.dragging) year.value = u;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (!params.get("velg")) scene.flyTo([0, 0, 0], MODE_VIEW[state.mode], arrived ? 4200 : 2400);
  W.warpReady();
  T.setupTour(LEVEL, {
    home() {
      if (state.sel) select(null);
      if (state.mode !== "hoper") setMode("hoper", false);
      scene.flyTo([0, 0, 0], MODE_VIEW.hoper, 4200);
    },
    coma: () => goTo(fromKey("Comahopen")),
    shapley: () => goTo(fromKey("super:Shapley-superhopen")),
  });
  const want = fromKey(params.get("velg"));
  if (want) goTo(want);
  window.__hoper = { scene, state, C, S, select, setMode, apply };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

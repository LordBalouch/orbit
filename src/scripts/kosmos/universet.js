/* ORBIT, level 6: the observable universe. Everything we can see, at the distance it is now:
   the galaxies of level 4, the clusters of level 5, 150 000 quasars out to redshift 7, and the
   microwave background as a shell at 45 billion light years, inside the edge of what light has
   had time to bring us. The clock is the light's journey, back to the Big Bang. */

import { KosmosScene } from "./scene.js";
import { lin } from "../sol/scene.js";
import { UniversCharts } from "./charts.js";
import * as K from "./kosmologi.js";
import * as U from "./felles.js";
import * as W from "../shared/warp.ts";
import * as T from "../shared/tour.ts";
import { tr, EN, cite } from "../shared/language.ts";

const { $, $$, esc, nf, same } = U;
const LEVEL = 7; // the key in warp.js; on the page it is "Nivå 6"
const VIEW = 36000;
const CMBW = tr("Bakgrunnsstrålingen", "The background radiation");
const LOCKED = tr("Mål låst", "Target locked"), CLUSTER = tr("Galaksehop", "Galaxy cluster");
const LAYERS = { gal: { name: tr("Galakser", "Galaxies"), color: "#94a3b8" }, hop: { name: tr("Galaksehoper", "Galaxy clusters"), color: "#a78bfa" },
  qso: { name: tr("Kvasarer", "Quasars"), color: "#f472b6" }, cmb: { name: CMBW, color: "#38bdf8" } };
const RINGS_GLY = [1, 5, 10, 20, 30, 40];
// Quasar colours by redshift: near ones blue, far ones red.
const QSTOPS = [[0, "#7dd3fc"], [1.5, "#a78bfa"], [2.5, "#f472b6"], [4, "#fb7185"], [6, "#ef4444"]];
function qColor(z) {
  let k = 1;
  while (k < QSTOPS.length - 1 && QSTOPS[k][0] < z) k++;
  const [z0, c0] = QSTOPS[k - 1], [z1, c1] = QSTOPS[k], f = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
  const a = lin(c0), b = lin(c1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const zText = (z) => `z = ${EN ? z.toFixed(z < 1 ? 3 : 2) : z.toFixed(z < 1 ? 3 : 2).replace(".", ",")}`;

async function main() {
  if (U.STILL) document.body.classList.add("still");
  const get = async (path) => {
    const r = await fetch(`data/${path}.json`);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json();
  };
  const [meta, C, B, LM, qbuf] = await Promise.all(["kosmos/meta", "kosmos/hoper", "galakser/store", "kosmos/landemerker"].map(get)
    .concat(fetch("data/kosmos/kvasarer.bin").then((r) => {
      if (!r.ok) throw new Error(`kvasarer: ${r.status}`);
      return r.arrayBuffer();
    })));
  const params = new URLSearchParams(location.hash.slice(1));

  // ---------- data ----------
  const dv = new DataView(qbuf), nQ = qbuf.byteLength / 8;
  const Q = { n: nQ, pos: new Float32Array(nQ * 3), z: new Float32Array(nQ), t: new Float32Array(nQ), d: new Float32Array(nQ), l: new Float32Array(nQ), b: new Float32Array(nQ) };
  for (let i = 0; i < nQ; i++) {
    const x = dv.getInt16(i * 8, true) / 2, y = dv.getInt16(i * 8 + 2, true) / 2, z = dv.getInt16(i * 8 + 4, true) / 2;
    Q.pos[i * 3] = x; Q.pos[i * 3 + 1] = y; Q.pos[i * 3 + 2] = z;
    Q.z[i] = dv.getUint16(i * 8 + 6, true) / 2000;
    Q.t[i] = K.lookback(Q.z[i]);
    const r = Math.hypot(x, y, z);
    Q.d[i] = r;
    Q.l[i] = (Math.atan2(y, x) * 180) / Math.PI;
    Q.b[i] = (Math.asin(z / r) * 180) / Math.PI;
  }
  const nC = C.x.length, cPos = new Float32Array(nC * 3), cAge = new Float32Array(nC);
  for (let i = 0; i < nC; i++) {
    cPos.set([C.x[i], C.y[i], C.z[i]], i * 3);
    cAge[i] = K.lookback(C.rs[i]);
  }
  const nB = B.x.length, gal = new Float32Array(nB * 3), galAge = new Float32Array(nB);
  for (let i = 0; i < nB; i++) {
    const r = Math.hypot(B.x[i], B.y[i], B.z[i]) || 1, z = B.cz[i] / K.C_KMS, d = K.comoving(z);
    gal[i * 3] = (B.x[i] / r) * d; gal[i * 3 + 1] = (B.y[i] / r) * d; gal[i * 3 + 2] = (B.z[i] / r) * d;
    galAge[i] = K.lookback(z);
  }
  const marks = LM.filter((m) => m.rs > 0);
  const deep = LM.find((m) => !m.rs);

  // ---------- scene ----------
  const scene = new KosmosScene($("#gl"), { still: U.STILL, maxDistance: 90000, far: 4e5 });
  scene.setGrid(RINGS_GLY.map((v) => (v * 1000) / K.MLY));
  scene.setCmb("img/kosmos/cmb.jpg", K.CMB);
  scene.setHorizon(K.HORIZON);
  scene.setGalaxies("gal", nB, gal, new Float32Array(nB), new Float32Array(nB * 3).fill(0.4), new Float32Array(nB).fill(1.1), galAge);
  scene.setGalaxies("hop", nC, cPos, new Float32Array(nC), new Float32Array(nC * 3).map((_, k) => lin(LAYERS.hop.color)[k % 3]), new Float32Array(nC).fill(1.6), cAge);
  {
    const col = new Float32Array(nQ * 3);
    for (let i = 0; i < nQ; i++) col.set(qColor(Q.z[i]), i * 3);
    scene.setGalaxies("qso", nQ, Q.pos, new Float32Array(nQ), col, new Float32Array(nQ).fill(1.3), Q.t);
  }
  // Markers: 0 the selected quasar, then the landmarks.
  const NM = marks.length, mColors = new Float32Array((1 + NM) * 3), mSizes = new Float32Array(1 + NM);
  marks.forEach((m, k) => {
    mColors.set(lin("#fde68a"), (1 + k) * 3);
    mSizes[1 + k] = 9;
  });
  scene.setMarkers(mColors, mSizes);
  marks.forEach((m, k) => scene.setMarker(1 + k, m.p));
  // A line from us towards the Hubble Ultra Deep Field, out to the edge.
  if (deep) scene.setLines("deep", new Float32Array([0, 0, 0, ...deep.p]), "#fde68a", 0.35);

  // ---------- the light's journey ----------
  const U_MAX = Math.log10(K.AGE);
  const clock = U.lightClock(-2, U_MAX);

  // ---------- layers and filters ----------
  const state = { sel: null, following: false, layers: { gal: true, hop: true, qso: true, cmb: true }, qz: null, qsky: null };
  function pass(i, except) {
    if (except !== "qz" && state.qz && !(Q.z[i] >= state.qz[0] && Q.z[i] < state.qz[1])) return false;
    if (except !== "qsky" && state.qsky) {
      const s = state.qsky;
      if (Q.l[i] < Math.min(...s.l) || Q.l[i] > Math.max(...s.l) || Q.b[i] < Math.min(...s.b) || Q.b[i] > Math.max(...s.b)) return false;
    }
    return true;
  }
  const visQ = new Float32Array(nQ);
  // A sample of the quasars for the sky chart: 25 000 is plenty to see the survey's footprint.
  const sky = [];
  for (let i = 0; i < nQ; i += Math.max(1, Math.floor(nQ / 25000))) sky.push(i);
  let charts = null;
  function apply() {
    let shown = 0;
    for (let i = 0; i < nQ; i++) shown += visQ[i] = pass(i, null) ? 1 : 0;
    scene.setGalaxyVisible("qso", visQ);
    const parts = [];
    if (state.layers.gal) parts.push(`${nf.format(nB)} ${tr("galakser", "galaxies")}`);
    if (state.layers.hop) parts.push(`${nf.format(nC)} ${tr("hoper", "clusters")}`);
    if (state.layers.qso) parts.push(`<b>${nf.format(shown)}</b> ${tr("kvasarer", "quasars")}`);
    $("#shown").innerHTML = parts.join(", ") || tr("bare bakgrunnsstrålingen", "only the background radiation");
    charts?.updateQuasars({ Q, pass, sky });
    chips();
  }
  let applyTimer = 0;
  const applySoon = () => {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(apply, 30);
  };
  function layers() {
    scene.setGalaxyDim("gal", state.layers.gal ? 0.22 : 0);
    scene.setGalaxyDim("hop", state.layers.hop ? 0.6 : 0);
    scene.setGalaxyDim("qso", state.layers.qso ? 0.16 : 0);
    $$("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(state.layers[b.dataset.layer])));
    $("#legend").innerHTML = QSTOPS.map(([z, c], k) => `<span class="lg" aria-pressed="true"><i style="background:${c}"></i>${((t) => (EN ? t : t.replace(/\./g, ",")))(k === QSTOPS.length - 1 ? `${tr("Kvasar, z over", "Quasar, z above")} ${z}` : `${tr("Kvasar", "Quasar")}, z ${z}–${QSTOPS[k + 1][0]}`)}</span>`).join("");
    apply();
  }
  $("#mode").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-layer]");
    if (!b) return;
    state.layers[b.dataset.layer] = !state.layers[b.dataset.layer];
    layers();
  });
  function chips() {
    const c = [];
    if (state.qz) {
      const f = (v) => (EN ? v.toFixed(2) : v.toFixed(2).replace(".", ","));
      c.push(["qz", `${tr("Kvasarer med", "Quasars with")} z ${f(state.qz[0])}–${f(state.qz[1])}`]);
    }
    if (state.qsky) c.push(["qsky", tr("Himmelutsnitt", "Sky selection")]);
    $("#chips").innerHTML = c.map(([k, t]) => `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`).join("");
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-clear]");
    if (!b) return;
    state[b.dataset.clear] = null;
    charts?.clearBrush(b.dataset.clear);
    apply();
  });

  // ---------- names and labels ----------
  const rawName = (sel) => (sel.kind === "lm" ? marks[sel.k].navn : sel.kind === "deep" ? deep.navn : sel.kind === "cmb" ? "Bakgrunnsstrålingen" : sel.kind === "hop" ? C.navn[sel.k] || C.id[sel.k] : tr("Kvasar", "Quasar"));
  // For display; rawName is the key in links.
  const nameOf = (sel) => (sel.kind === "cmb" ? CMBW : sel.kind === "hop" ? (EN && C.en[sel.k]) || C.navn[sel.k] || C.id[sel.k] : sel.kind === "q" ? tr("Kvasar", "Quasar") : rawName(sel));
  function posOf(sel, out = [0, 0, 0]) {
    const p = sel.kind === "lm" ? marks[sel.k].p : sel.kind === "deep" ? deep.p : sel.kind === "cmb" ? cmbPoint : sel.kind === "hop" ? [C.x[sel.k], C.y[sel.k], C.z[sel.k]]
      : [Q.pos[sel.k * 3], Q.pos[sel.k * 3 + 1], Q.pos[sel.k * 3 + 2]];
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2];
    return out;
  }
  // A point on the microwave background, straight "up" from the galactic plane.
  const cmbPoint = [0, 0, K.CMB];
  const L = U.labeller(scene);
  const lmLabels = marks.map((m, k) => ({ sel: { kind: "lm", k }, el: L.mk(m.navn, "sun") }));
  const ringLabels = RINGS_GLY.map((v) => ({ p: [0, -(v * 1000) / K.MLY, 0], el: L.mk(`${nf.format(v)} ${v === 1 ? tr("milliard lysår", "billion light year") : tr("milliarder lysår", "billion light years")}`, "dwarf") }));
  const fixed = [
    { p: [0, 0, 0], el: L.mk(tr("Melkeveien", "Milky Way"), "sun") },
    { p: [0, 0, K.CMB], el: L.mk(tr("Bakgrunnsstrålingen, 45 milliarder lysår", "The background radiation, 45 billion light years"), "planet"), layer: "cmb" },
    { p: [0, 0, -K.HORIZON], el: L.mk(tr("Kanten av det observerbare universet, 46 milliarder lysår", "The edge of the observable universe, 46 billion light years"), "dwarf") },
  ];
  const famous = [];
  for (let i = 0; i < nC; i++) if (C.en[i]) famous.push(i);
  const hopLabels = famous.map((i) => ({ sel: { kind: "hop", k: i }, el: L.mk(nameOf({ kind: "hop", k: i }), "planet") }));
  const deepLabel = deep ? { sel: { kind: "deep", k: 0 }, el: L.mk(`→ ${deep.navn}`, "dwarf") } : null;
  const selLabel = { el: L.mk("", "planet") };
  function drawLabels() {
    L.begin([...lmLabels, ...ringLabels, ...fixed, ...hopLabels, selLabel, ...(deepLabel ? [deepLabel] : [])]);
    const viewD = scene.camera.position.distanceTo(scene.controls.target);
    if (state.sel) {
      selLabel.el.textContent = nameOf(state.sel);
      L.put(selLabel, posOf(state.sel), true);
    }
    for (const f of fixed) if (!f.layer || state.layers[f.layer]) L.put(f, f.p, true);
    for (const l of lmLabels) if (!same(l.sel, state.sel)) L.put(l, posOf(l.sel));
    if (deepLabel && !same(deepLabel.sel, state.sel)) L.put(deepLabel, deep.p.map((v) => v * 0.6));
    if (state.layers.hop && viewD < 6000) for (const l of hopLabels) if (!same(l.sel, state.sel)) L.put(l, posOf(l.sel));
    for (const r of ringLabels) if (-r.p[1] > viewD * 0.03 && -r.p[1] < viewD * 1.6) L.put(r, r.p);
  }

  // ---------- locking a target ----------
  const panel = $("#side");
  const keyOf = (sel) => (sel.kind === "q" ? `kvasar:${sel.k}` : sel.kind === "cmb" ? "bakgrunnsstralingen" : rawName(sel));
  function fromKey(key) {
    if (!key) return null;
    if (key === "bakgrunnsstralingen") return { kind: "cmb", k: 0 };
    if (key.startsWith("kvasar:")) {
      const k = Number(key.slice(7));
      return k >= 0 && k < nQ ? { kind: "q", k } : null;
    }
    const k = marks.findIndex((m) => m.navn.toLowerCase() === key.toLowerCase());
    if (k >= 0) return { kind: "lm", k };
    if (deep && deep.navn.toLowerCase() === key.toLowerCase()) return { kind: "deep", k: 0 };
    const i = C.navn.findIndex((s) => s && s.toLowerCase() === key.toLowerCase());
    return i >= 0 ? { kind: "hop", k: i } : null;
  }
  function select(sel, fly = false) {
    if (state.following && !sel) toggleFollow(false);
    state.sel = sel;
    const h = new URLSearchParams(location.hash.slice(1));
    sel ? h.set("velg", keyOf(sel)) : h.delete("velg");
    window.history.replaceState(null, "", h.toString() ? `#${h}` : location.pathname + location.search);
    $("#reticle").hidden = !sel;
    const own = sel && (sel.kind === "q" || sel.kind === "hop");
    mSizes[0] = own ? 7 : 0;
    if (own) mColors.set(sel.kind === "q" ? qColor(Q.z[sel.k]) : lin(LAYERS.hop.color), 0);
    scene.setMarkerColors(mColors);
    scene.setMarkerSizes(mSizes);
    scene.setMarker(0, own ? posOf(sel) : null);
    if (!sel) return side();
    dossier(sel);
    if (fly) {
      const p = posOf(sel), r = Math.hypot(...p);
      scene.flyTo(sel.kind === "cmb" ? [0, 0, 0] : p, sel.kind === "cmb" ? VIEW * 0.75 : sel.kind === "hop" ? Math.max(30, r * 0.05) : Math.max(300, r * 0.12));
      toggleFollow(sel.kind !== "cmb");
    }
  }
  function toggleFollow(on = !state.following) {
    state.following = on && !!state.sel && state.sel.kind !== "cmb";
    $$('[data-act="follow"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(state.following));
      b.textContent = state.following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
    });
    scene.setPivot(state.following ? { minDistance: 1e-3, follow: true } : { minDistance: 1e-3 });
  }
  const then = (t) => tr(`Lyset vi ser, dro for ${K.gyrText(t)} siden, da universet var ${K.ageThen(t)} gammelt${K.historyAt(t) ? `, ${K.historyAt(t)}` : ""}.`,
    `The light we see set out ${K.gyrText(t)} ago, when the universe was ${K.ageThen(t)} old${K.historyAt(t) ? `, ${K.historyAt(t)}` : ""}.`);
  // How much bigger the universe has grown since the light left: 1 + z.
  const grown = (z) => `${nf.format(Math.round((1 + z) * 10) / 10)} ${tr("ganger", "times")}`;
  function dossier(sel) {
    panel.hidden = false;
    const still = () => same(state.sel, sel);
    if (sel.kind === "cmb") {
      const t = K.lookback(K.Z_CMB);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Det eldste lyset", "The oldest light")}</div><h2>${CMBW}</h2>
        ${U.cells([[tr("Avstand nå", "Distance now"), K.mpcText(K.CMB)], [tr("Lyset bruker", "Light takes"), K.gyrText(t)], [tr("Sendt ut", "Sent out"), tr("372 000 år etter Big Bang", "372,000 years after the Big Bang")]])}${U.buttons(state.following)}
        <p class="muted">${EN ? `Light from when the universe was so dense and hot that it glowed everywhere. When it became transparent, the light was set free. It has travelled ever since, and space has stretched it ${grown(K.Z_CMB)}, from yellow light at 3,000 degrees to microwaves at 2.7 degrees above absolute zero.` : `Lyset fra da universet var så tett og varmt at det lyste overalt. Da det ble gjennomsiktig, slapp lyset fri. Det har reist siden, og rommet har strukket det ${grown(K.Z_CMB)}, fra gult lys på 3 000 grader til mikrobølger på 2,7 grader over det absolutte nullpunkt.`}</p>
        ${U.facts([
          [tr("Rødforskyvning", "Redshift"), `z = ${nf.format(K.Z_CMB).replace(/\s/g, " ")}`],
          [tr("Flekkene", "The spots"), tr("Forskjeller i temperatur på noen hundretusendeler av en grad. Der det var litt tettere, vokste galaksene og hopene fram.", "Differences in temperature of a few hundred-thousandths of a degree. Where it was a little denser, the galaxies and clusters grew.")],
          [tr("Bak den", "Behind it"), tr("Kan vi ikke se med lys. Bare tyngdebølger og nøytrinoer kommer gjennom.", "We cannot see with light. Only gravitational waves and neutrinos get through.")],
          [tr("Kartet", "The map"), tr("WMAP etter ni år (NASA/WMAP Science Team, 2012)", "WMAP after nine years (NASA/WMAP Science Team, 2012)")],
        ])}
        <div id="wiki" class="wiki"></div>`;
      U.story([["no", "Den kosmiske bakgrunnsstrålingen"], ["en", "Cosmic microwave background", "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."), still);
      return;
    }
    if (sel.kind === "lm" || sel.kind === "deep") {
      const m = sel.kind === "lm" ? marks[sel.k] : deep;
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Landemerke", "Landmark")}</div><h2>${esc(m.navn)}</h2>
        ${m.rs ? U.cells([[tr("Avstand nå", "Distance now"), K.mpcText(m.d)], [tr("Lyset bruker", "Light takes"), K.gyrText(m.t)], [tr("Rødforskyvning", "Redshift"), zText(m.rs)]]) : ""}${U.buttons(state.following)}
        <p class="muted">${esc((EN && m.hva_en) || m.hva)}</p>
        ${m.rs ? `<p class="muted">${esc(then(m.t))} ${tr(`Siden har universet blitt ${grown(m.rs)} så stort.`, `Since then the universe has grown ${grown(m.rs)} bigger.`)}</p>` : ""}
        ${U.facts([[tr("Kilde", "Source"), cite(m.kilde)], [tr("Retning", "Direction"), `${tr("galaktisk lengde", "galactic longitude")} ${nf.format(Math.round(m.l))}°, ${tr("bredde", "latitude")} ${nf.format(Math.round(m.b))}°`]])}
        <div id="wiki" class="wiki"></div>`;
      U.story([["no", m.navn], ["en", m.navn, "fra engelsk Wikipedia"]], tr("Fant ingen artikkel.", "No article found."), still, /galaxy|galakse|quasar|kvasar|field|felt|hubble/i);
      return;
    }
    if (sel.kind === "hop") {
      const i = sel.k, t = K.lookback(C.rs[i]);
      panel.innerHTML = `<div class="kicker">${LOCKED} · ${CLUSTER}</div><h2>${esc(nameOf(sel))}</h2>
        ${U.cells([[tr("Avstand nå", "Distance now"), K.mpcText(Math.hypot(C.x[i], C.y[i], C.z[i]))], [tr("Lyset bruker", "Light takes"), K.gyrText(t)], [tr("Rødforskyvning", "Redshift"), zText(C.rs[i])]])}${U.buttons(state.following, `<button type="button" class="btn" data-act="hoper">${tr("Åpne på nivå 5", "Open on level 5")}</button>`)}
        <p class="muted">${esc(then(t))}</p><div id="wiki" class="wiki"></div>`;
      U.story(C.en[i] ? [["no", C.en[i]], ["en", C.en[i], "fra engelsk Wikipedia"]] : [], tr("Mer om hopen på nivå 5.", "More about the cluster on level 5."), still);
      return;
    }
    const i = sel.k, z = Q.z[i], t = Q.t[i];
    panel.innerHTML = `<div class="kicker">${LOCKED} · ${tr("Kvasar", "Quasar")}</div><h2>${tr("Kvasar ved", "Quasar at")} ${zText(z)}</h2>
      ${U.cells([[tr("Avstand nå", "Distance now"), K.mpcText(Q.d[i])], [tr("Lyset bruker", "Light takes"), K.gyrText(t)], [tr("Universet var", "The universe was"), K.ageThen(t)]])}${U.buttons(state.following)}
      <p class="muted">${tr("En kvasar er et supermassivt svart hull som sluker gass så fort at gassen rundt lyser sterkere enn alle stjernene i galaksen til sammen. Derfor ser vi dem lenger ut enn noe annet.", "A quasar is a supermassive black hole swallowing gas so fast that the gas round it outshines all the stars in its galaxy together. That is why we see them further out than anything else.")}</p>
      <p class="muted">${esc(then(t))} ${tr(`Siden har universet blitt ${grown(z)} så stort, og lyset er strukket like mye.`, `Since then the universe has grown ${grown(z)} bigger, and the light is stretched as much.`)}</p>
      ${U.facts([[tr("Retning", "Direction"), `${tr("galaktisk lengde", "galactic longitude")} ${nf.format(Math.round(Q.l[i]))}°, ${tr("bredde", "latitude")} ${nf.format(Math.round(Q.b[i]))}°`], [tr("Kilde", "Source"), tr("SDSS DR16Q (Lyke mfl. 2020)", "SDSS DR16Q (Lyke et al. 2020)")]])}`;
  }
  function side() {
    if (state.sel) return;
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Det observerbare universet", "The observable universe")}</div><h2>${tr("46 milliarder lysår i alle retninger", "46 billion light years in every direction")}</h2>
      <p class="muted">${tr("Alt vi kan se, der det er nå. Universet er 13,8 milliarder år gammelt, men kanten er 46 milliarder lysår unna, fordi rommet har utvidet seg mens lyset var på vei.", "Everything we can see, where it is now. The universe is 13.8 billion years old, but the edge is 46 billion light years away, because space has expanded while the light was on its way.")}</p>
      <p class="muted">${tr("Ytterst er bakgrunnsstrålingen, det eldste lyset. Innenfor den: kvasarene, så langt ut vi ser enkeltting med lys, og helt inne de nærmeste galaksene og hopene, en liten prikk i midten.", "Outermost is the background radiation, the oldest light. Inside it: the quasars, as far out as we can see single objects with light, and right in the middle the nearest galaxies and clusters, a small dot at the centre.")}</p>
      <div class="kicker" style="margin-top:12px">Landemerker</div>
      <ul class="list">${marks.map((m, k) => `<li><button type="button" data-pick="lm:${k}"><span>${esc(m.navn)}</span><small>${zText(m.rs)} · ${K.mpcText(m.d)}</small></button></li>`).join("")}
        ${deep ? `<li><button type="button" data-pick="deep:0"><span>${esc(deep.navn)}</span><small>${tr("retning", "direction")}</small></button></li>` : ""}
        <li><button type="button" data-pick="cmb:0"><span>${CMBW}</span><small>${K.mpcText(K.CMB)}</small></button></li></ul>`;
  }
  panel.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const [kind, k] = pick.dataset.pick.split(":");
      select({ kind, k: Number(k) }, true);
    }
    const act = e.target.closest("[data-act]");
    if (act) ({ follow: () => toggleFollow(), release: () => select(null), hoper: () => W.warpTo(6, LEVEL, `#velg=${encodeURIComponent(nameOf(state.sel))}`) })[act.dataset.act]?.();
  });

  // ---------- pointer, search, keys ----------
  const hover = U.setupPointer({
    state, select,
    pick(x, y, radius) {
      const m = scene.nearest(x, y, NM, (k, out) => (posOf({ kind: "lm", k }, out), true), radius + 4);
      if (m.k >= 0) return { kind: "lm", k: m.k };
      if (state.layers.hop) {
        const c = scene.nearest(x, y, famous.length, (k, out) => (posOf({ kind: "hop", k: famous[k] }, out), true), radius + 2);
        if (c.k >= 0) return { kind: "hop", k: famous[c.k] };
      }
      if (state.layers.qso) {
        const q = scene.nearest(x, y, nQ, (i, out) => (visQ[i] ? (posOf({ kind: "q", k: i }, out), true) : false), radius);
        if (q.k >= 0) return { kind: "q", k: q.k };
      }
      return null;
    },
    tipOf: (sel) => (sel.kind === "lm" ? [marks[sel.k].navn, `${zText(marks[sel.k].rs)} · ${K.mpcText(marks[sel.k].d)}`]
      : sel.kind === "hop" ? [nameOf(sel), `${CLUSTER} · ${zText(C.rs[sel.k])}`]
        : [tr("Kvasar", "Quasar"), `${zText(Q.z[sel.k])} · ${tr("lyset har reist i", "light has travelled for")} ${K.gyrText(Q.t[sel.k])}`]),
  });
  const entries = [
    ...marks.map((m, k) => ({ sel: { kind: "lm", k }, text: `${m.navn} ${m.hva} ${m.hva_en || ""}`.toLowerCase(), label: m.navn, sub: `${zText(m.rs)} · ${K.mpcText(m.d)}` })),
    ...(deep ? [{ sel: { kind: "deep", k: 0 }, text: `${deep.navn} hubble`.toLowerCase(), label: deep.navn, sub: tr("Retning", "Direction") }] : []),
    { sel: { kind: "cmb", k: 0 }, text: "bakgrunnsstrålingen cmb kosmisk mikrobølge big bang cosmic microwave background radiation", label: CMBW, sub: K.mpcText(K.CMB) },
    ...famous.map((i) => ({ sel: { kind: "hop", k: i }, text: `${C.navn[i]} ${C.en[i]}`.toLowerCase(), label: (EN && C.en[i]) || C.navn[i], sub: `${CLUSTER} · ${zText(C.rs[i])}` })),
  ];
  const search = U.setupSearch(entries, [...marks.map((m) => m.navn), CMBW], (sel) => select(sel, true));
  U.setupKeys({
    search, clock,
    follow: () => state.sel && toggleFollow(),
    escape: () => (state.sel ? select(null) : scene.flyTo([0, 0, 0], VIEW)),
  });
  U.setupPanels(() => charts);
  $("#about-g").textContent = nf.format(nB);
  $("#about-h2").textContent = nf.format(nC);
  $("#about-q").textContent = nf.format(nQ);

  // ---------- charts ----------
  charts = new UniversCharts($("#analysis"), (key, value) => {
    state[key] = value;
    applySoon();
  });
  {
    const curve = [];
    for (let lz = -2; lz <= Math.log10(1100) + 1e-9; lz += 0.02) {
      const z = Math.pow(10, lz);
      curve.push([z, (K.comoving(z) * K.MLY) / 1000, K.lookback(z)]);
    }
    charts.cosmo(curve, marks.map((m) => ({ navn: m.navn, z: m.rs, d: (m.d * K.MLY) / 1000 })), K.AGE, (K.HORIZON * K.MLY) / 1000);
    const edges = Array.from({ length: 29 }, (_, k) => k * 0.5);
    const count = (ages, n) => {
      const h = new Array(edges.length - 1).fill(0);
      for (let i = 0; i < n; i++) h[Math.min(h.length - 1, Math.floor(ages[i] / 0.5))]++;
      return h;
    };
    charts.seen(edges, [[LAYERS.qso.name, LAYERS.qso.color, count(Q.t, nQ)], [LAYERS.hop.name, LAYERS.hop.color, count(cAge, nC)], [LAYERS.gal.name, LAYERS.gal.color, count(galAge, nB)]]);
  }
  layers();
  side();
  scene.camera.position.set(0, 9000, 18000);
  scene.setPivot({ minDistance: 1e-3 });
  const arrived = W.arrival(LEVEL);
  if (arrived && !U.STILL) scene.camera.position.setLength(2500);
  W.setupNav(LEVEL);
  W.edges({ scene, level: LEVEL, unit: 3.0856775814913673e22,
    inn: { to: 6, at: () => scene.camera.position.length() <= 1200 } });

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
    // The microwave background shows when its light has arrived, and is fainter from inside,
    // where it fills the sky.
    const inside = scene.camera.position.length() < K.CMB;
    scene.setCmbAlpha(state.layers.cmb ? (all ? (inside ? 0.55 : 0.9) : 0.12) : 0);
    const selP = state.sel && state.sel.kind !== "cmb" ? posOf(state.sel) : null;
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

  if (!params.get("velg")) scene.flyTo([0, 0, 0], VIEW, arrived ? 5200 : 3200);
  W.warpReady();
  T.setupTour(LEVEL, {
    home() {
      if (state.sel) select(null);
      scene.flyTo([0, 0, 0], VIEW, 5200);
    },
    quasar: () => select(fromKey("J0313−1806"), true),
    cmb: () => select({ kind: "cmb", k: 0 }, true),
  });
  const want = fromKey(params.get("velg"));
  if (want) select(want, true);
  window.__univers = { scene, state, Q, select };
}

main().catch((err) => {
  console.error(err);
  $("#loading").innerHTML = `<p>${tr("Kunne ikke laste dataene", "Could not load the data")}: ${esc(err.message)}</p>`;
});

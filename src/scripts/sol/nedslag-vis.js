/* ORBIT, «Hva om?» on level 2: what if it hit? A window with the impact worked out (see
   ../nedslag.js) and drawn as rings round Oslo on a map. The map is azimuthal equidistant
   round Oslo, so every ring is a true distance, however large. */

import { tr, EN, LOCALE } from "../shared/language.ts";
import { impact, blastRadius, entrySpeed, LEVELS } from "../nedslag.js";

const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const DEG = Math.PI / 180, R_EARTH = 6371;
const CENTRE = { lat: 59.91, lon: 10.75 };

const MATERIALS = [
  { key: "stein", rho: 2600, no: "Stein", en: "Stone" },
  { key: "jern", rho: 7800, no: "Jern", en: "Iron" },
  { key: "is", rho: 1000, no: "Is (komet)", en: "Ice (comet)" },
];
// Known impacts, to compare with. Sizes and speeds as usually given.
const PRESETS = [
  { key: "tsjeljabinsk", no: "Tsjeljabinsk 2013", en: "Chelyabinsk 2013", d: 19, v: 19.2, mat: "stein", angle: 18 },
  { key: "tunguska", no: "Tunguska 1908", en: "Tunguska 1908", d: 60, v: 15, mat: "stein", angle: 45 },
  { key: "meteor", no: "Meteor Crater", en: "Meteor Crater", d: 50, v: 12.8, mat: "jern", angle: 45 },
  { key: "km", no: "1 km", en: "1 km", d: 1000, v: 17, mat: "stein", angle: 45 },
  { key: "chicxulub", no: "Dinosaurene", en: "The dinosaurs", d: 10000, v: 20, mat: "stein", angle: 45 },
];
const RINGS = [
  { color: "#fb7185", no: "Betongbygg raseres", en: "Concrete buildings flattened" },
  { color: "#f97316", no: "De fleste hus raser", en: "Most houses collapse" },
  { color: "#fbbf24", no: "Vinduer knuses, glasset skader folk", en: "Windows shatter, the glass injures people" },
  { color: "#67e8f9", no: "Store vinduer kan knuses", en: "Large windows may break" },
];

// Diameter slider: 5 m to 20 km on a log scale.
const D_MIN = Math.log10(5), D_MAX = Math.log10(20000);
const dOf = (x) => 10 ** (D_MIN + (D_MAX - D_MIN) * x);
const xOfD = (d) => (Math.log10(d) - D_MIN) / (D_MAX - D_MIN);

let box = null, coast = null, state = null;

const length = (m) => (m < 1000 ? `${nf.format(Math.round(m))} m` : `${nf1.format(m / 1000)} km`);
const km = (m) => (m < 10000 ? `${nf1.format(m / 1000)} km` : `${nf.format(Math.round(m / 1000))} km`);
function energy(mt) {
  if (mt < 1) return `${nf2.format(mt * 1000)} ${tr("kilotonn", "kilotonnes")}`;
  if (mt < 1e4) return `${nf2.format(mt)} ${tr("megatonn", "megatonnes")}`;
  return `${nf.format(Number(mt.toPrecision(2)))} ${tr("megatonn", "megatonnes")}`;
}
function compare(mt) {
  const h = mt / 0.015;
  if (h < 3) return tr(`omtrent som Hiroshima-bomben`, `about the Hiroshima bomb`);
  if (mt < 200) return tr(`${nf.format(Number(h.toPrecision(2)))} Hiroshima-bomber`, `${nf.format(Number(h.toPrecision(2)))} Hiroshima bombs`);
  return tr(`${nf.format(Number((mt / 50).toPrecision(2)))} ganger Tsar Bomba, den største bomben som er sprengt`, `${nf.format(Number((mt / 50).toPrecision(2)))} times Tsar Bomba, the largest bomb ever set off`);
}
function every(y) {
  if (y < 1) return tr("flere ganger i året", "several times a year");
  if (y < 1e3) return tr(`omtrent hvert ${nf.format(Number(y.toPrecision(2)))}. år`, `about every ${nf.format(Number(y.toPrecision(2)))} years`);
  if (y < 1e6) return tr(`omtrent hvert ${nf.format(Number((y / 1e3).toPrecision(2)))}. tusende år`, `about every ${nf.format(Number((y / 1e3).toPrecision(2)))} thousand years`);
  return tr(`omtrent hvert ${nf.format(Number((y / 1e6).toPrecision(2)))}. million år`, `about every ${nf.format(Number((y / 1e6).toPrecision(2)))} million years`);
}

/* Open the window. obj (optional): { name, d (m), vinf (km/s), odds (text) } from NASA's lists. */
export function openImpact(obj = null) {
  if (!box) build();
  state = obj
    ? { name: obj.name, odds: obj.odds, d: obj.d || 340, v: obj.vinf ? entrySpeed(obj.vinf) / 1000 : 17, mat: "stein", angle: 45, preset: null }
    : { name: null, d: 340, v: 17, mat: "stein", angle: 45, preset: null };
  state.own = obj ? { d: state.d, v: state.v } : null;
  box.hidden = false;
  render();
  if (!coast) {
    fetch("data/jorda.json").then((r) => r.json()).then((j) => {
      // Projected once: x, y and distance (km) for each point.
      coast = [...j.kyst, ...j.norge].map((line) => {
        const out = new Float32Array((line.length / 2) * 3);
        for (let q = 0; q < line.length; q += 2) out.set(project(line[q], line[q + 1]), (q / 2) * 3);
        return out;
      });
      drawMap();
    }).catch(() => {});
  }
}

function build() {
  box = document.createElement("div");
  box.id = "impact";
  box.className = "overlay";
  box.hidden = true;
  box.innerHTML = `<div class="dialog impact" role="dialog" aria-labelledby="impact-h"><button type="button" class="close" data-close aria-label="${tr("Lukk", "Close")}">×</button><div class="im-body"></div></div>`;
  document.body.appendChild(box);
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest("[data-close]")) return (box.hidden = true);
    const p = e.target.closest("[data-preset]");
    if (p) {
      if (p.dataset.preset === "own") Object.assign(state, state.own, { mat: "stein", angle: 45, preset: null });
      else {
        const k = PRESETS.find((q) => q.key === p.dataset.preset);
        Object.assign(state, { d: k.d, v: k.v, mat: k.mat, angle: k.angle, preset: k.key });
      }
      return render();
    }
    const m = e.target.closest("[data-mat]");
    if (m) {
      state.mat = m.dataset.mat;
      state.preset = null;
      render();
    }
  });
  box.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "im-d") state.d = dOf(Number(t.value) / 1000);
    else if (t.id === "im-v") state.v = Number(t.value);
    else if (t.id === "im-a") state.angle = Number(t.value);
    else return;
    state.preset = null;
    results();
  });
  addEventListener("keydown", (e) => e.key === "Escape" && box && !box.hidden && (box.hidden = true));
}

function compute() {
  const rho = MATERIALS.find((m) => m.key === state.mat).rho;
  const r = impact({ L0: state.d, rho, v0: state.v * 1000, angle: state.angle });
  r.rings = LEVELS.map((l) => blastRadius(l.pa, r.blastEnergy, r.burstHeight));
  return r;
}

function render() {
  const s = state;
  box.querySelector(".im-body").innerHTML = `<div class="kicker">${tr("Hva om? · et nedslag", "What if? · an impact")}</div>
    <h2 id="impact-h">${s.name ? tr(`Hva om ${esc(s.name)} traff jorda?`, `What if ${esc(s.name)} hit the Earth?`) : tr("Hva om en asteroide traff jorda?", "What if an asteroid hit the Earth?")}</h2>
    ${s.odds ? `<p class="muted">${s.odds}</p>` : ""}
    <div class="im-grid">
      <div class="im-left">
        <div class="seg im-presets" role="group">${s.own ? `<button type="button" data-preset="own" aria-pressed="${!s.preset && s.d === s.own.d && s.v === s.own.v}">${esc(s.name)}</button>` : ""}${PRESETS.map((p) => `<button type="button" data-preset="${p.key}" aria-pressed="${s.preset === p.key}">${EN ? p.en : p.no}</button>`).join("")}</div>
        <label class="im-slider"><span>${tr("Diameter", "Diameter")} <b id="im-dv"></b></span><input type="range" id="im-d" min="0" max="1000" value="${Math.round(xOfD(s.d) * 1000)}"></label>
        <label class="im-slider"><span>${tr("Fart inn i lufta", "Speed into the air")} <b id="im-vv"></b></span><input type="range" id="im-v" min="11.2" max="72" step="0.1" value="${s.v}"></label>
        <label class="im-slider"><span>${tr("Vinkel mot bakken", "Angle to the ground")} <b id="im-av"></b></span><input type="range" id="im-a" min="10" max="90" step="1" value="${s.angle}"></label>
        <div class="seg" role="group">${MATERIALS.map((m) => `<button type="button" data-mat="${m.key}" aria-pressed="${s.mat === m.key}">${EN ? m.en : m.no}</button>`).join("")}</div>
        <div id="im-out"></div>
      </div>
      <div class="im-right"><svg id="im-map" viewBox="-210 -210 420 420" role="img" aria-label="${tr("Kart over virkningene rundt Oslo", "Map of the effects round Oslo")}"></svg><div id="im-legend" class="im-legend"></div></div>
    </div>
    <p class="note">${tr("Modellen er Collins, Melosh og Marcus (2005), den samme som i nettkalkulatoren Earth Impact Effects Program: bremsing og oppsprekking i lufta, krateret og jordskjelvet. Trykkbølgen regnes som fra en kjernefysisk sprengning med samme energi, målt fra der den skjer. Hva trykket gjør, er fra Glasstone og Dolan (1977). Varmestrålingen, som kan tenne branner langt ute, og tsunamier fra nedslag i havet er ikke med. Usikkerheten er stor: regn med en faktor to i avstandene. Kontroll: Tsjeljabinsk sprekker 35 km oppe (observert 27–30), Meteor Crater blir 1,4 km (er 1,2), og dinosaurenes krater 113 km (Chicxulub er rundt 180). Så langt ut som tusenvis av kilometer er trykket bare et grovt anslag, for jorda krummer seg.", "The model is Collins, Melosh and Marcus (2005), the same as in the web calculator Earth Impact Effects Program: slowing and breaking up in the air, the crater and the earthquake. The blast is worked out as from a nuclear explosion of the same energy, measured from where it happens. What the pressure does is from Glasstone and Dolan (1977). The heat, which can start fires far out, and tsunamis from impacts at sea are not included. The uncertainty is large: allow a factor of two in the distances. Check: Chelyabinsk bursts 35 km up (observed 27–30), Meteor Crater comes out at 1.4 km (it is 1.2), and the dinosaurs' crater at 113 km (Chicxulub is about 180). As far out as thousands of kilometres, the pressure is only a rough guess, for the Earth curves away.")}</p>`;
  results();
}

function results() {
  const s = state, r = compute();
  box.querySelector("#im-dv").textContent = length(s.d);
  box.querySelector("#im-vv").textContent = `${nf1.format(s.v)} km/s`;
  box.querySelector("#im-av").textContent = `${s.angle}°`;
  const what = r.airburst
    ? tr(`Sprekker i lufta <b>${km(r.airburst)}</b> over bakken`, `Bursts in the air <b>${km(r.airburst)}</b> above the ground`)
    : tr(`Treffer bakken med <b>${nf1.format(r.groundSpeed / 1000)} km/s</b>`, `Hits the ground at <b>${nf1.format(r.groundSpeed / 1000)} km/s</b>`);
  box.querySelector("#im-out").innerHTML = `<div class="live im-live">
      <div class="wide"><span>${tr("Energi", "Energy")}</span><b>${energy(r.mt)}</b><small>${compare(r.mt)}</small></div>
      <div class="wide"><span>${tr("Hva skjer", "What happens")}</span><b>${what}</b></div>
      ${r.crater ? `<div><span>${tr("Krater", "Crater")}</span><b>${length(r.crater)}</b><small>${tr("dypt", "deep")} ${length(r.craterDepth)}</small></div>
      <div><span>${tr("Jordskjelv", "Earthquake")}</span><b>${nf1.format(r.magnitude)}</b><small>${tr("Richter", "Richter")}</small></div>` : `<div class="wide"><span>${tr("Krater", "Crater")}</span><b>${tr("Ingen", "None")}</b><small>${tr("biter kan nå bakken som meteoritter", "pieces may reach the ground as meteorites")}</small></div>`}
      <div class="wide"><span>${tr("Hvor ofte på jorda", "How often on Earth")}</span><b>${every(r.every)}</b></div></div>`;
  state.r = r;
  drawMap();
}

// Azimuthal equidistant round Oslo: distance (km) and bearing from the centre.
function project(lon, lat) {
  const p1 = CENTRE.lat * DEG, p2 = lat * DEG, dl = (lon - CENTRE.lon) * DEG;
  const c = Math.acos(Math.max(-1, Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl))));
  const az = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl));
  return [c * R_EARTH * Math.sin(az), -c * R_EARTH * Math.cos(az), c * R_EARTH];
}

function drawMap() {
  const svg = box?.querySelector("#im-map");
  if (!svg || !state.r) return;
  const r = state.r, half = Math.PI * R_EARTH * 1000;
  const radii = [r.crater ? r.crater / 2 : 0, ...r.rings].map((m) => Math.min(m, half) / 1000);
  // The view shows the largest ring with room to spare, at least 25 km and at most half round the Earth.
  const view = Math.min(Math.PI * R_EARTH, Math.max(25, Math.max(...radii) * 1.25));
  const k = 200 / view;
  let paths = "";
  if (coast) {
    for (const line of coast) {
      let d = "", pen = false;
      for (let q = 0; q < line.length; q += 3) {
        const x = line[q], y = line[q + 1], c = line[q + 2];
        if (c > view * 1.5) {
          pen = false;
          continue;
        }
        d += `${pen ? "L" : "M"}${(x * k).toFixed(1)} ${(y * k).toFixed(1)}`;
        pen = true;
      }
      if (d) paths += `<path d="${d}"/>`;
    }
  }
  const rings = r.rings.map((m, j) => (m > 0 && m < half ? `<circle r="${((m / 1000) * k).toFixed(2)}" fill="${RINGS[j].color}" fill-opacity="0.07" stroke="${RINGS[j].color}" stroke-width="1.2"/>` : "")).reverse().join("");
  const crater = r.crater ? `<circle r="${Math.max(1.2, (r.crater / 2000) * k).toFixed(2)}" fill="#0b1220" stroke="#f8fafc" stroke-width="1"/>` : "";
  // A scale bar: a round number near a quarter of the view.
  const bar = (() => {
    const want = view / 2, p = 10 ** Math.floor(Math.log10(want)), n = [5, 2, 1].map((f) => f * p).find((v) => v <= want);
    return { km: n, px: n * k };
  })();
  svg.innerHTML = `<defs><clipPath id="im-clip"><circle r="200"/></clipPath></defs>
    <g clip-path="url(#im-clip)"><circle r="200" fill="#050b16"/><g class="im-coast">${paths}</g>${rings}${crater}
    <circle r="2.2" fill="#fbbf24"/><text x="5" y="-5" class="im-label">Oslo</text></g>
    <circle r="200" fill="none" stroke="rgba(148,180,220,0.25)"/>
    <g transform="translate(-190 188)"><line x1="0" y1="0" x2="${bar.px.toFixed(1)}" y2="0" stroke="#9fb3c8" stroke-width="1.5"/><text x="0" y="-5" class="im-label">${nf.format(bar.km)} km</text></g>`;
  box.querySelector("#im-legend").innerHTML = [
    r.crater ? `<div><i style="background:#f8fafc"></i>${tr("Krateret", "The crater")}<b>${length(r.crater)}</b></div>` : "",
    ...r.rings.map((m, j) => `<div><i style="background:${RINGS[j].color}"></i>${EN ? RINGS[j].en : RINGS[j].no} <span class="muted">${nf1.format(LEVELS[j].psi)} psi</span><b>${m >= half ? tr("over hele jorda", "the whole Earth") : m > 0 ? `${tr("ut til", "out to")} ${km(m)}` : tr("ingen steder", "nowhere")}</b></div>`),
  ].join("");
}

/* ORBIT, theme: sizes. Things in space side by side at true scale, from a person to the
   observable universe: 27 powers of ten in one zoom.

   The layout: the things stand in a row, smallest first, each with its left edge about 1.5 of
   its own sizes from the left edge of the screen (or further, to keep clear of the one before).
   Zooming scales round that left edge, so as the view widens, each thing slides towards it and
   shrinks, and the next one comes in from the right. A thing fills a third of the width when
   it is in focus. */

import * as W from "./shared/warp.ts";
import { tr, EN, LOCALE } from "./shared/language.ts";

const LY = 9.4607e15, AU = 1.495978707e11, RSUN = 6.957e8, MSUN = 1.98892e30;
const horizon = (msun) => (4 * 6.6743e-11 * msun * MSUN) / 299792458 ** 2; // diameter 4GM/c²

// key, kind, size (m), Norwegian, English, colour, text NO, text EN
const THINGS = [
  ["rusk", "rock", 0.1, "En rusbit på 10 cm", "A 10 cm piece of debris", "#94a3b8", "Det minste som spores i bane rundt jorda. Den treffer med opptil 15 km/s, med kraften til en bilbombe.", "The smallest thing tracked in orbit round the Earth. It hits at up to 15 km/s, with the force of a car bomb."],
  ["menneske", "human", 1.75, "Et menneske", "A person", "#e2ecf7", "Målestokken for resten.", "The yardstick for the rest."],
  ["tsjeljabinsk", "rock", 19, "Tsjeljabinsk-meteoren", "The Chelyabinsk meteor", "#a8a29e", "Sprakk 30 km over Russland i 2013. Trykkbølgen knuste vinduer i seks byer.", "Burst 30 km above Russia in 2013. The blast broke windows in six towns."],
  ["iss", "iss", 109, "Den internasjonale romstasjonen", "The International Space Station", "#cbd5e1", "Det største mennesker har bygd i rommet: 109 meter med solpaneler, som en fotballbane.", "The largest thing people have built in space: 109 metres of solar panels, like a football pitch."],
  ["starship", "rocket", 121, "Starship", "Starship", "#d1d5db", "Den høyeste raketten som er bygd, 121 meter med boosteren.", "The tallest rocket ever built, 121 metres with its booster."],
  ["apophis", "rock", 340, "Apophis", "Apophis", "#a8a29e", "Passerer jorda 13. april 2029, nærmere enn de geostasjonære satellittene.", "Passes the Earth on 13 April 2029, closer than the geostationary satellites."],
  ["bennu", "rock", 490, "Bennu", "Bennu", "#78716c", "OSIRIS-REx hentet støv fra den til jorda i 2023.", "OSIRIS-REx brought dust from it back to Earth in 2023."],
  ["67p", "rock", 4100, "Komet 67P", "Comet 67P", "#57534e", "Rosetta gikk i bane rundt den i to år, og Philae landet på den.", "Rosetta orbited it for two years, and Philae landed on it."],
  ["chicxulub", "rock", 10000, "Dinosaur-asteroiden", "The dinosaur asteroid", "#a8a29e", "Rundt 10 km. Traff Mexico for 66 millioner år siden og laget Chicxulub-krateret.", "About 10 km. Hit Mexico 66 million years ago and made the Chicxulub crater."],
  ["noytron", "neutron", 2.4e4, "En nøytronstjerne", "A neutron star", "#bfdbfe", "Mer masse enn sola, presset sammen til en kule på størrelse med en by.", "More mass than the Sun, squeezed into a ball the size of a city."],
  ["fobos", "rock", 22533, "Fobos", "Phobos", "#a8a29e", "Den største av Mars' to små måner. Den nærmer seg Mars og blir revet i stykker om rundt 50 millioner år.", "The larger of Mars' two small moons. It is closing in on Mars and will be torn apart in about 50 million years."],
  ["arrokoth", "rock", 36000, "Arrokoth", "Arrokoth", "#c2410c", "Det fjerneste noen sonde har besøkt, 44 AU fra sola. To klumper som har smeltet sammen.", "The most distant thing any spacecraft has visited, 44 AU from the Sun. Two lumps stuck together."],
  ["ceres", "planet", 939400, "Ceres", "Ceres", "#9ca3af", "Det største i asteroidebeltet, en dvergplanet.", "The largest thing in the asteroid belt, a dwarf planet."],
  ["pluto", "planet", 2376600, "Pluto", "Pluto", "#d6c3a5", "Mindre enn månen vår. New Horizons fant et hjerte av nitrogenis.", "Smaller than our Moon. New Horizons found a heart of nitrogen ice."],
  ["maanen", "planet", 3474800, "Månen", "The Moon", "#d4d4d8", "En firedel av jorda i diameter.", "A quarter of the Earth across."],
  ["merkur", "planet", 4879400, "Merkur", "Mercury", "#a8a29e", "Den minste planeten, nesten uten luft.", "The smallest planet, with almost no air."],
  ["mars", "planet", 6779000, "Mars", "Mars", "#c2410c", "Halvparten av jorda i diameter.", "Half the Earth across."],
  ["jorda", "planet", 12742000, "Jorda", "The Earth", "#3b82f6", "12 742 km. Satellittene på nivå 1 går i et tynt skall rundt den.", "12,742 km. The satellites on level 1 go round it in a thin shell."],
  ["siriusb", "star", 1.17e7, "Sirius B, en hvit dverg", "Sirius B, a white dwarf", "#e0f2fe", "Restene av en stjerne: sola sin masse på størrelse med jorda.", "What is left of a star: the Sun's mass in the size of the Earth."],
  ["neptun", "planet", 49528000, "Neptun", "Neptune", "#3b5bdb", "Fire ganger jorda.", "Four times the Earth."],
  ["jupiter", "planet", 139820000, "Jupiter", "Jupiter", "#d9a066", "Elleve ganger jorda. Alle de andre planetene får plass inni den.", "Eleven times the Earth. All the other planets would fit inside it."],
  ["proxima", "star", 0.1542 * 2 * RSUN, "Proxima Centauri", "Proxima Centauri", "#f87171", "Den nærmeste stjernen etter sola, en rød dverg bare litt større enn Jupiter.", "The nearest star after the Sun, a red dwarf only a little larger than Jupiter."],
  ["sola", "star", 2 * RSUN, "Sola", "The Sun", "#fde047", "109 ganger jorda. Over en million jorder får plass inni.", "109 times the Earth. Over a million Earths would fit inside."],
  ["sgra", "bh", horizon(4.3e6), "Sagittarius A*", "Sagittarius A*", "#fb923c", "Det svarte hullet i sentrum av Melkeveien: fire millioner solmasser innenfor en horisont 18 ganger sola.", "The black hole at the centre of the Milky Way: four million solar masses inside a horizon 18 times the Sun."],
  ["rigel", "star", 78.9 * 2 * RSUN, "Rigel", "Rigel", "#bfdbfe", "Den blå kjempen i Orion, 79 ganger sola.", "The blue giant in Orion, 79 times the Sun."],
  ["jordbanen", "region", 2 * AU, "Jordas bane", "The Earth's orbit", "#22d3ee", "300 millioner km på tvers.", "300 million km across."],
  ["betelgeuse", "star", 764 * 2 * RSUN, "Betelgeuse", "Betelgeuse", "#fb923c", "Den røde kjempen i Orion. Satt der sola er, ville den nådd forbi Mars.", "The red giant in Orion. Put where the Sun is, it would reach past Mars."],
  ["solsystemet", "region", 2 * 30.07 * AU, "Solsystemet ut til Neptun", "The Solar System out to Neptune", "#22d3ee", "60 AU. Lyset bruker åtte timer på tvers.", "60 AU. Light takes eight hours to cross it."],
  ["m87", "bh", horizon(6.5e9), "M87*", "M87*", "#fb923c", "Det første svarte hullet som ble avbildet, i 2019: 6,5 milliarder solmasser. Hele solsystemet får plass i horisonten.", "The first black hole to be imaged, in 2019: 6.5 billion solar masses. The whole Solar System would fit inside its horizon."],
  ["ton618", "bh", horizon(6.6e10), "TON 618", "TON 618", "#fb923c", "Et av de tyngste svarte hullene vi kjenner, rundt 66 milliarder solmasser (usikkert).", "One of the heaviest black holes known, about 66 billion solar masses (uncertain)."],
  ["lmc", "galaxy", 32200 * LY, "Den store magellanske sky", "The Large Magellanic Cloud", "#c4b5fd", "En liten nabogalakse, synlig med øynene fra den sørlige halvkula.", "A small neighbouring galaxy, visible to the eye from the southern hemisphere."],
  ["melkeveien", "galaxy", 100000 * LY, "Melkeveien", "The Milky Way", "#e9d5ff", "Rundt 100 000 lysår på tvers, med et par hundre milliarder stjerner. Sola er 27 000 lysår fra sentrum.", "About 100,000 light years across, with a couple of hundred billion stars. The Sun is 27,000 light years from the centre."],
  ["andromeda", "galaxy", 152000 * LY, "Andromedagalaksen", "The Andromeda Galaxy", "#ddd6fe", "Vår store nabo, på vei mot oss. De nyeste målingene gir omtrent 50 % sjanse for at de to smelter sammen innen ti milliarder år.", "Our big neighbour, heading our way. The newest measurements give about a 50 % chance that the two merge within ten billion years."],
  ["lokale", "region", 1e7 * LY, "Den lokale gruppen", "The Local Group", "#a78bfa", "Melkeveien, Andromeda og over 80 små galakser.", "The Milky Way, Andromeda and over 80 small galaxies."],
  ["laniakea", "region", 5.2e8 * LY, "Laniakea", "Laniakea", "#a78bfa", "Superhopen vi hører til: 100 000 galakser som strømmer mot det samme punktet.", "The supercluster we belong to: 100,000 galaxies flowing towards the same point."],
  ["universet", "region", 9.3e10 * LY, "Det observerbare universet", "The observable universe", "#f472b6", "93 milliarder lysår på tvers: så langt lyset har nådd oss fra, siden Big Bang, mens rommet utvidet seg.", "93 billion light years across: as far as light has reached us from since the Big Bang, while space expanded."],
].map(([key, kind, d, no, en, color, tno, ten]) => ({ key, kind, d, name: EN ? en : no, color, text: EN ? ten : tno }))
  .sort((a, b) => a.d - b.d);

const KIND = {
  rock: tr("Stein og is", "Rock and ice"), human: tr("Målestokk", "Yardstick"), iss: tr("Romfart", "Spaceflight"), rocket: tr("Romfart", "Spaceflight"),
  neutron: tr("Stjernerest", "Stellar remnant"), planet: tr("Planet og måne", "Planet and moon"), star: tr("Stjerne", "Star"), bh: tr("Svart hull", "Black hole"),
  galaxy: tr("Galakse", "Galaxy"), region: tr("Område", "Region"),
};

// ---------- layout ----------
const A = 1.5;
{
  let edge = 0;
  for (const t of THINGS) {
    t.left = Math.max(A * t.d, edge);
    edge = t.left + t.d * 1.12;
  }
}
const Z_MIN = Math.log10(THINGS[1].d * 3), Z_MAX = Math.log10(THINGS[THINGS.length - 1].left + THINGS[THINGS.length - 1].d * 1.08);
// The zoom at which thing i is in focus: its right edge at four fifths of the width, so it
// fills about a third of it, or more of it when the thing before has pushed it to the right.
const zOf = (i) => Math.max(Z_MIN, Math.min(Z_MAX, Math.log10(i === THINGS.length - 1 ? THINGS[i].left + THINGS[i].d * 1.08 : (THINGS[i].left + THINGS[i].d) / 0.8)));

// ---------- formatting ----------
const nf = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 4 });
function size(m) {
  if (m < 1) return `${nf.format(m * 100)} cm`;
  if (m < 1e4) return `${nf.format(m)} m`;
  if (m < 1e9) return `${nf.format(m / 1000)} km`;
  if (m < 0.05 * LY) return m < 1e12 ? tr(`${nf.format(m / 1e9)} millioner km`, `${nf.format(m / 1e9)} million km`) : `${nf.format(m / AU)} AU`;
  const ly = m / LY;
  if (ly < 1e6) return tr(`${nf.format(ly)} lysår`, `${nf.format(ly)} light years`);
  if (ly < 1e9) return tr(`${nf.format(ly / 1e6)} millioner lysår`, `${nf.format(ly / 1e6)} million light years`);
  return tr(`${nf.format(ly / 1e9)} milliarder lysår`, `${nf.format(ly / 1e9)} billion light years`);
}
const times = (x) => (x < 10 ? new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(x) : nf.format(x));

// ---------- drawing ----------
const canvas = document.getElementById("gl"), ctx = canvas.getContext("2d");
let w = 0, h = 0, dpr = 1;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}
// Background stars: decoration, fixed on the screen.
const STARS = Array.from({ length: 260 }, (_, k) => [((k * 7919) % 1000) / 1000, ((k * 104729) % 997) / 997, 0.2 + ((k * 31) % 7) / 10]);
const LEFT = 56; // px from the left edge of the screen to the anchor
const shapeOf = new Map();
function rough(t) {
  if (!shapeOf.has(t.key)) {
    let s = [...t.key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    shapeOf.set(t.key, Array.from({ length: 18 }, () => 0.82 + rnd() * 0.18));
  }
  return shapeOf.get(t.key);
}

function draw(z) {
  const width = 10 ** z, k = (w - LEFT) / width; // px per metre
  const cy = h * 0.52;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#cbd5e1";
  for (const [x, y, a] of STARS) {
    ctx.globalAlpha = a * 0.5;
    ctx.fillRect(x * w, y * h, 1, 1);
  }
  ctx.globalAlpha = 1;
  const labels = [];
  for (const t of THINGS) {
    const r = (t.d / 2) * k, cx = LEFT + (t.left + t.d / 2) * k;
    if (r < 0.4 || cx - r > w + 40 || cx + r < -40) continue;
    drawThing(t, cx, cy, Math.max(r, 0.6));
    if (r > 4) labels.push([t, cx, cy, r]);
  }
  ctx.textAlign = "center";
  // Largest first; a label that would overlap one already placed is left out.
  const placed = [];
  for (const [t, cx, , r] of [...labels].sort((a, b) => b[3] - a[3])) {
    const x = Math.max(90, Math.min(w - 90, cx)), top = cy - Math.min(r, h * 0.4) - 14;
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    const half = Math.max(ctx.measureText(t.name).width, 90) / 2 + 6;
    if (placed.some(([x0, y0, h0]) => Math.abs(x - x0) < half + h0 && Math.abs(top - y0) < 34)) continue;
    placed.push([x, top, half]);
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#f0fbff";
    ctx.fillText(t.name, x, top - 14);
    ctx.font = "11px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#9fb3c8";
    ctx.fillText(size(t.d), x, top);
  }
  hits = labels.map(([t, cx, cy0, r]) => ({ t, cx, cy: cy0, r }));
}
let hits = [];

function drawThing(t, cx, cy, r) {
  ctx.save();
  if (t.kind === "planet") {
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, shade(t.color, 1.35));
    g.addColorStop(0.7, t.color);
    g.addColorStop(1, shade(t.color, 0.35));
    ctx.fillStyle = g;
    disc(cx, cy, r);
  } else if (t.kind === "rock") {
    const s = rough(t), g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, shade(t.color, 1.3));
    g.addColorStop(1, shade(t.color, 0.4));
    ctx.fillStyle = g;
    ctx.beginPath();
    s.forEach((f, q) => {
      const a = (q / s.length) * Math.PI * 2, x = cx + Math.cos(a) * r * f, y = cy + Math.sin(a) * r * f * 0.88;
      q ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
  } else if (t.kind === "star" || t.kind === "neutron") {
    const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.8);
    g.addColorStop(0, hexA(t.color, 0.55));
    g.addColorStop(1, hexA(t.color, 0));
    ctx.fillStyle = g;
    disc(cx, cy, r * 1.8);
    const c = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    c.addColorStop(0, "#ffffff");
    c.addColorStop(0.6, shade(t.color, 1.15));
    c.addColorStop(1, t.color);
    ctx.fillStyle = c;
    disc(cx, cy, r);
  } else if (t.kind === "bh") {
    const g = ctx.createRadialGradient(cx, cy, r, cx, cy, r * 2.8);
    g.addColorStop(0, "rgba(253,186,116,0.9)");
    g.addColorStop(0.25, "rgba(251,146,60,0.45)");
    g.addColorStop(1, "rgba(251,146,60,0)");
    ctx.fillStyle = g;
    disc(cx, cy, r * 2.8);
    ctx.fillStyle = "#000";
    disc(cx, cy, r);
  } else if (t.kind === "galaxy") {
    ctx.translate(cx, cy);
    ctx.rotate(-0.35);
    ctx.scale(1, 0.38);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(255,250,240,0.95)");
    g.addColorStop(0.12, hexA(t.color, 0.75));
    g.addColorStop(0.6, hexA(t.color, 0.25));
    g.addColorStop(1, hexA(t.color, 0));
    ctx.fillStyle = g;
    disc(0, 0, r);
  } else if (t.kind === "region") {
    ctx.strokeStyle = hexA(t.color, 0.7);
    ctx.fillStyle = hexA(t.color, 0.04);
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.2;
    disc(cx, cy, r);
    ctx.stroke();
  } else if (t.kind === "human") {
    const H = r * 2;
    ctx.fillStyle = t.color;
    disc(cx, cy - H * 0.42, H * 0.08);
    round(cx - H * 0.11, cy - H * 0.32, H * 0.22, H * 0.4, H * 0.06);
    round(cx - H * 0.1, cy + H * 0.06, H * 0.08, H * 0.44, H * 0.03);
    round(cx + H * 0.02, cy + H * 0.06, H * 0.08, H * 0.44, H * 0.03);
  } else if (t.kind === "iss") {
    const S = r * 2;
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(cx - S / 2, cy - S * 0.012, S, S * 0.024);
    ctx.fillStyle = "#b45309";
    for (const f of [-0.46, -0.32, 0.2, 0.34]) ctx.fillRect(cx + f * S, cy - S * 0.17, S * 0.12, S * 0.34);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(cx - S * 0.12, cy - S * 0.035, S * 0.24, S * 0.07);
  } else if (t.kind === "rocket") {
    const H = r * 2, W2 = H / 13;
    ctx.fillStyle = t.color;
    round(cx - W2 / 2, cy - H / 2 + W2, W2, H - W2, W2 * 0.2);
    ctx.beginPath();
    ctx.moveTo(cx - W2 / 2, cy - H / 2 + W2);
    ctx.quadraticCurveTo(cx, cy - H / 2 - W2 * 0.4, cx + W2 / 2, cy - H / 2 + W2);
    ctx.fill();
  }
  ctx.restore();
}
function disc(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function round(x, y, ww, hh, rr) {
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + ww, y, x + ww, y + hh, rr);
  ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
  ctx.arcTo(x, y + hh, x, y, rr);
  ctx.arcTo(x, y, x + ww, y, rr);
  ctx.fill();
}
const rgb = (c) => [1, 3, 5].map((q) => parseInt(c.slice(q, q + 2), 16));
const hexA = (c, a) => `rgba(${rgb(c).join(",")},${a})`;
const shade = (c, f) => `rgb(${rgb(c).map((v) => Math.min(255, Math.round(v * f))).join(",")})`;

// ---------- state ----------
let z = zOf(1), target = z, playing = false, focus = -1, last = performance.now();
const $ = (s) => document.querySelector(s);
const slider = $("#sz-zoom");

function nearest(zz) {
  let best = 0;
  THINGS.forEach((t, i) => Math.abs(zOf(i) - zz) < Math.abs(zOf(best) - zz) && (best = i));
  return best;
}
function caption(i) {
  if (i === focus) return;
  focus = i;
  const t = THINGS[i], prev = THINGS[i - 1];
  $("#sz-kicker").textContent = KIND[t.kind];
  $("#sz-name").textContent = t.name;
  $("#sz-size").textContent = size(t.d);
  $("#sz-text").textContent = t.text;
  const lower = (s) => s.replace(/^(En|Den|Det|A|The) /, (m) => m.toLowerCase());
  $("#sz-rel").textContent = prev ? tr(`${times(t.d / prev.d)} ganger så stor som ${lower(prev.name)}.`, `${times(t.d / prev.d)} times the size of ${lower(prev.name)}.`) : "";
  const hsh = new URLSearchParams(location.hash.slice(1));
  hsh.set("ting", t.key);
  history.replaceState(null, "", `#${hsh}`);
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    target = Math.min(Z_MAX, target + dt * ((Z_MAX - Z_MIN) / 70));
    if (target >= Z_MAX) setPlay(false);
  }
  z += (target - z) * Math.min(1, dt * 6);
  draw(z);
  slider.value = String(Math.round(((z - Z_MIN) / (Z_MAX - Z_MIN)) * 1000));
  caption(nearest(z));
  $("#sz-width").textContent = tr(`Skjermen er ${size(10 ** z * (w / (w - LEFT)))} bred`, `The screen is ${size(10 ** z * (w / (w - LEFT)))} wide`);
  requestAnimationFrame(frame);
}
function go(i) {
  setPlay(false);
  target = zOf(Math.max(0, Math.min(THINGS.length - 1, i)));
}
function setPlay(on) {
  playing = on;
  if (on && target >= Z_MAX - 0.01) z = target = Z_MIN;
  $("[data-sz=play]").textContent = on ? "❚❚ Pause" : tr("▶ Fra et menneske til universet", "▶ From a person to the universe");
}

// ---------- input ----------
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  setPlay(false);
  target = Math.max(Z_MIN, Math.min(Z_MAX, target + e.deltaY * 0.0025));
}, { passive: false });
canvas.addEventListener("click", (e) => {
  const hit = hits.filter((q) => Math.hypot(e.clientX - q.cx, e.clientY - q.cy) <= Math.max(q.r, 8)).sort((a, b) => a.r - b.r)[0];
  if (hit) go(THINGS.indexOf(hit.t));
});
slider.addEventListener("input", () => {
  setPlay(false);
  target = z = Z_MIN + (Number(slider.value) / 1000) * (Z_MAX - Z_MIN);
});
document.querySelector(".sz-bar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sz]");
  if (!b) return;
  if (b.dataset.sz === "play") setPlay(!playing);
  else go(nearest(target) + (b.dataset.sz === "next" ? 1 : -1));
});
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea") && e.target !== slider) return;
  if (e.key === "ArrowRight") go(nearest(target) + 1);
  else if (e.key === "ArrowLeft") go(nearest(target) - 1);
  else if (e.key === " ") {
    e.preventDefault();
    setPlay(!playing);
  } else return;
});
$("#open-about").addEventListener("click", () => ($("#about").hidden = false));
$("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
addEventListener("resize", resize);

// ---------- start ----------
resize();
W.arrival(8);
W.setupNav(8);
const want = THINGS.findIndex((t) => t.key === new URLSearchParams(location.hash.slice(1)).get("ting"));
if (want >= 0) z = target = zOf(want);
requestAnimationFrame(frame);
W.warpReady();
window.__sizes = { THINGS, zOf, go };

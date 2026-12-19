/* ORBIT, theme: the distance ladder. How we know how far away things are, in six rungs from a
   laser echo off the Moon to the ruler in the background radiation. Each rung has a drawing that
   moves, a control with real numbers, and a link to where it shows in ORBIT. On the right, the
   ladder: how far each method reaches, on a logarithmic scale, overlapping the one below. */

import * as W from "./shared/warp.ts";
import * as S from "./stigen-tall.js";
import * as K from "./sol/kepler.js";
import * as Cos from "./kosmos/kosmologi.js";
import { tr, EN, LOCALE } from "./shared/language.ts";

const LEVEL = 10;
const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const nf = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const L = EN ? 1 : 0;

// ---------- words ----------
function lyText(ly) {
  if (ly >= 1e9) return tr(`${nf.format(ly / 1e9)} milliarder lysår`, `${nf.format(ly / 1e9)} billion light years`);
  if (ly >= 1e6) return tr(`${nf.format(ly / 1e6)} millioner lysår`, `${nf.format(ly / 1e6)} million light years`);
  if (ly >= 0.5) return tr(`${nf.format(ly)} lysår`, `${nf.format(ly)} light years`);
  const km = ly * S.LY_KM;
  if (km > 1e9) return tr(`${nf.format(km / S.AU_KM)} AU`, `${nf.format(km / S.AU_KM)} AU`);
  return `${nf0.format(km)} km`;
}
const shortLy = (ly) => (ly >= 1e9 ? tr(`${nf.format(ly / 1e9)} mrd. lysår`, `${nf.format(ly / 1e9)} bn ly`) : ly >= 1e6 ? tr(`${nf.format(ly / 1e6)} mill. lysår`, `${nf.format(ly / 1e6)}M ly`)
  : ly >= 1 ? tr(`${nf.format(ly)} lysår`, `${nf.format(ly)} ly`) : lyText(ly));
// Angles in arc seconds, as small as they get.
const arcText = (a) => (a >= 0.1 ? `${nf.format(a)}″` : a >= 1e-4 ? `${nf.format(a * 1000)} ${tr("tusendels", "milli")}″` : `${nf.format(a * 1e6)} ${tr("milliontedels", "micro")}″`);

const RUNG_TEXT = {
  laser: {
    short: ["Laser", "Laser"], name: ["Laser og radar", "Laser and radar"], reach: ["Månen og planetene", "The Moon and the planets"],
    text: [[
      "Send lys ut og tid ekkoet. Lyset går 299 792 km i sekundet, så tiden fram og tilbake gir avstanden.",
      "Observatorier skyter laser mot speilene som Apollo 11, 14 og 15 og to sovjetiske kjøretøy satte ut, og måler avstanden til Månen på millimeteren. Slik vet vi at Månen fjerner seg 3,8 cm i året.",
      "Radarekko fra Venus i 1961 ga avstanden til sola, den astronomiske enheten: 149 597 870,7 km. Alle trinnene over står på den.",
    ], [
      "Send light out and time the echo. Light travels 299,792 km a second, so the time out and back gives the distance.",
      "Observatories fire lasers at the mirrors left by Apollo 11, 14 and 15 and two Soviet rovers, and measure the distance to the Moon to the millimetre. That is how we know the Moon is moving away by 3.8 cm a year.",
      "Radar echoes from Venus in 1961 gave the distance to the Sun, the astronomical unit: 149,597,870.7 km. Every rung above stands on it.",
    ]],
    note: ["Jorda og Månen er tegnet i riktig skala og avstand. Pulsen går i ekte fart.", "The Earth and the Moon are drawn to scale, at the right distance. The pulse moves at its real speed."],
  },
  parallakse: {
    short: ["Parallakse", "Parallax"], name: ["Parallakse", "Parallax"], reach: ["De nærmeste stjernene, ut til titusener av lysår", "The nearest stars, out to tens of thousands of light years"],
    text: [[
      "Hold en finger foran ansiktet og blunk med ett øye av gangen: fingeren hopper mot bakgrunnen. Jorda flytter seg 300 millioner km på et halvt år, og da hopper de nære stjernene litt mot de fjerne.",
      "Vinkelen og grunnlinja fra radaren gir avstanden med ren geometri. Den første ble målt i 1838, av Friedrich Bessel. Romteleskopet Gaia har målt parallaksen til nesten 1,5 milliarder stjerner, og stjernene på nivå 3 har avstandene sine derfra.",
    ], [
      "Hold a finger in front of your face and blink one eye at a time: the finger jumps against the background. The Earth moves 300 million km in half a year, and the nearby stars jump a little against the distant ones.",
      "The angle and the baseline from radar give the distance by plain geometry. The first was measured in 1838, by Friedrich Bessel. The Gaia space telescope has measured the parallax of almost 1.5 billion stars, and the stars on level 3 have their distances from it.",
    ]],
    note: ["Ikke i skala: vinglingen er sterkt forstørret.", "Not to scale: the wobble is greatly enlarged."],
  },
  cefeider: {
    short: ["Cepheider", "Cepheids"], name: ["Cepheider", "Cepheids"], reach: ["Melkeveien og nabogalaksene, ut til 100 millioner lysår", "The Milky Way and the nearby galaxies, out to 100 million light years"],
    text: [[
      "Noen gule kjempestjerner puster: de blir større og lysere og mindre igjen, i fast takt. I 1912 fant Henrietta Leavitt at jo langsommere de pulserer, jo lysere er de egentlig.",
      "Takten gir den sanne lysstyrken, og hvor svak stjernen ser ut, gir avstanden. De nærmeste Cepheidene er målt med parallakse, så trinnet står på trinnet under.",
      "Med en Cepheide i Andromeda, V1, viste Edwin Hubble i 1923 at Andromeda ligger langt utenfor Melkeveien. Universet var mye større enn noen hadde trodd.",
    ], [
      "Some yellow giant stars breathe: they grow bigger and brighter and shrink again, at a steady beat. In 1912 Henrietta Leavitt found that the slower they pulse, the brighter they truly are.",
      "The beat gives the true brightness, and how faint the star looks gives the distance. The nearest Cepheids are measured by parallax, so this rung stands on the one below.",
      "With a Cepheid in Andromeda, V1, Edwin Hubble showed in 1923 that Andromeda lies far outside the Milky Way. The universe was much bigger than anyone had thought.",
    ]],
    note: ["Hubble fikk 900 000 lysår. Først i 1952 fant Walter Baade at det finnes to slags Cepheider, og avstanden ble mer enn doblet.", "Hubble got 900,000 light years. Only in 1952 did Walter Baade find that there are two kinds of Cepheid, and the distance more than doubled."],
  },
  supernovaer: {
    short: ["Supernovaer", "Supernovae"], name: ["Supernovaer", "Supernovae"], reach: ["Ut til ti milliarder lysår", "Out to ten billion light years"],
    text: [[
      "En hvit dverg som stjeler gass fra en nabostjerne, eksploderer når den når omtrent 1,4 solmasser. Derfor lyser disse supernovaene, type Ia, nesten like sterkt hver gang: en stund like sterkt som en hel galakse.",
      "De kalibreres i galakser der vi har målt Cepheider. I 1998 viste to lag at de fjerne supernovaene er svakere enn de skulle vært: universet utvider seg stadig fortere. Det ga Nobelprisen i 2011 og navnet mørk energi.",
    ], [
      "A white dwarf that steals gas from a neighbouring star explodes when it reaches about 1.4 solar masses. So these supernovae, type Ia, shine almost equally bright every time: for a while as bright as a whole galaxy.",
      "They are calibrated in galaxies where we have measured Cepheids. In 1998 two teams showed that the distant supernovae are fainter than they should be: the universe is expanding ever faster. That won the Nobel Prize in 2011 and the name dark energy.",
    ]],
    note: ["Lysstyrken faller med kvadratet av avstanden: dobbelt så langt unna er fire ganger svakere.", "Brightness falls with the square of the distance: twice as far is four times fainter."],
  },
  rodforskyvning: {
    short: ["Rødforskyvning", "Redshift"], name: ["Rødforskyvning", "Redshift"], reach: ["Hele det synlige universet", "The whole visible universe"],
    text: [[
      "Lyset fra fjerne galakser er strukket: linjene i spekteret er flyttet mot rødt. Georges Lemaître (1927) og Edwin Hubble (1929) fant at jo lenger unna en galakse er, jo mer strukket er lyset. Rommet selv utvider seg, og lyset strekkes med det.",
      "Når sammenhengen er kalibrert med supernovaer, holder det å måle spekteret. Slik har kartene med millioner av galakser fått avstandene sine, også de 43 507 galaksene på nivå 4.",
    ], [
      "The light from distant galaxies is stretched: the lines in the spectrum have moved towards red. Georges Lemaître (1927) and Edwin Hubble (1929) found that the further away a galaxy is, the more its light is stretched. Space itself is expanding, and the light is stretched with it.",
      "Once the relation is calibrated with supernovae, measuring the spectrum is enough. That is how the maps of millions of galaxies got their distances, including the 43,507 galaxies on level 4.",
    ]],
    note: ["Avstanden er der galaksen er nå. Den regnes med Planck-verdiene, som på nivå 5 og 6.", "The distance is where the galaxy is now. It is worked out with the Planck values, as on levels 5 and 6."],
  },
  bakgrunnen: {
    short: ["Linjalen", "The ruler"], name: ["Den kosmiske linjalen", "The cosmic ruler"], reach: ["Fra en halv milliard lysår til kanten", "From half a billion light years to the edge"],
    text: [[
      "Det unge universet var en glovarm suppe der lydbølger gikk gjennom. Da det ble gjennomsiktig etter 372 000 år, frøs bølgene fast: en linjal som i dag er 480 millioner lysår lang.",
      "Den ser vi som størrelsen på flekkene i bakgrunnsstrålingen, og galaksene ligger litt oftere akkurat så langt fra hverandre. Linjalen er regnet fra fysikk, ikke fra trinnene under.",
      "Den gir en egen vei til hvor fort universet vokser: 67,4 km/s per megaparsec. Stigen, trinn for trinn, gir 73,0. Forskjellen er større enn usikkerheten, og ingen vet ennå hvorfor. Det kalles Hubble-spenningen.",
    ], [
      "The young universe was a searing soup that sound waves travelled through. When it became transparent after 372,000 years, the waves froze: a ruler that is 480 million light years long today.",
      "We see it as the size of the spots in the background radiation, and galaxies are a little more often exactly that far apart. The ruler is worked out from physics, not from the rungs below.",
      "It gives its own answer for how fast the universe grows: 67.4 km/s per megaparsec. The ladder, rung by rung, gives 73.0. The difference is bigger than the uncertainty, and nobody knows why yet. It is called the Hubble tension.",
    ]],
    note: ["Ringene i kartet er tegnet for å vise ideen. I ekte kart synes linjalen bare i statistikken over millioner av galakser.", "The rings in the map are drawn to show the idea. In real maps the ruler only shows in the statistics of millions of galaxies."],
  },
};
const RUNGS = S.RUNGS.map((r) => ({ ...r, ...RUNG_TEXT[r.key] }));
const SEE = { 2: tr("Se Månen på nivå 2", "See the Moon on level 2"), 3: tr("Se Proxima på nivå 3", "See Proxima on level 3"), 4: tr("Se det på nivå 4", "See it on level 4"),
  6: tr("Se Comahopen på nivå 5", "See the Coma Cluster on level 5"), 7: tr("Se bakgrunnsstrålingen på nivå 6", "See the background radiation on level 6") };

// ---------- state ----------
const state = { k: 0, pulse: -1e9, parLy: 4.25, cephDays: 31.4, snLy: 1e9, z: 0.023 };
const canvas = $("#gl"), g = canvas.getContext("2d");
let W0 = 0, H0 = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1);
  W0 = innerWidth;
  H0 = innerHeight;
  canvas.width = W0 * DPR;
  canvas.height = H0 * DPR;
  canvas.style.width = `${W0}px`;
  canvas.style.height = `${H0}px`;
}
// Where the drawing goes: between the card and the ladder.
const LADDER_W = 300;
function box() {
  const card = $(".lad-card").getBoundingClientRect();
  const x = W0 > 900 ? card.right + 30 : 20, x1 = W0 > 900 ? W0 - LADDER_W - 20 : W0 - 20;
  return { x, y: 150, w: Math.max(200, x1 - x), h: Math.max(200, H0 - 150 - 140) };
}

// ---------- small drawing helpers ----------
const text = (s, x, y, { size = 12, color = "#94a3b8", align = "left", font = "var(--mono)", base = "alphabetic" } = {}) => {
  g.font = `${size}px ${font === "var(--mono)" ? "ui-monospace, SFMono-Regular, Menlo, monospace" : "system-ui, sans-serif"}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = base;
  g.fillText(s, x, y);
};
function disc(x, y, r, inner, outer) {
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function glow(x, y, r, color, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.globalAlpha = a;
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
}
// The same scattered points each frame.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const BACK = (() => {
  const r = rng(7);
  return Array.from({ length: 70 }, () => [r(), r(), 0.3 + r() * 0.7]);
})();

// ---------- rung 1: laser ----------
function moonKm() {
  const p = K.lunarPosition(K.jdOf(Date.now()));
  return Math.hypot(...p) * S.AU_KM;
}
function drawLaser(b, t) {
  const d = moonKm(), surf = d - S.EARTH_R - S.MOON_R;
  const D = b.w - 80, x0 = b.x + 40, y = b.y + b.h * 0.45;
  const re = Math.max(3, (D * S.EARTH_R) / d), rm = Math.max(1.5, (D * S.MOON_R) / d);
  const ex = x0, mx = x0 + D;
  disc(ex, y, re, "#7dd3fc", "#1e3a8a");
  disc(mx, y, rm, "#e5e7eb", "#52525b");
  text(tr("Jorda", "Earth"), ex, y + re + 18, { align: "center" });
  text(tr("Månen", "the Moon"), mx, y + rm + 18, { align: "center" });
  // The pulse: one way takes surf / c seconds, in real time.
  const one = surf / S.C_KMS, e = t - state.pulse;
  const k = e < one ? e / one : e < 2 * one ? 2 - e / one : -1;
  if (k >= 0) {
    const px = ex + re + (mx - rm - ex - re) * k;
    g.strokeStyle = "#4ade80";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px - (e < one ? 14 : -14), y);
    g.lineTo(px, y);
    g.stroke();
    glow(px, y, 10, "rgba(74,222,128,0.9)");
  }
  g.strokeStyle = "rgba(148,163,184,0.25)";
  g.setLineDash([3, 5]);
  g.beginPath();
  g.moveTo(ex + re + 4, y + 40);
  g.lineTo(mx - rm - 4, y + 40);
  g.stroke();
  g.setLineDash([]);
  text(tr(`${nf0.format(Math.round(surf))} km fra bakken til speilet`, `${nf0.format(Math.round(surf))} km from the ground to the mirror`), (ex + mx) / 2, y + 58, { align: "center" });
  const shown = e < 0 ? 0 : Math.min(e, 2 * one);
  text(`${nf2.format(shown)} s`, (ex + mx) / 2, y - 40, { size: 26, color: e >= 2 * one ? "#4ade80" : "#e2e8f0", align: "center" });
  text(e >= 2 * one ? tr("ekkoet er tilbake", "the echo is back") : e >= 0 ? tr("pulsen er på vei", "the pulse is on its way") : "", (ex + mx) / 2, y - 18, { align: "center" });
  if (!STILL && e > 2 * one + 2.5) state.pulse = t;
}
function laserCtl() {
  const d = moonKm(), surf = d - S.EARTH_R - S.MOON_R;
  return `<button type="button" class="btn primary" data-lad="pulse">${tr("Send en laserpuls", "Fire a laser pulse")}</button>
    <div class="lad-out mono">${tr("Månen akkurat nå", "The Moon right now")}: <b>${nf0.format(Math.round(d))} km</b> ${tr("midt til midt", "centre to centre")}.<br>
    ${tr("Ekkoet kommer etter", "The echo returns after")} <b>${nf2.format(S.echoSeconds(surf))} s</b>.</div>`;
}

// ---------- rung 2: parallax ----------
function drawParallax(b, t) {
  const cx = b.x + b.w * 0.42, R = Math.min(b.w, b.h) * 0.16, sy = b.y + b.h - R - 30;
  const a = (t / 8) * Math.PI * 2, ex = cx + R * Math.cos(a), ey = sy + R * 0.35 * Math.sin(a);
  // The far stars at the top, the near star between.
  const top = b.y + 26, frac = 0.25 + 0.6 * Math.min(1, Math.log10(state.parLy / 4.25) / Math.log10(30000 / 4.25));
  const nx = cx, ny = sy - (sy - top) * frac;
  g.strokeStyle = "rgba(148,163,184,0.35)";
  g.beginPath();
  g.ellipse(cx, sy, R, R * 0.35, 0, 0, Math.PI * 2);
  g.stroke();
  glow(cx, sy, 26, "rgba(253,224,71,0.8)");
  disc(cx, sy, 7, "#fef9c3", "#f59e0b");
  for (const [u, v, s] of BACK) {
    g.fillStyle = `rgba(226,232,240,${s * 0.8})`;
    g.fillRect(b.x + u * b.w * 0.84, top - 14 + v * 18, 1.6, 1.6);
  }
  text(tr("fjerne stjerner", "distant stars"), b.x + 4, top - 22);
  // Sight lines from the two ends of the orbit, and from the Earth now.
  const hit = (x, y) => x + ((nx - x) * (top - y)) / (ny - y);
  for (const s of [-1, 1]) {
    const qx = cx + s * R;
    g.strokeStyle = "rgba(165,243,252,0.18)";
    g.beginPath();
    g.moveTo(qx, sy);
    g.lineTo(hit(qx, sy), top);
    g.stroke();
  }
  g.strokeStyle = "rgba(165,243,252,0.7)";
  g.setLineDash([4, 4]);
  g.beginPath();
  g.moveTo(ex, ey);
  g.lineTo(hit(ex, ey), top);
  g.stroke();
  g.setLineDash([]);
  disc(ex, ey, 5, "#7dd3fc", "#1d4ed8");
  glow(nx, ny, 12, "rgba(165,243,252,0.9)");
  disc(nx, ny, 3.5, "#ffffff", "#a5f3fc");
  text(tr("nær stjerne", "nearby star"), nx + 10, ny + 4, { color: "#a5f3fc" });
  text(tr("jordbanen", "Earth's orbit"), cx + R + 8, sy + 4);
  // What we see: the star swinging to and fro against the far ones, once a year.
  const ix = b.x + b.w * 0.78, iy = b.y + b.h * 0.42, iw = b.w * 0.2, ih = 110;
  g.strokeStyle = "rgba(148,163,184,0.3)";
  g.strokeRect(ix - iw / 2, iy - ih / 2, iw, ih);
  text(tr("slik ser vi det", "what we see"), ix, iy - ih / 2 - 8, { align: "center" });
  const r = rng(3);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = "rgba(226,232,240,0.6)";
    g.fillRect(ix - iw / 2 + r() * iw, iy - ih / 2 + r() * ih, 1.6, 1.6);
  }
  const amp = (iw / 2 - 12) * Math.min(1, (4.25 / state.parLy) ** 0.3);
  glow(ix - amp * Math.cos(a), iy, 10, "rgba(165,243,252,0.9)");
  disc(ix - amp * Math.cos(a), iy, 3, "#ffffff", "#a5f3fc");
}
const parLog = (v) => 4.25 * (30000 / 4.25) ** (v / 1000);
function parallaxCtl() {
  const v = Math.round((1000 * Math.log10(state.parLy / 4.25)) / Math.log10(30000 / 4.25));
  return `<label class="lad-lab">${tr("Avstand til stjernen", "Distance to the star")}<input type="range" min="0" max="1000" value="${v}" data-in="par"></label><div class="lad-out mono" id="lad-out"></div>`;
}
function parallaxOut() {
  const p = S.parallaxArcsec(state.parLy), km = S.coinKm(p);
  return tr(`<b>${shortLy(state.parLy)}</b> unna: den vingler <b>${arcText(p)}</b> til hver side, like lite som en mynt på 2 cm sett fra <b>${nf.format(km)} km</b>.`,
    `<b>${shortLy(state.parLy)}</b> away: it wobbles <b>${arcText(p)}</b> to each side, as small as a 2 cm coin seen from <b>${nf.format(km)} km</b>.`)
    + (state.parLy > 5000 ? `<br><span class="muted">${tr("Her er Gaia på grensen av det den klarer for klare stjerner.", "Here Gaia is at the limit of what it can do for bright stars.")}</span>` : "");
}

// ---------- rung 3: Cepheids ----------
// A Cepheid's light: a quick rise and a slow fall.
const cephCurve = (ph) => {
  const f = ph - Math.floor(ph);
  return f < 0.18 ? Math.sin(((f / 0.18) * Math.PI) / 2) : 1 - (f - 0.18) / 0.82;
};
function drawCepheid(b, t) {
  const P = state.cephDays, beat = 0.8 + Math.log10(P) * 1.5, ph = t / beat, lum = cephCurve(ph);
  const sx = b.x + b.w * 0.2, sy = b.y + b.h * 0.42, M = S.leavitt(P), base = 18 + (-M - 2) * 6;
  glow(sx, sy, base * (2.4 + lum), `rgba(253,230,138,${0.35 + 0.4 * lum})`);
  disc(sx, sy, base * (1 + 0.08 * lum), "#fffbeb", "#f59e0b");
  text(`${tr("en takt", "one beat")}: ${nf1.format(P)} ${tr("dager", "days")}`, sx, sy + base * 2.4 + 24, { align: "center", color: "#fde68a" });
  // The light curve, two beats, with a marker at now.
  const cx = b.x + b.w * 0.45, cw = b.w * 0.5, cy = b.y + 20, ch = b.h * 0.32;
  g.strokeStyle = "rgba(148,163,184,0.25)";
  g.strokeRect(cx, cy, cw, ch);
  g.strokeStyle = "#fde68a";
  g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 0; i <= 200; i++) {
    const x = cx + (cw * i) / 200, v = cephCurve((2 * i) / 200);
    i ? g.lineTo(x, cy + ch - 8 - v * (ch - 16)) : g.moveTo(x, cy + ch - 8 - v * (ch - 16));
  }
  g.stroke();
  g.lineWidth = 1;
  const mx = cx + cw * ((ph % 2) / 2);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(mx, cy + ch - 8 - lum * (ch - 16), 3.5, 0, Math.PI * 2);
  g.fill();
  text(tr("lyset, to takter", "the light, two beats"), cx, cy - 6);
  // Leavitt's law: period against true brightness.
  const lx = cx, ly = cy + ch + 46, lw = cw, lh = b.h - ch - 80;
  g.strokeStyle = "rgba(148,163,184,0.25)";
  g.strokeRect(lx, ly, lw, lh);
  const X = (p) => lx + (lw * Math.log10(p)) / 2, Mmin = S.leavitt(1), Mmax = S.leavitt(100);
  const Y = (m) => ly + lh - 8 - ((Mmin - m) / (Mmin - Mmax)) * (lh - 16);
  g.strokeStyle = "rgba(253,230,138,0.6)";
  g.beginPath();
  g.moveTo(X(1), Y(Mmin));
  g.lineTo(X(100), Y(Mmax));
  g.stroke();
  const r = rng(11);
  for (let i = 0; i < 40; i++) {
    const p = 10 ** (0.05 + r() * 1.9), m = Math.max(Mmax, Math.min(Mmin, S.leavitt(p) + (r() - 0.5) * 0.5));
    g.fillStyle = "rgba(253,230,138,0.45)";
    g.fillRect(X(p) - 1.5, Y(m) - 1.5, 3, 3);
  }
  glow(X(P), Y(M), 10, "rgba(255,255,255,0.9)");
  text(tr("Leavitts lov: takten gir lysstyrken", "Leavitt's law: the beat gives the brightness"), lx, ly - 6);
  for (const p of [1, 10, 100]) text(`${p} ${tr("d", "d")}`, X(p), ly + lh + 14, { align: p === 1 ? "left" : p === 100 ? "right" : "center", size: 10.5 });
  text(tr("lysere ↑", "brighter ↑"), lx + 6, ly + 16, { size: 10.5 });
}
function cepheidCtl() {
  const v = Math.round(500 * Math.log10(state.cephDays));
  return `<label class="lad-lab">${tr("Takten", "The beat")}<input type="range" min="0" max="1000" value="${v}" data-in="ceph"></label><div class="lad-out mono" id="lad-out"></div>`;
}
function cepheidOut() {
  const M = S.leavitt(state.cephDays), v1 = S.distanceLy(S.V1.m, S.leavitt(S.V1.days));
  return tr(`${nf1.format(state.cephDays)} dager: den lyser som <b>${nf.format(S.sunsOf(M))} soler</b>.`, `${nf1.format(state.cephDays)} days: it shines like <b>${nf.format(S.sunsOf(M))} Suns</b>.`)
    + `<br><span class="muted">${tr(`V1 i Andromeda: 31,4 dager, men ser ut som størrelsesklasse 19,1. Det gir ${shortLy(v1)}.`, `V1 in Andromeda: 31.4 days, but looks like magnitude 19.1. That gives ${shortLy(v1)}.`)}</span>`;
}

// ---------- rung 4: supernovae ----------
const GALAXY = (() => {
  const r = rng(21), pts = [];
  for (let i = 0; i < 900; i++) {
    const arm = i % 2, s = r() ** 0.7, th = s * 7 + arm * Math.PI + (r() - 0.5) * 0.6;
    pts.push([Math.cos(th) * s, Math.sin(th) * s * 0.45, 0.25 + r() * 0.6]);
  }
  return pts;
})();
function snLight(t) {
  const f = t % 7;
  return f < 0.8 ? f / 0.8 : f < 5.5 ? Math.exp(-(f - 0.8) * 0.9) : 0;
}
function drawSupernova(b, t) {
  const cx = b.x + b.w * 0.42, cy = b.y + b.h * 0.36;
  const size = Math.max(8, Math.min(b.w * 0.36, 260 * (1e7 / state.snLy) ** 0.3)), fade = Math.min(1, (3e8 / state.snLy) ** 0.15);
  for (const [x, y, a] of GALAXY) {
    g.fillStyle = `rgba(203,213,225,${a * fade * 0.7})`;
    g.fillRect(cx + x * size, cy + y * size, 1.5, 1.5);
  }
  glow(cx, cy, size * 0.25, `rgba(254,243,199,${0.5 * fade})`);
  const s = snLight(t), qx = cx + size * 0.42, qy = cy - size * 0.12;
  if (s > 0.01) {
    glow(qx, qy, 6 + 26 * s, `rgba(255,237,213,${s})`);
    disc(qx, qy, 1.5 + 2 * s, "#ffffff", "#fb923c");
  }
  // How faint it looks, on the magnitude scale, with what can see it.
  const m = S.apparent(S.SN_M, state.snLy), lx = b.x + 20, lw = b.w - 40, ly = b.y + b.h - 60;
  const X = (v) => lx + (lw * (v + 2)) / 34;
  g.strokeStyle = "rgba(148,163,184,0.4)";
  g.beginPath();
  g.moveTo(lx, ly);
  g.lineTo(lx + lw, ly);
  g.stroke();
  for (const [v, s1] of [[-1.5, tr("Sirius", "Sirius")], [6, tr("øyet", "the eye")], [13, tr("kikkert", "binoculars")], [25, tr("store teleskoper", "big telescopes")], [31, "Hubble / JWST"]]) {
    g.fillStyle = "rgba(148,163,184,0.6)";
    g.fillRect(X(v) - 0.5, ly - 6, 1, 12);
    text(s1, X(v), ly + 22, { align: "center", size: 10.5 });
  }
  glow(X(m), ly, 12, "rgba(251,146,60,0.9)");
  text(`${tr("ser ut som", "looks like")} ${nf1.format(m)}`, X(m), ly - 14, { align: "center", color: "#fdba74" });
  text(tr("← lysere      størrelsesklasse      svakere →", "← brighter      magnitude      fainter →"), lx + lw / 2, ly + 42, { align: "center", size: 10.5, color: "#64748b" });
}
const snLog = (v) => 1e7 * 1000 ** (v / 1000);
function supernovaCtl() {
  const v = Math.round((1000 * Math.log10(state.snLy / 1e7)) / 3);
  return `<label class="lad-lab">${tr("Avstand til galaksen", "Distance to the galaxy")}<input type="range" min="0" max="1000" value="${v}" data-in="sn"></label><div class="lad-out mono" id="lad-out"></div>`;
}
function supernovaOut() {
  const m = S.apparent(S.SN_M, state.snLy), vsEye = 10 ** (0.4 * (m - 6));
  return tr(`<b>${shortLy(state.snLy)}</b> unna ser den ut som størrelsesklasse <b>${nf1.format(m)}</b>`, `<b>${shortLy(state.snLy)}</b> away it looks like magnitude <b>${nf1.format(m)}</b>`)
    + (vsEye > 1 ? tr(`, ${nf.format(vsEye)} ganger svakere enn de svakeste stjernene du ser med øyet.`, `, ${nf.format(vsEye)} times fainter than the faintest stars you can see by eye.`) : ".");
}

// ---------- rung 5: redshift ----------
const NM0 = 350, NM1 = 12000;
function nmColour(nm) {
  // Rough visible colours, grey beyond.
  if (nm < 380 || nm > 750) return null;
  const stops = [[380, [120, 60, 200]], [440, [60, 80, 255]], [490, [0, 200, 255]], [530, [60, 230, 90]], [580, [250, 230, 40]], [620, [255, 130, 20]], [750, [200, 20, 20]]];
  for (let i = 1; i < stops.length; i++) {
    if (nm <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (nm - a) / (b - a);
      return ca.map((c, j) => Math.round(c + (cb[j] - c) * f));
    }
  }
  return null;
}
function drawRedshift(b, t) {
  const lx = b.x + 20, lw = b.w - 40, X = (nm) => lx + (lw * Math.log(nm / NM0)) / Math.log(NM1 / NM0);
  const bar = (y, z, label) => {
    for (let x = 0; x < lw; x += 2) {
      const nm = NM0 * (NM1 / NM0) ** (x / lw), c = nmColour(nm);
      g.fillStyle = c ? `rgb(${c})` : "rgba(71,85,105,0.55)";
      g.fillRect(lx + x, y, 2, 26);
    }
    for (const l of S.LINES) {
      const nm = S.shifted(l.nm, z);
      if (nm > NM1) continue;
      g.fillStyle = "#020617";
      g.fillRect(X(nm) - 1.5, y, 3, 26);
    }
    text(label, lx, y - 8);
  };
  const y1 = b.y + 30, y2 = b.y + 110;
  bar(y1, 0, tr("i laboratoriet", "in the laboratory"));
  bar(y2, state.z, `${tr("fra galaksen", "from the galaxy")}, z = ${nf.format(state.z)}`);
  for (const l of S.LINES) {
    const a = X(l.nm), c = S.shifted(l.nm, state.z);
    if (c > NM1) continue;
    g.strokeStyle = "rgba(244,114,182,0.35)";
    g.beginPath();
    g.moveTo(a, y1 + 26);
    g.lineTo(X(c), y2);
    g.stroke();
  }
  for (const [nm, s] of [[400, "400 nm"], [700, "700 nm"], [1000, "1 µm"], [2000, "2 µm"], [5000, "5 µm"], [10000, "10 µm"]]) text(s, X(nm), y2 + 44, { align: "center", size: 10.5 });
  text(tr("synlig lys", "visible light"), (X(380) + X(750)) / 2, y2 + 60, { align: "center", size: 10.5, color: "#64748b" });
  text(tr("infrarødt →", "infrared →"), X(2500), y2 + 60, { align: "center", size: 10.5, color: "#64748b" });
  // A wave on its way to us, stretched as it goes.
  const wy = b.y + Math.min(b.h * 0.62, 300), w0 = 14, x0 = b.x + 40, x1 = b.x + b.w - 40;
  g.strokeStyle = "#f472b6";
  g.lineWidth = 1.6;
  g.beginPath();
  let ph = -t * 6;
  for (let x = x0; x <= x1; x += 2) {
    const s = (x - x0) / (x1 - x0), lam = w0 * (1 + state.z * s);
    ph += (2 * Math.PI * 2) / lam;
    const y = wy + Math.sin(ph) * 14;
    x === x0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  g.lineWidth = 1;
  glow(x0 - 14, wy, 18, "rgba(203,213,225,0.7)");
  text(tr("galaksen", "the galaxy"), x0 - 14, wy + 36, { align: "center" });
  glow(x1 + 14, wy, 18, "rgba(125,211,252,0.7)");
  text(tr("oss", "us"), x1 + 14, wy + 36, { align: "center" });
}
const zLog = (v) => 0.001 * 12000 ** (v / 1000);
function redshiftCtl() {
  const v = Math.round((1000 * Math.log10(state.z / 0.001)) / Math.log10(12000));
  return `<label class="lad-lab">${tr("Rødforskyvningen z", "The redshift z")}<input type="range" min="0" max="1000" value="${v}" data-in="z"></label><div class="lad-out mono" id="lad-out"></div>`;
}
function redshiftOut() {
  const d = Cos.comoving(state.z) * S.PC_LY * 1e6, back = Cos.lookback(state.z);
  return tr(`Lyset er strukket <b>${nf.format(state.z * 100)} %</b>. Galaksen er nå <b>${shortLy(d)}</b> unna, og lyset har vært <b>${back >= 1 ? `${nf.format(back)} milliarder` : `${nf.format(back * 1000)} millioner`} år</b> på vei.`,
    `The light is stretched by <b>${nf.format(state.z * 100)} %</b>. The galaxy is now <b>${shortLy(d)}</b> away, and the light has travelled for <b>${back >= 1 ? `${nf.format(back)} billion` : `${nf.format(back * 1000)} million`} years</b>.`)
    + (state.z < 0.1 ? `<br><span class="muted">${tr(`Hubbles lov alene gir ${shortLy(S.hubbleLy(state.z, Cos.H0))}.`, `Hubble's law alone gives ${shortLy(S.hubbleLy(state.z, Cos.H0))}.`)}</span>` : "")
    + (state.z > 1100 ? `<br><span class="muted">${tr("Lenger kan vi ikke se: dette er bakgrunnsstrålingen.", "We cannot see further: this is the background radiation.")}</span>` : "");
}

// ---------- rung 6: the ruler ----------
const FIELD = (() => {
  const r = rng(41), pts = [], centres = [];
  for (let i = 0; i < 7; i++) centres.push([0.12 + r() * 0.76, 0.12 + r() * 0.76]);
  for (const [x, y] of centres) {
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2, d = 0.16 * (1 + (r() - 0.5) * 0.12);
      pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d, 1]);
    }
    for (let i = 0; i < 12; i++) pts.push([x + (r() - 0.5) * 0.05, y + (r() - 0.5) * 0.05, 1]);
  }
  for (let i = 0; i < 600; i++) pts.push([r(), r(), 0]);
  return { pts, centres };
})();
function drawRuler(b, t) {
  const side = Math.min(b.w * 0.55, b.h - 40), fx = b.x, fy = b.y + 10;
  const show = 0.5 + 0.5 * Math.sin(t * 0.8);
  for (const [x, y, ring] of FIELD.pts) {
    g.fillStyle = ring ? `rgba(196,181,253,${0.45 + 0.4 * show})` : "rgba(148,163,184,0.45)";
    g.fillRect(fx + x * side, fy + y * side, 1.8, 1.8);
  }
  g.strokeStyle = `rgba(196,181,253,${0.15 + 0.5 * show})`;
  g.setLineDash([4, 5]);
  for (const [x, y] of FIELD.centres) {
    g.beginPath();
    g.arc(fx + x * side, fy + y * side, 0.16 * side, 0, Math.PI * 2);
    g.stroke();
  }
  g.setLineDash([]);
  const [c0x, c0y] = FIELD.centres[0];
  g.strokeStyle = "#c4b5fd";
  g.beginPath();
  g.moveTo(fx + c0x * side, fy + c0y * side);
  g.lineTo(fx + (c0x + 0.16) * side, fy + c0y * side);
  g.stroke();
  text(tr("480 mill. lysår", "480M light years"), fx + (c0x + 0.08) * side, fy + c0y * side - 6, { align: "center", color: "#ddd6fe", size: 11 });
  // The two answers for the expansion rate.
  const hx = b.x + side + 40, hw = b.w - side - 50, hy = b.y + b.h * 0.3;
  if (hw < 120) return;
  const X = (v) => hx + (hw * (v - 64)) / 12;
  g.strokeStyle = "rgba(148,163,184,0.35)";
  g.beginPath();
  g.moveTo(hx, hy + 110);
  g.lineTo(hx + hw, hy + 110);
  g.stroke();
  for (const v of [64, 67, 70, 73, 76]) text(String(v), X(v), hy + 126, { align: "center", size: 10.5 });
  text(tr("km/s per megaparsec", "km/s per megaparsec"), hx + hw / 2, hy + 144, { align: "center", size: 10.5, color: "#64748b" });
  text(tr("Hvor fort universet vokser", "How fast the universe grows"), hx, hy - 16, { color: "#e2e8f0", size: 12.5 });
  for (const [[v, e], y, c, name] of [[S.H0_PLANCK, hy + 30, "#c4b5fd", tr("linjalen (Planck)", "the ruler (Planck)")], [S.H0_LADDER, hy + 75, "#fbbf24", tr("stigen (SH0ES)", "the ladder (SH0ES)")]]) {
    g.fillStyle = c;
    g.globalAlpha = 0.35;
    g.fillRect(X(v - e), y - 5, X(v + e) - X(v - e), 10);
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(X(v), y, 4.5, 0, Math.PI * 2);
    g.fill();
    text(`${name}: ${nf1.format(v)} ± ${nf1.format(e)}`, X(v), y - 12, { align: "center", color: c, size: 11 });
  }
}

// ---------- the ladder ----------
const LMIN = -8.5, LMAX = 11;
function ladderGeom() {
  const x = W0 - LADDER_W + 10, y0 = 150, y1 = H0 - 130;
  return { x, y0, y1, Y: (ly) => y1 - ((Math.log10(ly) - LMIN) / (LMAX - LMIN)) * (y1 - y0) };
}
const COLW = 18;
function drawLadder() {
  if (W0 <= 900) return;
  const { x, y0, y1, Y } = ladderGeom(), ax = x + 120;
  g.strokeStyle = "rgba(148,163,184,0.35)";
  g.beginPath();
  g.moveTo(ax, y0);
  g.lineTo(ax, y1);
  g.stroke();
  text(tr("hvor langt hver metode rekker", "how far each method reaches"), x, y0 - 14, { size: 10.5 });
  for (const [ly, name] of S.MARKS) {
    const y = Y(ly);
    g.fillStyle = "rgba(148,163,184,0.7)";
    g.fillRect(ax - 4, y, 8, 1);
    text(name[L], ax - 8, y + 4, { align: "right", size: 10.5 });
  }
  RUNGS.forEach((r, k) => {
    const cx = ax + 12 + k * (COLW + 6), ya = Y(r.hi), yb = Y(r.lo), on = k === state.k;
    g.fillStyle = r.color;
    g.globalAlpha = on ? 0.95 : 0.35;
    g.beginPath();
    g.roundRect ? g.roundRect(cx, ya, COLW, yb - ya, 5) : g.rect(cx, ya, COLW, yb - ya);
    g.fill();
    g.globalAlpha = 1;
    text(String(k + 1), cx + COLW / 2, yb + 14, { align: "center", size: 11, color: on ? "#fff" : "#64748b" });
    r.box = { x: cx - 3, y: ya, w: COLW + 6, h: yb - ya + 18 };
  });
}
function ladderHit(px, py) {
  return RUNGS.findIndex((r) => r.box && px >= r.box.x && px <= r.box.x + r.box.w && py >= r.box.y && py <= r.box.y + r.box.h);
}

// ---------- the card ----------
const DRAW = [drawLaser, drawParallax, drawCepheid, drawSupernova, drawRedshift, drawRuler];
const CTL = [laserCtl, parallaxCtl, cepheidCtl, supernovaCtl, redshiftCtl, () => ""];
const OUT = [null, parallaxOut, cepheidOut, supernovaOut, redshiftOut, null];
function card() {
  const r = RUNGS[state.k];
  $("#lad-kicker").textContent = tr(`Trinn ${state.k + 1} av ${RUNGS.length}`, `Rung ${state.k + 1} of ${RUNGS.length}`);
  $("#lad-name").textContent = r.name[L];
  $("#lad-name").style.color = r.color;
  $("#lad-range").textContent = `${r.reach[L]} · ${shortLy(r.lo)} – ${shortLy(r.hi)}`;
  $("#lad-text").innerHTML = r.text[L].map((p) => `<p>${p}</p>`).join("");
  $("#lad-ctl").innerHTML = CTL[state.k]();
  $("#lad-note").textContent = r.note[L];
  $("#lad-see").textContent = `${SEE[r.to]} ›`;
  $('[data-lad="prev"]').disabled = state.k === 0;
  $('[data-lad="next"]').disabled = state.k === RUNGS.length - 1;
  output();
  [...$("#lad-steps").children].forEach((b, k) => b.setAttribute("aria-selected", String(k === state.k)));
  const h = new URLSearchParams(location.hash.slice(1));
  h.set("trinn", r.key);
  history.replaceState(null, "", `#${h}`);
}
function output() {
  const el = $("#lad-out");
  if (el && OUT[state.k]) el.innerHTML = OUT[state.k]();
}
function go(k) {
  state.k = Math.max(0, Math.min(RUNGS.length - 1, k));
  if (state.k === 0) state.pulse = performance.now() / 1000 + 0.6;
  card();
}

$("#lad-steps").innerHTML = RUNGS.map((r, k) => `<button type="button" class="btn" role="tab" data-k="${k}"><i style="background:${r.color}"></i>${k + 1} ${r.short[L]}</button>`).join("");
$("#lad-steps").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]");
  if (b) go(Number(b.dataset.k));
});
$(".lad-card").addEventListener("click", (e) => {
  const b = e.target.closest("[data-lad]");
  if (!b) return;
  const a = b.dataset.lad;
  if (a === "prev") go(state.k - 1);
  else if (a === "next") go(state.k + 1);
  else if (a === "pulse") state.pulse = performance.now() / 1000;
  else if (a === "see") {
    const r = RUNGS[state.k], i = r.href.indexOf("#");
    W.warpTo(r.to, LEVEL, i >= 0 ? r.href.slice(i) : "", "in");
  }
});
$(".lad-card").addEventListener("input", (e) => {
  const v = Number(e.target.value), w = e.target.dataset.in;
  if (w === "par") state.parLy = parLog(v);
  else if (w === "ceph") state.cephDays = 10 ** (v / 500);
  else if (w === "sn") state.snLy = snLog(v);
  else if (w === "z") state.z = zLog(v);
  output();
});
canvas.addEventListener("click", (e) => {
  const k = ladderHit(e.clientX, e.clientY);
  if (k >= 0) go(k);
});
canvas.addEventListener("mousemove", (e) => (canvas.style.cursor = ladderHit(e.clientX, e.clientY) >= 0 ? "pointer" : "default"));
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea")) return;
  if (e.key === "ArrowUp" || e.key === "ArrowRight") go(state.k + 1);
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") go(state.k - 1);
  else return;
  e.preventDefault();
});
$("#open-about").addEventListener("click", () => ($("#about").hidden = false));
$("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
addEventListener("resize", resize);

function frame(now) {
  const t = now / 1000;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W0, H0);
  DRAW[state.k](box(), t);
  drawLadder();
  requestAnimationFrame(frame);
}

// ---------- start ----------
resize();
W.arrival(LEVEL);
W.setupNav(LEVEL);
const want = RUNGS.findIndex((r) => r.key === new URLSearchParams(location.hash.slice(1)).get("trinn"));
go(want >= 0 ? want : 0);
requestAnimationFrame(frame);
W.warpReady();
window.__lad = { state, go, RUNGS, S };

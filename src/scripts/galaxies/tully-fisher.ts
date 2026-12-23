/* ORBIT level 4: «Vei en galakse». Tully and Fisher found in 1977 that the faster a spiral
   galaxy turns, the more it shines. A radio telescope sees the hydrogen line at 21 cm smeared
   out with two horns, one from the side coming towards us and one from the side going away,
   and the distance between the horns gives the speed. The baryonic form of the law (McGaugh
   2012): the stars and gas weigh 47 suns per (km/s)⁴ of the flat rotation speed. The speeds
   are measured: the Milky Way 229 km/s (Eilers et al. 2019), Andromeda 230 (Chemin et al.
   2009), Triangulum 125 (Corbelli et al. 2014), the Large Magellanic Cloud 92 (van der Marel &
   Kallivayalil 2014) and the dwarf DDO 154 47 (de Blok et al. 2008). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const A = 47; // suns per (km/s)⁴
const V_MIN = 30;
const V_MAX = 350;
const MILKY_WAY = 229;

/** The stars and gas of a galaxy that turns at V km/s, in suns. */
export const baryons = (v: number): number => A * Math.pow(v, 4);

export const SPEEDS: { name: [string, string]; v: number }[] = [
  { name: ["Melkeveien", "The Milky Way"], v: MILKY_WAY },
  { name: ["Andromeda", "Andromeda"], v: 230 },
  { name: ["Triangelgalaksen", "Triangulum"], v: 125 },
  { name: ["Den store magellanske sky", "The Large Magellanic Cloud"], v: 92 },
  { name: ["Dvergen DDO 154", "The dwarf DDO 154"], v: 47 },
];

export const speedOf = (slider: number): number => V_MIN + ((V_MAX - V_MIN) * slider) / 1000;
export const sliderOfSpeed = (v: number): number =>
  Math.round(((v - V_MIN) / (V_MAX - V_MIN)) * 1000);

/** The hydrogen line of a disk turning at V, seen from the side: two horns at ±V, smoothed. */
export function profile(v: number, x: number): number {
  let sum = 0;
  let weight = 0;
  for (let d = -40; d <= 40; d += 4) {
    const g = Math.exp(-(d * d) / (2 * 15 * 15));
    const u = (x + d) / v;
    sum += g * (Math.abs(u) < 1 ? Math.min(3, 1 / Math.sqrt(1 - u * u)) : 0);
    weight += g;
  }
  return sum / weight;
}

function lineSvg(v: number): string {
  const W = 300;
  const H = 100;
  const px = (x: number) => W / 2 + (x / 400) * (W / 2);
  const py = (y: number) => H - 20 - (y / 3.4) * (H - 30);
  let d = "";
  for (let x = -400; x <= 400; x += 5)
    d += `${d ? "L" : "M"}${px(x).toFixed(1)},${py(profile(v, x)).toFixed(1)}`;
  return `<svg class="tf-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("21-cm-linjen", "The 21 cm line")}">
    <path d="${d}" class="tf-curve"/>
    <line x1="${px(-v)}" x2="${px(v)}" y1="${py(2.9)}" y2="${py(2.9)}" class="tf-width"/>
    <text x="${W / 2}" y="${py(2.9) - 4}" text-anchor="middle" class="rc-tick">2 × ${fmt.format(v)} km/s</text>
    <text x="${px(-v) - 4}" y="${H - 4}" text-anchor="end" class="rc-tick">${tr("mot oss", "towards us")}</text>
    <text x="${px(v) + 4}" y="${H - 4}" class="rc-tick">${tr("bort fra oss", "away from us")}</text></svg>`;
}

/** The part that changes with the slider. */
export function tullyOut(v: number): string {
  const m = baryons(v);
  const ratio = m / baryons(MILKY_WAY);
  return `${lineSvg(v)}<table class="travel">
    <tr><td>${tr("Farten rundt", "Speed round")}</td><td>${fmt.format(v)} km/s</td></tr>
    <tr><td>${tr("Stjerner og gass", "Stars and gas")}</td><td>${fmt1.format(m / 1e9)} ${tr("milliarder soler", "billion suns")}</td></tr>
    <tr><td>${tr("Mot Melkeveien", "Against the Milky Way")}</td><td>${ratio >= 0.5 ? `${fmt1.format(ratio)} ×` : `1/${fmt.format(1 / ratio)}`}</td></tr></table>`;
}

/** The box. */
export function tullyHtml(v: number): string {
  return `<div class="kicker spaced">${tr("Vei en galakse", "Weigh a galaxy")}</div>
    <p class="muted">${tr(
      "Jo fortere en spiralgalakse snurrer, jo mer veier den. Radioteleskopet ser hydrogenet i galaksen som en linje med to horn: den ene siden kommer mot oss, den andre går bort. Avstanden mellom hornene gir farten, og farten gir vekten. Dobbelt så fort er 16 ganger så tungt.",
      "The faster a spiral galaxy spins, the more it weighs. The radio telescope sees the hydrogen in the galaxy as a line with two horns: one side is coming towards us, the other going away. The distance between the horns gives the speed, and the speed gives the weight. Twice as fast is 16 times as heavy.",
    )}</p>
    <div class="row life-presets">${SPEEDS.map((s) => `<button type="button" class="btn ghost" data-act="tully" data-v="${s.v}">${tr(s.name[0], s.name[1])}</button>`).join("")}</div>
    <label class="roche-slider"><span>${tr("Farten rundt", "Speed round")}</span><input type="range" min="0" max="1000" step="1" data-tully value="${sliderOfSpeed(v)}"/></label>
    <div data-tully-out>${tullyOut(v)}</div>
    <p class="note">${tr(
      "Tully og Fisher 1977. Loven her er McGaugh 2012: stjernene og gassen veier 47 soler per (km/s)⁴. Den mørke materien kommer i tillegg, og er mange ganger mer. Når vekten er kjent, er også lysstyrken kjent, og da gir loven avstanden til galakser altfor langt unna for cefeider.",
      "Tully and Fisher 1977. The law here is McGaugh 2012: the stars and gas weigh 47 suns per (km/s)⁴. The dark matter comes on top, and is many times more. Once the weight is known, so is the brightness, and then the law gives the distance to galaxies far too far away for Cepheids.",
    )}</p>`;
}

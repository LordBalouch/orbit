/* ORBIT level 4: «Hva Melkeveien består av». The Milky Way by mass, round numbers: dark matter
   about 9·10¹¹ suns (see «The Milky Way's weight» for how unsure that is), stars and their
   remains 6·10¹⁰ (Licquia and Newman 2015), gas in the disc 10¹⁰, dust about 1 % of the gas,
   planets perhaps 3·10⁷ (a third of a Jupiter per star, a rough guess), the black hole 4.3·10⁶
   and the Earth 3·10⁻⁶. The bar shows the shares; each zoom takes away the biggest part and
   shows what is left, so the next part down fills the bar. */

import { LOCALE, tr } from "../shared/language.ts";

export interface Part {
  no: string;
  en: string;
  mass: number;
  colour: string;
}

const PARTS: Part[] = [
  { no: "Mørk materie", en: "Dark matter", mass: 9e11, colour: "#6366f1" },
  {
    no: "Stjerner og restene av dem",
    en: "Stars and their remains",
    mass: 6e10,
    colour: "#fbbf24",
  },
  { no: "Gass i skiva", en: "Gas in the disc", mass: 1e10, colour: "#38bdf8" },
  { no: "Støv", en: "Dust", mass: 1e8, colour: "#a16207" },
  { no: "Planeter, grovt anslått", en: "Planets, a rough guess", mass: 3e7, colour: "#4ade80" },
  {
    no: "Det svarte hullet i sentrum",
    en: "The black hole at the centre",
    mass: 4.3e6,
    colour: "#f8fafc",
  },
  { no: "Jorda", en: "The Earth", mass: 3e-6, colour: "#60a5fa" },
];

const TOTAL = PARTS.reduce((s, p) => s + p.mass, 0);

/** The deepest zoom: just the black hole and the Earth left. */
export const DEEPEST = PARTS.length - 2;

/** Share of the whole Milky Way. */
export const shareOfAll = (k: number): number => PARTS[k].mass / TOTAL;

/** Share of what is left after taking away the `zoom` biggest parts. */
export function shareLeft(k: number, zoom: number, parts: Part[] = PARTS): number {
  let left = 0;
  for (let i = zoom; i < parts.length; i++) left += parts[i].mass;
  return parts[k].mass / left;
}

function percent(v: number): string {
  if (v >= 1e-6)
    return `${new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 }).format(v * 100)} %`;
  const exp = Math.floor(Math.log10(v * 100));
  const mant = (v * 100) / 10 ** exp;
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(mant)}·10<sup>${exp}</sup> %`;
}

function massText(m: number): string {
  const exp = Math.floor(Math.log10(m));
  const mant = m / 10 ** exp;
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(mant)}·10<sup>${exp}</sup>`;
}

/** The bar and the table for any list of parts, biggest first; `label` names the bar. */
export function partsOut(parts: Part[], zoom: number, label: string): string {
  const total = parts.reduce((s, p) => s + p.mass, 0);
  let x = 0;
  const bars: string[] = [];
  for (let k = zoom; k < parts.length; k++) {
    const w = shareLeft(k, zoom, parts) * 290;
    if (w >= 0.3)
      bars.push(
        `<rect x="${(5 + x).toFixed(2)}" y="6" width="${w.toFixed(2)}" height="34" fill="${parts[k].colour}"/>`,
      );
    x += w;
  }
  const rows = parts
    .map((p, k) => {
      const shown = k >= zoom;
      return `<tr class="${shown ? "" : "mk-gone"}"><td><i class="mk-swatch" style="background:${p.colour}"></i>${tr(p.no, p.en)}</td><td>${massText(p.mass)}</td><td>${percent(p.mass / total)}</td><td>${shown ? percent(shareLeft(k, zoom, parts)) : "–"}</td></tr>`;
    })
    .join("");
  return `<svg class="mk-bar" viewBox="0 0 300 46" role="img" aria-label="${label}">${bars.join("")}<rect x="5" y="6" width="290" height="34" class="mk-frame"/></svg>
    <table class="travel mk-table"><tr><th></th><th>${tr("soler", "suns")}</th><th>${tr("av alt", "of all")}</th><th>${tr("i stolpen", "in the bar")}</th></tr>${rows}</table>`;
}

/** The part that changes with the zoom. */
export const recipeOut = (zoom: number): string =>
  partsOut(PARTS, zoom, tr("Melkeveien fordelt etter masse", "The Milky Way divided by mass"));

/** The box. */
export function recipeHtml(zoom: number): string {
  return `<div class="kicker spaced">${tr("Hva Melkeveien består av", "What the Milky Way is made of")}</div>
    <p class="muted">${tr(
      "Alt vi ser, stjernene, gassen og støvet, er en tynn skvett i en stor ball av mørk materie. Zoom inn: hver gang tas den største delen bort, og resten fyller stolpen.",
      "Everything we see, the stars, the gas and the dust, is a thin splash in a big ball of dark matter. Zoom in: each time the biggest part is taken away, and the rest fills the bar.",
    )}</p>
    <div class="row"><button type="button" class="btn" data-act="recipe-zoom" data-step="1">${tr("Zoom inn", "Zoom in")}</button><button type="button" class="btn ghost" data-act="recipe-zoom" data-step="-1">${tr("Zoom ut", "Zoom out")}</button></div>
    <div data-recipe-out>${recipeOut(zoom)}</div>
    <p class="note">${tr(
      "Runde tall. Mørk materie er den usikreste (se Melkeveiens vekt), og det finnes også varm, tynn gass i glorien som kan veie like mye som stjernene. Det svarte hullet veier rundt 0,0004 % av det hele, og jorda så lite at det knapt kan skrives.",
      "Round numbers. Dark matter is the least certain (see The Milky Way's weight), and there is also hot, thin gas in the halo that may weigh as much as the stars. The black hole is about 0.0004% of the whole, and the Earth so little it can hardly be written.",
    )}</p>`;
}

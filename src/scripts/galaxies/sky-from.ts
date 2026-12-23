/* ORBIT level 4: «Himmelen fra Andromeda». Stand in Andromeda or Triangulum and look back: how
   big and how bright the three big spirals of the Local Group look from there. Size from the
   diameter over the distance; brightness m = M + 5 log10(d / 10 pc), with absolute V
   magnitudes −20.9 for the Milky Way, −21.5 for Andromeda and −18.8 for Triangulum. The Milky
   Way is taken as 30.7 kpc across (100,000 light years); the others use the diameters in the
   data. The Moon is half a degree across, and the faintest the eye can see is about 6. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
type Two = [string, string];

export const BIG: { catalogue: string; name: Two; absV: number; diameter?: number }[] = [
  { catalogue: "Milky Way", name: ["Melkeveien", "The Milky Way"], absV: -20.9, diameter: 30.7 },
  { catalogue: "MESSIER031", name: ["Andromeda", "Andromeda"], absV: -21.5 },
  { catalogue: "MESSIER033", name: ["Triangelgalaksen", "Triangulum"], absV: -18.8 },
];

export const VIEWS: { from: string | null; name: Two }[] = [
  { from: null, name: ["Fra jorda", "From the Earth"] },
  { from: "MESSIER031", name: ["Fra Andromeda", "From Andromeda"] },
  { from: "MESSIER033", name: ["Fra Triangelgalaksen", "From Triangulum"] },
];

/** How a galaxy D kpc across and of absolute magnitude M looks from R Mpc. */
export function seen(diameterKpc: number, absV: number, mpc: number): { deg: number; mag: number } {
  return {
    deg: (diameterKpc / (mpc * 1000)) * (180 / Math.PI),
    mag: absV + 5 * Math.log10(mpc * 1e5),
  };
}

interface Row {
  name: Two;
  /** Mpc, or 0 for the galaxy you stand in. */
  mpc: number;
  deg: number;
  mag: number;
}

const MOON = 0.52;

/** The table for one view. */
export function skyFromOut(rows: Row[]): string {
  return `<table class="travel">${rows
    .map((r) =>
      r.mpc === 0
        ? `<tr><td>${tr(r.name[0], r.name[1])}</td><td>${tr("rundt deg, som et bånd over himmelen", "all round you, as a band across the sky")}</td></tr>`
        : `<tr><td>${tr(r.name[0], r.name[1])}</td><td>${fmt1.format(r.deg / MOON)} × ${tr("fullmånen", "the full Moon")} · ${tr("lysstyrke", "brightness")} ${fmt1.format(r.mag)}</td></tr>`,
    )
    .join("")}</table>
    <p class="note">${tr(
      "Lavere tall er sterkere: 6 er det svakeste øyet ser under mørk himmel, og Polaris er 2. Bare den lyse midten ses med øyet, så galaksene ser mindre ut enn tallene.",
      "Lower numbers are brighter: 6 is the faintest the eye sees under a dark sky, and Polaris is 2. Only the bright middle is seen by eye, so the galaxies look smaller than the numbers.",
    )}</p>`;
}

/** The box. */
export function skyFromHtml(k: number, rows: Row[]): string {
  return `<div class="kicker spaced">${tr("Himmelen fra Andromeda", "The sky from Andromeda")}</div>
    <p class="muted">${tr(
      "Fly til Andromeda og se tilbake. Melkeveien ser derfra omtrent slik ut som Andromeda gjør herfra: en avlang tåke, større enn fullmånen, akkurat synlig med øyet.",
      "Fly to Andromeda and look back. From there the Milky Way looks much as Andromeda does from here: an oval haze, bigger than the full Moon, just visible to the eye.",
    )}</p>
    <div class="row life-presets">${VIEWS.map((v, j) => `<button type="button" class="btn ghost" data-act="sky-from" data-k="${j}" aria-pressed="${j === k}">${tr(v.name[0], v.name[1])}</button>`).join("")}</div>
    <div data-sky-from-out>${skyFromOut(rows)}</div>`;
}

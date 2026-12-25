/* ORBIT level 6: «Hvor tomt er universet?». Spread out evenly, everything in the universe comes to
   the critical density, 3 H0² / 8πG: the mass of about five protons per cubic metre, and the
   ordinary matter of it only a quarter of a proton. Against water, air, the best vacuum on Earth,
   the solar wind, the gas between the stars and the gas between the galaxies, on a log scale of
   particles per cubic metre. The everyday numbers are rounded: air at sea level (Loschmidt's
   number), an ultra-high vacuum of about 10⁻¹⁰ Pa, the solar wind at the Earth (~5 per cm³), the
   gas between the stars (~1 per cm³), and the hot gas between the galaxies (~10⁻⁷ per cm³). */

import { LOCALE, tr } from "../shared/language.ts";
import { HUBBLE, MPC_METRES } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const G = 6.674e-11;
const PROTON = 1.6726e-27;
const H0 = (HUBBLE * 1000) / MPC_METRES;
/** The critical density, kg/m³. */
export const CRITICAL = (3 * H0 ** 2) / (8 * Math.PI * G);
/** Everything, all matter, and ordinary matter, in proton masses per m³. */
export const PROTONS_ALL = CRITICAL / PROTON;
const BARYONS = 0.02237 / (HUBBLE / 100) ** 2;
export const PROTONS_ORDINARY = PROTONS_ALL * BARYONS;

interface Place {
  name: string;
  perM3: number;
  ours?: boolean;
}

const PLACES_EMPTY: readonly Place[] = [
  { name: tr("Vann", "Water"), perM3: 3.3e28 },
  { name: tr("Lufta rundt deg", "The air round you"), perM3: 2.5e25 },
  { name: tr("Beste vakuum på jorda", "The best vacuum on Earth"), perM3: 2.5e10 },
  { name: tr("Solvinden ved jorda", "The solar wind at the Earth"), perM3: 5e6 },
  { name: tr("Mellom stjernene", "Between the stars"), perM3: 1e6 },
  {
    name: tr("Alt i universet, i snitt", "Everything in the universe, on average"),
    perM3: PROTONS_ALL,
    ours: true,
  },
  {
    name: tr("Vanlig stoff, i snitt", "Ordinary matter, on average"),
    perM3: PROTONS_ORDINARY,
    ours: true,
  },
  { name: tr("Mellom galaksene", "Between the galaxies"), perM3: 0.1 },
];

function emptinessSvg(): string {
  const w = 300;
  const row = 17;
  const h = PLACES_EMPTY.length * row + 18;
  const left = 128;
  const low = -2;
  const high = 29;
  const xOf = (v: number) => left + ((w - left - 6) * (Math.log10(v) - low)) / (high - low);
  const bars = PLACES_EMPTY.map((p, k) => {
    const y = 4 + k * row;
    return `<text class="em-name" x="${left - 6}" y="${y + 11}">${p.name}</text><rect class="${p.ours ? "em-bar ours" : "em-bar"}" x="${left}" y="${y + 2}" width="${Math.max(1, xOf(p.perM3) - left).toFixed(1)}" height="11"/>`;
  }).join("");
  const ticks = [0, 10, 20]
    .map(
      (e) =>
        `<text class="em-tick" x="${xOf(10 ** e).toFixed(1)}" y="${h - 2}">10<tspan dy="-4" font-size="7">${e}</tspan></text>`,
    )
    .join("");
  return `<svg class="bh-empty" viewBox="0 0 ${w} ${h}" role="img" aria-label="${tr("Hvor mange partikler det er per kubikkmeter", "How many particles there are per cubic metre")}">
    ${bars}${ticks}
  </svg>`;
}

/** The box in the overview. */
export function emptinessHtml(): string {
  const room = 30;
  return `<div class="kicker spaced">${tr("Hvor tomt er universet?", "How empty is the universe?")}</div>
    <p class="muted">${tr(
      `Smører vi alt i universet jevnt utover, blir det massen av ${fmt1.format(PROTONS_ALL)} protoner per kubikkmeter. Det meste er mørk energi og mørk materie. Det vanlige stoffet, det stjerner og vi er laget av, er bare ${fmt2.format(PROTONS_ORDINARY)} proton per kubikkmeter: ett proton i en kube på ${fmt1.format(Math.cbrt(1 / PROTONS_ORDINARY))} meter. I en stue på ${room} kubikkmeter ville det vært ${fmt.format(PROTONS_ORDINARY * room)} protoner.`,
      `Spread everything in the universe out evenly, and it comes to the mass of ${fmt1.format(PROTONS_ALL)} protons per cubic metre. Most of it is dark energy and dark matter. The ordinary matter, what stars and we are made of, is only ${fmt2.format(PROTONS_ORDINARY)} protons per cubic metre: one proton in a cube ${fmt1.format(Math.cbrt(1 / PROTONS_ORDINARY))} metres across. A living room of ${room} cubic metres would hold ${fmt.format(PROTONS_ORDINARY * room)} protons.`,
    )}</p>
    ${emptinessSvg()}
    <p class="note">${tr(
      "Partikler per kubikkmeter, på en skala der hvert merke er ti milliarder ganger mer. For universet i snitt er det protonmasser. Den kritiske tettheten 3H₀²/8πG med Planck 2018. Tallene for det vi kjenner, er avrundet: lufta ved havnivå, et ultrahøyvakuum på rundt 10⁻¹⁰ Pa, solvinden (~5 per cm³), gassen mellom stjernene (~1 per cm³) og den varme gassen mellom galaksene (~10⁻⁷ per cm³).",
      "Particles per cubic metre, on a scale where each mark is ten billion times more. For the universe on average it is proton masses. The critical density 3H₀²/8πG with Planck 2018. The numbers for what we know are rounded: air at sea level, an ultra-high vacuum of about 10⁻¹⁰ Pa, the solar wind (~5 per cm³), the gas between the stars (~1 per cm³) and the hot gas between the galaxies (~10⁻⁷ per cm³).",
    )}</p>`;
}

/* ORBIT level 4: «Mål avstanden med en cefeide». Henrietta Leavitt found in 1908–1912 that the
   Cepheids that blink slowly shine more strongly. So the period tells how strongly a Cepheid
   really shines, and how faint it looks tells how far away it is. The law is the one in V
   light from Hubble's own parallaxes (Benedict et al. 2007): M = −2.43 (log P − 1) − 4.05.
   δ Cephei is measured (period 5.366 days, mean brightness 3.95). For the others the
   brightness is worked out from the distance measured today, with no dust, so the answer comes
   out right: a Cepheid of the kind that is found there. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LY_PER_PC = 3.26156;
const LOG_MIN = 2; // 100 light years
const LOG_MAX = 8; // 100 million light years
const HIT = 0.08; // magnitudes

/** How strongly a Cepheid with a period of P days really shines (absolute V magnitude). */
export const absolute = (period: number): number => -2.43 * (Math.log10(period) - 1) - 4.05;

/** How bright a star of absolute magnitude M looks from D light years away. */
export const apparent = (abs: number, ly: number): number =>
  abs + 5 * Math.log10(ly / LY_PER_PC) - 5;

/** The distance in light years that makes the star look as bright as it does. */
export const solve = (period: number, m: number): number =>
  LY_PER_PC * Math.pow(10, (m - absolute(period) + 5) / 5);

interface Cepheid {
  /** Empty for a Cepheid of the kind found there. */
  name: string;
  galaxy: [string, string];
  period: number;
  m: number;
  /** The distance measured in another way, in light years. */
  known: number;
  how: [string, string];
}

const fromDistance = (period: number, ly: number): number => apparent(absolute(period), ly);

export const CEPHEIDS: Cepheid[] = [
  {
    name: "δ Cephei",
    galaxy: ["Melkeveien", "The Milky Way"],
    period: 5.366,
    m: 3.95,
    known: 887,
    how: ["parallaksen, målt med Hubble-teleskopet", "the parallax, measured with Hubble"],
  },
  {
    name: "",
    galaxy: ["Den store magellanske sky", "The Large Magellanic Cloud"],
    period: 12,
    m: fromDistance(12, 162_000),
    known: 162_000,
    how: ["formørkende dobbeltstjerner (2019)", "eclipsing binary stars (2019)"],
  },
  {
    name: "V1",
    galaxy: ["Andromeda", "Andromeda"],
    period: 31.4,
    m: fromDistance(31.4, 2_500_000),
    known: 2_500_000,
    how: ["mange metoder til sammen", "many methods together"],
  },
  {
    name: "",
    galaxy: ["M100 i Virgohopen", "M100 in the Virgo Cluster"],
    period: 45,
    m: fromDistance(45, 52_500_000),
    known: 52_500_000,
    how: [
      "Hubble-teleskopets nøkkelprosjekt (2001)",
      "the Hubble Space Telescope Key Project (2001)",
    ],
  },
];

export const lyOf = (slider: number): number =>
  Math.pow(10, LOG_MIN + ((LOG_MAX - LOG_MIN) * slider) / 1000);
const sliderOfLy = (ly: number): number =>
  Math.round(((Math.log10(ly) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000);

function lyText(ly: number): string {
  if (ly >= 1e6) return `${fmt1.format(ly / 1e6)} ${tr("millioner lysår", "million light years")}`;
  const round = ly >= 10_000 ? 1000 : ly >= 1000 ? 100 : 10;
  return `${fmt.format(Math.round(ly / round) * round)} ${tr("lysår", "light years")}`;
}

/** The part that changes with the slider. */
export function cepheidOut(k: number, ly: number): string {
  const c = CEPHEIDS[k];
  const abs = absolute(c.period);
  const there = apparent(abs, ly);
  const off = there - c.m;
  const verdict =
    Math.abs(off) < HIT
      ? `<strong>${tr("Treff!", "Hit!")}</strong> ${tr(`Målt på en annen måte, med ${c.how[0]}: ${lyText(c.known)}.`, `Measured another way, with ${c.how[1]}: ${lyText(c.known)}.`)}`
      : off > 0
        ? tr(
            "For svak: så langt borte ville den sett svakere ut enn den gjør. Dra nærmere.",
            "Too faint: that far away it would look fainter than it does. Drag closer.",
          )
        : tr(
            "For sterk: så nær ville den sett sterkere ut enn den gjør. Dra lenger ut.",
            "Too bright: that close it would look brighter than it does. Drag further out.",
          );
  return `<table class="travel">
    <tr><td>${tr("Din avstand", "Your distance")}</td><td>${lyText(ly)}</td></tr>
    <tr><td>${tr("Der ville den lyst med", "There it would shine at")}</td><td>${fmt2.format(there)}</td></tr>
    <tr><td>${tr("Vi ser den med", "We see it at")}</td><td>${fmt2.format(c.m)}</td></tr></table>
    <p class="note">${verdict}</p>
    <p class="note">${tr(`Perioden ${fmt1.format(c.period)} døgn gir lysstyrke ${fmt2.format(abs)}: ${fmt.format(Math.pow(10, (4.83 - abs) / 2.5))} soler. Høyere tall er svakere, og 5 trinn er 100 ganger svakere.`, `The period of ${fmt1.format(c.period)} days gives a brightness of ${fmt2.format(abs)}: ${fmt.format(Math.pow(10, (4.83 - abs) / 2.5))} suns. Higher numbers are fainter, and 5 steps is 100 times fainter.`)}</p>`;
}

/** The box. */
export function cepheidHtml(k: number, ly: number): string {
  const c = CEPHEIDS[k];
  // One day of the star is a fifth of a second here.
  const blink = (c.period * 0.2).toFixed(2);
  return `<div class="kicker spaced">${tr("Mål avstanden med en cefeide", "Measure the distance with a Cepheid")}</div>
    <p class="muted">${tr(
      "Henrietta Leavitt fant at cefeidene som blinker sakte, lyser sterkere. Perioden forteller hvor sterkt stjernen egentlig lyser, og hvor svak den ser ut, forteller hvor langt unna den er. Velg en stjerne og dra avstanden til den ville sett like svak ut som den gjør.",
      "Henrietta Leavitt found that the Cepheids that blink slowly shine more strongly. The period tells how strongly the star really shines, and how faint it looks tells how far away it is. Pick a star and drag the distance until it would look as faint as it does.",
    )}</p>
    <div class="row life-presets">${CEPHEIDS.map((s, j) => `<button type="button" class="btn ghost" data-act="cepheid" data-k="${j}" aria-pressed="${j === k}">${tr(s.galaxy[0], s.galaxy[1])}</button>`).join("")}</div>
    <div class="cepheid"><span class="cepheid-star" style="animation-duration:${blink}s"></span><span>${c.name || tr("En cefeide", "A Cepheid")}: ${tr(`blinker med en periode på ${fmt1.format(c.period)} døgn`, `blinks with a period of ${fmt1.format(c.period)} days`)}</span></div>
    <label class="roche-slider"><span>${tr("Avstanden", "The distance")}</span><input type="range" min="0" max="1000" step="1" data-cepheid value="${sliderOfLy(ly)}"/></label>
    <div data-cepheid-out>${cepheidOut(k, ly)}</div>
    <p class="note">${tr(
      "Loven: Benedict mfl. 2007, fra Hubble-teleskopets parallakser. δ Cephei er målt. For de andre er lysstyrken regnet ut fra avstanden vi kjenner i dag, uten støv. Hubble brukte V1 i 1925 og fikk 900 000 lysår, fordi loven den gang var kalibrert på feil slags stjerner. Baade rettet det i 1952, og Andromeda ble dobbelt så langt borte.",
      "The law: Benedict et al. 2007, from Hubble Space Telescope parallaxes. δ Cephei is measured. For the others the brightness is worked out from the distance we know today, with no dust. Hubble used V1 in 1925 and got 900,000 light years, because the law then was calibrated on the wrong kind of stars. Baade put it right in 1952, and Andromeda became twice as far away.",
    )}</p>`;
}

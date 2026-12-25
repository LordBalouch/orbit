/* ORBIT level 6: «Tiden går saktere der ute». Light from far away is stretched by 1 + z, and so is
   everything it carries: a supernova at z = 1 seems to rise and fade half as fast as one nearby.
   Measured with supernovae (Goldhaber et al. 2001, Blondin et al. 2008, and with 1 500 of them by
   DES, White et al. 2024) and with quasars flickering about five times slower at z ≈ 4 (Lewis
   & Brewer 2023). The light curve is a simple shape that rises in 18 days and fades by about a
   magnitude in the next 15, like a type Ia supernova. */

import { LOCALE, tr } from "../shared/language.ts";
import { CMB_REDSHIFT } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

const RISE = 18;

/** The brightness of the supernova, from 0 to 1, a number of days after it starts. */
export const lightAt = (days: number): number => {
  if (days <= 0) return 0;
  const x = days / RISE;
  return x ** 4 * Math.exp(4 * (1 - x));
};

/** How long it stays brighter than half its peak, in its own days. */
export const HALF_WIDTH: number = (() => {
  let first = 0;
  let last = 0;
  for (let d = 0; d < 200; d += 0.05) {
    if (lightAt(d) >= 0.5) {
      if (!first) first = d;
      last = d;
    }
  }
  return last - first;
})();

// The drawing: both light curves over 0..DAYS of our days.
const W = 300;
const H = 120;
const LEFT = 8;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 24;
const DAYS = 200;

function slowSvg(z: number): string {
  const xOf = (d: number) => LEFT + ((W - LEFT - RIGHT) * d) / DAYS;
  const yOf = (f: number) => TOP + (H - TOP - BOTTOM) * (1 - f);
  const curve = (stretch: number) => {
    const points: string[] = [];
    for (let k = 0; k <= 200; k++) {
      const d = (k / 200) * DAYS;
      points.push(`${xOf(d).toFixed(1)},${yOf(lightAt(d / stretch)).toFixed(1)}`);
    }
    return points.join(" ");
  };
  const ticks = [0, 50, 100, 150, 200]
    .map((t) => `<text class="st-tick" x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 12}">${t}</text>`)
    .join("");
  return `<svg class="bh-slow" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Lyskurven til en supernova nær og langt borte", "The light curve of a supernova near and far away")}">
    <line class="st-axis" x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}"/>
    <polyline class="st-near" points="${curve(1)}"/>
    <polyline class="st-far" points="${curve(1 + z)}"/>
    ${ticks}
    <text class="st-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${H - 2}">${tr("dager, slik vi ser dem", "days, as we see them")}</text>
  </svg>`;
}

/** A length of time in words, from days. */
const daysText = (d: number) =>
  d < 730
    ? `${fmt.format(d)} ${tr("dager", "days")}`
    : `${fmt1.format(d / 365.25)} ${tr("år", "years")}`;

/** The drawing and the numbers for a redshift. */
export function slowOut(z: number): string {
  const s = 1 + z;
  return `${slowSvg(z)}
    <div class="sn-legend"><span><span class="sn-key st-key-near"></span>${tr("nær", "near")}</span><span><span class="sn-key st-key-far"></span>z = ${fmt1.format(z)}</span></div>
    <table class="travel">
      <tr><td>${tr("Klokka der går", "The clock there runs")}</td><td><b>${fmt1.format(s)} ${tr("ganger saktere", "times slower")}</b></td></tr>
      <tr><td>${tr("Supernovaen lyser sterkt i", "The supernova shines bright for")}</td><td><b>${daysText(HALF_WIDTH * s)}</b> ${tr(`mot ${fmt.format(HALF_WIDTH)} dager nær`, `against ${fmt.format(HALF_WIDTH)} days near`)}</td></tr>
      <tr><td>${tr("Ett sekund der varer her", "One second there lasts here")}</td><td><b>${fmt1.format(s)} ${tr("sekunder", "seconds")}</b></td></tr>
    </table>
    <p class="muted">${tr(
      "Det er ikke at noe går tregt der. Hver bølgetopp må reise litt lenger enn den forrige, fordi rommet vokser mens lyset er underveis. Derfor kommer alt, også blinkene og fargene, strukket like mye.",
      "It is not that anything runs slow there. Each wave crest has to travel a little further than the one before, because space grows while the light is on its way. So everything arrives stretched by the same amount, the flickers as well as the colours.",
    )}</p>`;
}

/** The slider: 0..1000 for z from 0 to 10. */
export const slowZOf = (v: number): number => (10 * v) / 1000;
export const sliderOfSlowZ = (z: number): number => Math.round((Math.min(10, z) * 1000) / 10);

/** The box in the overview. */
export function slowHtml(z: number): string {
  return `<div class="kicker spaced">${tr("Tiden går saktere der ute", "Time runs slower out there")}</div>
    <p class="muted">${tr(
      "Se på en supernova langt borte, og den blusser opp og slukner saktere enn en nær. Ved z = 1 tar alt dobbelt så lang tid. Dra den utover.",
      "Watch a supernova far away, and it flares up and fades slower than a near one. At z = 1 everything takes twice as long. Drag it outwards.",
    )}</p>
    <label class="roche-slider">${tr("Rødforskyvning", "Redshift")}
      <input type="range" data-slow min="0" max="1000" value="${sliderOfSlowZ(z)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="slow" data-z="0.5">z = ${fmt1.format(0.5)}</button><button type="button" class="btn ghost" data-act="slow" data-z="1">z = 1</button><button type="button" class="btn ghost" data-act="slow" data-z="2.5">z = ${fmt1.format(2.5)}</button><button type="button" class="btn ghost" data-act="slow" data-z="4.3">${tr("Kvasarer ved z = 4", "Quasars at z = 4")}</button></div>
    <div data-slow-out>${slowOut(z)}</div>
    <p class="note">${tr(
      `Målt med supernovaer (Goldhaber mfl. 2001, Blondin mfl. 2008, og med 1 500 av dem av DES, White mfl. 2024) og med kvasarer som blinker rundt fem ganger saktere ved z ≈ 4 (Lewis og Brewer 2023). Ved bakgrunnsstrålingen går klokka ${fmt.format(1 + CMB_REDSHIFT)} ganger saktere. Lyskurven er en enkel form som stiger i 18 dager, som en type Ia-supernova.`,
      `Measured with supernovae (Goldhaber et al. 2001, Blondin et al. 2008, and with 1,500 of them by DES, White et al. 2024) and with quasars flickering about five times slower at z ≈ 4 (Lewis and Brewer 2023). At the background radiation the clock runs ${fmt.format(1 + CMB_REDSHIFT)} times slower. The light curve is a simple shape that rises in 18 days, like a type Ia supernova.`,
    )}</p>`;
}

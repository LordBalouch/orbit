/* ORBIT level 4: «Galaksens beboelige sone». A simple model in the spirit of Lineweaver, Fenner
   and Gibson (2004), who put the galactic habitable zone in a ring 7–9 kpc from the centre. Two
   things pull against each other. Metals: the disc's iron falls outwards by about 0.06 dex per
   kpc, [Fe/H] = −0.06·(R − 8.2); with too little there is not enough to build rocky planets (the
   chance rises from [Fe/H] −0.6 to 0), and with much more than the Sun, giant planets that
   migrate inwards wreck the small ones (falling by half at +0.5). Danger: supernovae follow the
   stars, which thin outwards with scale length 2.9 kpc, and the chance of going long enough
   without a nearby one is exp(−0.35·e^(−(R − 8.2)/2.9)), about 0.7 where the Sun is. The
   product, scaled to its top, is the zone. All numbers are rough; the shape is the point. */

import { LOCALE, tr } from "../shared/language.ts";

const SUN_R = 8.2;
const MAX_R = 20;
const SCALE = 2.9;

/** Iron relative to the Sun, dex, at radius R kpc. */
export const ironAt = (r: number): number => -0.06 * (r - SUN_R);

/** Chance that there is the right amount of metal for rocky planets. */
export function metalChance(r: number): number {
  const fe = ironAt(r);
  const enough = Math.min(1, Math.max(0, (fe + 0.6) / 0.6));
  const giants = 1 - 0.5 * Math.min(1, Math.max(0, fe / 0.5));
  return enough * giants;
}

/** How often supernovae go off, relative to where the Sun is. */
const supernovaRate = (r: number): number => Math.exp(-(r - SUN_R) / SCALE);

/** Chance of going long enough without a nearby supernova. */
export const quietChance = (r: number): number => Math.exp(-0.35 * supernovaRate(r));

/** Both together. */
export const lifeChance = (r: number): number => metalChance(r) * quietChance(r);

function curve(f: (r: number) => number): string {
  const points: string[] = [];
  for (let r = 0; r <= MAX_R; r += 0.25) points.push(`${x(r).toFixed(1)},${y(f(r)).toFixed(1)}`);
  return points.join(" ");
}

const x = (q: number): number => 30 + (q / MAX_R) * 262;
const y = (v: number): number => 150 - v * 125;

function chartSvg(r: number): string {
  const ticks = [0, 5, 10, 15, 20]
    .map(
      (q) =>
        `<line x1="${x(q)}" x2="${x(q)}" y1="150" y2="154" class="gc-mark"/><text x="${x(q)}" y="166" text-anchor="middle" class="rc-tick">${q}</text>`,
    )
    .join("");
  const life = curve(lifeChance);
  return `<svg class="hab-chart" viewBox="0 0 300 190" role="img" aria-label="${tr("Sjansen for liv i Melkeveien, fra sentrum og ut", "The chance of life in the Milky Way, from the centre outwards")}">
    <polygon points="${x(0)},150 ${life} ${x(MAX_R)},150" class="hab-zone"/>
    <polyline points="${curve(metalChance)}" class="hab-metal"/>
    <polyline points="${curve(quietChance)}" class="hab-quiet"/>
    <line x1="30" x2="292" y1="150" y2="150" class="gc-mark"/>${ticks}
    <text x="161" y="184" text-anchor="middle" class="rc-tick">${tr("kpc fra sentrum", "kpc from the centre")}</text>
    <line x1="${x(SUN_R)}" x2="${x(SUN_R)}" y1="20" y2="150" class="hab-sun"/><text x="${x(SUN_R)}" y="16" text-anchor="middle" class="rc-tick">${tr("sola i dag", "the Sun today")}</text>
    <line x1="${x(r)}" x2="${x(r)}" y1="24" y2="150" class="hab-you"/><circle cx="${x(r)}" cy="${y(lifeChance(r))}" r="4" class="hab-dot"/>
    <text x="290" y="72" text-anchor="end" class="rc-tick hab-metal-t">${tr("nok metaller", "enough metals")}</text>
    <text x="290" y="84" text-anchor="end" class="rc-tick hab-quiet-t">${tr("rolig nok", "quiet enough")}</text>
    <text x="290" y="96" text-anchor="end" class="rc-tick hab-zone-t">${tr("begge deler", "both")}</text></svg>`;
}

/** The part that changes with the slider. */
export function habitableOut(r: number): string {
  const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  const two = new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });
  return `${chartSvg(r)}<table class="travel">
    <tr><td>${tr("Avstand fra sentrum", "Distance from the centre")}</td><td>${one.format(r)} kpc, ${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(r * 3262)} ${tr("lysår", "light-years")}</td></tr>
    <tr><td>${tr("Jern mot sola", "Iron against the Sun")}</td><td>[Fe/H] ${two.format(ironAt(r))}</td></tr>
    <tr><td>${tr("Supernovaer", "Supernovae")}</td><td>${one.format(supernovaRate(r))} ${tr("ganger så mange som ved sola", "times as many as at the Sun")}</td></tr>
    <tr><td>${tr("Sjanse for liv, i modellen", "Chance of life, in the model")}</td><td>${Math.round(lifeChance(r) * 100)} %</td></tr></table>`;
}

/** The box. */
export function habitableHtml(r: number): string {
  return `<div class="kicker spaced">${tr("Galaksens beboelige sone", "The galactic habitable zone")}</div>
    <p class="muted">${tr(
      "Flytt sola. Nær sentrum er det mye metall til planeter, men supernovaene går av tett. Langt ute er det rolig, men for lite av stoffene jorda er laget av. Et sted imellom er det best.",
      "Move the Sun. Near the centre there is plenty of metal for planets, but the supernovae go off close together. Far out it is quiet, but there is too little of what Earth is made of. Somewhere in between is best.",
    )}</p>
    <label class="roche-slider"><span>${tr("Avstand fra sentrum", "Distance from the centre")}</span><input type="range" min="0.5" max="20" step="0.1" value="${r}" data-habitable/></label>
    <div data-habitable-out>${habitableOut(r)}</div>
    <p class="note">${tr(
      "En grov modell i ånden av Lineweaver, Fenner og Gibson (2004), som la sonen i en ring 7–9 kpc fra sentrum, med stjerner som ble født for 4–8 milliarder år siden. Sola kan selv ha blitt født nærmere sentrum og vandret utover. Andre mener liv kan klare seg nesten hvor som helst i skiva, så sonen er omstridt.",
      "A rough model in the spirit of Lineweaver, Fenner and Gibson (2004), who put the zone in a ring 7–9 kpc from the centre, with stars born 4–8 billion years ago. The Sun itself may have been born closer to the centre and wandered outwards. Others think life could manage almost anywhere in the disc, so the zone is disputed.",
    )}</p>`;
}

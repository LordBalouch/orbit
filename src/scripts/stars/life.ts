/* ORBIT, level 3: the life of a star. Everything about a star's life follows from the mass it
   is born with. The numbers are the textbook rules of thumb for the main sequence: brightness
   from mass in pieces (Duric 2004, flattened above 20 solar masses), radius as a power of the
   mass, the temperature from those two, and the time on the main sequence from stellar models
   (Schaller and others 1992) above half a solar mass and the M^-2.5 rule below. Good to a factor
   of about two, which is plenty to see how fast the big ones burn out. */

import { LOCALE, tr } from "../shared/language.ts";
import { starColor } from "./words.ts";

const SUN_T = 5772;

/** Luminosity on the main sequence, in suns. */
export function brightness(m: number): number {
  if (m < 0.43) return 0.23 * m ** 2.3;
  if (m < 2) return m ** 4;
  if (m < 20) return 1.4 * m ** 3.5;
  return 1.4 * 20 ** 3.5 * (m / 20) ** 2;
}

const radius = (m: number) => (m < 1 ? m ** 0.8 : m ** 0.57);

/** Surface temperature in kelvin. */
export const surface = (m: number): number => SUN_T * (brightness(m) / radius(m) ** 2) ** 0.25;

// Years on the main sequence by mass, from stellar models.
const LIFE: readonly (readonly [number, number])[] = [
  [0.5, 5.7e10],
  [0.8, 1.75e10],
  [1, 1e10],
  [2, 1.1e9],
  [3, 3.5e8],
  [5, 1e8],
  [10, 2e7],
  [15, 1.15e7],
  [20, 8e6],
  [25, 6.5e6],
  [40, 4.3e6],
];

/** Years the star burns hydrogen in its core. */
export function lifetime(m: number): number {
  if (m <= LIFE[0][0]) return LIFE[0][1] * (m / LIFE[0][0]) ** -2.5;
  let k = 0;
  while (k < LIFE.length - 2 && m > LIFE[k + 1][0]) k++;
  const [m0, t0] = LIFE[k];
  const [m1, t1] = LIFE[k + 1];
  const f = Math.log(m / m0) / Math.log(m1 / m0);
  return Math.exp(Math.log(t0) + f * Math.log(t1 / t0));
}

/** How it ends: 0 a white dwarf after a very long life, 1 red giant and white dwarf, 2
    supernova and neutron star, 3 supernova and black hole. */
export const ending = (m: number): number => (m < 0.5 ? 0 : m < 8 ? 1 : m < 20 ? 2 : 3);

/** The slider runs from 0.1 to 40 solar masses on a log scale. */
export const massOf = (v: number): number => 0.1 * 400 ** (v / 1000);
export const sliderOf = (m: number): number =>
  Math.round((1000 * Math.log(m / 0.1)) / Math.log(400));

/** Spectral class from the temperature. */
const spectral = (t: number) =>
  t >= 30000
    ? "O"
    : t >= 10000
      ? "B"
      : t >= 7500
        ? "A"
        : t >= 6000
          ? "F"
          : t >= 5200
            ? "G"
            : t >= 3700
              ? "K"
              : "M";

/** The colour, by turning the temperature back into Gaia's BP−RP and looking it up. */
function colourOf(t: number): string {
  const q = 5040 / t - 0.4929;
  const c = (0.5092 - Math.sqrt(0.5092 ** 2 - 4 * 0.0353 * q)) / (2 * 0.0353);
  return `rgb(${starColor(c)
    .map((v) => Math.round(v ** (1 / 2.2) * 255))
    .join(",")})`;
}

const two = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

function years(t: number): string {
  if (t >= 1e12)
    return tr(`${two.format(t / 1e12)} billioner år`, `${two.format(t / 1e12)} trillion years`);
  if (t >= 1e9)
    return tr(`${two.format(t / 1e9)} milliarder år`, `${two.format(t / 1e9)} billion years`);
  return tr(`${two.format(t / 1e6)} millioner år`, `${two.format(t / 1e6)} million years`);
}

function suns(l: number): string {
  if (l >= 0.95 && l <= 1.05) return tr("som sola", "the same as the Sun");
  return l > 1
    ? tr(`${two.format(l)} ganger sola`, `${two.format(l)} times the Sun`)
    : tr(`1/${two.format(1 / l)} av sola`, `1/${two.format(1 / l)} of the Sun`);
}

const ENDINGS = [
  tr(
    "Den brenner så sparsomt at ingen slik stjerne har rukket å dø ennå: universet er bare 13,8 milliarder år gammelt. Til slutt krymper den til en hvit dverg.",
    "It burns so sparingly that no star like it has had time to die yet: the universe is only 13.8 billion years old. In the end it shrinks to a white dwarf.",
  ),
  tr(
    "Når hydrogenet i kjernen er brukt opp, sveller den til en rød kjempe, blåser de ytre lagene ut i en planetarisk tåke, og kjernen blir en hvit dverg på størrelse med jorda.",
    "When the hydrogen in the core is used up, it swells into a red giant, puffs its outer layers out into a planetary nebula, and the core becomes a white dwarf the size of the Earth.",
  ),
  tr(
    "Den blir en rød superkjempe og eksploderer som en supernova. Igjen blir en nøytronstjerne, rundt 20 km bred og tyngre enn sola.",
    "It becomes a red supergiant and explodes as a supernova. What is left is a neutron star, about 20 km across and heavier than the Sun.",
  ),
  tr(
    "Den blir en superkjempe og eksploderer som en supernova, eller faller rett sammen. Igjen blir et svart hull.",
    "It becomes a supergiant and explodes as a supernova, or collapses outright. What is left is a black hole.",
  ),
];

// The little HR diagram: temperature from 50 000 K on the left to 2 500 K on the right,
// luminosity from 1/10 000 to a million suns.
const W = 240;
const H = 170;
const X = (t: number) => 20 + ((Math.log10(50000) - Math.log10(t)) / Math.log10(20)) * (W - 30);
const Yl = (l: number) => 10 + ((6 - Math.log10(l)) / 10) * (H - 25);
const at = (t: number, l: number) => `${X(t).toFixed(1)},${Yl(l).toFixed(1)}`;

/** Where it goes in the diagram after the main sequence: the giant, then what is left. */
function path(m: number): [number, number][] {
  const t = surface(m);
  const l = brightness(m);
  const e = ending(m);
  if (e === 0) return [];
  if (e === 1) {
    const giant = Math.min(5000, 2000 * m ** 2);
    return [
      [t, l],
      [4000, giant / 10],
      [3300, giant],
      [20000, 0.01],
    ];
  }
  return [
    [t, l],
    [t * 0.6, l * 1.3],
    [3600, l * 1.5],
  ];
}

function hrSvg(m: number): string {
  const t = surface(m);
  const l = brightness(m);
  const sequence = Array.from({ length: 41 }, (_, k) => massOf(k * 25))
    .map((x) => at(surface(x), brightness(x)))
    .join(" ");
  const trail = path(m);
  const e = ending(m);
  const end = trail[trail.length - 1];
  return `<svg class="life-hr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("HR-diagram", "HR diagram")}">
    <text x="${X(4200)}" y="${Yl(300)}" class="life-zone">${tr("kjemper", "giants")}</text>
    <text x="${X(30000)}" y="${Yl(0.0004)}" class="life-zone">${tr("hvite dverger", "white dwarfs")}</text>
    <polyline points="${sequence}" class="life-ms"/>
    ${trail.length ? `<polyline points="${trail.map(([a, b]) => at(a, b)).join(" ")}" class="life-path"/>` : ""}
    ${e >= 2 && end ? `<text x="${X(end[0]) - 6}" y="${Yl(end[1]) - 6}" class="life-boom">✶</text>` : ""}
    ${e === 1 && end ? `<circle cx="${X(end[0])}" cy="${Yl(end[1])}" r="2.5" class="life-wd"/>` : ""}
    <circle cx="${X(SUN_T)}" cy="${Yl(1)}" r="2" class="life-sun"/><text x="${X(SUN_T) + 5}" y="${Yl(1) + 11}" class="life-zone">${tr("sola", "Sun")}</text>
    <circle cx="${X(t)}" cy="${Yl(l)}" r="${(3 + Math.log10(m + 1) * 3).toFixed(1)}" style="fill:${colourOf(t)}" class="life-star"/>
    <text x="20" y="${H - 3}" class="life-axis">${tr("varm", "hot")}</text><text x="${W - 10}" y="${H - 3}" class="life-axis" text-anchor="end">${tr("kald", "cool")}</text>
    <text x="4" y="14" class="life-axis">${tr("lys", "bright")}</text>
  </svg>`;
}

/** The words and the diagram for a star of mass m. */
export function lifeOut(m: number): string {
  const t = surface(m);
  const life = lifetime(m);
  const short = life < 1e9;
  return `<p><b>${two.format(m)} ${tr("solmasser", "solar masses")}</b>: ${tr("en", "a")} ${spectral(t)}${tr("-stjerne", " star")}, ${two.format(Math.round(t / 100) * 100)} K, ${tr("lyser", "shines")} ${suns(brightness(m))}.</p>
    ${hrSvg(m)}
    <p>${tr("Brenner hydrogen i", "Burns hydrogen for")} <b>${years(life)}</b>${short ? tr(", et øyeblikk mot solas 10 milliarder.", ", a moment against the Sun's 10 billion.") : "."} ${ENDINGS[ending(m)]}</p>`;
}

const PRESETS: readonly [string, number][] = [
  ["Proxima", 0.12],
  [tr("Sola", "The Sun"), 1],
  ["Sirius", 2.1],
  ["Spica", 11],
  ["Rigel", 21],
];

/** The section with its slider; `m` is the mass it starts at. */
export function lifeHtml(m: number): string {
  return `<div class="kicker spaced">${tr("Livet til en stjerne", "The life of a star")}</div>
    <p class="muted">${tr(
      "Alt i livet til en stjerne følger av hvor mye masse den fødes med. Dra og se: de tunge lyser sterkest og dør yngst.",
      "Everything in a star's life follows from the mass it is born with. Drag and see: the heavy ones shine brightest and die youngest.",
    )}</p>
    <label class="roche-slider">${tr("Masse", "Mass")}
      <input type="range" data-life min="0" max="1000" value="${sliderOf(m)}"/></label>
    <div class="row life-presets">${PRESETS.map(([name, x]) => `<button type="button" class="btn ghost" data-act="life" data-m="${x}">${name}</button>`).join("")}</div>
    <div data-life-out>${lifeOut(m)}</div>
    <p class="note">${tr(
      "Tommelfingerregler for hovedserien, gode til omtrent en faktor to. Levetidene er fra stjernemodeller (Schaller mfl. 1992).",
      "Rules of thumb for the main sequence, good to about a factor of two. The lifetimes are from stellar models (Schaller et al. 1992).",
    )}</p>`;
}

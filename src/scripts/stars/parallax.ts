/* ORBIT, level 3: the parallax. As the Earth goes round the Sun, a nearby star seems to shift
   back and forth against the far stars behind it, once a year. The shift is tiny, under one
   arcsecond even for the nearest star, so it took until 1838 before Friedrich Bessel measured it,
   for 61 Cygni, and it is still how every distance on this level is measured: Gaia does it for
   more than a billion stars. Drawn here for a star in the plane of the Earth's orbit; out of that
   plane the back and forth becomes a small ellipse. */

import { LOCALE, tr } from "../shared/language.ts";

const RAD_PER_ARCSEC = Math.PI / (180 * 3600);
const sig = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

/** The parallax in arcseconds of a star `pc` parsecs away (that is the parsec). */
export const parallax = (pc: number): number => 1 / pc;

/** How far away a coin 2 cm wide must be to look as small as the parallax, in km. */
export const coinAt = (arcsec: number): number => 0.02 / (arcsec * RAD_PER_ARCSEC) / 1000;

export function angleWords(arcsec: number): string {
  return arcsec >= 0.1
    ? tr(`${sig.format(arcsec)} buesekunder`, `${sig.format(arcsec)} arcseconds`)
    : tr(
        `${sig.format(arcsec * 1000)} millibuesekunder`,
        `${sig.format(arcsec * 1000)} milliarcseconds`,
      );
}

// Background stars for the sky strip, fixed so the picture does not jump.
const FAR = [
  [18, 22],
  [44, 58],
  [71, 15],
  [96, 47],
  [123, 30],
  [150, 64],
  [168, 12],
  [190, 40],
  [214, 57],
  [232, 20],
];

/** The picture for the Earth `deg` degrees round its orbit. */
export function parallaxSvg(deg: number): string {
  const a = (deg * Math.PI) / 180;
  const [ex, ey] = [60 + 32 * Math.cos(a), 120 - 32 * Math.sin(a)];
  // Looking at the star (to the right in the view from above), the Earth's step up is a step
  // to the left, and a near star then seems to move right against the far ones.
  const sx = 125 + 95 * Math.sin(a);
  const sky = FAR.map(
    ([x, y]) => `<circle cx="${x + 5}" cy="${y + 4}" r="1" class="par-far"/>`,
  ).join("");
  return `<svg class="par" viewBox="0 0 250 170" role="img" aria-label="${tr("Parallaksen", "The parallax")}">
    <rect x="5" y="4" width="240" height="70" rx="5" class="par-sky"/>${sky}
    <circle cx="${sx.toFixed(1)}" cy="40" r="4" class="par-star"/>
    <text x="245" y="84" text-anchor="end" class="par-label">${tr("himmelen sett fra jorda", "the sky seen from the Earth")}</text>
    <circle cx="60" cy="120" r="32" class="par-orbit"/>
    <circle cx="60" cy="120" r="4" class="par-sun"/>
    <line x1="${ex.toFixed(1)}" y1="${ey.toFixed(1)}" x2="200" y2="120" class="par-ray"/>
    <circle cx="200" cy="120" r="3" class="par-star"/>
    <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3.5" class="par-earth"/>
    <text x="200" y="134" text-anchor="middle" class="par-label">${tr("stjernen", "the star")}</text>
    <text x="60" y="166" text-anchor="middle" class="par-label">${tr("jorda rundt sola, sett ovenfra", "the Earth round the Sun, from above")}</text>
  </svg>`;
}

/** The section for a star `pc` parsecs away; `deg` is where the Earth is on the slider. */
export function parallaxHtml(pc: number, deg: number): string {
  const p = parallax(pc);
  const km = coinAt(p);
  return `<div class="kicker spaced">${tr("Parallaksen", "The parallax")}</div>
    <p>${tr(
      `Flytt jorda rundt sola med glidebryteren: stjernen flytter seg fram og tilbake mot stjernene langt bak, én gang i året. Her er utslaget <b>${angleWords(p)}</b> til hver side, like lite som en mynt på 2 cm sett fra ${sig.format(km)} km unna. Bildet er forstørret mange tusen ganger.`,
      `Move the Earth round the Sun with the slider: the star shifts back and forth against the stars far behind it, once a year. Here the shift is <b>${angleWords(p)}</b> each way, as small as a coin 2 cm wide seen from ${sig.format(km)} km away. The picture is magnified many thousands of times.`,
    )}</p>
    <label class="roche-slider">${tr("Jordas plass i banen", "The Earth's place in its orbit")}
      <input type="range" data-par min="0" max="360" value="${deg}"/></label>
    <div data-par-out>${parallaxSvg(deg)}</div>
    <p class="note">${tr(
      "Friedrich Bessel målte den første parallaksen i 1838, for 61 Cygni: 0,31 buesekunder. Avstanden i parsec er én delt på parallaksen. Gaia måler den for over en milliard stjerner, de beste ned til hundredeler av et millibuesekund.",
      "Friedrich Bessel measured the first parallax in 1838, for 61 Cygni: 0.31 arcseconds. The distance in parsecs is one divided by the parallax. Gaia measures it for more than a billion stars, the best to hundredths of a milliarcsecond.",
    )}</p>`;
}

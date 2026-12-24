/* ORBIT level 5: «Den store attraktoren». In 1986 seven astronomers, the "Seven Samurai"
   (Lynden-Bell, Faber, Burstein, Davies, Dressler, Terlevich and Wegner), found that the
   galaxies around us all drift towards one spot in the sky, in Centaurus, at some 600 km/s on top
   of the expansion. Something with the mass of tens of thousands of galaxies had to lie there,
   but the spot is behind the band of the Milky Way, where dust hides the galaxies. In 1996
   Renée Kraan-Korteweg and others found the Norma Cluster there, one of the heaviest nearby.
   The picture is the 2MASS Redshift Survey (infrared, K < 11.75) in that part of the sky, from
   2,000 to 7,000 km/s. For visible light the dust is added: A_V = 0.18 / sin|b|, stronger towards
   the middle of the Milky Way, and a galaxy is kept if B ≈ K + 4 + 1.2·A_V is brighter than 16,
   roughly the limit of the photographic catalogues of the 1980s. The survey itself leaves out
   the thickest dust, |b| < 5° (8° near the centre). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DEG = 180 / Math.PI;
const L_MIN = 240;
const L_MAX = 360;
const B_MAX = 45;
const PX = 3; // per degree
const LIMIT_B = 16;

interface Survey {
  x: number[];
  y: number[];
  z: number[];
  cz: number[];
  magnitudeK: (number | null)[];
}

interface Spot {
  l: number;
  b: number;
  k: number;
}

/** Galactic longitude and latitude (degrees) of a point. */
export function skyOf(x: number, y: number, z: number): [number, number] {
  const l = (Math.atan2(y, x) * DEG + 360) % 360;
  return [l, Math.asin(z / Math.hypot(x, y, z)) * DEG];
}

/** Dust in visible light (magnitudes) towards l, b. */
export const dustAt = (l: number, b: number): number =>
  Math.min(
    30,
    (0.18 / Math.max(Math.sin(Math.abs(b) / DEG), 0.01)) *
      (1 + 1.5 * Math.max(0, Math.cos(l / DEG))),
  );

/** Whether a galaxy shows on a photographic plate through the dust. */
export const onPlate = (s: Spot): boolean => s.k + 4 + 1.2 * dustAt(s.l, s.b) < LIMIT_B;

/** The galaxies of the survey in this part of the sky and at these distances. */
export function spotsOf(survey: Survey): Spot[] {
  const out: Spot[] = [];
  for (let i = 0; i < survey.x.length; i++) {
    const k = survey.magnitudeK[i];
    if (k === null || k === undefined || survey.cz[i] < 2000 || survey.cz[i] > 7000) continue;
    const [l, b] = skyOf(survey.x[i], survey.y[i], survey.z[i]);
    if (l >= L_MIN && Math.abs(b) <= B_MAX) out.push({ l, b, k });
  }
  return out;
}

const X = (l: number) => (L_MAX - l) * PX;
const Y = (b: number) => (B_MAX - b) * PX;
const W = (L_MAX - L_MIN) * PX;
const H = 2 * B_MAX * PX;

/** Named places: clusters and the Great Attractor itself. */
const PLACES: readonly (readonly [number, number, string, string])[] = [
  [325.3, -7.3, "Norma-hopen", "Norma Cluster"],
  [302.4, 21.6, "Centaurus", "Centaurus"],
  [269.6, 26.5, "Hydra", "Hydra"],
];

function picture(spots: Spot[], optical: boolean): string {
  // The dust: bands of growing darkness towards the plane.
  const dust = [12, 8, 5, 3, 1.5]
    .map(
      (b) =>
        `<rect class="ga-dust" x="0" y="${Y(b).toFixed(0)}" width="${W}" height="${(2 * b * PX).toFixed(0)}"/>`,
    )
    .join("");
  const dots = spots
    .map(
      (s) =>
        `<circle class="${onPlate(s) ? "ga-dot" : "ga-dot ga-hid"}" cx="${X(s.l).toFixed(1)}" cy="${Y(s.b).toFixed(1)}" r="${Math.max(0.6, (12 - s.k) * 0.55).toFixed(1)}"/>`,
    )
    .join("");
  const places = PLACES.map(
    ([l, b, no, en]) =>
      `<circle class="ga-ring" cx="${X(l).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="11"/><text class="ga-label" x="${X(l).toFixed(1)}" y="${(Y(b) - 15).toFixed(1)}" text-anchor="middle">${tr(no, en)}</text>`,
  ).join("");
  return `<svg class="ga-sky${optical ? " optical" : ""}" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="${tr("Galaksene bak Melkeveien", "The galaxies behind the Milky Way")}">
    <rect class="ga-bg" x="0" y="0" width="${W}" height="${H}"/>
    <g class="ga-dusts">${dust}</g>${dots}${places}
    <text class="ga-label" x="${W - 4}" y="${Y(0) - 4}" text-anchor="end">${tr("Melkeveiens plan", "The Milky Way's plane")}</text>
    <text class="ga-axis" x="0" y="${H + 14}">l = ${L_MAX}°</text>
    <text class="ga-axis" x="${W}" y="${H + 14}" text-anchor="end">l = ${L_MIN}°</text>
  </svg>`;
}

/** The box, in visible light or in infrared. */
export function attractorHtml(spots: Spot[], optical: boolean): string {
  const shown = spots.filter(onPlate).length;
  const button = (on: boolean, label: string) =>
    `<button type="button" class="btn ghost" data-act="attractor" data-optical="${on ? 1 : 0}" aria-pressed="${on === optical}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Den store attraktoren", "The Great Attractor")}</div>
    <p class="muted">${tr(
      "I 1986 fant sju astronomer, «de sju samuraiene», at galaksene rundt oss driver mot ett sted på himmelen, med rundt 600 km/s i tillegg til utvidelsen. Noe med massen til titusener av galakser måtte ligge der, men stedet er bak Melkeveiens bånd, der støvet skjuler alt bak. Se gjennom støvet.",
      "In 1986 seven astronomers, «the Seven Samurai», found that the galaxies around us drift towards one spot in the sky, at some 600 km/s on top of the expansion. Something with the mass of tens of thousands of galaxies had to lie there, but the spot is behind the band of the Milky Way, where the dust hides everything behind it. Look through the dust.",
    )}</p>
    <div class="row life-presets">
      ${button(true, tr("Synlig lys (1986)", "Visible light (1986)"))}
      ${button(false, tr("Infrarødt (2MASS)", "Infrared (2MASS)"))}
    </div>
    <div data-attractor-out>${picture(spots, optical)}
    <p>${
      optical
        ? tr(
            `I synlig lys ser du ${fmt.format(shown)} av ${fmt.format(spots.length)} galakser. Nær båndet er himmelen nesten tom.`,
            `In visible light you see ${fmt.format(shown)} of ${fmt.format(spots.length)} galaxies. Near the band the sky is almost empty.`,
          )
        : tr(
            `I infrarødt slipper lyset gjennom støvet: alle ${fmt.format(spots.length)} galaksene, og Norma-hopen rett ved båndet, funnet i 1996.`,
            `In infrared the light gets through the dust: all ${fmt.format(spots.length)} galaxies, and the Norma Cluster right by the band, found in 1996.`,
          )
    }</p></div>
    <p class="note">${tr(
      "Galakser fra 2MASS Redshift Survey mellom 2 000 og 7 000 km/s, størrelse etter lysstyrke. Støvet i synlig lys er en enkel modell, og katalogen mangler selv det tykkeste støvet (under 5° fra planet). I dag regnes Den store attraktoren som bunnen av Laniakea; Shapley-superhopen, enda lenger bak, drar også i oss.",
      "Galaxies from the 2MASS Redshift Survey between 2,000 and 7,000 km/s, sized by brightness. The dust in visible light is a simple model, and the survey itself lacks the thickest dust (within 5° of the plane). Today the Great Attractor is seen as the bottom of Laniakea; the Shapley Supercluster, further behind, pulls on us too.",
    )}</p>`;
}

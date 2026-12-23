/* ORBIT level 5: «Vei en hop som Zwicky». In 1933 Fritz Zwicky measured how fast the galaxies
   in the Coma Cluster move, and found that the cluster must weigh hundreds of times more than its
   stars to hold on to them. Here the same sum is done with the galaxies of the 2MASS Redshift
   Survey that lie within 1.5 Mpc of the cluster on the sky and near it in speed (clipped at three
   standard deviations): the spread in speed gives the mass by the virial theorem (M = 5σ²R/G,
   rough), the infrared light gives the mass of the stars (about 0.8 solar masses per solar
   luminosity in the K band). Only the bright galaxies are in the survey, so the stars are a
   lower limit, by perhaps a factor of two. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./data.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const LIGHT_KMS = 299792.458;
/** Mpc (km/s)² per solar mass. */
const G = 4.30091e-9;
/** How far out on the sky, Mpc. */
const REACH = 1.5;
const SUN_K = 3.28;
const STARS_PER_LIGHT = 0.8;

interface Survey {
  x: number[];
  y: number[];
  z: number[];
  cz: number[];
  magnitudeK?: (number | null)[];
}

interface Member {
  /** Mpc across the sky */
  dx: number;
  dy: number;
  /** km/s, in the cluster's own frame */
  dv: number;
}

export interface Weighing {
  members: Member[];
  /** km/s */
  sigma: number;
  /** solar masses */
  mass: number;
  stars: number;
}

/** The galaxies around a cluster at `centre` (Mpc) with redshift z, and what they weigh. */
export function weigh(survey: Survey, centre: Vector, z: number): Weighing {
  const d = Math.hypot(...centre);
  const u = centre.map((v) => v / d) as Vector;
  // Across the sky: e1 at right angles to the galactic pole and u, e2 at right angles to both.
  const e1Raw: Vector = [-u[1], u[0], 0];
  const e1Len = Math.hypot(...e1Raw) || 1;
  const e1 = e1Raw.map((v) => v / e1Len) as Vector;
  const e2: Vector = [
    u[1] * e1[2] - u[2] * e1[1],
    u[2] * e1[0] - u[0] * e1[2],
    u[0] * e1[1] - u[1] * e1[0],
  ];
  let near: { i: number; dx: number; dy: number; cz: number }[] = [];
  const cz0 = z * LIGHT_KMS;
  for (let i = 0; i < survey.cz.length; i++) {
    if (Math.abs(survey.cz[i] - cz0) > 3000) continue;
    const r = Math.hypot(survey.x[i], survey.y[i], survey.z[i]) || 1;
    const g = [survey.x[i] / r, survey.y[i] / r, survey.z[i] / r];
    if (g[0] * u[0] + g[1] * u[1] + g[2] * u[2] <= 0) continue;
    const dx = (g[0] * e1[0] + g[1] * e1[1] + g[2] * e1[2]) * d;
    const dy = (g[0] * e2[0] + g[1] * e2[1] + g[2] * e2[2]) * d;
    if (Math.hypot(dx, dy) < REACH) near.push({ i, dx, dy, cz: survey.cz[i] });
  }
  // Throw out galaxies in front and behind: three standard deviations, until nothing changes.
  let mean = cz0;
  let sd = Infinity;
  for (let round = 0; round < 10 && near.length > 2; round++) {
    mean = near.reduce((a, g) => a + g.cz, 0) / near.length;
    sd = Math.sqrt(near.reduce((a, g) => a + (g.cz - mean) ** 2, 0) / (near.length - 1));
    const kept = near.filter((g) => Math.abs(g.cz - mean) < 3 * sd);
    if (kept.length === near.length) break;
    near = kept;
  }
  const zMean = mean / LIGHT_KMS;
  const sigma = near.length > 2 ? sd / (1 + zMean) : 0;
  // Light: apparent K magnitude at the luminosity distance.
  const modulus = 5 * Math.log10(d * (1 + zMean)) + 25;
  let light = 0;
  for (const g of near) {
    const k = survey.magnitudeK?.[g.i];
    if (k !== null && k !== undefined) light += 10 ** (-0.4 * (k - modulus - SUN_K));
  }
  return {
    members: near.map((g) => ({ dx: g.dx, dy: g.dy, dv: (g.cz - mean) / (1 + zMean) })),
    sigma,
    mass: (5 * sigma ** 2 * REACH) / G,
    stars: STARS_PER_LIGHT * light,
  };
}

/** Escape speed (km/s) at r Mpc from a mass (solar masses), all of it inside. */
export const escapeSpeed = (mass: number, r: number): number => Math.sqrt((2 * G * mass) / r);

/** Which galaxies would fly off with this mass: the speed across the sky is not measured, so
    the full speed is taken as √3 times the speed along the line of sight. */
export function fliers(w: Weighing, mass: number): boolean[] {
  return w.members.map(
    (g) => Math.sqrt(3) * Math.abs(g.dv) > escapeSpeed(mass, Math.max(Math.hypot(g.dx, g.dy), 0.1)),
  );
}

/** The slider runs from 0 to 1000 on a log scale, from the stars alone to 1000 times them. */
export const zwickyMass = (w: Weighing, s: number): number => w.stars * 1000 ** (s / 1000);
export const zwickySlider = (w: Weighing, mass: number): number =>
  Math.round((1000 * Math.log(mass / w.stars)) / Math.log(1000));

const EN_POINT = tr(",", ".");
const solarMasses = (m: number) => {
  const e = Math.floor(Math.log10(m));
  return `${(m / 10 ** e).toFixed(1).replace(".", EN_POINT)}·10<sup>${e}</sup> ${tr("solmasser", "solar masses")}`;
};

/** How the cluster fares with this mass. */
export function zwickyOut(w: Weighing, mass: number): string {
  const away = fliers(w, mass).filter(Boolean).length;
  const n = w.members.length;
  const times = mass / w.stars;
  const verdict =
    away === 0
      ? tr("Hopen holder på alle galaksene.", "The cluster holds on to all the galaxies.")
      : away <= n * 0.1
        ? tr(
            `Hopen holder på nesten alle. De ${away} som slipper, kan være galakser foran eller bak hopen.`,
            `The cluster holds on to nearly all. The ${away} that get away may be galaxies in front of or behind it.`,
          )
        : tr(
            `${away} av ${n} galakser er raskere enn unnslipningsfarten. Hopen ville gått i oppløsning for lenge siden.`,
            `${away} of ${n} galaxies are faster than the escape speed. The cluster would have come apart long ago.`,
          );
  return `<table class="travel">
      <tr><td>${tr("Massen", "The mass")}</td><td><b>${solarMasses(mass)}</b></td></tr>
      <tr><td>${tr("Ganger stjernene", "Times the stars")}</td><td>${fmt.format(times)}</td></tr>
      <tr><td>${tr("Unnslipningsfart ved kanten", "Escape speed at the edge")}</td><td>${fmt.format(escapeSpeed(mass, REACH))} km/s</td></tr>
    </table>
    <p class="${away > n * 0.1 ? "warn" : "muted"}">${verdict}</p>`;
}

/** The galaxies across the sky, blue towards us and red away, each ready to fly off. */
function zwickySvg(w: Weighing): string {
  const scale = 110 / REACH;
  const dots = w.members
    .map((g) => {
      const x = 130 + g.dx * scale;
      const y = 130 - g.dy * scale;
      const r = Math.hypot(g.dx, g.dy) || 0.01;
      const out = 260 / r;
      const strength = Math.min(1, Math.abs(g.dv) / (2 * w.sigma));
      const colour = g.dv < 0 ? "96,165,250" : "248,113,113";
      return `<circle class="zw-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" style="fill:rgba(${colour},${(0.35 + 0.65 * strength).toFixed(2)});--dx:${(g.dx * out).toFixed(0)}px;--dy:${(-g.dy * out).toFixed(0)}px"/>`;
    })
    .join("");
  return `<svg class="zwicky" viewBox="0 0 260 260" role="img" aria-label="${tr("Galaksene i hopen", "The galaxies in the cluster")}">
    <circle class="zw-edge" cx="130" cy="130" r="110"/>${dots}
    <text class="zw-label" x="130" y="254" text-anchor="middle">${tr("10 millioner lysår på tvers", "10 million light years across")}</text>
  </svg>`;
}

/** The box in the panel of a cluster. */
export function zwickyHtml(w: Weighing, mass: number): string {
  const ratio = w.mass / w.stars;
  return `<div class="kicker spaced">${tr("Vei hopen som Zwicky", "Weigh the cluster like Zwicky")}</div>
    <p class="muted">${tr(
      `Fritz Zwicky målte i 1933 hvor fort galaksene i Comahopen beveger seg, og fant at hopen må veie mye mer enn stjernene sine for å holde på dem. Her er de ${w.members.length} lyseste galaksene i hopen, blå mot oss og røde bort fra oss. Farten spres med <b>${fmt.format(w.sigma)} km/s</b>. Dra i massen, og se hvem som slipper.`,
      `In 1933 Fritz Zwicky measured how fast the galaxies in the Coma Cluster move, and found that the cluster must weigh far more than its stars to hold on to them. Here are the ${w.members.length} brightest galaxies in the cluster, blue towards us and red away from us. Their speeds spread by <b>${fmt.format(w.sigma)} km/s</b>. Drag the mass, and see who gets away.`,
    )}</p>
    ${zwickySvg(w)}
    <label class="roche-slider">${tr("Massen", "The mass")}
      <input type="range" data-zwicky min="0" max="1000" value="${zwickySlider(w, mass)}"/></label>
    <div class="row life-presets">
      <button type="button" class="btn ghost" data-act="zwicky" data-m="${w.stars}">${tr("Bare stjernene", "The stars alone")}</button>
      <button type="button" class="btn ghost" data-act="zwicky" data-m="${w.mass}">${tr("Det farten krever", "What the speeds need")}</button>
    </div>
    <div data-zwicky-out>${zwickyOut(w, mass)}</div>
    <p class="note">${tr(
      `Farten krever ${solarMasses(w.mass)}, omtrent ${fmt.format(ratio)} ganger det stjernene i de lyse galaksene veier. De svake galaksene er ikke med i katalogen, så det sanne tallet er kanskje halvparten. Den varme gassen mellom galaksene, funnet med røntgen på 1970-tallet, veier noen ganger mer enn stjernene. Resten, rundt 85 %, er mørk materie. Regnet med virialteoremet (M = 5σ²R/G) innenfor 5 millioner lysår, og grovt.`,
      `The speeds need ${solarMasses(w.mass)}, about ${fmt.format(ratio)} times what the stars in the bright galaxies weigh. The faint galaxies are not in the catalogue, so the true figure is perhaps half. The hot gas between the galaxies, found with X-rays in the 1970s, weighs several times more than the stars. The rest, around 85%, is dark matter. Worked out with the virial theorem (M = 5σ²R/G) within 5 million light years, and rough.`,
    )}</p>`;
}

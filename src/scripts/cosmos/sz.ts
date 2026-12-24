/* ORBIT level 5: «Skyggen i bakgrunnsstrålingen». The hot gas in a cluster knocks the photons
   of the background radiation up in energy (Sunyaev and Zeldovich 1972): below 217 GHz the
   radiation is weaker where the cluster is, a shadow, and above it stronger. The X-rays the gas
   gives off fade with distance as (1+z)⁻⁴ per patch of sky, but the shadow is cut into light
   that is already 13.8 billion years old, so it is just as deep at any distance. That is why
   Planck found clusters further away than the X-ray surveys. The size on the sky is for a
   cluster 2 Mpc across, at the angular-diameter distance. */

import { LOCALE, tr } from "../shared/language.ts";
import { comoving, lookback } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const NEAR = 0.05;
const FAR = 2;
/** Across a cluster, Mpc. */
const ACROSS = 2;

/** The slider (0–100) on a log scale from z 0.05 to 2. */
export const zOf = (s: number): number => NEAR * (FAR / NEAR) ** (s / 100);

/** X-rays per patch of sky, as a share of those at z = 0.05. */
export const xrayShare = (z: number): number => ((1 + NEAR) / (1 + z)) ** 4;

/** How wide the cluster looks, arcminutes. */
export const arcminutes = (z: number): number =>
  ((ACROSS / (comoving(z) / (1 + z))) * 180 * 60) / Math.PI;

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/** The share of redshifts beyond z = 0.5. */
const far = (v: number[]) => (v.length ? v.filter((z) => z > 0.5).length / v.length : 0);

export interface Found {
  /** median redshift: X-ray, Planck */
  xray: number;
  planck: number;
  /** share beyond z = 0.5 */
  xrayFar: number;
  planckFar: number;
}

/** Where the clusters found in X-rays (catalogue 0) and by Planck (1) lie. */
export function found(catalogue: number[], redshift: number[]): Found {
  const of = (c: number) => redshift.filter((_, i) => catalogue[i] === c);
  const x = of(0);
  const p = of(1);
  return { xray: median(x), planck: median(p), xrayFar: far(x), planckFar: far(p) };
}

/** A patch of background radiation, the same every time. */
function speckle(cx: number): string {
  let s = 2027;
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const cells: string[] = [];
  for (let y = 0; y < 120; y += 4)
    for (let x = 0; x < 120; x += 4) {
      const v = r();
      const colour = v < 0.33 ? "#3b5ba5" : v < 0.66 ? "#b45f4a" : "#e0a458";
      cells.push(
        `<rect x="${cx - 60 + x}" y="${y}" width="4" height="4" fill="${colour}" opacity="0.4"/>`,
      );
    }
  return cells.join("");
}

function picture(z: number): string {
  const size = Math.max(3, Math.min(56, (46 * arcminutes(z)) / arcminutes(NEAR))).toFixed(1);
  return `<svg class="sz-pic" viewBox="0 0 280 150" role="img" aria-label="${tr("Hopen i røntgen og i bakgrunnsstrålingen", "The cluster in X-rays and in the background radiation")}">
    <defs>
      <radialGradient id="sz-x"><stop offset="0" stop-color="#e9d5ff"/><stop offset="0.5" stop-color="#a78bfa"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></radialGradient>
      <radialGradient id="sz-s"><stop offset="0" stop-color="#020617"/><stop offset="0.6" stop-color="#020617" stop-opacity="0.85"/><stop offset="1" stop-color="#0f172a" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="10" y="0" width="120" height="120" class="sz-sky"/>
    <circle data-sz-x cx="70" cy="60" r="${size}" fill="url(#sz-x)" opacity="${Math.max(0.01, xrayShare(z)).toFixed(3)}"/>
    <g>${speckle(210)}</g>
    <circle data-sz-s cx="210" cy="60" r="${size}" fill="url(#sz-s)"/>
    <text class="sz-label" x="70" y="140" text-anchor="middle">${tr("Røntgen", "X-rays")}</text>
    <text class="sz-label" x="210" y="140" text-anchor="middle">${tr("Bakgrunnsstrålingen", "Background radiation")}</text>
  </svg>`;
}

/** The live part. */
export function szOut(z: number): string {
  const x = xrayShare(z);
  return `${picture(z)}
    <table class="travel">
      <tr><td>${tr("Rødforskyvning", "Redshift")}</td><td><b>z = ${fmt2.format(z)}</b></td></tr>
      <tr><td>${tr("Lyset har reist", "The light has travelled")}</td><td>${fmt1.format(lookback(z))} ${tr("milliarder år", "billion years")}</td></tr>
      <tr><td>${tr("Bredde på himmelen", "Width on the sky")}</td><td>${fmt1.format(arcminutes(z))}′</td></tr>
      <tr><td>${tr("Røntgenlys per flate", "X-rays per patch of sky")}</td><td>${x >= 0.1 ? fmt.format(x * 100) : fmt1.format(x * 100)} %</td></tr>
      <tr><td>${tr("Dybden på skyggen", "Depth of the shadow")}</td><td>100 %</td></tr>
    </table>`;
}

/** The box, with where the clusters of the catalogue lie. */
export function szHtml(s: number, f: Found): string {
  return `<div class="kicker spaced">${tr("Skyggen i bakgrunnsstrålingen", "The shadow in the background radiation")}</div>
    <p class="muted">${tr(
      "Den varme gassen i en hop gir fotonene i bakgrunnsstrålingen et dytt opp i energi. Under 217 GHz blir strålingen svakere der hopen er, en skygge. Dra hopen lenger ut: røntgenlyset slukner, men skyggen er like dyp, for den er skåret i lys som allerede er 13,8 milliarder år gammelt.",
      "The hot gas in a cluster gives the photons of the background radiation a push up in energy. Below 217 GHz the radiation is weaker where the cluster is, a shadow. Drag the cluster further out: the X-rays fade, but the shadow is just as deep, for it is cut into light that is already 13.8 billion years old.",
    )}</p>
    <div data-sz-out>${szOut(zOf(s))}</div>
    <label class="roche-slider">${tr("Avstand", "Distance")}
      <input type="range" data-sz min="0" max="100" value="${s}"/></label>
    <p>${tr(
      `I katalogen her ligger hopene som bare Planck fant, på z = ${fmt2.format(f.planck)} i midten, mot z = ${fmt2.format(f.xray)} for røntgenhopene. ${fmt.format(f.planckFar * 100)} % av Planck-hopene er lenger ute enn z = 0,5, mot ${fmt.format(f.xrayFar * 100)} % av røntgenhopene.`,
      `In the catalogue here the clusters only Planck found lie at z = ${fmt2.format(f.planck)} in the middle, against z = ${fmt2.format(f.xray)} for the X-ray clusters. ${fmt.format(f.planckFar * 100)}% of the Planck clusters are further out than z = 0.5, against ${fmt.format(f.xrayFar * 100)}% of the X-ray clusters.`,
    )}</p>
    <p class="note">${tr(
      "Sunyaev og Zeldovich 1972; først målt sikkert på 1990-tallet. Skyggen er rundt en tusendel av en grad i temperatur. Den samlede skyggen blir også mindre med avstanden, fordi hopen ser mindre ut, men mye langsommere enn røntgenlyset. Bredden er regnet for en hop på 2 Mpc (6,5 millioner lysår); over z ≈ 1,6 ser hoper større ut igjen, fordi lyset dro da universet var mindre.",
      "Sunyaev and Zeldovich 1972; first measured for certain in the 1990s. The shadow is about a thousandth of a degree in temperature. The total shadow also shrinks with distance, because the cluster looks smaller, but far more slowly than the X-rays. The width is for a cluster 2 Mpc (6.5 million light years) across; beyond z ≈ 1.6 clusters look larger again, because the light set out when the universe was smaller.",
    )}</p>`;
}

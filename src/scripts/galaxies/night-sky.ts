/* ORBIT level 4: «Nattehimmelen når Andromeda kommer». Andromeda is already about 3.2° across,
   six full Moons, but so faint per square degree that the eye sees only the bright middle. As it
   comes closer it grows, θ = 2·atan(D / 2d) with D = 140,000 light-years, but it does not get
   brighter per patch of sky: light spreads out over the bigger picture at the same rate as it
   gains. The slider sets the distance on a log scale; the picture is a 90° wide view over a
   horizon, with the full Moon (0.52°) for scale. If it came straight at us, as van der Marel
   et al. (2012) found, it would fill the sky in about 4 billion years; newer measurements
   make even that uncertain (see «The collision»). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const SIZE_LY = 140_000;
export const NOW_MLY = 2.5;
const NEAREST_MLY = 0.05;
const MOON_DEG = 0.52;
const VIEW_DEG = 90;

/** How wide Andromeda looks from this distance, degrees. */
export const andromedaDegrees = (mly: number): number =>
  (2 * Math.atan(SIZE_LY / 2 / (mly * 1e6)) * 180) / Math.PI;

/** Distance from the slider (0–100), on a log scale from today's to the nearest. */
export const distanceOf = (v: number): number => NOW_MLY * (NEAREST_MLY / NOW_MLY) ** (v / 100);

function skySvg(mly: number): string {
  const W = 300;
  const H = 170;
  const k = W / VIEW_DEG;
  const deg = andromedaDegrees(mly);
  const rx = (deg / 2) * k;
  const cx = 170;
  const cy = 70;
  return `<svg class="ns-sky" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Andromeda på nattehimmelen", "Andromeda in the night sky")}">
    <defs><radialGradient id="ns-glow"><stop offset="0" stop-color="#fff7e6" stop-opacity="0.95"/><stop offset="0.12" stop-color="#fde6c4" stop-opacity="0.6"/><stop offset="0.5" stop-color="#c7d2fe" stop-opacity="0.22"/><stop offset="1" stop-color="#93c5fd" stop-opacity="0"/></radialGradient>
    <clipPath id="ns-clip"><rect width="${W}" height="${H}"/></clipPath></defs>
    <rect width="${W}" height="${H}" class="ns-back"/>
    <g clip-path="url(#ns-clip)"><ellipse cx="${cx}" cy="${cy}" rx="${Math.max(rx, 1.2)}" ry="${Math.max(rx * 0.32, 0.8)}" transform="rotate(-35 ${cx} ${cy})" fill="url(#ns-glow)"/></g>
    <circle cx="48" cy="40" r="${Math.max((MOON_DEG / 2) * k, 1.5)}" class="ns-moon"/>
    <text x="48" y="58" text-anchor="middle" class="rc-tick">${tr("fullmånen", "full Moon")}</text>
    <path d="M0 ${H} L0 ${H - 22} Q40 ${H - 34} 80 ${H - 24} T160 ${H - 26} T230 ${H - 20} T300 ${H - 30} L300 ${H} Z" class="ns-land"/></svg>`;
}

/** The part that changes with the slider. */
export function nightOut(mly: number): string {
  const deg = andromedaDegrees(mly);
  return `${skySvg(mly)}<table class="travel">
    <tr><td>${tr("Avstand", "Distance")}</td><td>${fmt.format(mly)} ${tr("millioner lysår", "million light-years")}</td></tr>
    <tr><td>${tr("Bredde på himmelen", "Width in the sky")}</td><td>${fmt.format(deg)}°, ${fmt.format(deg / MOON_DEG)} ${tr("fullmåner", "full Moons")}</td></tr></table>`;
}

/** The box. */
export function nightHtml(v: number): string {
  return `<div class="kicker spaced">${tr("Nattehimmelen når Andromeda kommer", "The night sky as Andromeda comes")}</div>
    <p class="muted">${tr(
      "Andromeda er allerede seks fullmåner bred på himmelen, men så svak at øyet bare ser den lyse midten. Dra den nærmere.",
      "Andromeda is already six full Moons wide in the sky, but so faint that the eye only sees the bright middle. Pull it closer.",
    )}</p>
    <label class="roche-slider"><span>${tr("Nærmere", "Closer")}</span><input type="range" min="0" max="100" step="1" value="${v}" data-night/></label>
    <div data-night-out>${nightOut(distanceOf(v))}</div>
    <p class="note">${tr(
      "Den blir større, men ikke lysere per flekk av himmelen: lyset sprer seg over det større bildet i samme takt som det øker. Kommer den rett mot oss, fyller den himmelen om rundt 4 milliarder år. Nyere målinger gjør selv det usikkert, se Kollisjonen.",
      "It grows, but does not get brighter per patch of sky: the light spreads over the bigger picture at the same rate as it gains. If it comes straight at us, it fills the sky in about 4 billion years. Newer measurements make even that uncertain, see The collision.",
    )}</p>`;
}

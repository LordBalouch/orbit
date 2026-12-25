/* ORBIT, black holes: «Michells mørke stjerne». In 1783 John Michell asked how big a star as dense
   as the Sun must be before light cannot get away, thinking of light as tiny balls that gravity
   slows down. The escape speed is √(2GM/R); at the Sun's density it grows in step with the size,
   and passes the speed of light at about 485 times the Sun's radius (Michell said 500). Squeeze
   the Sun instead, keeping its mass, and it passes at 2GM/c² = 2.95 km: by chance exactly the
   Schwarzschild radius Einstein's theory gives.

   With Newton, light shot straight up at c rises to R / (1 − c²/v²) from the middle and falls
   back. With Einstein it does not rise at all: inside the horizon every way leads in. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

const C = 299_792.458; // km/s
/** The Sun's escape speed and radius. */
const SUN_ESCAPE = 617.7; // km/s
const SUN_KM = 695_700;

export type MichellWay = "grow" | "squeeze";

/** The escape speed in km/s, for a star of r solar radii, grown at the Sun's density or squeezed
    with the Sun's mass. */
export const escapeSpeed = (way: MichellWay, r: number): number =>
  way === "grow" ? SUN_ESCAPE * r : SUN_ESCAPE / Math.sqrt(r);

/** Where it turns dark, in solar radii. */
export const darkAt = (way: MichellWay): number =>
  way === "grow" ? C / SUN_ESCAPE : (SUN_ESCAPE / C) ** 2;

/** How high light shot straight up gets, as a multiple of the radius from the middle (Newton);
    Infinity if it gets away. */
export const lightRise = (v: number): number => (v <= C ? Infinity : 1 / (1 - (C / v) ** 2));

/** Slider 0–1000 ↔ radius: 1 to 1,000 solar radii growing, 1 down to 1 km squeezing. */
export function michellROf(way: MichellWay, s: number): number {
  if (way === "grow") return 10 ** ((3 * s) / 1000);
  return 10 ** ((Math.log10(1 / SUN_KM) * s) / 1000);
}
export function michellSlider(way: MichellWay, r: number): number {
  if (way === "grow") return Math.round((1000 * Math.log10(r)) / 3);
  return Math.round((1000 * Math.log10(r)) / Math.log10(1 / SUN_KM));
}

function sizeText(r: number): string {
  const km = r * SUN_KM;
  if (r >= 1)
    return tr(`${fmt2.format(r)} ganger solas radius`, `${fmt2.format(r)} times the Sun's radius`);
  return tr(`${fmt2.format(km)} km i radius`, `${fmt2.format(km)} km in radius`);
}

const W = 320;
const H = 150;

function michellSvg(way: MichellWay, r: number): string {
  const v = escapeSpeed(way, r);
  const rise = lightRise(v);
  const dark = v > C;
  const base = H - 18;
  const star = 26;
  const top = 14;
  // The light rises from the star's top to rise × radius from the middle, scaled so that 4 radii
  // up is the top of the picture.
  const span = base - star - top;
  const peak = Number.isFinite(rise) ? base - star - Math.min(1, (rise - 1) / 3) * span : top;
  const path = `M160,${base - star} L160,${peak.toFixed(1)}`;
  const motion = dark
    ? `<animate attributeName="cy" values="${base - star};${peak.toFixed(1)};${base - star}" keySplines="0.2 0.6 0.4 1;0.6 0 0.8 0.4" calcMode="spline" dur="2.4s" repeatCount="indefinite"/>`
    : `<animate attributeName="cy" values="${base - star};${top}" dur="1.6s" repeatCount="indefinite"/>`;
  return `<svg class="bh-michell" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Lys skutt rett opp fra stjernen", "Light shot straight up from the star")}">
    <circle cx="160" cy="${base}" r="${star}" class="${dark ? "mi-star dark" : "mi-star"}"/>
    <path d="${path}" class="mi-path"/>
    <circle cx="160" cy="${base - star}" r="3.5" class="mi-light">${motion}</circle>
    <text x="172" y="${(dark ? peak + 4 : top + 8).toFixed(1)}" class="mi-key">${
      dark
        ? tr(
            `snur ${fmt2.format(rise)} radier fra midten`,
            `turns ${fmt2.format(rise)} radii from the middle`,
          )
        : tr("slipper unna", "gets away")
    }</text></svg>`;
}

/** The numbers and words under the slider. */
export function michellOut(way: MichellWay, r: number): string {
  const v = escapeSpeed(way, r);
  const at = darkAt(way);
  const head = tr(
    `Stjernen er ${sizeText(r)}${way === "grow" ? `, ${fmt2.format(r ** 3)} ganger så tung som sola` : ", like tung som sola"}. For å slippe unna må noe ha ${fmt0.format(v)} km/s, ${fmt2.format(v / C)} ganger lysfarten.`,
    `The star is ${sizeText(r)}${way === "grow" ? `, ${fmt2.format(r ** 3)} times as heavy as the Sun` : ", as heavy as the Sun"}. To get away, something needs ${fmt0.format(v)} km/s, ${fmt2.format(v / C)} times the speed of light.`,
  );
  const tail =
    v > C
      ? way === "grow"
        ? tr(
            `Det er mer enn lyset har. Michell tenkte at lyset ville stige og falle tilbake, så stjernen ble mørk. Grensen går ved ${fmt0.format(at)} solradier, Michell sa 500.`,
            `That is more than light has. Michell thought the light would rise and fall back, so the star went dark. The edge is at ${fmt0.format(at)} solar radii; Michell said 500.`,
          )
        : tr(
            `Det er mer enn lyset har. Grensen går ved ${fmt2.format(at * SUN_KM)} km: nøyaktig Schwarzschild-radien for sola, som Karl Schwarzschild fant med Einsteins teori 133 år senere. Men hos Einstein stiger ikke lyset i det hele tatt: innenfor horisonten fører alle veier inn.`,
            `That is more than light has. The edge is at ${fmt2.format(at * SUN_KM)} km: exactly the Sun's Schwarzschild radius, which Karl Schwarzschild found with Einstein's theory 133 years later. But with Einstein the light does not rise at all: inside the horizon every way leads in.`,
          )
      : tr("Lyset slipper unna.", "Light gets away.");
  return `${michellSvg(way, r)}<p>${head} ${tail}</p>`;
}

/** The box. */
export function michellHtml(way: MichellWay, r: number): string {
  const button = (w: MichellWay, label: string) =>
    `<button type="button" class="btn ghost" data-act="michell" data-way="${w}" aria-pressed="${w === way}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Michells mørke stjerne", "Michell's dark star")}</div>
    <p class="muted">${tr(
      "I 1783 tenkte presten og naturforskeren John Michell på lys som små kuler som tyngdekraften bremser. Hvor stor må en stjerne være før lyset ikke kommer seg ut? Gjør sola større som han gjorde, eller klem den sammen.",
      "In 1783 the clergyman and natural philosopher John Michell thought of light as tiny balls that gravity slows down. How big must a star be before its light cannot get out? Make the Sun bigger as he did, or squeeze it.",
    )}</p>
    <div class="row life-presets">${button("grow", tr("Større, like tett (Michell)", "Bigger, as dense (Michell)"))}${button("squeeze", tr("Mindre, like tung", "Smaller, as heavy"))}</div>
    <label class="roche-slider">${tr("Størrelsen", "The size")}
      <input type="range" data-michell min="0" max="1000" value="${michellSlider(way, r)}"/></label>
    <div data-michell-out>${michellOut(way, r)}</div>
    <p class="note">${tr(
      "Unnslippingsfarten er √(2GM/R). Med Newton bremses lyset og faller tilbake. Det er feil, men grensen blir den samme som hos Einstein, 2GM/c², av en tilfeldighet. Michell foreslo også å finne mørke stjerner ved stjerner som går i bane rundt dem, slik det ble gjort med Cygnus X-1 og Sgr A*.",
      "The escape speed is √(2GM/R). With Newton light slows and falls back. That is wrong, but the edge comes out the same as Einstein's, 2GM/c², by chance. Michell also suggested finding dark stars by stars in orbit round them, as was done with Cygnus X-1 and Sgr A*.",
    )}</p>`;
}

/* ORBIT level 6: «Reis bakover i rødforskyvning». A slider for the redshift z, and what it
   means: when the light left and how old the universe was, the three distances (how far the
   light has travelled, where the source was when it sent it, and where it is now), how much
   smaller the universe was, how warm the background radiation was then, and what colour the
   light has become. Two rings in the scene show the source now and then. */

import { LOCALE, tr } from "../shared/language.ts";
import { AGE, CMB_REDSHIFT, HUBBLE, LIGHT_SPEED_KMS, comoving, lookback } from "./cosmology.ts";
import { gyrText, lightNote, mpcText } from "./words.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
/** Kelvin, today (Fixsen 2009). */
const CMB_NOW = 2.7255;
const TOP = Math.log10(1 + CMB_REDSHIFT);

/** The slider runs from 0 to 1000 in log(1 + z), from today to the background radiation. */
export const redshiftOf = (s: number): number => 10 ** ((s / 1000) * TOP) - 1;
export const sliderOfRedshift = (z: number): number => Math.round((1000 * Math.log10(1 + z)) / TOP);

/** How warm the background radiation was, in kelvin. */
export const cmbThen = (z: number): number => CMB_NOW * (1 + z);

/** How fast the source moves away from us now, in units of the speed of light. */
export const recessionNow = (z: number): number => (HUBBLE * comoving(z)) / LIGHT_SPEED_KMS;

/** Green light (500 nm) stretched by 1 + z, and the kind of light it has become. */
export function stretched(z: number): { nm: number; band: string } {
  const nm = 500 * (1 + z);
  const band =
    nm < 750
      ? tr("synlig", "visible")
      : nm < 28000
        ? tr("infrarødt, som James Webb ser", "infrared, as James Webb sees")
        : nm < 300000
          ? tr("fjernt infrarødt", "far infrared")
          : tr("mikrobølger", "microwaves");
  return { nm, band };
}

const lengthText = (nm: number) =>
  nm < 1000
    ? `${fmt.format(nm)} nm`
    : nm < 1e6
      ? `${fmt1.format(nm / 1000)} µm`
      : `${fmt2.format(nm / 1e6)} mm`;

const zText = (z: number) => (z < 10 ? fmt2 : z < 100 ? fmt1 : fmt).format(z);

/** Three great circles of radius 1 (Mpc), as line segments for the scene, to be scaled. */
export function sphereLines(segments = 128): Float32Array {
  const out = new Float32Array(3 * segments * 6);
  let k = 0;
  for (let axis = 0; axis < 3; axis++) {
    for (let s = 0; s < segments; s++) {
      for (const t of [s, s + 1]) {
        const a = (2 * Math.PI * t) / segments;
        const p = [Math.cos(a), Math.sin(a), 0];
        // Put the circle in the plane at right angles to this axis.
        out[k + axis] = 0;
        out[k + ((axis + 1) % 3)] = p[0];
        out[k + ((axis + 2) % 3)] = p[1];
        k += 3;
      }
    }
  }
  return out;
}

/** What the universe was like when the light left. The history list is close in log time
    from today, which is too coarse near the beginning, so the first 200 million years have
    their own words. */
function era(t: number): string {
  const age = AGE - t;
  if (age < 0.0005)
    return tr(
      "Universet er en glødende gass som akkurat blir gjennomsiktig. Lyset som slipper løs nå, er bakgrunnsstrålingen.",
      "The universe is a glowing gas just turning transparent. The light set free now is the background radiation.",
    );
  if (age < 0.18)
    return tr(
      `Universet var ${gyrText(age)} gammelt, i den mørke tidsalderen: ingen stjerner ennå, bare gass av hydrogen og helium som kjølnet og klumpet seg.`,
      `The universe was ${gyrText(age)} old, in the dark ages: no stars yet, only hydrogen and helium gas cooling and clumping.`,
    );
  return lightNote(t);
}

/** What the redshift means. */
export function redshiftOut(z: number): string {
  if (z < 1e-4)
    return `<p class="muted">${tr("Rødforskyvning null er her og nå. Dra mot høyre for å se lenger ut og lenger tilbake.", "Redshift zero is here and now. Drag to the right to look further out and further back.")}</p>`;
  const t = lookback(z);
  const now = comoving(z);
  const then = now / (1 + z);
  const kelvin = cmbThen(z);
  const v = recessionNow(z);
  const light = stretched(z);
  const mild =
    kelvin >= 273 && kelvin <= 373
      ? `<p class="muted">${tr("Da var hele rommet mellom frysepunktet og kokepunktet for vann, varmet av bakgrunnsstrålingen alene.", "Back then all of space was between the freezing and boiling points of water, warmed by the background radiation alone.")}</p>`
      : "";
  return `<table class="travel">
      <tr><td>${tr("Rødforskyvning", "Redshift")}</td><td><b>z = ${zText(z)}</b></td></tr>
      <tr><td>${tr("Lyset har reist", "The light has travelled")}</td><td>${gyrText(t)}</td></tr>
      <tr><td>${tr("Universet var", "The universe was")}</td><td>${gyrText(Math.max(0, AGE - t))} ${tr("gammelt", "old")}</td></tr>
      <tr><td>${tr("Kilden var da", "The source was then")}</td><td>${mpcText(then)} ${tr("unna", "away")}</td></tr>
      <tr><td>${tr("Kilden er nå", "The source is now")}</td><td><b>${mpcText(now)}</b> ${tr("unna", "away")}</td></tr>
      <tr><td>${tr("Universet var", "The universe was")}</td><td>${fmt1.format(1 + z)} ${tr("ganger mindre", "times smaller")}</td></tr>
      <tr><td>${tr("Bakgrunnsstrålingen", "Background radiation")}</td><td>${fmt.format(kelvin)} K (${fmt.format(kelvin - 273.15)} °C)</td></tr>
      <tr><td>${tr("Grønt lys er nå", "Green light is now")}</td><td>${lengthText(light.nm)}, ${light.band}</td></tr>
      ${v >= 0.01 ? `<tr><td>${tr("Fjerner seg nå med", "Moving away now at")}</td><td>${fmt2.format(v)} ${tr("ganger lysfarten", "times light speed")}</td></tr>` : ""}
    </table>
    <p class="muted">${era(t)}</p>${mild}`;
}

/** The box in the overview. Presets: the landmarks by name and redshift. */
export function redshiftHtml(z: number, presets: readonly (readonly [string, number])[]): string {
  return `<div class="kicker spaced">${tr("Reis bakover i rødforskyvning", "Travel back in redshift")}</div>
    <p class="muted">${tr(
      "Rødforskyvningen z sier hvor mye universet har vokst mens lyset var på vei: lyset er strukket 1 + z ganger. Dra, og se hva den betyr. Den gule ringen er der kilden er nå, den blå der den var da lyset dro.",
      "The redshift z says how much the universe has grown while the light was on its way: the light is stretched 1 + z times. Drag, and see what it means. The yellow ring is where the source is now, the blue one where it was when the light set out.",
    )}</p>
    <label class="roche-slider">z
      <input type="range" data-redshift min="0" max="1000" value="${sliderOfRedshift(z)}"/></label>
    <div class="row life-presets">${presets.map(([name, x]) => `<button type="button" class="btn ghost" data-act="redshift" data-z="${x}">${name}</button>`).join("")}</div>
    <div data-redshift-out>${redshiftOut(z)}</div>
    <p class="note">${tr(
      "Lyset reiser 13 milliarder år, men kilden er nå 30 milliarder lysår unna, og var bare 2–3 milliarder lysår unna da den sendte det. Begge deler er sant fordi rommet strekker seg underveis. Over rødforskyvning 1,5 fjerner kildene seg raskere enn lyset nå. Det bryter ingen regel, for det er rommet som vokser.",
      "The light travels 13 billion years, but the source is now 30 billion light years away, and was only 2–3 billion light years away when it sent it. Both are true because space stretches on the way. Beyond redshift 1.5 the sources now move away faster than light. That breaks no rule, since it is space that grows.",
    )}</p>`;
}

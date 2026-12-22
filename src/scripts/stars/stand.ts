/* ORBIT, level 3: standing on an exoplanet. From what is measured about a planet and its star:
   how big and how bright their sun looks compared with ours from the Earth, what its colour is,
   how long a year lasts, how heavy you would be, and how warm it is. Each is left out when the
   numbers it needs are not known. */

import { LOCALE, tr } from "../shared/language.ts";
import { starColor } from "./words.ts";

const SUN_T = 5772;
const SUN_DEG = 0.533;
const AU_IN_SUN_RADII = 215.03;
const sig = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

interface Planet {
  /** AU, Earth radii, Earth masses, days, kelvin. */
  a: number | null;
  radius: number | null;
  mass: number | null;
  period: number | null;
  temperature: number | null;
}
interface Star {
  /** The Sun's radius, kelvin. */
  radius: number | null;
  temperature: number | null;
}

/** How wide the star looks from the planet, in degrees. */
export const starDegrees = (rSuns: number, a: number): number =>
  (2 * Math.atan(rSuns / (a * AU_IN_SUN_RADII)) * 180) / Math.PI;

/** How much light falls on the planet, with the Earth's as 1. */
export const lightOn = (rSuns: number, kelvin: number, a: number): number =>
  (rSuns * rSuns * (kelvin / SUN_T) ** 4) / (a * a);

/** Gravity at the surface, with the Earth's as 1. */
export const gravity = (mEarths: number, rEarths: number): number => mEarths / (rEarths * rEarths);

/** The colour of a star of this temperature, by way of Gaia's BP−RP. */
function colourOf(t: number): string {
  const q = 5040 / t - 0.4929;
  const c = (0.5092 - Math.sqrt(Math.max(0, 0.5092 ** 2 - 4 * 0.0353 * q))) / (2 * 0.0353);
  return `rgb(${starColor(c)
    .map((v) => Math.round(v ** (1 / 2.2) * 255))
    .join(",")})`;
}

/** "10 times as wide as" or "40 % of"; `what` is the comparison in each language. */
const compared = (
  x: number,
  [no, en]: readonly [string, string],
  [noOf, enOf]: readonly [string, string],
) =>
  x >= 1
    ? tr(`${sig.format(x)} ganger så ${no}`, `${sig.format(x)} times as ${en}`)
    : tr(`${sig.format(x * 100)} % av ${noOf}`, `${sig.format(x * 100)} % of ${enOf}`);

/** The sun over the horizon: theirs at its size, ours dashed for comparison. */
function horizonSvg(deg: number, colour: string): string {
  // The Sun from the Earth is 9 px across; theirs is capped so it fits.
  const r = Math.min(70, Math.max(0.8, (deg / SUN_DEG) * 4.5));
  return `<svg class="stand" viewBox="0 0 240 110" role="img" aria-label="${tr("Himmelen der", "The sky there")}">
    <rect x="0" y="0" width="240" height="110" class="stand-sky"/>
    <circle cx="120" cy="80" r="${r.toFixed(1)}" style="fill:${colour}" class="stand-sun"/>
    <circle cx="${r > 40 ? 30 : 200}" cy="40" r="4.5" class="stand-ours"/>
    <text x="${r > 40 ? 30 : 200}" y="58" text-anchor="middle" class="stand-label">${tr("vår sol", "our Sun")}</text>
    <rect x="0" y="92" width="240" height="18" class="stand-ground"/>
  </svg>`;
}

/** The card for one planet. */
export function standOut(p: Planet, s: Star): string {
  const rows: string[] = [];
  let svg = "";
  if (p.a && s.radius) {
    const deg = starDegrees(s.radius, p.a);
    const kelvin = s.temperature ?? SUN_T;
    svg = horizonSvg(deg, colourOf(kelvin));
    rows.push(
      tr(
        `Sola deres er <b>${sig.format(deg)}°</b> bred på himmelen, ${compared(deg / SUN_DEG, ["bred som vår", "wide as ours"], ["bredden til vår", "the width of ours"])} sett fra jorda.`,
        `Their sun is <b>${sig.format(deg)}°</b> across in the sky, ${compared(deg / SUN_DEG, ["bred som vår", "wide as ours"], ["bredden til vår", "the width of ours"])} seen from the Earth.`,
      ),
    );
    if (s.temperature)
      rows.push(
        tr(
          `Den gir ${compared(lightOn(s.radius, kelvin, p.a), ["mye lys og varme", "much light and heat"], ["lyset og varmen", "the light and heat"])} som sola gir jorda.`,
          `It gives ${compared(lightOn(s.radius, kelvin, p.a), ["mye lys og varme", "much light and heat"], ["lyset og varmen", "the light and heat"])} ${lightOn(s.radius, kelvin, p.a) >= 1 ? "as " : ""}the Sun gives the Earth.`,
        ),
      );
  }
  if (p.period !== null)
    rows.push(
      p.period < 2
        ? tr(
            `Et år varer <b>${sig.format(p.period * 24)} timer</b>.`,
            `A year lasts <b>${sig.format(p.period * 24)} hours</b>.`,
          )
        : p.period < 730
          ? tr(
              `Et år varer <b>${whole.format(p.period)} døgn</b>.`,
              `A year lasts <b>${whole.format(p.period)} days</b>.`,
            )
          : tr(
              `Et år varer <b>${sig.format(p.period / 365.25)} jordår</b>.`,
              `A year lasts <b>${sig.format(p.period / 365.25)} Earth years</b>.`,
            ),
    );
  if (p.mass !== null && p.radius !== null) {
    const g = gravity(p.mass, p.radius);
    rows.push(
      p.radius > 2.5
        ? tr(
            `Den er nok en gass- eller iskjempe uten fast bakke, men i høyde med skytoppene ville du på 40 kg veid som <b>${whole.format(40 * g)} kg</b>.`,
            `It is probably a gas or ice giant with no solid ground, but at the cloud tops 40 kg of you would weigh like <b>${whole.format(40 * g)} kg</b>.`,
          )
        : tr(
            `Veier du 40 kg på jorda, veier du <b>${whole.format(40 * g)} kg</b> der.`,
            `If you weigh 40 kg on the Earth, you weigh <b>${whole.format(40 * g)} kg</b> there.`,
          ),
    );
  }
  if (p.temperature !== null)
    rows.push(
      tr(
        `Uten luft ville bakken vært omtrent <b>${whole.format(p.temperature - 273)} °C</b> (jorda: −18 °C; lufta gjør det varmere).`,
        `Without air the ground would be about <b>${whole.format(p.temperature - 273)} °C</b> (the Earth: −18 °C; air makes it warmer).`,
      ),
    );
  if (!rows.length)
    return `<p class="muted">${tr("For lite er målt om denne planeten.", "Too little is measured about this planet.")}</p>`;
  return `${svg}<ul class="stand-list">${rows.map((r) => `<li>${r}</li>`).join("")}</ul>`;
}

/** The section: a button per planet, and the card for the chosen one. */
export function standHtml(
  planets: readonly { i: number; label: string }[],
  chosen: number,
  card: string,
): string {
  return `<div class="kicker spaced">${tr("Stå på en planet", "Stand on a planet")}</div>
    <div class="row life-presets">${planets.map((p) => `<button type="button" class="btn${p.i === chosen ? " primary" : " ghost"}" data-act="stand" data-i="${p.i}">${p.label}</button>`).join("")}</div>
    <div data-stand-out>${card}</div>`;
}

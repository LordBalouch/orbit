/* ORBIT, level 2: make your own planet. Pick how far from the Sun and how heavy, and read
   off what it would be like: the year, the warmth, the size and pull, and whether a real
   planet nearby would throw it out. The rules are rough, as the text says. */

import { LOCALE, tr } from "../shared/language.ts";

/** Masses of the eight planets in Earth masses, by name. */
const MASSES: Record<string, number> = {
  Mercury: 0.0553,
  Venus: 0.815,
  Earth: 1,
  Mars: 0.107,
  Jupiter: 317.8,
  Saturn: 95.16,
  Uranus: 14.54,
  Neptune: 17.15,
};
/** The Sun's mass in Earth masses. */
const SUN = 332946;

/** Slider 0–100 to distance, 0.2 to 40 AU, evenly in the logarithm. */
export const sliderAU = (v: number): number => 0.2 * 200 ** (v / 100);
/** Slider 0–100 to mass, 0.05 to 300 Earth masses. */
export const sliderMass = (v: number): number => 0.05 * 6000 ** (v / 100);

/** Radius in Earth radii, from how measured planets grow with mass: rock up to two Earth
    masses, then more and more gas, and no bigger than Jupiter above about 130. */
export function radiusOf(m: number): number {
  if (m < 2) return m ** 0.28;
  return Math.min(11.2, 2 ** 0.28 * (m / 2) ** 0.59);
}

/** Temperature (K) of a planet with an Earth-like albedo at a AU, before any greenhouse. */
export const tempOf = (a: number): number => 255 / Math.sqrt(a);

/** The real planet that would make this one's orbit unstable, if any: two planets closer
    than about 3.5 of their shared Hill radii cannot stay as they are. */
export function crowdedBy(a: number, m: number, planets: readonly { name: string; a: number }[]) {
  let worst: { name: string; a: number } | null = null;
  let worstRatio = 1;
  for (const p of planets) {
    const mp = MASSES[p.name] ?? 0;
    const hill = (((m + mp) / (3 * SUN)) ** (1 / 3) * (a + p.a)) / 2;
    const ratio = Math.abs(a - p.a) / (2 * Math.sqrt(3) * hill);
    if (ratio < worstRatio) {
      worstRatio = ratio;
      worst = p;
    }
  }
  return worst;
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const sig = (x: number) => (x < 1 ? nf2 : x < 10 ? nf1 : nf0).format(x);

function kind(m: number): string {
  if (m < 0.5) return tr("en liten steinplanet, som Mars", "a small rocky planet, like Mars");
  if (m < 2) return tr("en steinplanet, som jorda", "a rocky planet, like the Earth");
  if (m < 10)
    return tr("en superjord, stein med tykk lufthimmel", "a super-Earth, rock with a thick sky");
  if (m < 50) return tr("en isgigant, som Neptun", "an ice giant, like Neptune");
  return tr("en gassgigant, som Jupiter", "a gas giant, like Jupiter");
}

function warmth(t: number, a: number): string {
  const c = Math.round(t - 273);
  const water =
    a >= 0.95 && a <= 1.67
      ? tr(
          "Den ligger i sonen der vann kan være flytende, med litt drivhuseffekt.",
          "It lies in the zone where water can be liquid, given some greenhouse warming.",
        )
      : a < 0.95
        ? tr(
            "Det er for varmt for hav: vannet koker bort.",
            "Too hot for seas: the water boils away.",
          )
        : tr(
            "Det er for kaldt for hav: vannet fryser til is.",
            "Too cold for seas: the water freezes.",
          );
  return tr(
    `Uten drivhuseffekt blir den ${nf0.format(c)} °C. ${water}`,
    `Without a greenhouse it would be ${nf0.format(c)} °C. ${water}`,
  );
}

/** The words for a planet at a AU of m Earth masses. `crowd` is the planet nearby, if any. */
export function myPlanetOut(a: number, m: number, crowd: string | null): string {
  const r = radiusOf(m);
  const g = m / (r * r);
  const year = a ** 1.5;
  const yearText =
    year < 1
      ? tr(`${nf0.format(year * 365.25)} dager`, `${nf0.format(year * 365.25)} days`)
      : tr(`${sig(year)} år`, `${sig(year)} years`);
  return `<p><b>${sig(a)} AU · ${sig(m)} ${sig(m) === "1" ? tr("jordmasse", "Earth mass") : tr("jordmasser", "Earth masses")}</b>: ${kind(m)}.</p>
    <p>${tr(
      `Et år tar ${yearText}. Den er ${sig(r) === "1" ? "like bred som jorda" : `${sig(r)} ganger så bred som jorda`}, og tyngden ${g >= 0.995 && g < 1.005 ? "er som her" : `er ${sig(g)} ganger jordas`}${m >= 10 ? ", oppe i skyene" : ""}.`,
      `A year takes ${yearText}. It is ${sig(r) === "1" ? "as wide as the Earth" : `${sig(r)} times as wide as the Earth`}, and gravity ${g >= 0.995 && g < 1.005 ? "is as here" : `is ${sig(g)} times the Earth's`}${m >= 10 ? ", up in the clouds" : ""}.`,
    )}</p>
    <p>${warmth(tempOf(a), a)}</p>
    ${
      crowd
        ? `<p class="note warn">${tr(
            `Den kommer for nær ${crowd}. Banene ville forstyrre hverandre til en av dem ble kastet ut eller krasjet.`,
            `It comes too close to ${crowd}. The orbits would stir each other up until one was thrown out or crashed.`,
          )}</p>`
        : ""
    }`;
}

/** The section «Lag din egen planet»: two sliders, the words, a button to take it away. */
export function myPlanetHtml(va: number, vm: number, on: boolean, out: string): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Lag din egen planet", "Make your own planet")}</div>
    <p>${tr(
      "Velg hvor langt fra sola og hvor tung. Planeten tegnes i rommet og går rundt med sin egen fart. Reglene er grove, men de samme som forskerne bruker for planeter rundt andre stjerner.",
      "Choose how far from the Sun and how heavy. The planet is drawn in space and goes round at its own pace. The rules are rough, but the same ones scientists use for planets round other stars.",
    )}</p>
    <label class="roche-slider">${tr("Avstand fra sola", "Distance from the Sun")}
      <input type="range" data-my="a" min="0" max="100" step="0.5" value="${va}"/></label>
    <label class="roche-slider">${tr("Masse", "Mass")}
      <input type="range" data-my="m" min="0" max="100" step="0.5" value="${vm}"/></label>
    <div data-my-out>${out}</div>
    ${on ? `<button type="button" class="btn" data-act="myoff">${tr("Ta den bort", "Take it away")}</button>` : ""}`;
}

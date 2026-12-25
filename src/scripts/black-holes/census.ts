/* ORBIT, black holes: «Hvor mange finnes det?». How many black holes there are, against how many
   we know. The known ones come from the data on the page (meta.json). The Milky Way probably has
   about 100 million holes left by stars; the whole observable universe about 40 billion billion
   (4·10¹⁹, Sicilia et al. 2022).

   How far to the nearest: near the Sun there are about 0.1 stars per cubic parsec, and the Milky
   Way has about 100 billion stars, so N holes in it means n = 0.1 N / 10¹¹ per cubic parsec here.
   The nearest of points thrown at random lies on average Γ(4/3) (4πn/3)^(−1/3) away. */

import { LOCALE, tr } from "../shared/language.ts";
import type { HoleMeta } from "./data.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

const STARS_HERE = 0.1; // per cubic parsec near the Sun
const STARS_ALL = 1e11;
const LY_PER_PC = 3.2616;
const GAMMA_4_3 = 0.89298;

/** How far, light years, to the nearest hole if the Milky Way has n of them. */
export function nearestLy(n: number): number {
  const density = (STARS_HERE * n) / STARS_ALL;
  return GAMMA_4_3 * ((4 * Math.PI * density) / 3) ** (-1 / 3) * LY_PER_PC;
}

/** Slider 0–1000 ↔ 10 million to 1 billion holes. */
export const censusOf = (s: number): number => 10 ** (7 + (2 * s) / 1000);
const censusSlider = (n: number) => Math.round(((Math.log10(n) - 7) / 2) * 1000);

function millions(n: number): string {
  return n >= 1e9
    ? tr(
        `${fmtS.format(n / 1e9)} milliard${n >= 2e9 ? "er" : ""}`,
        `${fmtS.format(n / 1e9)} billion`,
      )
    : tr(`${fmtS.format(n / 1e6)} millioner`, `${fmtS.format(n / 1e6)} million`);
}

/** The live part. */
export function censusOut(n: number): string {
  return `<p>${tr(
    `Med ${millions(n)} svarte hull i Melkeveien ligger det nærmeste trolig rundt <b>${fmt0.format(nearestLy(n))} lysår</b> unna. Det nærmeste vi kjenner, Gaia BH1, er 1 560 lysår unna. Et hull som er alene og ikke spiser, er nesten umulig å se.`,
    `With ${millions(n)} black holes in the Milky Way, the nearest is probably about <b>${fmt0.format(nearestLy(n))} light years</b> away. The nearest we know, Gaia BH1, is 1,560 light years away. A hole that is alone and not feeding is almost impossible to see.`,
  )}</p>`;
}

/** The box. */
export function censusHtml(meta: HoleMeta, n: number): string {
  const heard = 2 * meta.perKind.BBH + meta.perKind.NSBH;
  const rows: [string, string][] = [
    [
      tr("I Melkeveien, anslått", "In the Milky Way, estimated"),
      tr("rundt 100 millioner", "about 100 million"),
    ],
    [
      tr("I Melkeveien, kjent", "In the Milky Way, known"),
      tr(`${meta.nearby} (vist på nivå 3)`, `${meta.nearby} (shown on level 3)`),
    ],
    [
      tr("Supermassive med målt masse", "Supermassive with measured mass"),
      fmt0.format(meta.galaxies),
    ],
    [
      tr("Hørt i kollisjoner", "Heard in mergers"),
      tr(
        `${fmt0.format(heard)} før, ${fmt0.format(meta.perKind.BBH)} nye etter`,
        `${fmt0.format(heard)} before, ${fmt0.format(meta.perKind.BBH)} new ones after`,
      ),
    ],
    [
      tr("I hele det synlige universet", "In the whole observable universe"),
      tr("rundt 40 trillioner (4·10¹⁹)", "about 40 quintillion (4·10¹⁹)"),
    ],
  ];
  return `<div class="kicker spaced">${tr("Hvor mange finnes det?", "How many are there?")}</div>
    <table class="travel">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table>
    <label class="roche-slider">${tr("Hull i Melkeveien", "Holes in the Milky Way")}
      <input type="range" data-census min="0" max="1000" value="${censusSlider(n)}"/></label>
    <div data-census-out>${censusOut(n)}</div>
    <p class="note">${tr(
      "Anslaget på 100 millioner kommer fra hvor mange tunge stjerner som er født og døde i Melkeveien. Universet: Sicilia mfl. (2022). Avstanden regner med 0,1 stjerner per kubikkparsek rundt sola og 100 milliarder stjerner i Melkeveien, og at hullene ligger tilfeldig spredt.",
      "The estimate of 100 million comes from how many heavy stars have been born and died in the Milky Way. The universe: Sicilia et al. (2022). The distance assumes 0.1 stars per cubic parsec round the Sun and 100 billion stars in the Milky Way, and that the holes are spread at random.",
    )}</p>`;
}

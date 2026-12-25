/* ORBIT, black holes: «Arealregelen». Hawking (1971): the total area of black hole horizons can
   never shrink. When two holes merge, the new horizon must be bigger than the two old ones put
   together, even though some of the mass went off as waves.

   The area of a horizon is A = 8π (GM/c²)² (1 + √(1 − χ²)), 16π (GM/c²)² without spin. Before the
   merger the spins are set to zero, which gives the most area the two could have had, so this is
   the strictest test; the new hole's spin comes from the fit in own-merger.ts (Rezzolla and
   others 2008) and its mass is the measured one. */

import { LOCALE, tr } from "../shared/language.ts";
import type { MergerColumns } from "./data.ts";
import { remnant } from "./own-merger.ts";
import { G_KM } from "./physics.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** Norway, km² (SSB), for a feel of the sizes. */
const NORWAY = 385_207;

/** The area of the horizon of a hole of m solar masses with spin chi, km². */
export const areaOf = (m: number, chi = 0): number =>
  8 * Math.PI * (G_KM * m) ** 2 * (1 + Math.sqrt(1 - chi * chi));

/** Areas before (both holes) and after, km², for merger k; null if not two holes. */
export function areasOf(
  e: MergerColumns,
  k: number,
): { one: number; two: number; after: number; chi: number } | null {
  if (e.kind[k] !== "BBH") return null;
  const fit = remnant(e.mass1[k], e.mass2[k]);
  const mf = e.finalMass[k] ?? fit.mf;
  return {
    one: areaOf(e.mass1[k]),
    two: areaOf(e.mass2[k]),
    after: areaOf(mf, fit.chi),
    chi: fit.chi,
  };
}

/** How much the area grew, as a factor, over every merger of two holes. */
export function growthOver(e: MergerColumns): { n: number; least: number; most: number } {
  let n = 0;
  let least = Infinity;
  let most = 0;
  e.name.forEach((_, k) => {
    const a = areasOf(e, k);
    if (!a) return;
    const g = a.after / (a.one + a.two);
    n += 1;
    least = Math.min(least, g);
    most = Math.max(most, g);
  });
  return { n, least, most };
}

const kmText = (a: number) => `${fmt0.format(Math.round(a / 1000) * 1000)} km²`;
const norway = (a: number) =>
  a >= NORWAY
    ? tr(`${fmt1.format(a / NORWAY)} ganger Norge`, `${fmt1.format(a / NORWAY)} times Norway`)
    : tr(
        `${fmt0.format((100 * a) / NORWAY)} % av Norge`,
        `${fmt0.format((100 * a) / NORWAY)}% of Norway`,
      );

/** Two discs, then one, each with the area of its horizon. */
function areaSvg(one: number, two: number, after: number): string {
  const scale = 46 / Math.sqrt(after / Math.PI);
  const r = (a: number) => Math.sqrt(a / Math.PI) * scale;
  const r1 = r(one);
  const r2 = r(two);
  const rf = r(after);
  const y = 58;
  const x1 = 10 + r1;
  const x2 = x1 + r1 + 20 + r2;
  const plus = x1 + r1 + 10;
  const xf = 320 - 10 - rf;
  const arrow = (x2 + r2 + xf - rf) / 2;
  return `<svg class="bh-area" viewBox="0 0 320 120" role="img" aria-label="${tr("Horisontene før og etter", "The horizons before and after")}">
    <circle cx="${x1.toFixed(1)}" cy="${y}" r="${r1.toFixed(1)}" class="ar-before"/>
    <circle cx="${x2.toFixed(1)}" cy="${y}" r="${r2.toFixed(1)}" class="ar-before"/>
    <text x="${plus.toFixed(1)}" y="${y + 4}" class="ar-sign">+</text>
    <text x="${arrow.toFixed(1)}" y="${y + 4}" class="ar-sign">→</text>
    <circle cx="${xf.toFixed(1)}" cy="${y}" r="${rf.toFixed(1)}" class="ar-after"/>
    <text x="${((x1 + x2) / 2).toFixed(1)}" y="114" class="ar-key">${tr("før", "before")}: ${kmText(one + two)}</text>
    <text x="${xf.toFixed(1)}" y="114" class="ar-key">${tr("etter", "after")}: ${kmText(after)}</text></svg>`;
}

/** The box for merger k, or nothing if it is not two black holes. */
export function areaHtml(e: MergerColumns, k: number): string {
  const a = areasOf(e, k);
  if (!a) return "";
  const before = a.one + a.two;
  const mass = e.mass1[k] + e.mass2[k];
  const mf = e.finalMass[k] ?? remnant(e.mass1[k], e.mass2[k]).mf;
  const lost = mass > mf ? (100 * (mass - mf)) / mass : 0;
  const all = growthOver(e);
  return `<div class="kicker spaced">${tr("Arealregelen", "The area law")}</div>
    <p class="muted">${tr(
      "Stephen Hawking viste i 1971 at det samlede arealet av horisontene aldri kan krympe. Når to hull smelter sammen, må den nye horisonten bli større enn de to gamle til sammen, selv om noe av massen forsvinner som bølger.",
      "Stephen Hawking showed in 1971 that the total area of the horizons can never shrink. When two holes merge, the new horizon must be bigger than the two old ones together, even though some of the mass leaves as waves.",
    )}</p>
    ${areaSvg(a.one, a.two, a.after)}
    <p>${tr(
      `Horisontene før er ${kmText(a.one)} og ${kmText(a.two)}, til sammen ${norway(before)}. Etter er den ${kmText(a.after)}, ${fmt0.format(100 * (a.after / before - 1))} % større, selv om ${fmt1.format(lost)} % av massen ble til bølger.`,
      `The horizons before are ${kmText(a.one)} and ${kmText(a.two)}, together ${norway(before)}. After it is ${kmText(a.after)}, ${fmt0.format(100 * (a.after / before - 1))}% bigger, even though ${fmt1.format(lost)}% of the mass became waves.`,
    )}</p>
    <p class="muted">${tr(
      `Regelen holder for alle ${fmt0.format(all.n)} kollisjonene mellom to hull: arealet vokser med ${fmt0.format(100 * (all.least - 1))} til ${fmt0.format(100 * (all.most - 1))} %. Den setter også et tak: to like hull uten spinn kan sende ut høyst 29 % av massen som bølger. Ekte kollisjoner sender ut rundt 5 %.`,
      `The law holds for all ${fmt0.format(all.n)} mergers of two holes: the area grows by ${fmt0.format(100 * (all.least - 1))} to ${fmt0.format(100 * (all.most - 1))}%. It also sets a limit: two equal holes without spin can send out at most 29% of their mass as waves. Real mergers send out about 5%.`,
    )}</p>
    <p class="note">${tr(
      "Spinnene før er satt til null, som gir mest areal før, så dette er den strengeste prøven. Spinnet etter er fra en tilpasning til simuleringer (Rezzolla mfl. 2008), massen etter er den målte. Isi mfl. (2021) testet regelen direkte på GW150914, og GW250114 (2025) bekreftet den med mye større sikkerhet.",
      "The spins before are set to zero, which gives the most area before, so this is the strictest test. The spin after comes from a fit to simulations (Rezzolla et al. 2008), the mass after is the measured one. Isi et al. (2021) tested the law directly on GW150914, and GW250114 (2025) confirmed it with far greater certainty.",
    )}</p>`;
}

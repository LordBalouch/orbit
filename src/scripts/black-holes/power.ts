/* ORBIT, black holes: «Kraftverket». How much of its mass a kilogram gives off as energy, burnt,
   split, fused, dropped into a black hole or met by antimatter. Into a hole it is the share lost
   on the way in to the innermost stable orbit (kerr.ts): 6 % without spin, 32 % at the most a hole
   can spin. And the Eddington limit: shine brighter, and the light pushes the gas away, so a hole
   of M solar masses shines at most 1.26·10³¹ W per solar mass. Sagittarius A* (Genzel et al. 2010:
   about 10²⁹ W) uses a few billionths of it. */

import { LOCALE, tr } from "../shared/language.ts";
import { kerrEfficiency } from "./kerr.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const fmtA = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });

const C2 = 8.98755e16; // J per kg
/** Norway's use of electricity in a year, J (about 140 TWh). */
const NORWAY_YEAR = 140e12 * 3600;
/** Eddington luminosity per solar mass, W. */
const EDDINGTON = 1.26e31;
const SUN_W = 3.828e26;
const SGR_MASS = 4.3e6;
const SGR_W = 1e29;
const MOST_SPIN = 0.998;

/** Energy per kilogram, J, for each way of getting it. */
const WAYS = (): [string, number][] => [
  [tr("TNT som smeller", "TNT going off"), 4.2e6],
  [tr("Bensin som brenner", "Petrol burning"), 4.6e7],
  [tr("Uran som spaltes", "Uranium splitting"), 8.2e13],
  [tr("Hydrogen til helium, som i sola", "Hydrogen to helium, as in the Sun"), 0.007 * C2],
];

/** For spin a: the share of the mass given off, and how many days of Norway's electricity one
    kilogram gives. */
export function powerOf(spin: number): { share: number; days: number } {
  const share = kerrEfficiency(spin);
  return { share, days: ((share * C2) / NORWAY_YEAR) * 365.25 };
}

/** Sagittarius A* against its Eddington limit: how many suns it could shine like, and the share
    it uses. */
export function sgrLimit(): { suns: number; share: number } {
  const most = EDDINGTON * SGR_MASS;
  return { suns: most / SUN_W, share: SGR_W / most };
}

/** Spin slider 0–1000 ↔ 0–0.998. */
export const powerSpinOf = (s: number): number => (MOST_SPIN * s) / 1000;

const LOW = 1e5;
const HIGH = 1e17;
const W = 320;
const LABEL = 150;
const xOf = (j: number) => LABEL + ((W - LABEL - 6) * Math.log10(j / LOW)) / Math.log10(HIGH / LOW);

function powerSvg(spin: number): string {
  const hole = kerrEfficiency(spin) * C2;
  const rows: [string, number, string][] = [
    ...WAYS().map(([name, j]): [string, number, string] => [name, j, "pw-bar"]),
    [tr("Inn i et svart hull", "Into a black hole"), hole, "pw-bar hole"],
    [tr("Materie møter antimaterie", "Matter meets antimatter"), C2, "pw-bar"],
  ];
  const h = 18;
  return `<svg class="bh-power" viewBox="0 0 ${W} ${rows.length * h + 18}" role="img" aria-label="${tr("Energi per kilo", "Energy per kilogram")}">
    ${rows
      .map(
        ([name, j, cls], n) =>
          `<text x="${LABEL - 6}" y="${n * h + 12}" class="pw-name">${name}</text><rect x="${LABEL}" y="${n * h + 3}" width="${(xOf(j) - LABEL).toFixed(1)}" height="${h - 6}" class="${cls}"/>`,
      )
      .join("")}
    ${[1e6, 1e9, 1e12, 1e15]
      .map(
        (t) =>
          `<text x="${xOf(t).toFixed(1)}" y="${rows.length * h + 14}" class="pw-tick">10<tspan dy="-4" font-size="7">${Math.log10(t)}</tspan></text>`,
      )
      .join("")}
    <text x="${W - 6}" y="${rows.length * h + 14}" class="pw-tick end">J/kg</text></svg>`;
}

/** The numbers and words under the slider. */
export function powerOut(spin: number): string {
  const { share, days } = powerOf(spin);
  const sgr = sgrLimit();
  return `${powerSvg(spin)}
    <p>${tr(
      `Med spinn ${fmtA.format(spin)} blir ${fmt0.format(share * 100)} % av massen til lys på vei inn, ${fmt0.format(share / 0.007)} ganger så mye som fusjon i sola. Ett kilo gir like mye energi som Norge bruker strøm på ${fmt1.format(days)} døgn.`,
      `With spin ${fmtA.format(spin)}, ${fmt0.format(share * 100)}% of the mass turns into light on the way in, ${fmt0.format(share / 0.007)} times as much as fusion in the Sun. One kilogram gives as much energy as Norway uses as electricity in ${fmt1.format(days)} days.`,
    )}</p>
    <p class="muted">${tr(
      `Men et hull kan ikke lyse så sterkt det vil. Over Eddington-grensen dytter lyset gassen bort. Sagittarius A* kunne lyst som ${fmt0.format(sgr.suns / 1e9)} milliarder soler, men lyser som rundt ${fmtS.format(SGR_W / SUN_W)}: ${fmtS.format(sgr.share * 1e9)} milliarddeler av det den kunne. De klareste kvasarene lyser nær grensen.`,
      `But a hole cannot shine as bright as it likes. Above the Eddington limit the light pushes the gas away. Sagittarius A* could shine like ${fmt0.format(sgr.suns / 1e9)} billion suns, but shines like about ${fmtS.format(SGR_W / SUN_W)}: ${fmtS.format(sgr.share * 1e9)} billionths of what it could. The brightest quasars shine near the limit.`,
    )}</p>`;
}

/** The box. */
export function powerHtml(spin: number): string {
  return `<div class="kicker spaced">${tr("Kraftverket", "The power plant")}</div>
    <p class="muted">${tr(
      "Gass som virvler inn mot et svart hull blir så varm at den lyser. Det er den mest effektive måten å gjøre masse om til energi som finnes, bortsett fra antimaterie. Dra i spinnet og sammenlikn.",
      "Gas swirling in towards a black hole gets so hot that it shines. It is the most efficient way of turning mass into energy there is, apart from antimatter. Drag the spin and compare.",
    )}</p>
    <label class="roche-slider">${tr("Spinnet", "The spin")}
      <input type="range" data-power min="0" max="1000" value="${Math.round((spin / MOST_SPIN) * 1000)}"/></label>
    <div data-power-out>${powerOut(spin)}</div>
    <p class="note">${tr(
      "Hullet gir fra seg det gassen mister på vei inn til den innerste stabile banen. Derfra faller resten inn uten å lyse mer. Eddington-grensen er 1,26·10³¹ W per solmasse. Lyset fra Sgr A* er fra Genzel mfl. (2010). Norges strømforbruk er satt til 140 TWh i året.",
      "The hole gives off what the gas loses on its way in to the innermost stable orbit. From there the rest falls in without shining more. The Eddington limit is 1.26·10³¹ W per solar mass. The light of Sgr A* is from Genzel et al. (2010). Norway's use of electricity is taken as 140 TWh a year.",
    )}</p>`;
}

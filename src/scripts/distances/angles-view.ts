/* ORBIT, theme: the distance ladder, «How small is an angle?» in the tab «The pedigree». A row
   for each angle on a logarithmic bar, and a slider that turns any angle into a coin seen from
   afar and a star with that parallax. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { ANGLES, coinAway, starLy } from "./angles.ts";
import { arcText, fmt, fmt0, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
/** The bars run from a millionth of an arc second to one degree and more. */
const LOW = -6;
const HIGH = 3.6;
const at = (arcsec: number) => `${(100 * (Math.log10(arcsec) - LOW)) / (HIGH - LOW)}%`;

const angle = (arcsec: number) => (arcsec >= 60 ? `${fmt.format(arcsec / 60)}′` : arcText(arcsec));

function away(km: number): string {
  if (km < 1) return `${fmt0.format(km * 1000)} m`;
  const text = `${fmt.format(km)} km`;
  if (km > 0.8 * 384400 && km < 1.25 * 384400)
    return tr(`${text}, omtrent fra Månen`, `${text}, about from the Moon`);
  return text;
}

export function setupAngles(): void {
  const rows = document.querySelector("#angle-rows");
  const slider = document.querySelector<HTMLInputElement>("#angle-pick");
  const out = document.querySelector("#angle-out");
  if (!rows || !slider || !out) return;
  rows.innerHTML = ANGLES.map(
    (a) =>
      `<li><span><b>${pick(a.name)}</b> <span class="mono">${angle(a.arcsec)}</span></span><div class="ped-track" aria-hidden="true"><i style="width:${at(a.arcsec)}"></i></div><em class="mono">${tr("mynt", "coin")}: ${away(coinAway(a.arcsec))}</em></li>`,
  ).join("");

  function show(): void {
    if (!slider || !out) return;
    const arcsec = 10 ** Number(slider.value);
    slider.setAttribute("aria-valuetext", angle(arcsec));
    out.innerHTML = tr(
      `<b>${angle(arcsec)}</b>: en mynt på 2 cm sett fra ${away(coinAway(arcsec))}. En stjerne med så stor parallakse er ${shortLightYears(starLy(arcsec))} unna.`,
      `<b>${angle(arcsec)}</b>: a 2 cm coin seen from ${away(coinAway(arcsec))}. A star with a parallax that size is ${shortLightYears(starLy(arcsec))} away.`,
    );
  }
  slider.addEventListener("input", show);
  show();
}

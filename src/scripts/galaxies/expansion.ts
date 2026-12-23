/* ORBIT level 4: «Spol utvidelsen». Wind the clock back and every distance between the
   galaxies shrinks by the scale factor a = 1/(1 + z) of that time, the same seen from any of
   them: there is no centre. The galaxies themselves keep their size, since gravity holds them
   together. The positions are where the galaxies are now, so this shows the stretching of space,
   not what the sky looked like then. */

import { LOCALE, tr } from "../shared/language.ts";
import { AGE, redshiftAtLookback } from "../cosmos/cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** How far back the slider goes, Gyr. */
export const FURTHEST = 12;

/** The scale factor (1 today) a number of Gyr ago. */
export const scaleAt = (gyrAgo: number): number => 1 / (1 + redshiftAtLookback(gyrAgo));

/** Where a point (Mpc) was, seen from a centre, when the scale factor was a. */
export const shrink = (
  p: readonly [number, number, number],
  centre: readonly [number, number, number],
  a: number,
): [number, number, number] => [
  centre[0] + a * (p[0] - centre[0]),
  centre[1] + a * (p[1] - centre[1]),
  centre[2] + a * (p[2] - centre[2]),
];

/** What the slider means. */
export function expansionOut(gyrAgo: number): string {
  if (gyrAgo < 0.005)
    return `<p class="muted">${tr("I dag. Dra mot venstre, eller trykk «Spill av».", "Today. Drag to the left, or press «Play».")}</p>`;
  const a = scaleAt(gyrAgo);
  return `<table class="travel">
      <tr><td>${tr("For", "Ago")}</td><td><b>${fmt1.format(gyrAgo)}</b> ${tr("milliarder år siden", "billion years")}</td></tr>
      <tr><td>${tr("Universet var", "The universe was")}</td><td>${fmt1.format(AGE - gyrAgo)} ${tr("milliarder år gammelt", "billion years old")}</td></tr>
      <tr><td>${tr("Alle avstander var", "All distances were")}</td><td><b>${fmt.format(100 * a)} %</b> ${tr("av i dag", "of today")}</td></tr>
    </table>`;
}

/** The centres to choose from: the Milky Way, and big clusters by their index in clusters.json. */
export function expansionHtml(
  gyrAgo: number,
  centres: readonly (readonly [string, string])[],
  centre: string,
  playing: boolean,
): string {
  return `<div class="kicker spaced">${tr("Spol utvidelsen", "Rewind the expansion")}</div>
    <p class="muted">${tr(
      "Universet utvider seg: avstandene mellom galaksene vokser hele tida. Spol tilbake, så trekker alt seg sammen. Velg en annen galakse som sentrum, og du ser det samme derfra. Det finnes ikke noe midtpunkt.",
      "The universe is expanding: the distances between the galaxies grow all the time. Rewind, and everything draws together. Choose another galaxy as the centre, and you see the same from there. There is no middle.",
    )}</p>
    <label class="roche-slider">${tr("Tilbake i tid", "Back in time")}
      <input type="range" data-expand min="0" max="1000" value="${Math.round((1000 * gyrAgo) / FURTHEST)}"/></label>
    <div class="row life-presets">${centres.map(([key, name]) => `<button type="button" class="btn ghost" data-act="expand-centre" data-centre="${key}" aria-pressed="${key === centre}">${name}</button>`).join("")}
      <button type="button" class="btn" data-act="expand-play">${playing ? tr("❚❚ Pause", "❚❚ Pause") : tr("▶ Spill av", "▶ Play")}</button></div>
    <div data-expand-out>${expansionOut(gyrAgo)}</div>
    <p class="note">${tr(
      "Galaksene står der de er nå, så dette viser hvordan rommet strekkes, ikke hvordan himmelen så ut da. Galaksene og hopene vokser ikke selv: tyngdekraften holder dem sammen. Skalafaktoren er fra Planck 2018.",
      "The galaxies stand where they are now, so this shows how space stretches, not how the sky looked then. Galaxies and clusters do not grow themselves: gravity holds them together. The scale factor is from Planck 2018.",
    )}</p>`;
}

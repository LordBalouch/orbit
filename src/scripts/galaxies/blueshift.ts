/* ORBIT level 4: «Hvem kommer mot oss?». The nearby galaxies coloured by their speed along the
   line of sight: blue towards us, red away. Seen from the Sun, or from the middle of the Local
   Group. The difference is mostly the Sun's own speed round the Milky Way (about 220 km/s):
   Bode's galaxy, M81, lies in the direction we are heading, so from the Sun it looks as if it is
   coming, while from the Local Group it moves away like everything beyond. */

import { LOCALE, tr } from "../shared/language.ts";
import { lin } from "../solar-system/scene.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

export type Frame = "type" | "sun" | "group";

interface Moving {
  name: string;
  /** Mpc */
  distance: number;
  /** km/s, relative to the Local Group */
  velocity: number | null;
  /** km/s, relative to the Sun */
  velocityHelio: number | null;
}

const BLUE = lin("#60a5fa");
const RED = lin("#f87171");
const GREY = lin("#64748b");

export const speedIn = (g: Moving, frame: Frame): number | null =>
  frame === "sun" ? g.velocityHelio : g.velocity;

/** Linear RGB for a speed: blue towards, red away, stronger the faster (full at 300 km/s). */
export function speedColour(v: number | null): number[] {
  if (v === null) return GREY.map((c) => c * 0.4);
  const k = Math.min(1, Math.sqrt(Math.abs(v) / 300));
  const to = v < 0 ? BLUE : RED;
  return GREY.map((c, i) => c + (to[i] - c) * (0.6 + 0.4 * k));
}

/** The galaxies coming towards us, nearest first. */
export const coming = (galaxies: readonly Moving[], frame: "sun" | "group"): number[] =>
  galaxies
    .map((_, i) => i)
    .filter((i) => (speedIn(galaxies[i], frame) ?? 0) < 0)
    .sort((a, b) => galaxies[a].distance - galaxies[b].distance);

/** The box in the overview of the neighbourhood. `farthest` lists the furthest that come. */
export function blueshiftHtml(
  frame: Frame,
  counts: { sun: number; group: number; measured: number },
  farthest: string,
): string {
  const button = (f: Frame, label: string) =>
    `<button type="button" class="btn ghost" data-act="speed-frame" data-frame="${f}" aria-pressed="${f === frame}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Hvem kommer mot oss?", "Who is coming towards us?")}</div>
    <p class="muted">${tr(
      "Nesten alle galakser fjerner seg fordi universet utvider seg. Men de nærmeste holdes av tyngdekraften, og noen kommer mot oss. Farg galaksene etter farten: blå mot oss, rød bort fra oss.",
      "Almost every galaxy moves away because the universe is expanding. But the nearest are held by gravity, and some are coming towards us. Colour the galaxies by speed: blue towards us, red away from us.",
    )}</p>
    <div class="row life-presets">${button("type", tr("Etter type", "By type"))}${button("sun", tr("Fart fra sola", "Speed from the Sun"))}${button("group", tr("Fart fra Den lokale gruppen", "Speed from the Local Group"))}</div>
    <table class="travel">
      <tr><td>${tr("Kommer mot sola", "Coming towards the Sun")}</td><td><b>${fmt.format(counts.sun)}</b> ${tr("av", "of")} ${fmt.format(counts.measured)}</td></tr>
      <tr><td>${tr("Mot Den lokale gruppen", "Towards the Local Group")}</td><td><b>${fmt.format(counts.group)}</b></td></tr>
    </table>
    <p class="muted">${farthest}</p>
    <p class="note">${tr(
      "Andromeda kommer mot sola med 300 km/s, men det meste av det er sola som farer rundt Melkeveien. Melkeveien og Andromeda nærmer seg hverandre med omtrent 110 km/s. Farten er målt fra hvordan lyset er forskjøvet, bare langs synslinja.",
      "Andromeda comes towards the Sun at 300 km/s, but most of that is the Sun rushing round the Milky Way. The Milky Way and Andromeda close in on each other at about 110 km/s. The speed is measured from how the light is shifted, only along the line of sight.",
    )}</p>`;
}

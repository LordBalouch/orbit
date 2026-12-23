/* ORBIT level 4: «Lokalgruppen i bevegelse». How the members of the Local Group move towards or
   away from the Milky Way. Only the speed along the line of sight is measured for most of them;
   it is turned from the Sun's frame into the Milky Way centre's by adding back the Sun's own
   motion (11.1, 251, 7.25 km/s towards the centre, the way round and the north pole, Schönrich
   et al. 2010 and a circular speed of 239 km/s). In 3D each member gets an arrow along the line
   from the Milky Way's centre, as long as how far it would go in a billion years. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const SUN_MOTION: [number, number, number] = [11.1, 251, 7.25];
/** Mpc per km/s over a billion years: 1 km/s is 1.02 pc a million years. */
export const MPC_PER_KMS_GYR = 1.0227e-3;
export const GROUP_MPC = 1.5;

/** Speed away from the Milky Way's centre (km/s), from the speed away from the Sun. pos:
    galactic Mpc from the Sun. */
export function towardsCentre(helio: number, pos: readonly [number, number, number]): number {
  const r = Math.hypot(...pos);
  return helio + (SUN_MOTION[0] * pos[0] + SUN_MOTION[1] * pos[1] + SUN_MOTION[2] * pos[2]) / r;
}

interface Mover {
  name: string;
  v: number;
  mpc: number;
}

/** The box. movers: the members with a speed, sorted any way. */
export function motionHtml(movers: Mover[], on: boolean): string {
  const coming = movers.filter((m) => m.v < 0).length;
  const fastest = [...movers].sort((a, b) => a.v - b.v);
  const row = (m: Mover) =>
    `<tr><td>${m.name}</td><td>${m.v < 0 ? "↓" : "↑"} ${fmt.format(Math.abs(m.v))} km/s</td></tr>`;
  return `<div class="kicker spaced">${tr("Lokalgruppen i bevegelse", "The Local Group in motion")}</div>
    <p class="muted">${tr(
      `Innenfor 5 millioner lysår holder tyngdekraften galaksene sammen: ${coming} av ${movers.length} kommer mot Melkeveien. Lenger ute tar utvidelsen av universet over, og alt fjerner seg. Pilene viser hvor langt hver galakse kommer på en milliard år.`,
      `Within 5 million light years gravity holds the galaxies together: ${coming} of ${movers.length} are coming towards the Milky Way. Further out the expansion of the universe takes over, and everything moves away. The arrows show how far each galaxy gets in a billion years.`,
    )}</p>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="motion" aria-pressed="${on}">${tr("Vis pilene", "Show the arrows")}</button></div>
    <table class="travel">
      <tr><td colspan="2">${tr("Raskest mot oss", "Fastest towards us")}</td></tr>${fastest.slice(0, 3).map(row).join("")}
      <tr><td colspan="2">${tr("Raskest bort", "Fastest away")}</td></tr>${fastest.slice(-3).reverse().map(row).join("")}</table>
    <p class="note">${tr(
      "Bare farten langs synslinja er målt for de fleste, regnet om fra sola til Melkeveiens sentrum. ↓ er mot oss, ↑ er bort. Blå piler kommer, røde går.",
      "Only the speed along the line of sight is measured for most, turned from the Sun to the Milky Way's centre. ↓ is towards us, ↑ is away. Blue arrows are coming, red are going.",
    )}</p>`;
}

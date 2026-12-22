/* ORBIT, level 2: drag a planet along its orbit and the clock follows. The time it takes a
   planet to go a little way round comes from Kepler's second law: the line to the Sun sweeps
   equal areas in equal times, so near the Sun it turns faster. */

import { LOCALE, tr } from "../shared/language.ts";

/** The Sun's GM in AU³/day². */
const MU = 0.0002959122082855911;

/** Days for a planet at distance r (AU) on an orbit (a, e) to turn `angle` radians round
    the Sun. Exact for a short way; repeat it for a long one. */
export function daysFor(angle: number, r: number, a: number, e: number): number {
  const h = Math.sqrt(MU * a * (1 - e * e));
  return (angle * r * r) / h;
}

/** The angle from `from` to `to`, the short way round (radians, −π to π). */
export function turn(from: number, to: number): number {
  const d = (to - from) % (2 * Math.PI);
  if (d > Math.PI) return d - 2 * Math.PI;
  if (d < -Math.PI) return d + 2 * Math.PI;
  return d;
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** How far the clock has been moved, in words. */
export function shiftWords(days: number): string {
  const back = days < 0;
  const d = Math.abs(days);
  const amount =
    d < 1
      ? tr("under en dag", "less than a day")
      : d < 730
        ? tr(`${nf0.format(d)} dager`, `${nf0.format(d)} days`)
        : tr(`${nf1.format(d / 365.25)} år`, `${nf1.format(d / 365.25)} years`);
  if (d < 1) return amount;
  return back
    ? tr(`${amount} tilbake i tiden`, `${amount} back in time`)
    : tr(`${amount} fram i tiden`, `${amount} forward in time`);
}

/** The section «Dra planetene»: the button and the line that tells where the clock is. */
export function dragHtml(on: boolean, out: string): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Dra planetene", "Drag the planets")}</div>
    <p>${tr(
      "Ta tak i en planet og dra den rundt sola. Klokka følger med, og alle de andre planetene flytter seg dit de var eller vil være da. Dra Jupiter en runde, og jorda går nesten tolv.",
      "Grab a planet and drag it round the Sun. The clock follows, and all the other planets move to where they were or will be then. Drag Jupiter once round and the Earth goes nearly twelve times.",
    )}</p>
    <button type="button" class="btn" data-act="drag" aria-pressed="${on}">${on ? tr("Ferdig", "Done") : tr("Dra planetene", "Drag the planets")}</button>
    <p class="note" data-drag-out>${out}</p>`;
}

/* ORBIT, level 3: the records among the neighbours, worked out from the data: the brightest
   and the faintest star within 100 parsecs, the one that crosses the sky fastest, the reddest
   (coolest), the nearest white dwarf and giant, and the system with the most known planets. */

import { tr } from "../shared/language.ts";
import { type StarColumns } from "./catalogue.ts";

const WHITE_DWARF = 7;
const GIANT = 6;
const KMS_TO_AU_YR = 1 / 4.74047;

/** Across the sky in arcseconds a year: the speed at right angles to the line of sight over the
    distance. */
export function properMotion(S: StarColumns, i: number): number {
  const p = [S.position[i * 3], S.position[i * 3 + 1], S.position[i * 3 + 2]];
  const v = [S.velocity[i * 3], S.velocity[i * 3 + 1], S.velocity[i * 3 + 2]];
  const d = S.distance[i];
  const along = (p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / d;
  const across = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - along * along));
  return (across * KMS_TO_AU_YR) / d;
}

/** The star in the sample for which `score` is largest, or -1. */
function best(S: StarColumns, score: (i: number) => number, ok: (i: number) => boolean): number {
  let top = -1;
  let high = -Infinity;
  for (let i = 0; i < S.n; i++) {
    if (!S.inSample[i] || !ok(i)) continue;
    const x = score(i);
    if (x > high) [high, top] = [x, i];
  }
  return top;
}

const any = () => true;

/** The star indices of each record (-1 when there is none). Giants must be truly bright
    (absolute magnitude under 2), since a bad measurement can make a near dwarf look like one. */
export function neighbourRecords(S: StarColumns) {
  const hr = (i: number) => S.inHr[i] === 1;
  return {
    brightest: best(S, (i) => -S.magnitude[i], any),
    faintest: best(S, (i) => S.magnitude[i], hr),
    acrossSky: best(S, (i) => properMotion(S, i), any),
    coolest: best(S, (i) => S.colour[i], hr),
    whiteDwarf: best(
      S,
      (i) => -S.distance[i],
      (i) => S.type[i] === WHITE_DWARF,
    ),
    giant: best(
      S,
      (i) => -S.distance[i],
      (i) => S.type[i] === GIANT && S.magnitude[i] < 2,
    ),
  };
}

/** The section: one row per record, each a button that locks on it. */
export function neighbourRecordsHtml(
  rows: readonly { pick: string; title: string; name: string; value: string }[],
): string {
  return `<div class="kicker spaced">${tr("Rekordene blant naboene", "The records among the neighbours")}</div>
    <ul class="list">${rows
      .map(
        (r) =>
          `<li><button type="button" data-pick="${r.pick}"><span>${r.title}: <b>${r.name}</b></span><small>${r.value}</small></button></li>`,
      )
      .join("")}</ul>
    <p class="note">${tr(
      "Regnet ut fra stjernene innenfor 326 lysår. Lysstyrken er i Gaias G-bånd, og temperaturen er grovt anslått fra fargen.",
      "Worked out from the stars within 326 light years. The brightness is in Gaia&#39;s G band, and the temperature is roughly estimated from the colour.",
    )}</p>`;
}

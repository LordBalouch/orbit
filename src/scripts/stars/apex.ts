/* ORBIT, level 3: the Sun on its way. Every speed on this level is measured from the Sun, so
   the Sun's own motion shows up turned round in the average of its neighbours: if they seem on
   average to come towards us from one side of the sky, it is we who are heading that way. The
   point we are heading for is the solar apex, in Hercules, found by William Herschel in 1783
   from the motions of just 13 stars. Here it is worked out from every star within 100 parsecs
   whose speed towards or away from us Gaia has measured. */

import { LOCALE, tr } from "../shared/language.ts";
import { type StarColumns } from "./catalogue.ts";
import { KMS_PC_YR } from "./scene.ts";

const MAX_KMS = 150;
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The Sun's velocity (galactic, km/s) relative to the average of its neighbours, and how many
    stars that average is over. */
export function solarMotion(S: StarColumns, radial: number): { v: number[]; count: number } {
  const sum = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < S.n; i++) {
    if (!S.inSample[i] || !(S.flags[i] & radial)) continue;
    const [a, b, c] = [S.velocity[i * 3], S.velocity[i * 3 + 1], S.velocity[i * 3 + 2]];
    if (Math.hypot(a, b, c) >= MAX_KMS) continue;
    sum[0] += a;
    sum[1] += b;
    sum[2] += c;
    count++;
  }
  return { v: sum.map((x) => (count ? -x / count : 0)), count };
}

/** Galactic longitude and latitude (degrees) of a direction. */
export function lonLat(v: readonly number[]): [number, number] {
  const r = Math.hypot(v[0], v[1], v[2]) || 1;
  const l = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  return [(l + 360) % 360, (Math.asin(v[2] / r) * 180) / Math.PI];
}

/** How far the Sun goes in `years` at `kms`, in light years. */
export const travelLy = (kms: number, years: number): number =>
  kms * KMS_PC_YR * years * 3.261563777;

/** The section: the numbers, and a button to show it. `towards` is the constellation of the
    apex, once known. */
export function apexHtml(
  motion: { v: number[]; count: number },
  towards: string | null,
  on: boolean,
): string {
  const kms = Math.hypot(motion.v[0], motion.v[1], motion.v[2]);
  const [l, b] = lonLat(motion.v);
  const where = towards
    ? tr(`mot stjernebildet <b>${towards}</b>`, `towards the constellation <b>${towards}</b>`)
    : tr("mot et punkt på himmelen", "towards a point in the sky");
  return `<div class="kicker spaced">${tr("Sola på reise", "The Sun on its way")}</div>
    <p>${tr(
      `Regnet ut fra ${nf.format(motion.count)} naboer med målt fart: sola farer av gårde med <b>${nf.format(kms)} km/s</b> i forhold til dem, ${where} (galaktisk lengde ${nf.format(l)}°, bredde ${nf.format(b)}°). Punktet heter solapex. På en million år kommer vi ${nf.format(travelLy(kms, 1e6))} lysår.`,
      `Worked out from ${nf.format(motion.count)} neighbours with measured speed: the Sun is racing along at <b>${nf.format(kms)} km/s</b> relative to them, ${where} (galactic longitude ${nf.format(l)}°, latitude ${nf.format(b)}°). The point is called the solar apex. In a million years we go ${nf.format(travelLy(kms, 1e6))} light years.`,
    )}</p>
    <p class="muted">${tr(
      "Her står sola stille og alt måles fra den, så når du spoler, ser naboene ut til å strømme fra apex og mot motsatt side. I tillegg går hele nabolaget rundt Melkeveien med omtrent 230 km/s.",
      "Here the Sun stands still and everything is measured from it, so when you run time, the neighbours seem to stream from the apex towards the opposite side. On top of that the whole neighbourhood goes round the Milky Way at about 230 km/s.",
    )}</p>
    <div class="row"><button type="button" class="btn${on ? " primary" : ""}" data-act="apex" aria-pressed="${on}">${on ? tr("Skjul veien", "Hide the way") : tr("Vis veien og spol", "Show the way and run")}</button></div>
    <p class="note">${tr(
      "William Herschel fant retningen i 1783 fra bevegelsene til bare 13 stjerner, mot Herkules. Den vanlige verdien er omtrent 20 km/s mot grensen mellom Herkules og Lyren. Gjennomsnittet her blir litt større fordi de eldre stjernene i utvalget henger etter i runden rundt Melkeveien.",
      "William Herschel found the direction in 1783 from the motions of just 13 stars, towards Hercules. The usual value is about 20 km/s towards the border between Hercules and Lyra. The average here comes out a little larger because the older stars in the sample lag behind on the way round the Milky Way.",
    )}</p>`;
}

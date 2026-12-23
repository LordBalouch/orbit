/* ORBIT level 4: «Mål Hubbles lov selv». A slider sets the slope of the line in the Hubble
   diagram, and the panel says how well it fits the galaxies and how old the universe would be
   if it had always grown at that rate (1/H). The best line goes through the origin and has the
   smallest median distance to the galaxies 1 to 10 Mpc away (a least-squares fit is pulled up by
   the few that fall towards the Virgo Cluster): nearer ones are held by the Local Group, and the
   Updated Nearby Galaxy Catalog is only complete out to about 10 Mpc (beyond that it keeps only
   galaxies slower than 600 km/s, which would pull the slope down). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** The galaxies used for the fit, in Mpc. */
export const FIT_FROM = 1;
export const FIT_TO = 10;
// 1/H in billions of years, for H in km/s per Mpc.
const GYR_PER_INVERSE_H = 977.79222;
const LOW = 30;
const HIGH = 600;

interface Measured {
  /** Mpc */
  distance: number;
  /** km/s */
  velocity: number | null;
}

const inFit = (g: Measured): g is Measured & { velocity: number } =>
  g.velocity !== null && g.distance > FIT_FROM && g.distance < FIT_TO;

/** The median distance (km/s) between the galaxies in the fit and the line. */
export function spread(galaxies: readonly Measured[], h: number): number {
  const off = galaxies.filter(inFit).map((g) => Math.abs(g.velocity - h * g.distance));
  off.sort((a, b) => a - b);
  return off.length ? off[off.length >> 1] : 0;
}

/** The best slope through the origin (km/s per Mpc, to 0.1), and how many galaxies it rests on. */
export function fitHubble(galaxies: readonly Measured[]): { h: number; n: number } {
  const n = galaxies.filter(inFit).length;
  if (!n) return { h: 70, n };
  let h = 70;
  let least = Infinity;
  for (let k = 300; k <= 1500; k++) {
    const off = spread(galaxies, k / 10);
    if (off < least) [h, least] = [k / 10, off];
  }
  return { h, n };
}

/** The Hubble time, 1/H, in billions of years. */
export const hubbleTime = (h: number): number => GYR_PER_INVERSE_H / h;

/** The slider runs from 0 to 1000 on a log scale, 30 to 600 km/s per Mpc. */
export const hubbleOf = (s: number): number => LOW * (HIGH / LOW) ** (s / 1000);
export const sliderOfHubble = (h: number): number =>
  Math.round((1000 * Math.log(h / LOW)) / Math.log(HIGH / LOW));

const PRESETS: readonly (readonly [string, number])[] = [
  ["Hubble 1929", 500],
  ["Planck 2018", 67.4],
  ["SH0ES 2022", 73],
];

/** What the line says: the fit, and the age of the universe it gives. */
export function hubbleOut(h: number, off: number, best: { h: number; off: number }): string {
  const age = hubbleTime(h);
  const close = Math.abs(h - best.h) < 1.5;
  const young =
    age < 4.6
      ? `<p class="warn">${tr(
          `Det er yngre enn jorda, som er 4,6 milliarder år. Hubbles eget tall fra 1929 ga omtrent 2 milliarder år, mens geologene alt visste at jorda var eldre. Avstandene hans var for korte, fordi han blandet to slags variable stjerner. Først på 1950-tallet ble det rettet opp.`,
          `That is younger than the Earth, which is 4.6 billion years old. Hubble's own number from 1929 gave about 2 billion years, while geologists already knew the Earth was older. His distances were too short, because he mixed up two kinds of variable star. It was put right only in the 1950s.`,
        )}</p>`
      : "";
  return `<table class="travel">
      <tr><td>${tr("Linja", "The line")}</td><td><b>${fmt1.format(h)}</b> ${tr("km/s per megaparsec", "km/s per megaparsec")}</td></tr>
      <tr><td>${tr("Galaksene ligger fra linja", "Galaxies off the line")}</td><td>${fmt.format(off)} km/s ${tr("(median)", "(median)")}</td></tr>
      <tr><td>${tr("Beste linje", "Best line")}</td><td>${fmt1.format(best.h)}, ${fmt.format(best.off)} km/s ${tr("fra", "off")}</td></tr>
      <tr><td>${tr("Universets alder (1/H)", "Age of the universe (1/H)")}</td><td><b>${fmt1.format(age)}</b> ${tr("milliarder år", "billion years")}</td></tr>
    </table>
    ${close ? `<p class="muted">${tr("Der traff du den beste linja.", "You found the best line.")}</p>` : ""}${young}`;
}

/** The box in the overview of the neighbourhood. */
export function hubbleHtml(h: number, off: number, best: { h: number; n: number; off: number }) {
  return `<div class="kicker spaced">${tr("Mål Hubbles lov selv", "Measure Hubble's law yourself")}</div>
    <p class="muted">${tr(
      `Jo lenger unna en galakse er, jo fortere fjerner den seg. Dra i glidebryteren, så flytter den stiplede linja i grafen «Hubbles lov» seg. Finn linja som passer best med de ${fmt.format(best.n)} galaksene mellom 3 og 33 millioner lysår (det lyse feltet). Stigningen sier hvor fort universet vokser, og snudd på hodet hvor lenge det har vokst.`,
      `The further away a galaxy is, the faster it moves away. Drag the slider, and the dashed line in the «Hubble's law» chart moves. Find the line that best fits the ${fmt.format(best.n)} galaxies between 3 and 33 million light years (the light band). The slope says how fast the universe grows, and turned upside down how long it has been growing.`,
    )}</p>
    <label class="roche-slider">${tr("Stigning", "Slope")}
      <input type="range" data-hubble min="0" max="1000" value="${sliderOfHubble(h)}"/></label>
    <div class="row life-presets">${PRESETS.map(([name, x]) => `<button type="button" class="btn ghost" data-act="hubble" data-h="${x}">${name}</button>`).join("")}<button type="button" class="btn ghost" data-act="hubble" data-h="${best.h}">${tr("Beste linje", "Best line")}</button></div>
    <div data-hubble-out>${hubbleOut(h, off, best)}</div>
    <p class="note">${tr(
      "1/H er alderen hvis universet hadde vokst like fort hele tida. Utvidelsen bremset først og har nå skutt fart igjen, så den ekte alderen er 13,8 milliarder år. Målt fra bakgrunnsstrålingen (Planck) blir tallet 67,4, målt med stjerner og supernovaer i nære galakser (SH0ES) 73. Forskjellen er større enn usikkerheten, og ingen vet ennå hvorfor: «Hubble-spenningen». Så nær oss drar Virgohopen og nabogalaksene i hverandre, så tallet herfra er grovt.",
      "1/H is the age if the universe had always grown at the same rate. The expansion first slowed and has now sped up again, so the real age is 13.8 billion years. Measured from the background radiation (Planck) the number is 67.4, measured with stars and supernovae in nearby galaxies (SH0ES) 73. The difference is larger than the uncertainty, and nobody yet knows why: the «Hubble tension». This close to us the Virgo Cluster and the neighbours pull on each other, so the number from here is rough.",
    )}</p>`;
}

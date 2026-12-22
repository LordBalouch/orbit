/* ORBIT, level 2: how people thought the solar system looked. Ptolemy (about AD 150) put the
   Earth still in the middle and gave each planet a circle riding on a circle, to make the loops
   it walks in the sky. Copernicus (1543) put the Sun in the middle, and the loops became the
   Earth overtaking, but he kept perfect circles. Kepler (1609), from Tycho Brahe's measurements
   of Mars, found the orbits are ellipses with the Sun at one focus.

   The drawings use the same orbits as the page: the paths round the Earth are the real paths
   seen from the Earth, the circles have the real sizes and periods, and the ellipse is the real
   one. */

import { LOCALE, tr } from "../shared/language.ts";
import { type Vector, planetElements, planetPosition, position } from "./kepler.ts";

const DEG = 180 / Math.PI;
const wrap = (x: number) => ((x + 540) % 360) - 180;

export type Model = "ptolemy" | "copernicus" | "kepler";
const MODELS: readonly Model[] = ["ptolemy", "copernicus", "kepler"];

/** A planet on a circle: the real size, tilt, node and mean motion, no eccentricity. */
export function circlePosition(el: readonly number[], jd: number, out?: Vector): Vector {
  const p = planetElements(el, jd);
  return position(p.a, 0, p.i, p.node, p.peri, p.M, out);
}

/** The path of `p` round the Earth from `from` to `to`, every `step` days, drawn with the Earth
    where it is at `now`: the loops Ptolemy's circles on circles had to make. */
export function aroundEarth(
  p: (jd: number) => Vector,
  earth: (jd: number) => Vector,
  from: number,
  to: number,
  now: number,
  step = 2,
): Float32Array {
  const e0 = earth(now);
  const n = Math.floor((to - from) / step) + 1;
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const t = from + k * step;
    const q = p(t);
    const e = earth(t);
    out.set([q[0] - e[0] + e0[0], q[1] - e[1] + e0[1], q[2] - e[2] + e0[2]], k * 3);
  }
  return out;
}

/** A closed orbit drawn from `at` over one turn of mean anomaly, 360 points. */
export function orbitLine(el: readonly number[], jd: number, circle: boolean): Float32Array {
  const p = planetElements(el, jd);
  const out = new Float32Array(361 * 3);
  const q: Vector = [0, 0, 0];
  for (let k = 0; k <= 360; k++)
    out.set(position(p.a, circle ? 0 : p.e, p.i, p.node, p.peri, k, q), k * 3);
  return out;
}

/** The empty focus of the ellipse: the point opposite the Sun, 2ae from it. */
export function emptyFocus(el: readonly number[], jd: number): Vector {
  const p = planetElements(el, jd);
  const peri = position(p.a, p.e, p.i, p.node, p.peri, 0);
  const r = Math.hypot(peri[0], peri[1], peri[2]);
  const f = (2 * p.a * p.e) / r;
  return [-peri[0] * f, -peri[1] * f, -peri[2] * f];
}

/** The largest miss (degrees) in where a planet stands in our sky, over `from`-`to`, when both
    it and the Earth go on circles instead of their ellipses. */
export function circleMiss(
  planet: readonly number[],
  earth: readonly number[],
  from: number,
  to: number,
): number {
  let most = 0;
  for (let t = from; t <= to; t += 2) {
    const p = planetPosition(planet, t);
    const e = planetPosition(earth, t);
    const pc = circlePosition(planet, t);
    const ec = circlePosition(earth, t);
    const lon = Math.atan2(p[1] - e[1], p[0] - e[0]) * DEG;
    const lonC = Math.atan2(pc[1] - ec[1], pc[0] - ec[0]) * DEG;
    most = Math.max(most, Math.abs(wrap(lon - lonC)));
  }
  return most;
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const TEXT: Record<Model, () => [string, string]> = {
  ptolemy: () => [
    tr("Ptolemaios, rundt år 150", "Ptolemy, about AD 150"),
    tr(
      "Jorda står stille i midten, og sola, månen og planetene går rundt den. Men sett herfra går planetene i løkker, så Ptolemaios lot hver planet gå i en liten sirkel, en episykel, som selv gikk rundt jorda. Tegningen viser veiene planetene faktisk tar rundt jorda de neste åtte årene: Mars, Jupiter og Saturn i løkker, Merkur og Venus i kranser rundt sola. Modellen var god nok til å spå himmelen i 1400 år.",
      "The Earth stands still in the middle, and the Sun, the Moon and the planets go round it. But seen from here the planets walk in loops, so Ptolemy had each planet ride on a small circle, an epicycle, that itself went round the Earth. The drawing shows the paths the planets really take round the Earth over the next eight years: Mars, Jupiter and Saturn in loops, Mercury and Venus in garlands round the Sun. The model was good enough to foretell the sky for 1,400 years.",
    ),
  ],
  copernicus: () => [
    tr("Kopernikus, 1543", "Copernicus, 1543"),
    tr(
      "Sola i midten, og jorda er en planet som går rundt den. Løkkene forsvinner: de er bare jorda som tar igjen de andre. Galilei så i 1610 at Venus har faser som månen og at Jupiter har egne måner, og begge deler passer bare med sola i midten. Men Kopernikus holdt fast på perfekte sirkler, så modellen ble ikke mer nøyaktig enn Ptolemaios', bare enklere.",
      "The Sun in the middle, and the Earth a planet going round it. The loops vanish: they are only the Earth overtaking the others. In 1610 Galileo saw that Venus has phases like the Moon and that Jupiter has moons of its own, and both fit only with the Sun in the middle. But Copernicus held on to perfect circles, so his model was no more accurate than Ptolemy's, only simpler.",
    ),
  ],
  kepler: () => [
    tr("Kepler, 1609", "Kepler, 1609"),
    tr(
      "Kepler regnet i årevis på Tycho Brahes målinger av Mars og fant at ingen sirkel passet. Banen er en ellipse med sola i det ene brennpunktet, og planeten går fortest når den er nærmest sola. Da traff modellen innenfor noen bueminutter. Det er disse banene du ser på siden. Tegningen viser Mars' ellipse, sirkelen den avviker fra (blå), og de to brennpunktene.",
      "Kepler worked for years on Tycho Brahe's measurements of Mars and found that no circle fitted. The orbit is an ellipse with the Sun at one focus, and the planet moves fastest when it is closest to the Sun. Then the model hit within a few minutes of arc. These are the orbits you see on the page. The drawing shows Mars' ellipse, the circle it departs from (blue) and the two foci.",
    ),
  ],
};

/** The section «Slik trodde de det så ut»: three buttons and the text for the one shown.
    `miss` is how far pure circles put Mars wrong in our sky (degrees). */
export function modelsHtml(on: Model | null, miss: number): string {
  const buttons = MODELS.map(
    (m) =>
      `<button type="button" data-act="model" data-m="${m}" aria-pressed="${on === m}">${TEXT[m]()[0].split(",")[0]}</button>`,
  ).join("");
  const body = on
    ? `<p><b>${TEXT[on]()[0]}.</b> ${TEXT[on]()[1]}</p>${
        on === "copernicus"
          ? `<p>${tr(
              `Med bare sirkler, slik de er tegnet her, står Mars opptil <b>${nf0.format(miss)} grader</b> feil på himmelen. Kopernikus la til små ekstra sirkler og kom ned i noen få grader.`,
              `With circles alone, as drawn here, Mars stands up to <b>${nf0.format(miss)} degrees</b> off in the sky. Copernicus added small extra circles and got it down to a few degrees.`,
            )}</p>`
          : ""
      }`
    : `<p>${tr(
        "Velg en modell for å se den tegnet i rommet. Trykk igjen for å ta den bort.",
        "Pick a model to see it drawn in space. Press again to take it away.",
      )}</p>`;
  return `<div class="kicker" style="margin-top:16px">${tr("Slik trodde de det så ut", "How people thought it looked")}</div>
    <div class="seg tabs" role="group">${buttons}</div>
    ${body}`;
}

/* ORBIT, black holes: «Vei et svart hull». A star in orbit round something dark. From how long it
   takes to go round (P) and how fast it swings towards and away from us (K, from its spectrum),
   Kepler gives the mass function

     f = P K³ / (2πG) = M³ sin³ i / (M + Mc)²,

   where M is the dark thing, Mc the star and i how much the orbit tilts. f is the least the dark
   thing can weigh, whatever the tilt and the star. Two sliders, the tilt and the star's mass,
   give M; anything above about 2.3 solar masses is too heavy for a neutron star.

   Measured values: Cygnus X-1 (Miller-Jones et al. 2021; Orosz et al. 2011), V404 Cygni (Casares
   et al. 1992; Khargharia et al. 2010), A0620-00 (McClintock & Remillard 1986; Cantrell et al.
   2010). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const G = 6.674e-11;
const SUN = 1.989e30;
const DAY = 86400;
/** The heaviest a neutron star can be, roughly. */
const NEUTRON_MOST = 2.3;

interface System {
  name: string;
  /** Period, days. */
  period: number;
  /** The star's speed towards and away from us, km/s. */
  k: number;
  /** Measured tilt, degrees, and the star's mass, solar masses. */
  tilt: number;
  star: number;
  found: string;
}

export const SYSTEMS = (): System[] => [
  {
    name: "Cygnus X-1",
    period: 5.599829,
    k: 75.6,
    tilt: 27.5,
    star: 40.6,
    found: tr(
      "Funnet som røntgenkilde i 1964, og i 1972 det første som ble kalt et svart hull. Følgestjernen er en blå kjempe.",
      "Found as an X-ray source in 1964, and in 1972 the first thing called a black hole. The star is a blue giant.",
    ),
  },
  {
    name: "V404 Cygni",
    period: 6.4714,
    k: 208.5,
    tilt: 67,
    star: 0.6,
    found: tr(
      "Blusset opp i 1989 og 2015. Følgestjernen er mindre enn sola.",
      "Flared up in 1989 and 2015. The star is smaller than the Sun.",
    ),
  },
  {
    name: "A0620-00",
    period: 0.32301,
    k: 435.4,
    tilt: 51,
    star: 0.4,
    found: tr(
      "Det nærmeste kjente hullet som sluker fra en følgestjerne, 3 300 lysår unna. Den går rundt på under åtte timer.",
      "The nearest known hole feeding on a companion, 3,300 light years away. It goes round in under eight hours.",
    ),
  },
];

/** The mass function in solar masses, from the period in days and K in km/s. */
export const massFunction = (period: number, k: number): number =>
  (period * DAY * (k * 1000) ** 3) / (2 * Math.PI * G * SUN);

/** The dark mass from the mass function, the tilt (degrees) and the star's mass. */
export function darkMass(f: number, tilt: number, star: number): number {
  const s3 = Math.sin((tilt * Math.PI) / 180) ** 3;
  // M³ s³ − f (M + Mc)² rises with M from below zero: halve the interval.
  let lo = f;
  let hi = 1e4;
  for (let n = 0; n < 80; n++) {
    const m = (lo + hi) / 2;
    if (m ** 3 * s3 - f * (m + star) ** 2 < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** Slider for the star's mass: 0–1000 ↔ 0.1–60 on a log scale. */
export const starOf = (s: number): number => 0.1 * 600 ** (s / 1000);
const starSlider = (m: number) => Math.round((1000 * Math.log(m / 0.1)) / Math.log(600));

// The picture: the star's speed over two laps, and the two bodies round their middle.
const W = 320;
const H = 130;

function weighSvg(sys: System, dark: number, star: number): string {
  const curve = Array.from({ length: 121 }, (_, n) => {
    const t = n / 60; // laps
    const v = Math.sin(2 * Math.PI * t);
    return `${n ? "L" : "M"}${(130 + t * 90).toFixed(1)},${(62 - v * 40).toFixed(1)}`;
  }).join("");
  // Round the middle: the dark one moves star/(dark+star) of the way, the star the rest.
  const total = dark + star;
  const reach = 42;
  const rDark = (reach * star) / total;
  const rStar = (reach * dark) / total;
  const dur = 4;
  const spin = (r: number, cls: string, size: number, phase: number) =>
    `<g><circle cx="${(62 + r * Math.cos(phase)).toFixed(1)}" cy="${(62 + r * Math.sin(phase)).toFixed(1)}" r="${size}" class="${cls}"/><animateTransform attributeName="transform" type="rotate" from="0 62 62" to="360 62 62" dur="${dur}s" repeatCount="indefinite"/></g>`;
  return `<svg class="bh-weigh" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Banen og farten til følgestjernen", "The orbit and the speed of the star")}">
    <circle cx="62" cy="62" r="${rStar.toFixed(1)}" class="wg-path"/>
    <circle cx="62" cy="62" r="${rDark.toFixed(1)}" class="wg-path"/>
    ${spin(rStar, "wg-star", 7, 0)}${spin(rDark, "wg-dark", 4, Math.PI)}
    <circle cx="62" cy="62" r="1.5" class="wg-middle"/>
    <line x1="130" y1="62" x2="310" y2="62" class="wg-axis"/>
    <line x1="130" y1="22" x2="310" y2="22" class="wg-k"/><line x1="130" y1="102" x2="310" y2="102" class="wg-k"/>
    <path d="${curve}" class="wg-curve"/>
    <text x="134" y="18" class="wg-key">${tr("mot oss", "towards us")} ${fmt1.format(sys.k)} km/s</text>
    <text x="134" y="114" class="wg-key">${tr("bort fra oss", "away from us")}</text>
    <text x="310" y="${H - 4}" class="wg-key end">${tr("to runder", "two laps")}: ${fmt1.format(2 * sys.period)} ${tr("døgn", "days")}</text></svg>`;
}

/** The numbers and words under the sliders. */
export function weighOut(k: number, tilt: number, star: number): string {
  const sys = SYSTEMS()[k];
  const f = massFunction(sys.period, sys.k);
  const dark = darkMass(f, tilt, star);
  const verdict =
    dark > NEUTRON_MOST
      ? tr(
          `Det er tyngre enn noen nøytronstjerne kan være (høyst rundt ${fmt1.format(NEUTRON_MOST)} solmasser), og vi ser det ikke. Det må være et svart hull.`,
          `That is heavier than any neutron star can be (at most about ${fmt1.format(NEUTRON_MOST)} solar masses), and we cannot see it. It must be a black hole.`,
        )
      : tr(
          "Så lett kunne det vært en nøytronstjerne. Derfor må vi vite helningen, og hvor tung følgestjernen er ut fra lyset.",
          "That light, it could be a neutron star. That is why we need the tilt, and how heavy the star is from its light.",
        );
  const least =
    f > NEUTRON_MOST
      ? tr(
          `Massefunksjonen alene er ${fmt2.format(f)} solmasser, mer enn en nøytronstjerne. Da trengs verken helningen eller følgestjernen for å vite at det er et hull.`,
          `The mass function alone is ${fmt2.format(f)} solar masses, more than a neutron star. Then neither the tilt nor the star is needed to know it is a hole.`,
        )
      : tr(
          `Massefunksjonen er bare ${fmt2.format(f)} solmasser, det minste det mørke kan veie. Den blir liten når banen heller mye og følgestjernen er tung.`,
          `The mass function is only ${fmt2.format(f)} solar masses, the least the dark thing can weigh. It comes out small when the orbit tilts a lot and the star is heavy.`,
        );
  return `${weighSvg(sys, dark, star)}
    <table class="travel">
      <tr><td>${tr("Rundt på", "Round in")}</td><td>${fmt2.format(sys.period)} ${tr("døgn", "days")}</td></tr>
      <tr><td>${tr("Farten mot og fra oss", "Speed towards and away")}</td><td>${fmt1.format(sys.k)} km/s</td></tr>
      <tr><td>${tr("Helningen", "The tilt")}</td><td>${fmt0.format(tilt)}° <span class="muted">(${tr("målt", "measured")} ${fmt0.format(sys.tilt)}°)</span></td></tr>
      <tr><td>${tr("Følgestjernen", "The star")}</td><td>${fmt1.format(star)} ${tr("solmasser", "solar masses")} <span class="muted">(${tr("målt", "measured")} ${fmt1.format(sys.star)})</span></td></tr>
      <tr><td>${tr("Det mørke veier", "The dark one weighs")}</td><td><b>${fmt1.format(dark)}</b> ${tr("solmasser", "solar masses")}</td></tr>
    </table>
    <p class="${dark > NEUTRON_MOST ? "" : "warn"}">${verdict}</p>
    <p class="muted">${least} ${sys.found}</p>`;
}

/** The box. */
export function weighHtml(k: number, tilt: number, star: number): string {
  return `<div class="kicker spaced">${tr("Vei et svart hull", "Weigh a black hole")}</div>
    <p class="muted">${tr(
      "En stjerne går i bane rundt noe vi ikke ser. Hvor lang tid den bruker på en runde, og hvor fort den farer mot og fra oss, gir massen til det mørke, slik astronomene veide de første svarte hullene.",
      "A star orbits something we cannot see. How long it takes to go round, and how fast it swings towards and away from us, give the mass of the dark thing, the way astronomers weighed the first black holes.",
    )}</p>
    <div class="row life-presets">${SYSTEMS()
      .map(
        (s, n) =>
          `<button type="button" class="btn ghost" data-act="weigh" data-k="${n}" aria-pressed="${n === k}">${s.name}</button>`,
      )
      .join("")}</div>
    <label class="roche-slider">${tr("Helningen", "The tilt")}
      <input type="range" data-weigh="tilt" min="5" max="90" value="${Math.round(tilt)}"/></label>
    <label class="roche-slider">${tr("Følgestjernen", "The star")}
      <input type="range" data-weigh="star" min="0" max="1000" value="${starSlider(star)}"/></label>
    <div data-weigh-out>${weighOut(k, tilt, star)}</div>
    <p class="note">${tr(
      "Helningen er 90° når vi ser banen fra kanten og 0° når vi ser den rett ovenfra. Da beveger stjernen seg ikke mot oss i det hele tatt. Massefunksjonen f = P K³/(2πG) gir det minste det mørke kan veie. Tall fra Miller-Jones mfl. (2021), Casares mfl. (1992), Khargharia mfl. (2010), McClintock og Remillard (1986) og Cantrell mfl. (2010).",
      "The tilt is 90° when we see the orbit edge on, and 0° when we see it straight from above. Then the star does not move towards us at all. The mass function f = P K³/(2πG) gives the least the dark thing can weigh. Values from Miller-Jones et al. (2021), Casares et al. (1992), Khargharia et al. (2010), McClintock and Remillard (1986) and Cantrell et al. (2010).",
    )}</p>`;
}

export { starSlider as weighStarSlider };

/* ORBIT, level 3: how we found the planets. Nearly all known planets were found in one of two
   ways: the star dims a little when the planet passes in front of it (the transit), or the
   star is tugged back and forth by the planet so that its light shifts colour (the wobble, or
   radial velocity). For a locked system both are worked out from the planet's measured size,
   mass and orbit, and drawn as they would be seen, with the Earth and Jupiter as yardsticks. */

import { LOCALE, tr } from "../shared/language.ts";

const EARTH_KM = 6371;
const SUN_KM = 695700;
const JUPITER_IN_EARTHS = 317.83;

/** How much of the star's light the planet blocks, and for how many hours (seen edge on, across
    the middle; a circular orbit, `a` in AU). */
export function transit(
  rEarths: number,
  rSuns: number,
  periodDays: number,
  a: number,
): { depth: number; hours: number } {
  const ratio = (rEarths * EARTH_KM) / (rSuns * SUN_KM);
  const reach = Math.min(1, (rSuns * SUN_KM) / (a * 1.495978707e8));
  return { depth: ratio * ratio, hours: ((periodDays * 24) / Math.PI) * Math.asin(reach) };
}

/** How fast the star is tugged towards and away from us, m/s (circular orbit, seen edge on). */
export const wobble = (mEarths: number, periodDays: number, mSuns: number): number =>
  28.4329 * (mEarths / JUPITER_IN_EARTHS) * (periodDays / 365.25) ** (-1 / 3) * mSuns ** (-2 / 3);

const sig = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const percent = (x: number) => `${sig.format(x * 100)} %`;

const W = 240;
const DUR = "5s";

function transitSvg(depth: number, ratio: number): string {
  const r = 26;
  const p = Math.max(1.3, ratio * r);
  // The light curve: flat, then down for the middle third, drawn with a soft edge.
  const top = 92;
  const low = 124;
  const curve = `M10 ${top} L${W / 3 - 6} ${top} L${W / 3 + 6} ${low} L${(2 * W) / 3 - 6} ${low} L${(2 * W) / 3 + 6} ${top} L${W - 10} ${top}`;
  return `<svg class="found" viewBox="0 0 ${W} 140" role="img" aria-label="${tr("Lyskurven", "The light curve")}">
    <circle cx="${W / 2}" cy="36" r="${r}" class="found-star"/>
    <circle r="${p.toFixed(1)}" cy="36" class="found-planet"><animate attributeName="cx" from="${W / 2 - 3 * r}" to="${W / 2 + 3 * r}" dur="${DUR}" repeatCount="indefinite"/></circle>
    <path d="${curve}" class="found-curve"/>
    <circle r="3" class="found-dot"><animateMotion path="${curve}" dur="${DUR}" repeatCount="indefinite"/></circle>
    <text x="${W / 2}" y="${low + 12}" text-anchor="middle" class="found-label">−${percent(depth)}</text>
    <text x="10" y="${top - 5}" class="found-label">${tr("lys fra stjernen", "light from the star")}</text>
  </svg>`;
}

function wobbleSvg(k: number): string {
  const n = 60;
  const sine = Array.from({ length: n + 1 }, (_, j) => {
    const x = 10 + (j / n) * (W - 20);
    return `${j ? "L" : "M"}${x.toFixed(1)} ${(108 - 20 * Math.sin((j / n) * 4 * Math.PI)).toFixed(1)}`;
  }).join(" ");
  return `<svg class="found" viewBox="0 0 ${W} 140" role="img" aria-label="${tr("Vinglingen", "The wobble")}">
    <g><circle cx="${W / 2}" cy="36" r="18" class="found-star"/><animateTransform attributeName="transform" type="translate" values="-6 0;6 0;-6 0" dur="${DUR}" repeatCount="indefinite"/></g>
    <path d="${sine}" class="found-curve"/>
    <circle r="3" class="found-dot"><animateMotion path="${sine}" dur="${DUR}" repeatCount="indefinite"/></circle>
    <text x="${W - 10}" y="80" text-anchor="end" class="found-label">± ${sig.format(k)} m/s</text>
    <text x="10" y="80" class="found-label">${tr("mot oss / fra oss", "towards / away")}</text>
  </svg>`;
}

/** The planet: name, measured radius and mass (Earth's), period (days), orbit (AU); the star:
    radius and mass (the Sun's). `how` is the method's index (0 transit, 1 radial velocity). */
interface Found {
  name: string;
  how: number;
  methodName: string;
  year: number;
  radius: number | null;
  mass: number | null;
  period: number | null;
  a: number | null;
  starRadius: number | null;
  starMass: number | null;
}

/** The section for a planetary system, or "" if nothing can be drawn. */
export function foundHtml(f: Found): string {
  const starMass = f.starMass ?? 1;
  const a = f.a ?? (f.period === null ? null : Math.cbrt(starMass * (f.period / 365.25) ** 2));
  const head = `<div class="kicker spaced">${tr("Slik ble den funnet", "How it was found")}</div>
    <p>${tr(`<b>${f.name}</b> ble funnet i ${f.year} med`, `<b>${f.name}</b> was found in ${f.year} by`)} ${f.methodName.toLowerCase()}.</p>`;
  const other = {
    2: tr(
      "Mikrolinsing: stjernen gikk foran en stjerne langt bak, og tyngdekraften dens forsterket lyset derfra i noen uker. Planeten ga en ekstra liten topp. Det skjer bare én gang.",
      "Microlensing: the star passed in front of a star far behind it, and its gravity magnified that light for a few weeks. The planet gave an extra little spike. It happens only once.",
    ),
    3: tr(
      "Direkte avbildning: stjernelyset blir dekket til, og planeten ses som en svak prikk ved siden av. Det går best med unge, varme kjempeplaneter langt fra stjernen.",
      "Direct imaging: the starlight is blocked out, and the planet shows as a faint dot beside it. It works best for young, hot giant planets far from their star.",
    ),
  }[f.how];
  if (other) return `${head}<p class="muted">${other}</p>`;
  let dip = "";
  if (f.radius !== null && f.starRadius && f.period !== null && a) {
    const t = transit(f.radius, f.starRadius, f.period, a);
    const long =
      t.hours < 1
        ? tr(`${Math.round(t.hours * 60)} minutter`, `${Math.round(t.hours * 60)} minutes`)
        : tr(`${sig.format(t.hours)} timer`, `${sig.format(t.hours)} hours`);
    dip = `${transitSvg(t.depth, (f.radius * EARTH_KM) / (f.starRadius * SUN_KM))}
      <p>${tr(
        `Når planeten går foran stjernen, blir den <b>${percent(t.depth)}</b> svakere i omtrent ${long}, hvert ${sig.format(f.period)} døgn. Til sammenligning: jorda foran sola gir 0,0084 %, Jupiter 1 %.`,
        `When the planet passes in front of the star, it grows <b>${percent(t.depth)}</b> fainter for about ${long}, every ${sig.format(f.period)} days. For comparison: the Earth in front of the Sun gives 0.0084 %, Jupiter 1 %.`,
      )}</p>`;
  }
  let tug = "";
  if (f.mass !== null && f.period !== null) {
    const k = wobble(f.mass, f.period, starMass);
    tug = `${wobbleSvg(k)}
      <p>${tr(
        `Planeten drar stjernen fram og tilbake med <b>${sig.format(k)} m/s</b>, og fargen på lyset forskyves litt mot blått og rødt i takt.`,
        `The planet tugs the star back and forth at <b>${sig.format(k)} m/s</b>, and the colour of its light shifts a little towards blue and red in step.`,
      )}${
        k < 0.3
          ? tr(
              " Det er for lite til å måles med dagens instrumenter.",
              " That is too little to measure with today's instruments.",
            )
          : ""
      } ${tr("Jupiter drar sola 12,5 m/s, jorda bare 0,09 m/s.", "Jupiter tugs the Sun at 12.5 m/s, the Earth at only 0.09 m/s.")}</p>`;
  }
  if (!dip && !tug) return "";
  // The method that found it first.
  const body = f.how === 1 ? tug + dip : dip + tug;
  return `${head}${body}<p class="note">${tr("Regnet ut fra den målte størrelsen, massen og banen, med sirkelbane sett rett fra siden.", "Worked out from the measured size, mass and orbit, with a circular orbit seen exactly edge on.")}</p>`;
}

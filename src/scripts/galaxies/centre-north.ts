/* ORBIT level 4: «Sentrum sett fra Norge». The centre of the Milky Way, Sgr A*, sits at
   declination −29°. A star crosses the meridian at its highest, 90° − |φ − δ| above the horizon at
   latitude φ, so from Oslo (59.9° N) the centre reaches only about 1°, and north of 61° it never
   rises. The strip is the plane of the Milky Way (b = 0) from galactic longitude +180° to −180°,
   each piece turned into declination with the J2000 north galactic pole (α 192.86°, δ 27.13°,
   l of the celestial pole 122.93°) and coloured by how high it can get from the chosen place. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const RAD = Math.PI / 180;
const POLE_DEC = 27.12825;
const POLE_L = 122.93192;
/** Low but seen: the sky near the horizon is thick and bright. */
const LOW = 10;
const HIGH = 30;

/** Declination of a point in the galactic plane at longitude l, degrees. */
export const planeDeclination = (l: number): number =>
  Math.asin(Math.cos(POLE_DEC * RAD) * Math.cos((POLE_L - l) * RAD)) / RAD;

/** How high something at declination dec gets over the horizon at latitude lat (negative: never up). */
export const highestAltitude = (lat: number, dec: number): number => 90 - Math.abs(lat - dec);

/** Share of the Milky Way's band that gets more than `over` degrees up from latitude lat. */
export function planeShare(lat: number, over = LOW): number {
  let n = 0;
  for (let l = 0; l < 360; l += 1)
    if (highestAltitude(lat, planeDeclination(l + 0.5)) > over) n += 1;
  return n / 360;
}

const PLACES: { no: string; en: string; lat: number }[] = [
  { no: "Lindesnes", en: "Lindesnes", lat: 58 },
  { no: "Oslo", en: "Oslo", lat: 59.9 },
  { no: "Trondheim", en: "Trondheim", lat: 63.4 },
  { no: "Tromsø", en: "Tromsø", lat: 69.6 },
  { no: "Nordkapp", en: "North Cape", lat: 71.2 },
  { no: "Kanariøyene", en: "Canary Islands", lat: 28.3 },
  { no: "Chile", en: "Chile", lat: -24.6 },
];

const LANDMARKS: { no: string; en: string; l: number }[] = [
  { no: "Sentrum", en: "Centre", l: 0 },
  { no: "Ørnen", en: "Aquila", l: 40 },
  { no: "Svanen", en: "Cygnus", l: 82 },
  { no: "Kassiopeia", en: "Cassiopeia", l: 120 },
  { no: "Kusken", en: "Auriga", l: 172 },
  { no: "Sydkorset", en: "Crux", l: 300 },
  { no: "Seilet", en: "Vela", l: 265 },
];

const colourOf = (alt: number): string =>
  alt > HIGH ? "#a5b4fc" : alt > LOW ? "#6366f1" : alt > 0 ? "#3b3f7a" : "#151a2e";

function stripSvg(lat: number): string {
  const W = 300;
  const x = (l: number): number => W / 2 - (((l + 180) % 360) - 180) * (W / 360);
  const pieces: string[] = [];
  for (let l = -180; l < 180; l += 2) {
    const alt = highestAltitude(lat, planeDeclination(l + 1));
    pieces.push(
      `<rect x="${x(l + 2).toFixed(1)}" y="14" width="${(W / 180 + 0.3).toFixed(1)}" height="18" fill="${colourOf(alt)}"/>`,
    );
  }
  const marks = LANDMARKS.map((m, i) => {
    const mx = x(m.l);
    const y = i % 2 === 0 ? 45 : 55;
    const anchor = mx < 20 ? "start" : mx > W - 20 ? "end" : "middle";
    return `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="32" y2="${y - 8}" class="gc-mark"/><text x="${mx.toFixed(1)}" y="${y}" text-anchor="${anchor}" class="rc-tick">${tr(m.no, m.en)}</text>`;
  }).join("");
  const key = [
    [HIGH + 1, tr("høyt", "high")],
    [LOW + 1, tr("lavt", "low")],
    [1, tr("i horisonten", "on the horizon")],
    [-1, tr("aldri oppe", "never up")],
  ]
    .map(
      ([alt, word], i) =>
        `<rect x="${8 + i * 74}" y="66" width="9" height="9" fill="${colourOf(Number(alt))}"/><text x="${21 + i * 74}" y="74" class="rc-tick">${word}</text>`,
    )
    .join("");
  return `<svg class="gc-strip" viewBox="0 0 ${W} 80" role="img" aria-label="${tr("Melkeveibåndet og hvor høyt det kommer", "The Milky Way's band and how high it gets")}">
    <text x="2" y="9" class="rc-tick">+180°</text><text x="${W - 2}" y="9" text-anchor="end" class="rc-tick">−180°</text>
    ${pieces.join("")}${marks}${key}</svg>`;
}

/** The part that changes with the place. */
export function centreOut(lat: number): string {
  const alt = highestAltitude(lat, planeDeclination(0));
  const where = alt > 0 ? `${fmt.format(alt)}°` : tr("kommer aldri opp", "never rises");
  return `${stripSvg(lat)}<table class="travel">
    <tr><td>${tr("Breddegrad", "Latitude")}</td><td>${fmt.format(Math.abs(lat))}° ${lat < 0 ? tr("sør", "south") : tr("nord", "north")}</td></tr>
    <tr><td>${tr("Sentrum på det høyeste", "The centre at its highest")}</td><td>${where}</td></tr>
    <tr><td>${tr("Av båndet over 10°", "Of the band above 10°")}</td><td>${Math.round(planeShare(lat) * 100)} %</td></tr></table>`;
}

/** The box. */
export function centreHtml(lat: number): string {
  const buttons = PLACES.map(
    (p) =>
      `<button type="button" class="btn" data-act="centre-place" data-lat="${p.lat}" aria-pressed="${p.lat === lat}">${tr(p.no, p.en)}</button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Sentrum sett fra Norge", "The centre seen from Norway")}</div>
    <p class="muted">${tr(
      "Sentrum av Melkeveien ligger 29° sør for himmelekvator, i Skytten. Jo lenger nord du står, jo lavere kommer det. Velg et sted.",
      "The centre of the Milky Way lies 29° south of the celestial equator, in Sagittarius. The further north you stand, the lower it gets. Pick a place.",
    )}</p>
    <div class="row life-presets">${buttons}</div>
    <label class="roche-slider"><span>${tr("Breddegrad", "Latitude")}</span><input type="range" min="-35" max="72" step="0.1" value="${lat}" data-centre-lat/></label>
    <div data-centre-out>${centreOut(lat)}</div>
    <p class="note">${tr(
      "Fra Norge ser vi mest den ytre delen av Melkeveien, mot Svanen, Kassiopeia og Kusken, der skiva er tynnere og svakere. Den lyseste delen, rundt sentrum, står like over horisonten i sør på det beste, og da er det juni og lyse netter. Fra Chile går sentrum rett over hodet.",
      "From Norway we mostly see the outer part of the Milky Way, towards Cygnus, Cassiopeia and Auriga, where the disc is thinner and fainter. The brightest part, around the centre, sits just above the southern horizon at best, and then it is June and the nights are light. From Chile the centre passes straight overhead.",
    )}</p>`;
}

/* ORBIT, level 2: visitors from other stars, and the meteor showers with the comets they come
   from.

   The three interstellar objects found so far pass once on open (hyperbolic) orbits and leave
   for good. Their orbits are JPL's (Small-Body Database, fetched 21 December 2026).

   A meteor shower is the Earth crossing the dust a comet has left along its orbit, so it comes
   back on the same date each year. The table and the dates are in shared/showers.ts. */

import { SHOWERS, whenLongitude } from "../shared/showers.ts";
import { LOCALE, tr } from "../shared/language.ts";
import { escapeHtml as esc } from "../shared/explorer.ts";

type Two = readonly [string, string];
interface Visitor {
  name: string;
  found: Two;
  /** Perihelion distance (AU), eccentricity, inclination, node, argument of perihelion (deg),
      time of perihelion (JD). */
  q: number;
  e: number;
  i: number;
  node: number;
  peri: number;
  tp: number;
}

export const VISITORS: readonly Visitor[] = [
  {
    name: "1I/ʻOumuamua",
    found: [
      "Funnet 19. oktober 2017 fra Hawaii, da den alt var på vei ut. Avlang eller flat, rød, uten hale, men den fikk litt ekstra fart bort fra sola. Navnet er hawaiisk for «speider».",
      "Found on 19 October 2017 from Hawaii, already on its way out. Long or flat, red, with no tail, yet it gained a little extra speed away from the Sun. The name is Hawaiian for 'scout'.",
    ],
    q: 0.2559115812959116,
    e: 1.201133796102373,
    i: 122.7417062847286,
    node: 24.59690955523242,
    peri: 241.8105360304898,
    tp: 2458006.007321375,
  },
  {
    name: "2I/Borisov",
    found: [
      "Funnet 30. august 2019 av amatørastronomen Gennadij Borisov på Krim. En ekte komet med hale, svært lik kometene våre, men med uvanlig mye karbonmonoksid.",
      "Found on 30 August 2019 by the amateur astronomer Gennady Borisov in Crimea. A real comet with a tail, much like ours, but with unusually much carbon monoxide.",
    ],
    q: 2.006520878500843,
    e: 3.356475782676596,
    i: 44.05264247909138,
    node: 308.1477292269942,
    peri: 209.1236864378081,
    tp: 2458826.052845906,
  },
  {
    name: "3I/ATLAS",
    found: [
      "Funnet 1. juli 2025 av ATLAS-teleskopet i Chile. Den raskeste og trolig eldste av de tre, kanskje eldre enn solsystemet. Romsondene ved Mars så den da den passerte i oktober 2025.",
      "Found on 1 July 2025 by the ATLAS telescope in Chile. The fastest and probably the oldest of the three, perhaps older than the solar system. The spacecraft at Mars saw it as it passed in October 2025.",
    ],
    q: 1.351998619400212,
    e: 6.123467394525528,
    i: 175.2403121571192,
    node: 323.0251782090054,
    peri: 128.7969426041922,
    tp: 2460977.941795881,
  },
];

/** The Sun's GM in AU³/day² (the Gaussian constant squared). */
const GM = 0.01720209895 ** 2;
const AU_KM = 149597870.7;
const DEG = Math.PI / 180;

/** Where a visitor is at Julian day jd: heliocentric ecliptic, AU. */
export function visitorAt(v: Visitor, jd: number): [number, number, number] {
  const a = v.q / (v.e - 1);
  const M = Math.sqrt(GM / a ** 3) * (jd - v.tp);
  // Kepler's equation for an open orbit: e sinh H − H = M.
  let H = Math.asinh(M / v.e);
  for (let k = 0; k < 30; k++) {
    const d = (v.e * Math.sinh(H) - H - M) / (v.e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return rotate(v, a * (v.e - Math.cosh(H)), a * Math.sqrt(v.e * v.e - 1) * Math.sinh(H));
}

function rotate(v: Visitor, x: number, y: number): [number, number, number] {
  const [O, w, i] = [v.node * DEG, v.peri * DEG, v.i * DEG];
  const [cO, sO, cw, sw, ci, si] = [Math.cos(O), Math.sin(O), Math.cos(w), Math.sin(w), Math.cos(i), Math.sin(i)]; // prettier-ignore
  return [
    (cO * cw - sO * sw * ci) * x + (-cO * sw - sO * cw * ci) * y,
    (sO * cw + cO * sw * ci) * x + (-sO * sw + cO * cw * ci) * y,
    sw * si * x + cw * si * y,
  ];
}

/** The path out to `out` AU on either side of the Sun, as x, y, z triples. */
export function visitorPath(v: Visitor, out = 12): Float32Array {
  const a = v.q / (v.e - 1);
  const Hmax = Math.acosh((out / a + 1) / v.e);
  const N = 200;
  const pts = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) {
    const H = -Hmax + (2 * Hmax * k) / (N - 1);
    pts.set(
      rotate(v, a * (v.e - Math.cosh(H)), a * Math.sqrt(v.e * v.e - 1) * Math.sinh(H)),
      k * 3,
    );
  }
  return pts;
}

/** Its speed far from the Sun, before it came and after it has gone, km/s. */
export const speedFar = (v: Visitor): number => (Math.sqrt(GM / (v.q / (v.e - 1))) * AU_KM) / 86400;

const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const dayText = (ms: number, year = true) =>
  new Date(ms).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
const kicker = (t: string) => `<div class="kicker" style="margin-top:14px">${t}</div>`;
const jdMs = (jd: number) => (jd - 2440587.5) * 864e5;

/** The section on the visitors, with the button that shows their paths. */
export function visitorsHtml(on: boolean): string {
  const rows = VISITORS.map(
    (v, j) =>
      `<li><button type="button" data-act="visitor" data-j="${j}"><span><b>${esc(v.name)}</b> · ${tr("nærmest sola", "closest to the Sun")} ${dayText(jdMs(v.tp))}</span><small>${nf2.format(v.q)} AU ${tr("fra sola", "from the Sun")} · ${nf.format(speedFar(v))} km/s ${tr("langt ute", "far out")}<br>${tr(...v.found)}</small></button></li>`,
  ).join("");
  return `${kicker(tr("Besøkende fra andre stjerner", "Visitors from other stars"))}
    <p>${tr(
      "Tre ting har kommet hit fra rommet mellom stjernene. De går ikke i bane rundt sola: de er for raske, så sola bare bøyer veien deres én gang før de forsvinner for godt.",
      "Three things have come here from the space between the stars. They do not orbit the Sun: they are too fast, so the Sun only bends their path once before they leave for good.",
    )}</p>
    <div class="row"><button type="button" class="btn" data-act="visitors" data-dock aria-pressed="${on}">${on ? tr("Skjul banene", "Hide the paths") : tr("Vis banene", "Show the paths")}</button></div>
    <ul class="list visitors">${rows}</ul>
    <p class="note">${tr("Trykk på en for å spole til den var nærmest sola. Banene er fra JPL.", "Tap one to wind the clock to when it was closest to the Sun. The orbits are JPL's.")}</p>`;
}

const norm = (s: string) => s.replace(/–/g, "-");

/** Which body in the small-body list a shower's parent is, or -1. */
export function parentIndex(names: readonly string[], parent: string): number {
  const p = norm(parent);
  // A periodic comet by its number (109P/), whatever the spelling of the rest.
  const prefix = /^\d+P\//.test(p) ? `${p.split("/")[0]}/` : null;
  return names.findIndex(
    (n) => norm(n) === p || n.endsWith(`(${p})`) || (prefix !== null && n.startsWith(prefix)),
  );
}

interface Earth {
  elements: readonly number[];
}

/** The showers of the coming year, each with its comet: the dates the Earth goes through the
    dust. */
export function showersHtml(earth: Earth, nowMs: number, names: readonly string[]): string {
  const rows = SHOWERS.map((s) => ({ s, ms: whenLongitude(earth, s.lambda, nowMs - 864e5) }))
    .sort((a, b) => a.ms - b.ms)
    .map(({ s, ms }) => {
      const i = parentIndex(names, s.parent);
      return `<li><button type="button" data-act="shower" data-ms="${ms}" data-i="${i}"><span><b>${esc(s.name)}</b> · ${dayText(ms)}</span><small>${tr("fra", "from")} ${esc(s.parent)} · ${tr("opptil", "up to")} ${s.zhr} ${tr("i timen", "an hour")} · ${s.v} km/s</small></button></li>`;
    })
    .join("");
  return `${kicker(tr("Stjerneskudd og kometene de kommer fra", "Shooting stars and the comets they come from"))}
    <p>${tr(
      "En komet legger igjen støv langs banen sin. Der jordbanen krysser støvet, får vi en meteorsverm, på samme dato hvert år. Trykk på en sverm for å se kometens bane og jorda der den går gjennom.",
      "A comet leaves dust along its orbit. Where the Earth's orbit crosses the dust, we get a meteor shower, on the same date every year. Tap a shower to see the comet's orbit and the Earth where it goes through.",
    )}</p>
    <ul class="list showers">${rows}</ul>`;
}

/** A line for a comet's own panel: the shower it gives, if any. */
export function showerNote(name: string, earth: Earth, nowMs: number): string {
  const s = SHOWERS.find((x) => parentIndex([name], x.parent) === 0);
  if (!s) return "";
  const ms = whenLongitude(earth, s.lambda, nowMs - 864e5);
  return `<p class="moon-fact">${tr(
    `Støvet fra denne gir <b>${esc(s.name)}</b>, med topp rundt ${dayText(ms, false)} hvert år (neste ${dayText(ms)}).`,
    `Its dust gives the <b>${esc(s.name)}</b>, peaking around ${dayText(ms, false)} every year (next ${dayText(ms)}).`,
  )}</p>`;
}

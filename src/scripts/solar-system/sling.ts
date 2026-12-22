/* ORBIT, level 2: a gravity assist past Jupiter. Seen from Jupiter the probe swings round on
   a hyperbola and leaves exactly as fast as it came, only turned. Seen from the Sun, Jupiter
   is moving, so the turn adds Jupiter's motion: passing behind Jupiter the probe gains speed,
   passing in front it loses some. This is how the Voyagers got out of the solar system. */

import { LOCALE, tr } from "../shared/language.ts";

/** Jupiter's GM (km³/s²), radius (km) and speed round the Sun (km/s). */
const MU_J = 126686534;
const R_J = 71492;
const V_J = 13.06;
/** Escape speed from the Sun at Jupiter's distance (km/s). */
const ESCAPE = V_J * Math.SQRT2;
/** The probe's speed round the Sun as it arrives (km/s), along and across Jupiter's path. */
const ARRIVE: [number, number] = [9.5, 6];

type V2 = [number, number];
const len = (v: V2) => Math.hypot(v[0], v[1]);
const rot = (v: V2, a: number): V2 => [
  v[0] * Math.cos(a) - v[1] * Math.sin(a),
  v[0] * Math.sin(a) + v[1] * Math.cos(a),
];

/** Slider 0–100 to the closest distance, 1.5 to 60 Jupiter radii. */
export const sliderRj = (v: number): number => 1.5 * 40 ** (v / 100);

interface Flyby {
  /** Speed relative to Jupiter (km/s), the same before and after. */
  vInf: number;
  /** How much the path turns (radians), and the hyperbola's eccentricity. */
  turn: number;
  e: number;
  /** Velocities round the Sun before and after, and relative to Jupiter. */
  before: V2;
  after: V2;
  inBefore: V2;
  inAfter: V2;
}

/** The flyby passing `rj` Jupiter radii from its centre, behind it or in front. */
export function flyby(rj: number, behind: boolean): Flyby {
  const inBefore: V2 = [ARRIVE[0] - V_J, ARRIVE[1]];
  const vInf = len(inBefore);
  const e = 1 + (rj * R_J * vInf * vInf) / MU_J;
  const turn = 2 * Math.asin(1 / e);
  // Behind Jupiter the path bends towards Jupiter's own motion (+x); in front, away from it.
  const plus = rot(inBefore, turn);
  const minus = rot(inBefore, -turn);
  const toward = plus[0] > minus[0] ? plus : minus;
  const away = toward === plus ? minus : plus;
  const inAfter = behind ? toward : away;
  return {
    vInf,
    turn,
    e,
    before: ARRIVE,
    after: [V_J + inAfter[0], inAfter[1]],
    inBefore,
    inAfter,
  };
}

const f1 = (x: number) => Math.round(x * 10) / 10;
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

function arrow(from: V2, to: V2, color: string, k: number, dash = false): string {
  const [x0, y0] = [from[0] * k, -from[1] * k];
  const [x1, y1] = [to[0] * k, -to[1] * k];
  const a = Math.atan2(y1 - y0, x1 - x0);
  const h = (s: number) => `${f1(x1 - 7 * Math.cos(a + s))},${f1(y1 - 7 * Math.sin(a + s))}`;
  return `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${color}" stroke-width="2"${dash ? ' stroke-dasharray="4 3"' : ""}/><polygon points="${f1(x1)},${f1(y1)} ${h(0.4)} ${h(-0.4)}" fill="${color}"/>`;
}

/** Two pictures: the hyperbola seen from Jupiter, and the speeds seen from the Sun. */
export function slingSvg(f: Flyby, rj: number): string {
  // Left: the path in Jupiter's frame, Jupiter at the focus, scaled so the swing fits.
  const p = rj * (1 + f.e);
  const nuMax = Math.acos(-1 / f.e) - 0.05;
  // The closest point lies further out the further the probe passes, Jupiter shrinking to fit.
  const scale = (6 + (30 * Math.log(rj / 1.5)) / Math.log(40)) / rj;
  const pts: string[] = [];
  for (let k = 0; k <= 60; k++) {
    const nu = -nuMax + (2 * nuMax * k) / 60;
    const r = Math.min(p / (1 + f.e * Math.cos(nu)), 400);
    pts.push(`${f1(-r * Math.cos(nu) * scale)},${f1(r * Math.sin(nu) * scale)}`);
  }
  const jr = f1(Math.max(1.5, scale));
  // Right: the velocity triangle, 1 km/s = 6 px, the Sun's frame.
  const k = 6;
  const J: V2 = [V_J, 0];
  const tipB: V2 = f.before;
  const tipA: V2 = f.after;
  return `<svg viewBox="0 0 320 170" class="sling-svg" role="img" aria-label="${tr("Gravitasjonsslynge", "Gravity assist")}">
    <g transform="translate(62 85)">
      <clipPath id="sling-clip"><rect x="-58" y="-80" width="116" height="160"/></clipPath>
      <g clip-path="url(#sling-clip)"><polyline points="${pts.join(" ")}" fill="none" stroke="#67e8f9" stroke-width="1.6"/></g>
      <circle r="${jr}" fill="#e3b98a"/>
      <text y="78" text-anchor="middle">${tr("Sett fra Jupiter", "Seen from Jupiter")}</text>
    </g>
    <g transform="translate(140 130)">
      <circle cx="${f1(J[0] * k)}" cy="0" r="${f1(f.vInf * k)}" fill="none" stroke="#3a4656" stroke-dasharray="3 3"/>
      ${arrow([0, 0], J, "#e3b98a", k)}
      ${arrow(J, tipB, "#94a3b8", k, true)}
      ${arrow(J, tipA, "#67e8f9", k, true)}
      ${arrow([0, 0], tipB, "#94a3b8", k)}
      ${arrow([0, 0], tipA, "#67e8f9", k)}
      <text x="110" y="-96" style="fill:#94a3b8">${tr("før", "before")}</text>
      <text x="110" y="-84" style="fill:#67e8f9">${tr("etter", "after")}</text>
      <text x="110" y="-72" style="fill:#e3b98a">${tr("Jupiters fart", "Jupiter's speed")}</text>
      <text x="80" y="-118" text-anchor="middle">${tr("Sett fra sola", "Seen from the Sun")}</text>
    </g>
  </svg>`;
}

/** The words: speeds before and after, and whether the probe now leaves the Sun for good. */
export function slingOut(f: Flyby, rj: number): string {
  const a = Math.hypot(...f.before);
  const b = Math.hypot(...f.after);
  const gain = b - a;
  return `<p>${tr(
    `Sonden går ${nf1.format(rj)} Jupiter-radier fra midten og svinger ${nf0.format((f.turn * 180) / Math.PI)}°. Sett fra Jupiter kommer og går den med ${nf1.format(f.vInf)} km/s. Sett fra sola går farten fra <b>${nf1.format(a)}</b> til <b>${nf1.format(b)} km/s</b>, ${gain >= 0 ? `${nf1.format(gain)} km/s mer` : `${nf1.format(-gain)} km/s mindre`}.`,
    `The probe passes ${nf1.format(rj)} Jupiter radii from the centre and turns ${nf0.format((f.turn * 180) / Math.PI)}°. Seen from Jupiter it comes and goes at ${nf1.format(f.vInf)} km/s. Seen from the Sun its speed goes from <b>${nf1.format(a)}</b> to <b>${nf1.format(b)} km/s</b>, ${gain >= 0 ? `${nf1.format(gain)} km/s more` : `${nf1.format(-gain)} km/s less`}.`,
  )}</p>
    <p class="note">${
      b > ESCAPE
        ? tr(
            `Det er mer enn ${nf1.format(ESCAPE)} km/s, som trengs for å slippe fri fra sola her ute. Sonden forlater solsystemet, slik Voyager 1 og 2 gjorde.`,
            `That is more than the ${nf1.format(ESCAPE)} km/s needed to escape the Sun out here. The probe leaves the solar system, as Voyager 1 and 2 did.`,
          )
        : tr(
            `Det er under ${nf1.format(ESCAPE)} km/s, så sola holder fortsatt på sonden.`,
            `That is under ${nf1.format(ESCAPE)} km/s, so the Sun still holds the probe.`,
          )
    }</p>`;
}

/** The section «Gravitasjonsslynge», for Jupiter's panel. */
export function slingHtml(v: number, behind: boolean): string {
  const rj = sliderRj(v);
  const f = flyby(rj, behind);
  return `<div class="kicker" style="margin-top:14px">${tr("Gravitasjonsslynge", "Gravity assist")}</div>
    <p>${tr(
      "En sonde som går tett forbi Jupiter, får låne litt av Jupiters fart. Sett fra Jupiter går den like fort ut som inn, bare i en annen retning. Men Jupiter farer selv rundt sola, og den farten legges til.",
      "A probe that passes close to Jupiter borrows a little of Jupiter's speed. Seen from Jupiter it leaves as fast as it came, only in another direction. But Jupiter itself is rushing round the Sun, and that speed is added.",
    )}</p>
    <div class="seg tabs" role="group">
      <button type="button" data-act="sling" data-b="1" aria-pressed="${behind}">${tr("Bak Jupiter", "Behind Jupiter")}</button>
      <button type="button" data-act="sling" data-b="0" aria-pressed="${!behind}">${tr("Foran Jupiter", "In front of Jupiter")}</button>
    </div>
    <label class="roche-slider">${tr("Hvor nær", "How close")}
      <input type="range" data-sling min="0" max="100" step="0.5" value="${v}"/></label>
    <div data-sling-out>${slingSvg(f, rj)}${slingOut(f, rj)}</div>`;
}

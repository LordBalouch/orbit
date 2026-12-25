/* ORBIT, black holes: «Skyt en lysstråle». A ray of light shot past a hole that does not spin,
   followed with the orbit equation for light, u'' + u = 3Mu² (u = 1/r, ' a change in angle,
   G = c = M = 1). It comes in from the left at height b, the impact parameter. Far out it bends a
   little; at b = 3√3 M (2.6 Schwarzschild radii) it is caught on the photon sphere (1.5 Rs) and
   goes round for ever; closer than that it falls in. So from far away the hole looks like a dark
   disk of radius 2.6 Rs, not 1: the shadow.

   The slider is cubic round the critical b, so a small nudge near the middle gives a ray that
   goes round the hole several times before it gets out. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** The critical impact parameter, in M. */
export const CRITICAL = 3 * Math.sqrt(3);
const HORIZON = 2;
const PHOTON = 3;
const START = 60; // M: where the ray starts, far to the left
const STEP = 0.002; // radians
const MOST_TURNS = 5;

interface Ray {
  /** Points [x, y] in M. */
  points: [number, number][];
  /** True if it fell through the horizon. */
  fell: boolean;
  /** How much it turned, radians (0 for a straight line). */
  bend: number;
  closest: number;
}

/** The orbit equation for light: u'' = 3u² − u. */
const ddu = (x: number) => 3 * x * x - x;

/** Follow a ray with impact parameter b (in M) from the left. */
export function rayOf(b: number): Ray {
  const u0 = 1 / START;
  let u = u0;
  let du = Math.sqrt(Math.max(0, 1 / (b * b) - u0 * u0 + 2 * u0 ** 3));
  // The angle seen from the hole, starting on the left, going round over the top.
  const theta0 = Math.PI - Math.asin(Math.min(1, b * u0));
  let phi = 0;
  const points: [number, number][] = [[START * Math.cos(theta0), START * Math.sin(theta0)]];
  let closest = START;
  let fell = false;
  while (phi < MOST_TURNS * 2 * Math.PI) {
    const k1u = du;
    const k1d = ddu(u);
    const k2u = du + 0.5 * STEP * k1d;
    const k2d = ddu(u + 0.5 * STEP * k1u);
    const k3u = du + 0.5 * STEP * k2d;
    const k3d = ddu(u + 0.5 * STEP * k2u);
    const k4u = du + STEP * k3d;
    const k4d = ddu(u + STEP * k3u);
    u += (STEP / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    du += (STEP / 6) * (k1d + 2 * k2d + 2 * k3d + k4d);
    phi += STEP;
    const theta = theta0 - phi;
    if (u >= 1 / HORIZON) {
      fell = true;
      points.push([HORIZON * Math.cos(theta), HORIZON * Math.sin(theta)]);
      break;
    }
    if (u <= u0 && du < 0) break;
    const r = 1 / u;
    closest = Math.min(closest, r);
    points.push([r * Math.cos(theta), r * Math.sin(theta)]);
  }
  // A straight line sweeps π minus the bits at the ends.
  const straight = Math.PI - 2 * Math.asin(Math.min(1, b * u0));
  return { points, fell, bend: fell ? 0 : phi - straight, closest };
}

/** Slider 0–1000 → impact parameter: cubic round the critical one at 500. */
export function aimOf(s: number): number {
  const t = (s - 500) / 500;
  return t < 0 ? CRITICAL - (CRITICAL - 1) * (-t) ** 3 : CRITICAL + 11 * t ** 3;
}
export const aimSlider = (b: number): number =>
  Math.round(
    500 +
      500 *
        (b < CRITICAL
          ? -Math.cbrt((CRITICAL - b) / (CRITICAL - 1))
          : Math.cbrt((b - CRITICAL) / 11)),
  );

/** The buttons: [label, b in M]. */
const PRESETS = (): [string, number][] => [
  [tr("Strejfer forbi", "Grazes past"), 12],
  [tr("Én runde", "One lap"), CRITICAL + 0.004],
  [tr("Tre runder", "Three laps"), CRITICAL + 1.2e-8],
  [tr("Rett innenfor", "Just inside"), CRITICAL - 0.01],
];

// The picture: 320 × 220, the hole in the middle.
const W = 320;
const H = 220;
const SCALE = 11; // px per M
const X = (x: number) => (W / 2 + x * SCALE).toFixed(1);
const Y = (y: number) => (H / 2 - y * SCALE).toFixed(1);

/** Path of a ray, clipped to a bit past the picture. */
function pathOf(ray: Ray, every: number): string {
  const inside = ray.points.filter(
    ([x, y], k) =>
      (k % every === 0 || k === ray.points.length - 1) && Math.abs(x) < 16 && Math.abs(y) < 12,
  );
  return inside.map(([x, y], k) => `${k ? "L" : "M"}${X(x)},${Y(y)}`).join("");
}

/** A faint fan of rays round the chosen one, from 1 to 12 M. */
const FAN = Array.from({ length: 23 }, (_, k) => 1 + k * 0.5);
let fanSvg = "";
function fan(): string {
  if (!fanSvg)
    fanSvg = FAN.map((b) => {
      const ray = rayOf(b);
      return `<path d="${pathOf(ray, 8)}" class="${ray.fell ? "lt-fan in" : "lt-fan"}"/>`;
    }).join("");
  return fanSvg;
}

export function lightSvg(b: number): string {
  const ray = rayOf(b);
  return `<svg class="bh-light" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Lysstrålen forbi hullet", "The ray of light past the hole")}">
    ${fan()}
    <line x1="0" y1="${Y(CRITICAL)}" x2="${X(0)}" y2="${Y(CRITICAL)}" class="lt-edge"/>
    <line x1="0" y1="${Y(-CRITICAL)}" x2="${X(0)}" y2="${Y(-CRITICAL)}" class="lt-edge"/>
    <text x="4" y="${(Number(Y(CRITICAL)) - 4).toFixed(1)}" class="lt-key">2,6 Rs</text>
    <circle cx="${X(0)}" cy="${Y(0)}" r="${PHOTON * SCALE}" class="lt-photon"/>
    <circle cx="${X(0)}" cy="${Y(0)}" r="${HORIZON * SCALE}" class="lt-hole"/>
    <path d="${pathOf(ray, 2)}" class="lt-ray"/>
    <text x="${W - 4}" y="14" class="lt-key end">${tr("fotonsfæren 1,5 Rs", "photon sphere 1.5 Rs")}</text></svg>`;
}

const rs = (m: number) => fmt2.format(m / 2);

/** The words under the picture. */
export function lightOut(b: number): string {
  const ray = rayOf(b);
  const head = tr(
    `Strålen sikter ${rs(b)} Rs fra midten.`,
    `The ray aims ${rs(b)} Rs from the middle.`,
  );
  let tail: string;
  if (ray.fell)
    tail = tr(
      "Det er innenfor 2,6 Rs, så den faller gjennom horisonten og kommer aldri ut igjen. Alle stråler som sikter så nær, blir borte. Derfor ser hullet ut som en svart skive 2,6 ganger så stor som horisonten: skyggen.",
      "That is inside 2.6 Rs, so it falls through the horizon and never comes out again. Every ray aimed that close is lost. That is why the hole looks like a black disk 2.6 times the size of the horizon: the shadow.",
    );
  else {
    const degrees = (ray.bend * 180) / Math.PI;
    const laps = Math.floor((ray.bend + Math.PI) / (2 * Math.PI));
    tail =
      laps >= 1
        ? tr(
            `Den fanges nesten av fotonsfæren og går ${laps === 1 ? "én runde" : `${laps} runder`} rundt hullet, ${rs(ray.closest)} Rs fra midten, før den slipper ut. I alt bøyes den ${fmt0.format(degrees)}°. Lys fra slike stråler lager den tynne ringen rett utenfor skyggen.`,
            `It is almost caught by the photon sphere and goes round the hole ${laps === 1 ? "once" : `${laps} times`}, ${rs(ray.closest)} Rs from the middle, before it gets out. In all it bends ${fmt0.format(degrees)}°. Light from rays like this makes the thin ring just outside the shadow.`,
          )
        : tr(
            `Den kommer nærmest ${rs(ray.closest)} Rs fra midten og bøyes ${fmt0.format(degrees)}°. Sola bøyer lys som strejfer den bare 0,0005°.`,
            `It comes closest ${rs(ray.closest)} Rs from the middle and bends ${fmt0.format(degrees)}°. The Sun bends light that grazes it by only 0.0005°.`,
          );
  }
  return `<p>${head} ${tail}</p>`;
}

/** The box. */
export function lightHtml(b: number): string {
  return `<div class="kicker spaced">${tr("Skyt en lysstråle", "Shoot a ray of light")}</div>
    <p class="muted">${tr(
      "Sikt en lysstråle forbi et svart hull. Langt ute bøyes den litt. Nærmere bøyes den mer, og 2,6 Rs fra midten fanges den i en sirkel rundt hullet. Sikter du nærmere enn det, kommer den aldri ut.",
      "Aim a ray of light past a black hole. Far out it bends a little. Closer in it bends more, and 2.6 Rs from the middle it is caught in a circle round the hole. Aim any closer, and it never comes out.",
    )}</p>
    <label class="roche-slider">${tr("Sikt", "Aim")}
      <input type="range" data-light min="0" max="1000" value="${aimSlider(b)}"/></label>
    <div class="row life-presets">${PRESETS()
      .map(
        ([name, v]) =>
          `<button type="button" class="btn ghost" data-act="light" data-b="${v}">${name}</button>`,
      )
      .join("")}</div>
    <div data-light-out>${lightSvg(b)}${lightOut(b)}</div>
    <p class="note">${tr(
      "Regnet med banelikningen for lys rundt et hull som ikke spinner. Glidebryteren er finest på midten: jo nærmere 2,6 Rs, jo flere runder. Rs er Schwarzschild-radien, horisonten.",
      "Worked out with the orbit equation for light round a hole that does not spin. The slider is finest in the middle: the closer to 2.6 Rs, the more laps. Rs is the Schwarzschild radius, the horizon.",
    )}</p>`;
}

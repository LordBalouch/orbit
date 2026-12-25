/* ORBIT, black holes: «Et hull som spinner». A hole that spins (Kerr), worked out in units
   where G = c = M = 1, so the Schwarzschild radius is 2. One slider for the spin a, from 0 (no
   spin) to 0.998, the most Thorne (1974) found a hole can get by swallowing a disk.

   - The horizon shrinks from 2 to 1: r₊ = 1 + √(1 − a²).
   - The innermost stable circular orbit (ISCO, Bardeen, Press & Teukolsky 1972) moves in to 1
     for a stone going with the spin, and out to 9 for one going against it.
   - The ergosphere reaches out to 2 at the equator whatever the spin: between it and the
     horizon nothing can stand still, space drags everything round.
   - A stone that spirals in from the ISCO has given off 1 − E of its mass as light, with
     E = √(1 − 2/(3 r_isco)): 6 % without spin, 32 % at 0.998, 42 % at 1.
   - The shadow, seen from the side, after Bardeen (1973): each photon orbit r between the one
     with the spin and the one against it gives a point α = −ξ, β = ±√η on the edge. The side
     that comes towards you is flattened, and the whole shadow moves to the other side. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const fmtA = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 3 });

/** The most spin on the slider (Thorne 1974). */
const MOST = 0.998;
/** Sagittarius A*: GM/c³ in seconds, for 4.3 million solar masses. */
const SGR_SECONDS = 4.3e6 * 4.925491e-6;

/** The event horizon, in M. */
export const kerrHorizon = (a: number): number => 1 + Math.sqrt(1 - a * a);

/** The innermost stable circular orbit in M, going with the spin or against it. */
export function kerrIsco(a: number, prograde: boolean): number {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const root = Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
  return 3 + z2 + (prograde ? -root : root);
}

/** The circle where light goes round, in M, with the spin or against it. */
export const kerrPhoton = (a: number, prograde: boolean): number =>
  2 * (1 + Math.cos((2 / 3) * Math.acos(prograde ? -a : a)));

/** The share of its mass a stone gives off as light on its way in to the ISCO (with the spin). */
export const kerrEfficiency = (a: number): number => 1 - Math.sqrt(1 - 2 / (3 * kerrIsco(a, true)));

/** One lap of a circular orbit at r, in M of time as seen from far away. */
const lapOf = (r: number, a: number, prograde: boolean) =>
  2 * Math.PI * (r ** 1.5 + (prograde ? a : -a));

/** The edge of the shadow seen from the equator, [α, β] in M; α < 0 is the side coming
    towards you. */
export function kerrShadow(a: number, n = 120): [number, number][] {
  if (a < 1e-4)
    return Array.from({ length: 2 * n }, (_, k) => {
      const t = (Math.PI * k) / n;
      return [3 * Math.sqrt(3) * Math.cos(t), 3 * Math.sqrt(3) * Math.sin(t)];
    });
  const from = kerrPhoton(a, true);
  const to = kerrPhoton(a, false);
  const upper: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const r = from + ((to - from) * k) / n;
    const xi = (r * r * (3 - r) - a * a * (r + 1)) / (a * (r - 1));
    const eta = (r ** 3 * (4 * a * a - r * (r - 3) ** 2)) / (a * a * (r - 1) ** 2);
    upper.push([-xi, Math.sqrt(Math.max(0, eta))]);
  }
  const lower = upper.map(([x, y]): [number, number] => [x, -y]).reverse();
  return upper.concat(lower);
}

/** Slider 0–1000 ↔ spin 0–0.998. */
export const kerrSpinOf = (s: number): number => (MOST * s) / 1000;
const sliderOf = (a: number) => Math.round((a / MOST) * 1000);

/** Measured or estimated spins, for the buttons. */
const PRESETS = (): [string, number][] => [
  [tr("Spinner ikke", "No spin"), 0],
  [tr("Etter GW150914", "After GW150914"), 0.69],
  ["M87*", 0.9],
  ["Cygnus X-1", 0.95],
  [tr("Raskest mulig", "Fastest possible"), MOST],
];

const rs = (m: number) => fmt2.format(m / 2);

function timeText(s: number): string {
  if (!Number.isFinite(s)) return tr("står stille", "stands still");
  if (s < 120) return tr(`${fmt0.format(s)} sekunder`, `${fmt0.format(s)} seconds`);
  if (s < 7200) return tr(`${fmt0.format(s / 60)} minutter`, `${fmt0.format(s / 60)} minutes`);
  return tr(`${fmt0.format(s / 3600)} timer`, `${fmt0.format(s / 3600)} hours`);
}

// The picture: the hole from above on the left, the shadow from the side on the right.
const H = 172;
const TOP = { x: 78, y: 88, scale: 7.6 };
const SIDE = { x: 246, y: 88, scale: 9.6 };
/** Seconds on screen for one lap at the ISCO of a hole without spin. */
const LAP_SECONDS = 3;

const circle = (c: { x: number; y: number; scale: number }, r: number, cls: string) =>
  `<circle cx="${c.x}" cy="${c.y}" r="${(r * c.scale).toFixed(2)}" class="${cls}"/>`;

/** A stone going round at r, with the spin (counterclockwise on screen) or against it. */
function stone(a: number, prograde: boolean): string {
  const r = kerrIsco(a, prograde);
  const dur = (lapOf(r, a, prograde) * LAP_SECONDS) / lapOf(6, 0, true);
  const turn = prograde ? -360 : 360;
  return `<g><circle cx="${(TOP.x + r * TOP.scale).toFixed(2)}" cy="${TOP.y}" r="3" class="${prograde ? "kr-with" : "kr-against"}"/><animateTransform attributeName="transform" type="rotate" from="0 ${TOP.x} ${TOP.y}" to="${turn} ${TOP.x} ${TOP.y}" dur="${dur.toFixed(2)}s" repeatCount="indefinite"/></g>`;
}

const path = (points: [number, number][]) =>
  points
    .map(
      ([x, y], k) =>
        `${k ? "L" : "M"}${(SIDE.x + x * SIDE.scale).toFixed(1)},${(SIDE.y - y * SIDE.scale).toFixed(1)}`,
    )
    .join("") + "Z";

export function kerrSvg(a: number): string {
  const edge = kerrShadow(a);
  return `<svg class="bh-kerr" viewBox="0 0 320 ${H}" role="img" aria-label="${tr("Hullet ovenfra og skyggen fra siden", "The hole from above and the shadow from the side")}">
    <text x="${TOP.x}" y="14" class="kr-head">${tr("Ovenfra", "From above")}</text>
    <text x="${SIDE.x}" y="14" class="kr-head">${tr("Skyggen fra siden", "The shadow from the side")}</text>
    ${circle(TOP, kerrIsco(a, false), "kr-ring against")}${circle(TOP, kerrIsco(a, true), "kr-ring with")}
    ${circle(TOP, 2, "kr-ergo")}${circle(TOP, kerrHorizon(a), "kr-hole")}
    ${stone(a, true)}${stone(a, false)}
    <circle cx="${SIDE.x}" cy="${SIDE.y}" r="${(3 * Math.sqrt(3) * SIDE.scale).toFixed(1)}" class="kr-still"/>
    <path d="${path(edge)}" class="kr-shadow"/>
    <line x1="${SIDE.x}" y1="${SIDE.y - 58}" x2="${SIDE.x}" y2="${SIDE.y + 58}" class="kr-axis"/>
    <text x="${SIDE.x - 70}" y="${H - 6}" class="kr-key">← ${tr("mot deg", "towards you")}</text>
    <text x="${SIDE.x + 70}" y="${H - 6}" class="kr-key end">${tr("fra deg", "away")} →</text>
    </svg><p class="kr-legend"><span class="with">● ${tr("med spinnet", "with the spin")}</span> <span class="against">● ${tr("mot spinnet", "against the spin")}</span> <span class="ergo">● ${tr("ergosfæren", "the ergosphere")}</span></p>`;
}

/** The numbers and the words under the picture. */
export function kerrOut(a: number): string {
  const edge = kerrShadow(a);
  const xs = edge.map(([x]) => x);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const shift = (left + right) / 2;
  const width = right - left;
  const tall = 2 * Math.max(...edge.map(([, y]) => y));
  const horizon = kerrHorizon(a);
  const spinTime = a > 0 ? (2 * Math.PI * SGR_SECONDS * 2 * horizon) / a : Infinity;
  const shadowWords =
    a < 0.05
      ? tr(
          "Skyggen er en sirkel, 2,6 ganger så stor som horisonten.",
          "The shadow is a circle, 2.6 times the size of the horizon.",
        )
      : tr(
          `Skyggen er flatere på siden som kommer mot deg, der lyset kan gå nærmere hullet, og den er flyttet ${rs(shift)} Rs til siden. Den er ${rs(width)} Rs bred og ${rs(tall)} Rs høy.`,
          `The shadow is flatter on the side coming towards you, where light can pass closer to the hole, and it has moved ${rs(shift)} Rs to the side. It is ${rs(width)} Rs wide and ${rs(tall)} Rs tall.`,
        );
  return `<table class="travel">
      <tr><td>${tr("Spinnet", "The spin")}</td><td><b>${fmtA.format(a)}</b></td></tr>
      <tr><td>${tr("Horisonten", "The horizon")}</td><td><b>${rs(horizon)}</b> Rs</td></tr>
      <tr><td>${tr("Innerste stabile bane", "Innermost stable orbit")}</td><td>${tr(`<b>${rs(kerrIsco(a, true))}</b> Rs med spinnet, ${rs(kerrIsco(a, false))} Rs mot`, `<b>${rs(kerrIsco(a, true))}</b> Rs with the spin, ${rs(kerrIsco(a, false))} Rs against`)}</td></tr>
      <tr><td>${tr("Ergosfæren", "The ergosphere")}</td><td>${a < 0.01 ? tr("ingen", "none") : tr(`fra horisonten ut til 1 Rs ved ekvator`, `from the horizon out to 1 Rs at the equator`)}</td></tr>
      <tr><td>${tr("Blir til lys på vei inn", "Turns into light on the way in")}</td><td><b>${fmt0.format(kerrEfficiency(a) * 100)} %</b> ${tr("av massen", "of the mass")}</td></tr>
      <tr><td>${tr("Horisonten går rundt", "The horizon turns")}</td><td>${a > 0 ? tr(`én gang på ${timeText(spinTime)}`, `once in ${timeText(spinTime)}`) : timeText(spinTime)} <span class="muted">(${tr("på et hull som Sgr A*", "on a hole like Sgr A*")})</span></td></tr>
    </table>
    <p class="muted">${shadowWords} ${
      a < 0.01
        ? ""
        : tr(
            "I ergosfæren kan ingenting stå stille, heller ikke en rakett med uendelig kraft: rommet selv drar alt med seg rundt.",
            "In the ergosphere nothing can stand still, not even a rocket with endless power: space itself drags everything round.",
          )
    }</p>`;
}

/** The box. */
export function kerrHtml(a: number): string {
  return `<div class="kicker spaced">${tr("Et hull som spinner", "A spinning hole")}</div>
    <p class="muted">${tr(
      "Ekte svarte hull spinner, ofte nesten så fort det går. Dra i spinnet og se horisonten krympe, den innerste banen flytte seg inn for en stein som går med spinnet og ut for en som går mot, og skyggen bli skjev.",
      "Real black holes spin, often almost as fast as can be. Drag the spin and see the horizon shrink, the innermost orbit move in for a stone going with the spin and out for one going against it, and the shadow turn lopsided.",
    )}</p>
    <label class="roche-slider">${tr("Spinnet", "The spin")}
      <input type="range" data-kerr min="0" max="1000" value="${sliderOf(a)}"/></label>
    <div class="row life-presets">${PRESETS()
      .map(
        ([name, s]) =>
          `<button type="button" class="btn ghost" data-act="kerr" data-a="${s}">${name}</button>`,
      )
      .join("")}</div>
    <div data-kerr-out>${kerrSvg(a)}${kerrOut(a)}</div>
    <p class="note">${tr(
      "Rs er Schwarzschild-radien, horisonten til et hull med samme masse som ikke spinner. Steinene går i de innerste stabile banene, med tida slik den går langt unna. Skyggen er sett fra ekvator, med skyggen uten spinn stiplet. Spinnene er anslag: Cygnus X-1 er over 0,95, og for M87* er 0,9 et midt i et stort spenn. Formler fra Bardeen, Press og Teukolsky (1972) og Bardeen (1973).",
      "Rs is the Schwarzschild radius, the horizon of a hole of the same mass that does not spin. The stones go round in the innermost stable orbits, with time as it runs far away. The shadow is seen from the equator, with the shadow without spin dashed. The spins are estimates: Cygnus X-1 is above 0.95, and for M87* 0.9 is the middle of a wide range. Formulas from Bardeen, Press and Teukolsky (1972) and Bardeen (1973).",
    )}</p>`;
}

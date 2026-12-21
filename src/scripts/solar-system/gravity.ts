/* ORBIT, level 2: what you would weigh on each world, how high you would jump and how fast a
   ball falls there; and the Lagrange points, where a small body can keep pace with a planet.

   Each world's gravity is GM / R², from its GM (the gravitational constant times its mass,
   which is known far better than either) and its radius. For the giant planets and the Sun,
   which have no ground, the radius is where the pressure is that of Earth's air at sea level
   (1 bar), at the equator: the usual "surface". */

import { LOCALE, tr } from "../shared/language.ts";

/** GM (km³/s²) and radius (km). JPL: planetary physical parameters, the satellites' GM from
    their orbit solutions (Uranus's moons: Jacobson 2014), the dwarf planets from their moons
    or from Dawn (Ceres). */
const WORLDS: Record<string, readonly [number, number]> = {
  Sun: [132712440041.9, 695700],
  Mercury: [22031.87, 2440.5],
  Venus: [324858.59, 6051.8],
  Earth: [398600.44, 6378.137],
  Mars: [42828.37, 3396.2],
  Jupiter: [126686531.9, 71492],
  Saturn: [37931206.2, 60268],
  Uranus: [5793951.3, 25559],
  Neptune: [6835099.5, 24764],
  Moon: [4902.8, 1737.4],
  Phobos: [0.0007087, 11.08],
  Deimos: [0.0000962, 6.2],
  Io: [5959.92, 1821.49],
  Europa: [3202.74, 1560.8],
  Ganymede: [9887.83, 2631.2],
  Callisto: [7179.29, 2410.3],
  Mimas: [2.503, 198.2],
  Enceladus: [7.211, 252.1],
  Tethys: [41.21, 531.1],
  Dione: [73.12, 561.4],
  Rhea: [153.94, 763.5],
  Titan: [8978.14, 2574.76],
  Iapetus: [120.52, 734.3],
  Miranda: [4.32, 235.8],
  Ariel: [82.3, 578.9],
  Umbriel: [86, 584.7],
  Titania: [230.6, 788.9],
  Oberon: [207.8, 761.4],
  Triton: [1428.5, 1352.6],
  Pluto: [869.3, 1188.3],
  Charon: [106.1, 606],
  Ceres: [62.63, 469.7],
  Eris: [1099, 1163],
  Haumea: [267.4, 798],
};
const GIANTS = new Set(["Jupiter", "Saturn", "Uranus", "Neptune"]);
/** Standard gravity, m/s²: what a bathroom scale is set for. */
const G0 = 9.80665;
/** A jump that lifts you half a metre on Earth leaves the ground at this speed, km/s. */
const JUMP_KMS = Math.sqrt(2 * G0 * 0.5) / 1000;

/** Gravity at the surface, m/s², or null for a world not in the table. */
export function gravity(name: string): number | null {
  const w = WORLDS[name];
  return w ? (w[0] / (w[1] * w[1])) * 1000 : null;
}

/** How high a jump goes, m, that leaves the ground at `kms`; Infinity if it never comes back.
    Not g·h: on a small moon gravity weakens on the way up. */
export function jumpHeight(name: string, kms = JUMP_KMS): number {
  const [gm, r] = WORLDS[name];
  const back = 1 / r - (kms * kms) / (2 * gm);
  return back <= 0 ? Infinity : (1 / back - r) * 1000;
}

/** The speed that gets away for good, km/s. */
export function escapeSpeed(name: string): number {
  const [gm, r] = WORLDS[name];
  return Math.sqrt((2 * gm) / r);
}

/** The five Lagrange points of a planet at heliocentric p (AU) moving along v, with mass ratio
    mu (planet / Sun). L1 and L2 on the line to the Sun, L3 across the Sun, L4 and L5 60° ahead
    of and behind the planet along its orbit. */
export function lagrangePoints(
  p: readonly number[],
  v: readonly number[],
  mu: number,
): [number, number, number][] {
  // The orbit's pole, and the direction of motion square to the Sun's direction.
  const n = [p[1] * v[2] - p[2] * v[1], p[2] * v[0] - p[0] * v[2], p[0] * v[1] - p[1] * v[0]];
  const nl = Math.hypot(n[0], n[1], n[2]);
  const t = [
    (n[1] * p[2] - n[2] * p[1]) / nl,
    (n[2] * p[0] - n[0] * p[2]) / nl,
    (n[0] * p[1] - n[1] * p[0]) / nl,
  ];
  const hill = Math.cbrt(mu / 3);
  const at = (f: number): [number, number, number] => [p[0] * f, p[1] * f, p[2] * f];
  const turn = (a: number): [number, number, number] => [
    p[0] * Math.cos(a) + t[0] * Math.sin(a),
    p[1] * Math.cos(a) + t[1] * Math.sin(a),
    p[2] * Math.cos(a) + t[2] * Math.sin(a),
  ];
  return [
    at(1 - hill),
    at(1 + hill),
    at(-(1 + (5 * mu) / 12)),
    turn(Math.PI / 3),
    turn(-Math.PI / 3),
  ];
}

/** Planet / Sun mass ratio. The Earth in the orbit data is the Earth–Moon pair. */
export function massRatio(name: string): number {
  const gm = name === "Earth" ? WORLDS.Earth[0] + WORLDS.Moon[0] : WORLDS[name][0];
  return gm / WORLDS.Sun[0];
}

const KG_KEY = "orbit-kg";
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const nfs = (x: number) => (x >= 100 ? nf : x >= 10 ? nf1 : nf2).format(x);
/** The worlds in the comparison, in order out from the Sun. */
const ROW = ["Mercury", "Venus", "Earth", "Moon", "Mars", "Ceres", "Jupiter", "Saturn", "Titan", "Uranus", "Neptune", "Pluto"]; // prettier-ignore

function myKg(): number {
  const v = Number(localStorage.getItem(KG_KEY));
  return v > 0 && v < 1000 ? v : 70;
}

/** The section «Hva veier du der?» for a world (English name), or "" if it is not in the
    table. `named` gives a world's name in the page's language. */
export function weighHtml(name: string, named: (n: string) => string): string {
  if (!gravity(name)) return "";
  return `<div class="kicker" style="margin-top:14px">${tr("Hva veier du der?", "What would you weigh there?")}</div>
    <div class="weigh" data-world="${name}">
      <label>${tr("Du veier", "You weigh")} <input type="number" inputmode="decimal" min="1" max="999" step="1" value="${myKg()}" data-kg> ${tr("kg på jorda", "kg on Earth")}</label>
      <div data-weigh-out>${weighOut(name, myKg(), named)}</div>
    </div>`;
}

function weighOut(name: string, kg: number, named: (n: string) => string): string {
  const g = gravity(name)!;
  // Relative to Earth, so the scale at home shows exactly what you typed.
  const ratio = g / gravity("Earth")!;
  const scale = kg * ratio;
  const esc = escapeSpeed(name);
  const away = esc < 1 ? `${nfs(esc * 1000)} m/s` : `${nfs(esc)} km/s`;
  const jump = jumpHeight(name);
  const fall = Math.sqrt((2 * 2) / g);
  const where = GIANTS.has(name)
    ? tr(
        " Her er det ingen bakke å stå på: dette gjelder i skyene, der lufttrykket er som på jorda.",
        " There is no ground to stand on here: this is in the clouds, where the air pressure is as on Earth.",
      )
    : name === "Sun"
      ? tr(
          " Om du kunne stå på overflaten, som er 5 500 grader varm.",
          " If you could stand on the surface, which is 5,500 degrees hot.",
        )
      : "";
  const jumpText =
    jump === Infinity
      ? tr(
          "Et hopp på en halv meter hjemme sender deg ut i rommet; du kommer aldri ned igjen.",
          "A jump of half a metre at home sends you off into space; you never come down again.",
        )
      : tr(
          `Et hopp på en halv meter hjemme blir <b>${nfs(jump)} m</b> her.`,
          `A jump of half a metre at home becomes <b>${nfs(jump)} m</b> here.`,
        );
  const bars = (ROW.includes(name) ? ROW : [...ROW, name])
    .map((w) => [w, gravity(w)!] as const)
    .sort((a, b) => a[1] - b[1]);
  const max = Math.max(...bars.map((b) => b[1]));
  return `<p class="weigh-big">${tr("Vekta viser", "The scale shows")} <b>${nfs(scale)} kg</b> <span class="muted">(${ratio < 0.1 ? ratio.toPrecision(2).replace(".", tr(",", ".")) : nf2.format(ratio)} × ${tr("jorda", "Earth")})</span>.${where}</p>
    <p>${jumpText} ${tr(
      `En ball du slipper fra to meter, bruker <b>${nfs(fall)} s</b> ned (0,64 s hjemme).`,
      `A ball dropped from two metres takes <b>${nfs(fall)} s</b> to land (0.64 s at home).`,
    )} ${tr(
      `For å komme seg løs for godt trengs <b>${away}</b>.`,
      `To get away for good takes <b>${away}</b>.`,
    )}</p>
    <ul class="weigh-bars">${bars
      .map(
        ([w, gw]) =>
          `<li${w === name ? ' class="on"' : ""}><span>${named(w)}</span><i style="width:${((100 * gw) / max).toFixed(1)}%"></i><b>${nfs((kg * gw) / gravity("Earth")!)} kg</b></li>`,
      )
      .join("")}</ul>
    <p class="note">${tr(
      "Massen din er den samme overalt; det er tyngden, det vekta måler, som endrer seg. Tyngdekraften er GM/R² fra JPLs verdier.",
      "Your mass is the same everywhere; it is your weight, what the scale measures, that changes. Gravity is GM/R² from JPL's values.",
    )}</p>`;
}

/** Wire the weight box in a panel: typing a weight updates the numbers and is remembered. */
export function wireWeigh(panel: HTMLElement, named: (n: string) => string): void {
  panel.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches("[data-kg]")) return;
    const kg = Number(input.value);
    if (!(kg > 0 && kg < 1000)) return;
    localStorage.setItem(KG_KEY, String(kg));
    const box = input.closest<HTMLElement>(".weigh");
    const out = box?.querySelector("[data-weigh-out]");
    if (box && out) out.innerHTML = weighOut(box.dataset.world!, kg, named);
  });
}

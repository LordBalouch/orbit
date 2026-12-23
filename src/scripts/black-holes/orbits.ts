/* ORBIT, black holes: «Baner nær hullet». A stone in orbit round a black hole, worked out with
   the orbit equation of general relativity for a hole that does not spin (Schwarzschild):
   u'' + u = M/L² + 3Mu², with u = 1/r and ' a change in angle, in units where G = c = M = 1.
   Newton's version lacks the last term and gives a closed ellipse; the extra term turns the
   ellipse a little on every lap (a rosette), and close in it wins: inside the innermost stable
   orbit (ISCO, 3 Schwarzschild radii) there is no circle to keep to, and the stone falls in.
   Two sliders: where it starts (at its furthest point), and how fast it goes sideways, as a
   share of the speed for a circle there. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** Radii in units of M (GM/c²): the horizon is 2, the photon sphere 3, the ISCO 6. */
const HORIZON = 2;
const PHOTON = 3;
const ISCO = 6;
const STEP = 0.004; // radians
const MOST_TURNS = 8;

interface Orbit {
  /** Points [x, y] in units of M, evenly spread in angle. */
  points: [number, number][];
  /** How the orbit ended: "in" fell through the horizon, "out" flew off, null still going. */
  end: "in" | "out" | null;
  /** How far the closest point turns on each lap, degrees (null if not two laps). */
  turn: number | null;
  closest: number;
}

/** The angular momentum for a circle at r (relativity; Newton without the bracket). */
const circleL = (r: number, newton = false): number => Math.sqrt(newton ? r : r / (1 - PHOTON / r));

/** Follow the orbit from r0 (furthest point, in M), with share f of the circle's angular
    momentum. */
export function orbit(r0: number, f: number, newton = false): Orbit {
  const big = f * circleL(Math.max(r0, PHOTON + 0.01), newton);
  const l2 = big * big;
  // A nudge of a thousandth, as any real stone would have: it keeps stable orbits as they are
  // and lets an unstable circle show that it is one.
  let u = 1.001 / r0;
  let du = 0;
  let phi = 0;
  const points: [number, number][] = [[r0, 0]];
  const peri: number[] = [];
  let lastDu = du;
  let closest = r0;
  let end: Orbit["end"] = null;
  const ddu = (x: number) => 1 / l2 - x + (newton ? 0 : 3 * x * x);
  while (phi < MOST_TURNS * 2 * Math.PI) {
    // Runge–Kutta in angle.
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
    if (!newton && u >= 1 / HORIZON) {
      end = "in";
      points.push([HORIZON * Math.cos(phi), HORIZON * Math.sin(phi)]);
      break;
    }
    if (u <= 1 / 400) {
      end = "out";
      break;
    }
    const r = 1 / u;
    closest = Math.min(closest, r);
    points.push([r * Math.cos(phi), r * Math.sin(phi)]);
    // The closest point: du/dφ goes from positive to negative.
    if (lastDu > 0 && du <= 0) peri.push(phi);
    lastDu = du;
  }
  const turn = peri.length >= 2 ? ((peri[1] - peri[0]) * 180) / Math.PI - 360 : null;
  return { points, end, turn, closest };
}

/** Slider positions: start 4–60 M (2–30 Schwarzschild radii); speed 0.3–1.6 of a circle. */
export const startOf = (s: number): number => 4 + (56 * s) / 1000;
const sliderOfStart = (r: number): number => Math.round(((r - 4) / 56) * 1000);
export const speedOf = (s: number): number => 0.3 + (1.3 * s) / 1000;
const sliderOfSpeed = (f: number): number => Math.round(((f - 0.3) / 1.3) * 1000);

// The picture: 260 × 260 units of the drawing, scaled to the start radius.
const SIZE = 260;
const C = SIZE / 2;

export function orbitSvg(r0: number, f: number): string {
  const gr = orbit(r0, f);
  const nw = orbit(r0, f, true);
  const far = Math.max(...gr.points.map(([x, y]) => Math.hypot(x, y)));
  const scale = (C - 10) / (Math.min(far, 3 * r0) * 1.05);
  const path = (o: Orbit) =>
    o.points
      .filter((_, k) => k % 3 === 0 || k === o.points.length - 1)
      .map(
        ([x, y], k) =>
          `${k ? "L" : "M"}${(C + x * scale).toFixed(1)},${(C - y * scale).toFixed(1)}`,
      )
      .join("");
  const ring = (r: number, cls: string) =>
    `<circle cx="${C}" cy="${C}" r="${Math.max(0.8, r * scale).toFixed(2)}" class="${cls}"/>`;
  return `<svg class="bh-orbits" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${tr("Banen rundt hullet", "The orbit round the hole")}">
    ${ring(ISCO, "ob-isco")}${ring(PHOTON, "ob-photon")}${ring(HORIZON, "ob-hole")}
    <path d="${path(nw)}" class="ob-newton"/><path d="${path(gr)}" class="ob-gr"/>
    <circle cx="${(C + r0 * scale).toFixed(1)}" cy="${C}" r="3" class="ob-start"/>
    <text x="8" y="14" class="ob-key gr">${tr("Einstein", "Einstein")}</text>
    <text x="8" y="26" class="ob-key newton">Newton</text></svg>`;
}

const rsText = (m: number) => fmt1.format(m / 2);

/** The words under the picture. */
export function orbitText(r0: number, f: number): string {
  const o = orbit(r0, f);
  const head = tr(
    `Starter ${rsText(r0)} Schwarzschild-radier ut, med ${fmt.format(f * 100)} % av farten for en sirkel.`,
    `Starts ${rsText(r0)} Schwarzschild radii out, at ${fmt.format(f * 100)}% of the speed for a circle.`,
  );
  let tail: string;
  if (o.end === "in")
    tail =
      r0 <= ISCO && f > 0.98
        ? tr(
            "Innenfor den innerste stabile banen (3 Schwarzschild-radier) finnes ingen sirkel å holde seg i. Steinen spiraler inn.",
            "Inside the innermost stable orbit (3 Schwarzschild radii) there is no circle to keep to. The stone spirals in.",
          )
        : tr(
            "For lite fart sideveis: steinen faller gjennom hendelseshorisonten. Med Newton ville den bare ha svingt rundt.",
            "Too little sideways speed: the stone falls through the event horizon. With Newton it would just have swung round.",
          );
  else if (o.end === "out")
    tail = tr(
      "For mye fart: steinen flyr bort for godt.",
      "Too much speed: the stone flies off for good.",
    );
  else if (o.turn !== null && o.turn > 300)
    tail = tr(
      "Rett utenfor den innerste stabile banen: steinen virvler flere ganger rundt hullet før den kommer nærmest igjen. Et lite dytt til, og den faller inn.",
      "Just outside the innermost stable orbit: the stone whirls round the hole several times before it comes closest again. One more small push, and it falls in.",
    );
  else if (o.turn !== null && Math.abs(o.turn) > 0.5)
    tail = tr(
      `Banen dreier ${fmt.format(o.turn)}° for hver runde, og tegner en rosett. Hos Merkur er det samme bare 0,1 buesekund per runde.`,
      `The orbit turns ${fmt.format(o.turn)}° every lap, and draws a rosette. For Mercury the same thing is only 0.1 arcseconds a lap.`,
    );
  else
    tail = tr(
      "Nesten en sirkel. Newton og Einstein er nesten enige her ute.",
      "Almost a circle. Newton and Einstein almost agree out here.",
    );
  return `<p>${head} ${tail}</p>`;
}

/** The box. */
export function orbitsHtml(r0: number, f: number): string {
  return `<div class="kicker spaced">${tr("Baner nær hullet", "Orbits near the hole")}</div>
    <p class="muted">${tr(
      "Sett en stein i bane rundt et svart hull. Langt ute går den som rundt sola. Nær hullet dreier banen seg for hver runde, og innenfor 3 Schwarzschild-radier finnes ingen stabil bane i det hele tatt.",
      "Put a stone in orbit round a black hole. Far out it goes as round the Sun. Near the hole the orbit turns on every lap, and inside 3 Schwarzschild radii there is no stable orbit at all.",
    )}</p>
    <label class="roche-slider"><span>${tr("Start", "Start")}</span><input type="range" min="0" max="1000" step="1" data-orbit="start" value="${sliderOfStart(r0)}"/></label>
    <label class="roche-slider"><span>${tr("Fart sideveis", "Sideways speed")}</span><input type="range" min="0" max="1000" step="1" data-orbit="speed" value="${sliderOfSpeed(f)}"/></label>
    <div data-orbit-out>${orbitSvg(r0, f)}${orbitText(r0, f)}</div>
    <p class="note">${tr(
      "Regnet med banelikningen for et hull som ikke spinner. Ringene: hendelseshorisonten (svart), fotonsfæren der lys kan gå i sirkel (1,5 Schwarzschild-radier), og den innerste stabile banen (3).",
      "Worked out with the orbit equation for a hole that does not spin. The rings: the event horizon (black), the photon sphere where light can go in a circle (1.5 Schwarzschild radii), and the innermost stable orbit (3).",
    )}</p>`;
}

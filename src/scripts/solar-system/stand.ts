/* ORBIT, level 2: stand on a world and look up. The eye is put just above the ground where the
   thing you look at, the Sun, the planet a moon circles or the Earth, stands low over the
   horizon, so the curve of the ground and the sky above it share the picture. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

/** The sky object stands this high over the horizon (degrees). */
const ABOVE = 8;
/** The camera aims this high (degrees), below the object, so the ground fills the lower part. */
const AIM = 4;
/** The eye's height over the ground, as a share of the world's radius. */
export const HEIGHT = 0.0015;

const unit = (a: Vector): Vector => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Where to stand on a world at `centre` with `radius` (AU) to see `target` low in the south:
    the eye, the local up and the near plane, all in ecliptic AU. */
export function standPose(
  centre: Vector,
  radius: number,
  target: Vector,
): { eye: Vector; up: Vector; look: Vector; near: number } {
  const d = unit([target[0] - centre[0], target[1] - centre[1], target[2] - centre[2]]);
  // North of the line to the target, in the plane it makes with the ecliptic's pole.
  let z: Vector = [0, 0, 1];
  if (Math.abs(d[2]) > 0.99) z = [1, 0, 0];
  const dz = d[0] * z[0] + d[1] * z[1] + d[2] * z[2];
  const u = unit([z[0] - dz * d[0], z[1] - dz * d[1], z[2] - dz * d[2]]);
  const th = ((90 - ABOVE) * Math.PI) / 180;
  const up: Vector = [0, 1, 2].map((c) => Math.cos(th) * d[c] + Math.sin(th) * u[c]) as Vector;
  const r = radius * (1 + HEIGHT);
  const eye: Vector = [0, 1, 2].map((c) => centre[c] + up[c] * r) as Vector;
  // Aim lower than the object: along the ground towards it, tipped up by AIM.
  const t: Vector = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const far = Math.hypot(t[0], t[1], t[2]);
  const tu = (t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) / far;
  const flat = unit([0, 1, 2].map((c) => t[c] / far - tu * up[c]) as Vector);
  const a = (AIM * Math.PI) / 180;
  const look = [0, 1, 2].map(
    (c) => eye[c] + (Math.cos(a) * flat[c] + Math.sin(a) * up[c]) * far,
  ) as Vector;
  return { eye, up, look, near: radius * HEIGHT * 0.3 };
}

/** Angular diameter (degrees) of a ball of `radius` at `distance`. */
export const angularSize = (radius: number, distance: number): number =>
  (2 * Math.asin(Math.min(1, radius / distance)) * 180) / Math.PI;

const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const SUN_HOME = 0.533;
const MOON_HOME = 0.518;

/** A line on what you see: how big the Sun or the planet looks, against home. */
export function viewNote(what: "sun" | "parent" | "earth", deg: number, name: string): string {
  const fmt = (x: number) => (x >= 10 ? nf1 : nf2).format(x);
  if (what === "sun") {
    const k = deg / SUN_HOME;
    return k >= 1
      ? tr(
          `Sola er ${fmt(k)} ganger så bred som hjemme.`,
          `The Sun is ${fmt(k)} times as wide as at home.`,
        )
      : tr(
          `Sola er bare 1/${nf1.format(1 / k)} så bred som hjemme${k < 0.06 ? ": en svært klar stjerne" : ""}.`,
          `The Sun is only 1/${nf1.format(1 / k)} as wide as at home${k < 0.06 ? ": a very bright star" : ""}.`,
        );
  }
  const k = deg / MOON_HOME;
  if (what === "earth" && deg < 0.05)
    return tr(
      `Jorda er en blå stjerne, ${nf2.format(deg * 60)} bueminutter bred.`,
      `The Earth is a blue star, ${nf2.format(deg * 60)} arcminutes across.`,
    );
  return tr(
    `${name} fyller ${fmt(deg)}°, ${fmt(k)} ganger så bredt som fullmånen hjemme.`,
    `${name} spans ${fmt(deg)}°, ${fmt(k)} times as wide as the full Moon at home.`,
  );
}

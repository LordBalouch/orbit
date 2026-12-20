/* ORBIT level 3: the sky seen from a star. Stand on a star, or on the Earth, and look round. The
   camera sits at the star and turns on the spot, the stars are as bright as they look to the eye
   from there, the Sun is one of them, and the constellations we know are drawn between the same
   real stars, so they bend out of shape the farther from home you go, and as the star clock
   runs. */

import { type Label, type Labeller, type Point, getJson } from "../shared/explorer.ts";
import type { StarColumns } from "./catalogue.ts";
import type { ConstellationFile } from "./data.ts";
import type { StarScene } from "./scene.ts";

/** Parsecs: farther out, too many of the stars that would shine there are missing. */
export const SKY_MAX = 50;
/** The faintest star the eye can see. */
export const EYE_LIMIT = 6.5;
/** The camera sits this far (parsecs, 2 AU) behind the star. */
export const BEHIND = 1e-5;

/** ICRS (J2000) to galactic. */
const ICRS_TO_GALACTIC = [
  [-0.0548755604162154, -0.873437090234885, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.746982244497219],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
] as const;
const RADIANS = Math.PI / 180;

/** The galactic direction of a right ascension and declination, degrees. */
export function galacticDirection(ra: number, dec: number): number[] {
  const a = ra * RADIANS;
  const d = dec * RADIANS;
  const e = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  return ICRS_TO_GALACTIC.map((r) => r[0] * e[0] + r[1] * e[1] + r[2] * e[2]);
}

/** Right ascension and declination (degrees) of a galactic unit vector. */
function equatorial(g: readonly number[]): [number, number] {
  const e = [0, 1, 2].map(
    (k) =>
      ICRS_TO_GALACTIC[0][k] * g[0] + ICRS_TO_GALACTIC[1][k] * g[1] + ICRS_TO_GALACTIC[2][k] * g[2],
  );
  return [Math.atan2(e[1], e[0]) / RADIANS, Math.asin(Math.max(-1, Math.min(1, e[2]))) / RADIANS];
}

/** Whether a point is inside a ring, by a ray that crosses it an odd number of times. */
function inside(ring: readonly (readonly [number, number])[], ra: number, dec: number): boolean {
  let k = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [xa, ya] = ring[a];
    const [xb, yb] = ring[b];
    if (ya > dec !== yb > dec && ra < ((xb - xa) * (dec - ya)) / (yb - ya) + xa) k = !k;
  }
  return k;
}

export interface Constellation extends Label {
  id: string;
  name: string;
  rank: number;
  /** The stars its lines are drawn between. */
  stars: number[];
  boundary: [number, number][];
}

/* The constellations (lines from d3-celestial, Olaf Frohn, BSD 3-clause): each corner is matched
   once to the nearest star that the eye can see from the Earth, within 0.4 degrees. The dozen
   corners with no such star in the data (Mira, Epsilon Aurigae …) are left out, with the lines
   to them. */
export class Constellations {
  readonly list: Constellation[];
  /** Pairs of star indices, one pair per line. */
  readonly segments: Int32Array;

  private constructor(list: Constellation[], segments: number[]) {
    this.list = list;
    this.segments = Int32Array.from(segments);
  }

  static async load(S: StarColumns, labeller: Labeller): Promise<Constellations> {
    const file = await getJson<ConstellationFile>("stars/constellations");
    const candidates: number[] = [];
    for (let i = 0; i < S.n; i++) {
      if (S.magnitude[i] + 5 * Math.log10(S.distance[i]) - 5 < 6.6) candidates.push(i);
    }
    const unit = new Float32Array(candidates.length * 3);
    candidates.forEach((i, k) => {
      for (let c = 0; c < 3; c++) unit[k * 3 + c] = S.position[i * 3 + c] / S.distance[i];
    });
    const near = Math.cos(0.4 * RADIANS);
    const segments: number[] = [];
    const list = file.constellations.map((c): Constellation => {
      const members = new Set<number>();
      for (const line of c.lines) {
        let previous = -1;
        for (const [ra, dec] of line) {
          const g = galacticDirection(ra, dec);
          let best = -1;
          let closest = near;
          for (let k = 0; k < candidates.length; k++) {
            const dot = unit[k * 3] * g[0] + unit[k * 3 + 1] * g[1] + unit[k * 3 + 2] * g[2];
            if (dot > closest) [closest, best] = [dot, candidates[k]];
          }
          if (best >= 0) members.add(best);
          if (previous >= 0 && best >= 0 && previous !== best) segments.push(previous, best);
          previous = best;
        }
      }
      const el = labeller.make(c.latin, "con");
      el.hidden = true;
      return {
        id: c.id,
        name: c.latin,
        rank: c.rank,
        stars: [...members],
        el,
        boundary: c.boundary,
      };
    });
    return new Constellations(list, segments);
  }

  /** The constellation a direction (galactic unit vector) falls in, by the IAU boundaries as
      seen from the Earth. The boundaries run along right ascension and declination, so the test
      is done flat in those. Right ascension in a boundary runs on past 180 degrees where it has
      to, and the two round the poles are closed over the pole. */
  of(direction: readonly number[]): Constellation | null {
    const [ra, dec] = equatorial(direction);
    return (
      this.list.find((c) =>
        [0, 360, -360, 720, -720].some((s) => inside(c.boundary, ra + s, dec)),
      ) ?? null
    );
  }
}

/** Where the sky is seen from: a star (its index), the Earth (-1), or a planetary system
    without a star in the data (-2); at(out) gives its position now. */
export interface Viewpoint {
  i: number;
  at(out: number[]): number[];
}

/** What the sky view needs from the page. */
export interface SkyPage {
  scene: StarScene;
  S: StarColumns;
  /** Where star i is at the year shown. */
  starAt(i: number, out?: number[]): number[];
}

/** The sky from one viewpoint. */
export class SkyView<S> {
  readonly selection: S;
  readonly viewpoint: Viewpoint;
  /* The star we stand on, and close companions the data cannot place right as seen from it: a
     star in almost the same direction from the Sun (within 3 arcminutes) whose distance is
     measured separately, so that the error puts it far in front or behind (Toliman, Alpha
     Centauri B, would shine at magnitude -5 from Rigil Kentaurus, though it is 23 AU away and
     really outshines the full Moon). They are left out. */
  readonly companions = new Set<number>();
  lines: boolean;
  private readonly page: SkyPage;
  private readonly constellations: Constellations;

  constructor(
    page: SkyPage,
    constellations: Constellations,
    selection: S,
    viewpoint: Viewpoint,
    lines: boolean,
  ) {
    this.page = page;
    this.constellations = constellations;
    this.selection = selection;
    this.viewpoint = viewpoint;
    this.lines = lines;
    const { S } = page;
    const p0 = viewpoint.at([0, 0, 0]);
    if (viewpoint.i < 0) return;
    const p = S.position;
    for (let i = 0; i < S.n; i++) {
      const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      if (i === viewpoint.i || Math.abs(x - p0[0]) > 0.5) continue;
      if (Math.hypot(x - p0[0], y - p0[1], z - p0[2]) > 0.5) continue;
      const cos = (x * p0[0] + y * p0[1] + z * p0[2]) / (S.distance[i] * Math.hypot(...p0));
      if (cos > Math.cos(0.05 * RADIANS)) this.companions.add(i);
    }
  }

  /** Whether star i is where we stand (and so not in the sky). */
  here(i: number): boolean {
    return i === this.viewpoint.i || this.companions.has(i);
  }

  /** The lines between the stars where they are now; a line to the star we stand on is left
      out. */
  drawLines(): void {
    const { scene, starAt } = this.page;
    const s = this.constellations.segments;
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    for (let j = 0; j < s.length; j += 2) {
      starAt(s[j], a);
      starAt(s[j + 1], b);
      if (this.here(s[j])) a.splice(0, 3, ...b);
      if (this.here(s[j + 1])) b.splice(0, 3, ...a);
      scene.setSkyLine(j / 2, a, b);
    }
  }

  /** How many stars the eye can see from here, and the two brightest: [magnitude, index]. */
  brightest(cache: Float32Array): { seen: number; top: [number, number][] } {
    const { S } = this.page;
    const q = this.viewpoint.at([0, 0, 0]);
    let seen = 0;
    const top: [number, number][] = [
      [99, -1],
      [99, -1],
    ];
    for (let i = 0; i < S.n; i++) {
      if (this.here(i)) continue;
      const dx = cache[i * 3] - q[0];
      const dy = cache[i * 3 + 1] - q[1];
      const dz = cache[i * 3 + 2] - q[2];
      // 5 log10(d) as 2.5 log10(d²), with log10(x) = ln(x) / ln(10).
      const m = S.magnitude[i] + 1.0857362 * Math.log(dx * dx + dy * dy + dz * dz) - 5;
      if (m < EYE_LIMIT) seen++;
      if (m < top[1][0]) {
        top[1] = [m, i];
        top.sort((x, y) => x[0] - y[0]);
      }
    }
    return { seen, top };
  }

  /** The constellation the Sun is in as seen from here, by the boundaries drawn from the
      Earth: from a star nearby, the stars behind it are almost where we see them. */
  sunIn(): Constellation | null {
    const q = this.viewpoint.at([0, 0, 0]);
    const d = Math.hypot(...q);
    return d > 0 ? this.constellations.of(q.map((x) => -x / d)) : null;
  }

  /** Labels: the Sun, the brightest named stars, the constellations. */
  putLabels(labeller: Labeller, sun: Label, named: readonly { label: Label; k: number }[]): void {
    const { S, starAt } = this.page;
    const q = this.viewpoint.at([0, 0, 0]);
    if (this.viewpoint.i !== -1) labeller.put(sun, [0, 0, 0], true);
    const lit: [number, Label, Point][] = [];
    for (const { label, k } of named) {
      if (this.here(k)) continue;
      const p = starAt(k);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      const m = S.magnitude[k] + 5 * Math.log10(Math.max(d, 1e-6)) - 5;
      if (m < 2.5) lit.push([m, label, [p[0], p[1], p[2]]]);
    }
    lit.sort((a, b) => a[0] - b[0]);
    let shown = 0;
    for (const [, label, p] of lit) if (shown < 25 && labeller.put(label, p)) shown++;
    if (!this.lines) return;
    // A constellation's name where its stars are, as seen from here.
    const p = [0, 0, 0];
    for (const c of [...this.constellations.list].sort((a, b) => a.rank - b.rank)) {
      let [x, y, z] = [0, 0, 0];
      for (const i of c.stars) {
        if (this.here(i)) continue;
        starAt(i, p);
        const [dx, dy, dz] = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
        const d = Math.hypot(dx, dy, dz);
        x += dx / d;
        y += dy / d;
        z += dz / d;
      }
      const d = Math.hypot(x, y, z);
      if (d > 0) labeller.put(c, [q[0] + x / d, q[1] + y / d, q[2] + z / d]);
    }
  }
}

/* ORBIT, theme: theories. The parts that are worked out, without any drawing, so the tests can
   run them on their own: the fate of the universe from the Friedmann equations, and the
   rotation of a galaxy with and without dark matter, and with MOND. */

import type { Bilingual } from "../shared/pages.ts";

// ---------- the fate of the universe ----------

/** One component of the universe: its density today as a share of the critical density (Ω),
    and how its pressure relates to its density (w): matter 0, radiation 1/3, a cosmological
    constant −1, curvature −1/3. With wa, w changes as the universe grows: w(a) = w + wa (1 − a),
    the form DESI fits (Chevallier–Polarski–Linder). */
interface Component {
  omega: number;
  w: number;
  wa?: number;
}

/** How a component's density has changed since today (1 today), at scale factor a. */
function density(c: Component, a: number): number {
  const wa = c.wa ?? 0;
  return a ** (-3 * (1 + c.w + wa)) * Math.exp(-3 * wa * (1 - a));
}

type Ending = "crunch" | "rip" | null;

export interface Fate {
  /** [time in billions of years from today, scale factor (1 today)] */
  points: [number, number][];
  /** Billions of years since the Big Bang, or null when there was none in the time asked. */
  age: number | null;
  ending: Ending;
  /** Billions of years from today until the ending. */
  endsIn: number | null;
}

interface FateOptions {
  /** The Hubble constant today, km/s/Mpc. */
  hubble?: number;
  components: Component[];
  /** How far back and forward to follow it, in billions of years. */
  from?: number;
  until?: number;
  step?: number;
}

/** 1/H0 in billions of years is GYR_PER_HUBBLE / H0 (km/s/Mpc). */
const GYR_PER_HUBBLE = 977.792;
const SMALLEST_SCALE = 1e-3;
const LARGEST_SCALE = 1e3;

/* The scale factor a (1 today) obeys ä = −(H0²/2) Σ Ω (1 + 3w) a^(−2−3w), starting from
   ȧ = H0 √(Σ Ω) today; this follows it backwards and forwards with Runge–Kutta. */
export function cosmicFate({
  hubble = 67.66,
  components,
  from = -15,
  until = 80,
  step = 0.01,
}: FateOptions): Fate {
  const h = hubble / GYR_PER_HUBBLE;
  const total = components.reduce((sum, c) => sum + c.omega, 0);
  // Curvature makes up the rest, so that Σ Ω = 1.
  const all =
    Math.abs(1 - total) > 1e-9 ? [...components, { omega: 1 - total, w: -1 / 3 }] : components;
  const acceleration = (a: number) =>
    -((h * h) / 2) *
    a *
    all.reduce(
      (sum, c) => sum + c.omega * (1 + 3 * (c.w + (c.wa ?? 0) * (1 - a))) * density(c, a),
      0,
    );
  const follow = (direction: 1 | -1) => {
    let a = 1;
    let v = h * Math.sqrt(all.reduce((sum, c) => sum + c.omega, 0));
    let t = 0;
    const points: [number, number][] = [[0, 1]];
    let end: "crunch" | "bang" | "rip" | null = null;
    const limit = Math.abs(direction > 0 ? until : from);
    while (Math.abs(t) < limit) {
      // Smaller steps where a changes fast.
      const dt =
        direction * step * Math.min(1, Math.max(0.02, a / Math.max(Math.abs(v), 1e-9) / 4));
      const k1a = v;
      const k1v = acceleration(a);
      const k2a = v + 0.5 * dt * k1v;
      const k2v = acceleration(Math.max(1e-6, a + 0.5 * dt * k1a));
      const k3a = v + 0.5 * dt * k2v;
      const k3v = acceleration(Math.max(1e-6, a + 0.5 * dt * k2a));
      const k4a = v + dt * k3v;
      const k4v = acceleration(Math.max(1e-6, a + dt * k3a));
      a += (dt / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
      v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      t += dt;
      if (a <= SMALLEST_SCALE) {
        end = direction > 0 ? "crunch" : "bang";
        points.push([t, 0]);
        break;
      }
      if (a >= LARGEST_SCALE) {
        end = "rip";
        break;
      }
      points.push([t, a]);
    }
    return { points, end, t };
  };
  const past = follow(-1);
  const future = follow(1);
  const ending = future.end === "crunch" || future.end === "rip" ? future.end : null;
  return {
    points: [...past.points.reverse(), ...future.points.slice(1)],
    age: past.end === "bang" ? -past.t : null,
    ending,
    endsIn: ending ? future.t : null,
  };
}

// ---------- galaxies: dark matter or modified gravity ----------

/** Newton's G in kpc (km/s)² per solar mass. */
const G = 4.30091e-6;
/** MOND's a0 in (km/s)²/kpc. */
export const MOND_A0 = 1.2e-10 / (1e6 / 3.0857e19);

/** Stars and gas as a Plummer sphere of mass M (solar masses) and scale b (kpc): the speed of
    an orbit at radius r (kpc), in km/s. */
export const newtonianSpeed = (r: number, mass = 6e10, scale = 3): number =>
  Math.sqrt((G * mass * r * r) / (r * r + scale * scale) ** 1.5);

/** MOND with the "simple" interpolating function: g = gN/2 + √(gN²/4 + gN·a0). */
export function mondSpeed(r: number, mass = 6e10, scale = 3): number {
  const vn = newtonianSpeed(r, mass, scale);
  const gn = (vn * vn) / r;
  return Math.sqrt((gn / 2 + Math.sqrt((gn * gn) / 4 + gn * MOND_A0)) * r);
}

/** A halo of dark matter (pseudo-isothermal) added to the stars and gas. */
export function darkMatterSpeed(
  r: number,
  mass = 6e10,
  scale = 3,
  haloSpeed = 160,
  core = 5,
): number {
  const halo = haloSpeed * haloSpeed * (1 - (core / r) * Math.atan(r / core));
  return Math.sqrt(newtonianSpeed(r, mass, scale) ** 2 + halo);
}

// ---------- a wormhole ----------

/** Flamm's paraboloid: the shape of space round a black hole of Schwarzschild radius rs, drawn
    as height over a plane: z = 2 √(rs (r − rs)). */
export const flammHeight = (r: number, rs = 1): number =>
  r < rs ? 0 : 2 * Math.sqrt(rs * (r - rs));

// ---------- the Hubble tension: measurements of H0 (km/s/Mpc) ----------

interface HubbleMeasurement {
  key: string;
  value: number;
  error: number;
  /** From the early universe (carried forward with the standard model), or measured today. */
  early: boolean;
  label: Bilingual;
}

export const HUBBLE_MEASUREMENTS: readonly HubbleMeasurement[] = [
  {
    key: "planck",
    value: 67.4,
    error: 0.5,
    early: true,
    label: ["Planck 2018: bakgrunnsstrålingen", "Planck 2018: the background radiation"],
  },
  {
    key: "desi",
    value: 68.52,
    error: 0.62,
    early: true,
    label: ["DESI 2024: galaksenes mønster og BBN", "DESI 2024: the pattern of galaxies and BBN"],
  },
  {
    key: "cchp",
    value: 69.96,
    error: 1.54,
    early: false,
    label: ["CCHP 2024: JWST, røde kjemper", "CCHP 2024: JWST, red giants"],
  },
  {
    key: "shoes",
    value: 73.04,
    error: 1.04,
    early: false,
    label: ["SH0ES 2022: cefeider og supernovaer", "SH0ES 2022: Cepheids and supernovae"],
  },
];

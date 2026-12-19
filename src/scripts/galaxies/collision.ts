/* ORBIT level 4: the Milky Way and Andromeda, a simplified simulation of what may happen.

   Units: kpc, Gyr, solar masses (G below). Frame: galactic, with the Sun at the origin as on
   the rest of the level; the scene draws it in megaparsecs.

   - The two galaxies are Hernquist spheres (masses from Sawala et al. 2025: the Milky Way 1.0,
     Andromeda 1.3 trillion suns), with scale lengths that give the measured rotation speeds
     (230 km/s at the Sun, 250 km/s 15 kpc out in Andromeda).
   - Andromeda comes towards us at 109.3 km/s (van der Marel et al. 2012). How fast it moves
     sideways is the big unknown: 17 km/s from Hubble (van der Marel et al. 2012), about 76 km/s
     from Gaia DR3 (Sawala et al. 2025). Its direction is not known well either; here it lies
     across the line between them, in the plane of the Milky Way.
   - When the dark haloes overlap, they slow each other down (dynamical friction, Chandrasekhar's
     formula), which is what lets galaxies merge at all.
   - The stars are test particles: they feel both galaxies but not each other. That is enough to
     show the tidal tails and bridges (Toomre and Toomre 1972), not the details.
   M33 and the Large Magellanic Cloud are left out; Sawala et al. find they change the odds
   (with all four, a merger within 10 billion years in just over half of the cases). */

export type Vector = [number, number, number];
type ReadonlyVector = readonly [number, number, number];

interface Galaxy {
  /** Solar masses. */
  readonly m: number;
  /** Hernquist scale length, kpc. */
  readonly a: number;
}

export const G = 4.49850215e-6; // kpc^3 / (M_sun Gyr^2)
export const KMS = 1.02271216; // 1 km/s in kpc/Gyr
export const MILKY_WAY = { m: 1.0e12, a: 17.5, centre: [8.2, 0, 0] } as const;
export const ANDROMEDA = { m: 1.3e12, a: 21.6, spin: [-0.4102, -0.7623, -0.5007] } as const;
export const RADIAL_SPEED = -109.3; // km/s, towards the Milky Way
export const MERGED = 10; // kpc: closer than this, the centres count as merged
export const TOUCH = 50; // kpc: closer than this, the discs meet

const vector = (f: (k: number) => number): Vector => [f(0), f(1), f(2)];
const dot = (a: ReadonlyVector, b: ReadonlyVector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a: ReadonlyVector) => Math.hypot(a[0], a[1], a[2]);
const normalise = (a: ReadonlyVector): Vector => {
  const l = length(a);
  return vector((k) => a[k] / l);
};
const cross = (a: ReadonlyVector, b: ReadonlyVector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// Hernquist: mass inside r, and the density at r.
const massIn = (g: Galaxy, r: number) => (g.m * r * r) / ((r + g.a) * (r + g.a));
const density = (g: Galaxy, r: number) =>
  (g.m * g.a) / (2 * Math.PI * Math.max(r, 0.1) * (r + g.a) ** 3);
const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * x);
  return (
    1 -
    t *
      (0.254829592 +
        t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
      Math.exp(-x * x)
  );
};

/** When something happened (Gyr from now), and how far apart the centres were (kpc). */
export interface Moment {
  t: number;
  d: number;
}

export interface Centres {
  /** Gyr between the steps. */
  dt: number;
  /** Number of steps. */
  n: number;
  /** The centres at each step, flat arrays of positions (kpc). */
  milkyWay: Float64Array;
  andromeda: Float64Array;
  /** Their velocities at the start (kpc/Gyr): the stars move along with their galaxy. */
  milkyWayVelocity: Vector;
  andromedaVelocity: Vector;
  /** When they first turn back, and how close they are then. */
  first: Moment;
  /** When the discs first meet, and when they merge (null if not). */
  touch: number | null;
  merged: number | null;
}

/* The two centres from now (t = 0) for `years` Gyr, every dt Gyr. andromeda: its position
   (kpc, galactic, from the Sun); sideways: its sideways speed in km/s. */
export function centres(
  andromeda: ReadonlyVector,
  sideways: number,
  years = 10,
  dt = 0.001,
  coulombLog = 3,
): Centres {
  const r0 = vector((k) => andromeda[k] - MILKY_WAY.centre[k]);
  const towards = normalise(r0);
  const side = normalise(cross([0, 0, 1], towards));
  const v0 = vector((k) => (RADIAL_SPEED * towards[k] + sideways * side[k]) * KMS);
  const total = MILKY_WAY.m + ANDROMEDA.m;
  let r = r0;
  let v = v0;
  const acceleration = (apart: Vector, closing: Vector): Vector => {
    const d = length(apart);
    const s = length(closing);
    // Each galaxy in the other's gravity (the mass of each inside the distance).
    const pull = (G * (massIn(MILKY_WAY, d) + massIn(ANDROMEDA, d))) / (d * d * d);
    // Dynamical friction on each in the other's halo, with the velocity spread of an isothermal
    // halo of the same circular speed.
    let friction = 0;
    for (const [host, satellite] of [
      [MILKY_WAY, ANDROMEDA],
      [ANDROMEDA, MILKY_WAY],
    ] as const) {
      const sigma = Math.sqrt((G * massIn(host, d)) / d / 2);
      const x = s / (Math.SQRT2 * sigma);
      friction +=
        (4 *
          Math.PI *
          G *
          G *
          satellite.m *
          coulombLog *
          density(host, d) *
          (erf(x) - ((2 * x) / Math.sqrt(Math.PI)) * Math.exp(-x * x))) /
        Math.max(s, 1) ** 3;
    }
    return vector((k) => -pull * apart[k] - friction * closing[k]);
  };
  const n = Math.round(years / dt) + 1;
  const milkyWay = new Float64Array(n * 3);
  const andromedaAt = new Float64Array(n * 3);
  let closest: Moment = { d: Infinity, t: 0 };
  let merged: number | null = null;
  let first: Moment | null = null;
  let touch: number | null = null;
  let wasClosing = true;
  for (let i = 0; i < n; i++) {
    // The centre of mass stays where it is.
    for (let k = 0; k < 3; k++) {
      const cm = MILKY_WAY.centre[k] + (ANDROMEDA.m / total) * r0[k];
      milkyWay[i * 3 + k] = cm - (ANDROMEDA.m / total) * r[k];
      andromedaAt[i * 3 + k] = cm + (MILKY_WAY.m / total) * r[k];
    }
    const d = length(r);
    const t = i * dt;
    if (d < closest.d && merged === null) closest = { d, t };
    const closing = dot(r, v) < 0;
    if (wasClosing && !closing && first === null) first = { d, t };
    wasClosing = closing;
    if (merged === null && d < MERGED) merged = t;
    if (touch === null && d < TOUCH) touch = t;
    // Leapfrog (with the friction's velocity taken at the half step).
    const a1 = acceleration(r, v);
    const half = vector((k) => v[k] + 0.5 * dt * a1[k]);
    r = vector((k) => r[k] + dt * half[k]);
    const a2 = acceleration(r, half);
    v = vector((k) => half[k] + 0.5 * dt * a2[k]);
  }
  return {
    dt,
    n,
    milkyWay,
    andromeda: andromedaAt,
    milkyWayVelocity: vector((k) => -(ANDROMEDA.m / total) * v0[k]),
    andromedaVelocity: vector((k) => (MILKY_WAY.m / total) * v0[k]),
    first: first ?? closest,
    touch,
    merged,
  };
}

export interface Stars {
  n: number;
  /** Positions (kpc) and velocities (kpc/Gyr), 3n each. */
  pos: Float32Array;
  vel: Float32Array;
  /** 0 for the Milky Way, 1 for Andromeda. */
  who: Uint8Array;
}

/* The stars: test particles in exponential discs (and a small bulge), on circular orbits in
   their galaxy at the start, which moves as centres() found. Particle 0 is the Sun. */
export function discs(sim: Centres, nMilkyWay = 9000, nAndromeda = 11000, seed = 3): Stars {
  const andromeda: Vector = [sim.andromeda[0], sim.andromeda[1], sim.andromeda[2]];
  let s = seed;
  const random = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const n = nMilkyWay + nAndromeda;
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3);
  const who = new Uint8Array(n);
  // The Milky Way turns clockwise seen from the north galactic pole: its spin points south.
  const galaxies = [
    {
      galaxy: MILKY_WAY,
      centre: MILKY_WAY.centre,
      spin: [0, 0, -1],
      scale: 3,
      edge: 15,
      count: nMilkyWay,
      velocity: sim.milkyWayVelocity,
    },
    {
      galaxy: ANDROMEDA,
      centre: andromeda,
      spin: ANDROMEDA.spin,
      scale: 5.5,
      edge: 25,
      count: nAndromeda,
      velocity: sim.andromedaVelocity,
    },
  ] as const;
  let i = 0;
  galaxies.forEach(({ galaxy, centre, spin, scale, edge, count, velocity }, index) => {
    const e1 = normalise(cross(spin, Math.abs(spin[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const e2 = cross(spin, e1);
    for (let j = 0; j < count; j++, i++) {
      let p: Vector;
      if (index === 0 && j === 0) {
        // The Sun: 8.2 kpc from the centre, moving towards galactic longitude 90.
        p = [0, 0, 0];
      } else {
        const bulge = random() < 0.12;
        const r = bulge
          ? 0.3 + 1.5 * Math.sqrt(-Math.log(1 - random() * 0.95))
          : Math.min(edge, -scale * Math.log(1 - random() * 0.99) + 0.5);
        const angle = random() * Math.PI * 2;
        const z = (random() - 0.5) * (bulge ? r : 0.4);
        p = vector(
          (k) => centre[k] + r * (Math.cos(angle) * e1[k] + Math.sin(angle) * e2[k]) + z * spin[k],
        );
      }
      const d = vector((k) => p[k] - centre[k]);
      const circular = Math.sqrt((G * massIn(galaxy, length(d))) / length(d));
      const direction = normalise(cross(spin, d));
      pos.set(p, i * 3);
      vel.set(
        vector((k) => direction[k] * circular + velocity[k]),
        i * 3,
      );
      who[i] = index;
    }
  });
  return { n, pos, vel, who };
}

/** One leapfrog step for the stars in the field of the two centres at a and b (kpc). */
export function stepStars(stars: Stars, a: ReadonlyVector, b: ReadonlyVector, dt: number): void {
  const { n, pos, vel } = stars;
  const field = [
    [MILKY_WAY, a],
    [ANDROMEDA, b],
  ] as const;
  const accelerationAt = (i: number, out: Vector) => {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    for (const [g, c] of field) {
      const dx = pos[i * 3] - c[0];
      const dy = pos[i * 3 + 1] - c[1];
      const dz = pos[i * 3 + 2] - c[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.05;
      const k = (G * g.m) / (d * (d + g.a) * (d + g.a));
      out[0] -= k * dx;
      out[1] -= k * dy;
      out[2] -= k * dz;
    }
  };
  const f: Vector = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    accelerationAt(i, f);
    for (let k = 0; k < 3; k++) vel[i * 3 + k] += 0.5 * dt * f[k];
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += dt * vel[i * 3 + k];
    accelerationAt(i, f);
    for (let k = 0; k < 3; k++) vel[i * 3 + k] += 0.5 * dt * f[k];
  }
}

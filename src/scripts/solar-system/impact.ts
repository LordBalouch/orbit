/* ORBIT, «Hva om?» on level 2: what if an asteroid hit the Earth?

   The physics, without any drawing, so the tests can run it in Node. It follows Collins, Melosh
   and Marcus (2005), "Earth Impact Effects Program: A Web-based computer program for
   calculating the regional environmental consequences of a meteoroid impact on Earth",
   Meteoritics & Planetary Science 40: 817–840. Equation numbers below are theirs.

   - Through the air: the object is slowed by drag, breaks up when the air pressure in front
     exceeds its strength, and spreads out like a pancake. If it spreads to seven times its size
     before it reaches the ground, it bursts in the air (as over Chelyabinsk in 2013 and Tunguska
     in 1908); if not, it hits the ground.
   - The crater: the transient crater from the pi-scaling of Schmidt and Housen, and the final
     crater, simple or complex.
   - The blast: the overpressure from a nuclear explosion of the same energy, scaled by the cube
     root of the energy (a 1 kt surface burst gives 75 kPa at 290 m). For a burst in the air the
     distance is measured from the burst, so the ground right below gets the pressure at that
     height. That is simpler than Collins' airburst model, but gives Chelyabinsk's broken windows.
   - The earthquake, and how often such an impact happens on Earth.

   It is a model with large uncertainty, the same as the web calculator. Over land, at 45°. */

export const KT = 4.184e12; // J in a kilotonne of TNT
const H = 8000;
const RHO0 = 1;
const CD = 2;
const FP = 7;
const G = 9.81;
const VESC = 11186;

// The air's density at height z (m), as in the paper: an exponential with 8 km scale height.
const air = (z: number) => RHO0 * Math.exp(-z / H);

export interface Impact {
  /** kg, J and megatonnes of TNT. */
  mass: number;
  energy: number;
  mt: number;
  /** How often an impact of this energy or more happens somewhere on Earth (years). */
  every: number;
  /** Height where it breaks up (m), or null when it stays whole. */
  breakup: number | null;
  /** Height of the burst in the air (m), when it bursts. */
  airburst?: number;
  /** Speed at the ground (m/s, 0 for an airburst), and its size there (m). */
  groundSpeed: number;
  spread: number;
  groundEnergy?: number;
  /** The final crater (m), whether it is simple, its depth (m), and the earthquake's magnitude. */
  craterSimple?: boolean;
  crater?: number;
  craterDepth?: number;
  magnitude?: number;
  /** The energy driving the blast (J), and the height it comes from (m). */
  blastEnergy: number;
  burstHeight: number;
}

/** L0: diameter (m), rho: density (kg/m³), v0: speed at the top of the air (m/s), angle: from
    the horizontal (°), rhoT: density of the ground (kg/m³). */
export function impact({
  L0,
  rho,
  v0,
  angle = 45,
  rhoT = 2500,
}: {
  L0: number;
  rho: number;
  v0: number;
  angle?: number;
  rhoT?: number;
}): Impact {
  const s = Math.sin((angle * Math.PI) / 180);
  const m = (Math.PI / 6) * rho * L0 ** 3;
  const E = 0.5 * m * v0 * v0;
  const mt = E / (KT * 1000);
  const out: Impact = {
    mass: m,
    energy: E,
    mt,
    // eq. 3: how often an impact of this energy or more happens somewhere on Earth (years)
    every: 109 * mt ** 0.78,
    breakup: null,
    groundSpeed: 0,
    spread: L0,
    blastEnergy: 0,
    burstHeight: 0,
  };

  // eq. 10 and 9: strength and whether it breaks up at all
  const Y = 10 ** (2.107 + 0.0624 * Math.sqrt(rho));
  const If = (4.07 * CD * H * Y) / (rho * L0 * v0 * v0 * s);
  let v = v0;
  let zb = 0;
  let L = L0;
  if (If >= 1) {
    // eq. 8: intact to the ground, slowed by drag only
    v = v0 * Math.exp((-3 * RHO0 * CD * H) / (4 * rho * L0 * s));
  } else {
    // eq. 11: where it breaks up, and its speed there
    const zs =
      -H * (Math.log(Y / (RHO0 * v0 * v0)) + 1.308 - 0.314 * If - 1.303 * Math.sqrt(1 - If));
    const vs = v0 * Math.exp((-3 * air(zs) * CD * H) / (4 * rho * L0 * s));
    out.breakup = zs;
    // eq. 13: how fast the pancake spreads, and eq. 18: where it has grown seven times
    const l = L0 * s * Math.sqrt(rho / (CD * air(zs)));
    zb = zs - 2 * H * Math.log(1 + (l / (2 * H)) * Math.sqrt(FP * FP - 1));
    const size = (z: number) =>
      L0 * Math.sqrt(1 + ((2 * H) / l) ** 2 * (Math.exp((zs - z) / (2 * H)) - 1) ** 2);
    // eq. 17: the speed at z, integrating the drag on the growing pancake
    const speedAt = (z: number) => {
      const steps = 400;
      const dz = (zs - z) / steps;
      let sum = 0;
      for (let k = 0; k < steps; k++) {
        const zz = z + (k + 0.5) * dz;
        sum += Math.exp((zs - zz) / H) * size(zz) ** 2 * dz;
      }
      return vs * Math.exp(((-3 / 4) * CD * air(zs) * sum) / (rho * L0 ** 3 * s));
    };
    if (zb > 0) {
      out.airburst = zb;
      v = speedAt(zb);
    } else {
      zb = 0;
      v = speedAt(0);
      L = size(0);
    }
  }
  out.groundSpeed = out.airburst ? 0 : v;
  out.spread = L;

  if (!out.airburst) {
    const Eg = 0.5 * m * v * v;
    out.groundEnergy = Eg;
    // eq. 21: transient crater; eq. 22 and 27: final crater, simple or complex (m)
    const Dtc =
      1.161 * (rho / rhoT) ** (1 / 3) * L0 ** 0.78 * v ** 0.44 * G ** -0.22 * s ** (1 / 3);
    const Dc = 3200;
    out.craterSimple = 1.25 * Dtc <= Dc;
    const crater = out.craterSimple ? 1.25 * Dtc : (1.17 * Dtc ** 1.13) / Dc ** 0.13;
    out.crater = crater;
    out.craterDepth = out.craterSimple ? 0.2 * crater : 294 * (crater / 1000) ** 0.301; // m
    // eq. 40: the earthquake, from the share of the energy that goes into the ground
    out.magnitude = 0.67 * Math.log10(Eg) - 5.87;
  }
  // The blast is driven by the energy released: all of it in an airburst, otherwise what is left at the ground.
  out.blastEnergy = out.airburst ? E - 0.5 * m * v * v : (out.groundEnergy ?? 0);
  out.burstHeight = out.airburst || 0;
  return out;
}

// eq. 54: overpressure (Pa) at distance R (m) from a burst of energy E (J).
export function overpressure(R: number, E: number): number {
  const r1 = R / Math.cbrt(E / KT);
  return ((75000 * 290) / (4 * r1)) * (1 + 3 * (290 / r1) ** 1.3);
}

/* The radius on the ground (m) within which the overpressure is at least p (Pa), for a burst
   at height z (m). 0 if the ground right below gets less. */
export function blastRadius(p: number, E: number, z = 0): number {
  const at = (r: number) => overpressure(Math.hypot(r, Math.max(z, 1)), E);
  if (at(0) < p) return 0;
  let lo = 0;
  let hi = 1;
  while (at(hi) >= p && hi < 4e7) hi *= 2;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (at(mid) >= p) lo = mid;
    else hi = mid;
  }
  return lo;
}

/* What the overpressures do (Glasstone and Dolan, 1977, for nuclear blasts): 20 psi flattens
   concrete buildings, 5 psi brings down most houses, 1 psi breaks windows and the glass hurts
   people, 0.1 psi breaks some large windows (as over Chelyabinsk). */
export const LEVELS = [
  { psi: 20, pa: 137900 },
  { psi: 5, pa: 34470 },
  { psi: 1, pa: 6895 },
  { psi: 0.1, pa: 690 },
];

// Speed at the top of the air from the speed far from the Earth (Sentry's v∞, km/s → m/s).
export const entrySpeed = (vinf: number): number => Math.sqrt((vinf * 1000) ** 2 + VESC ** 2);

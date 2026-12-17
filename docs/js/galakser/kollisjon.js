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

export const G = 4.49850215e-6; // kpc^3 / (M_sun Gyr^2)
export const KMS = 1.02271216; // 1 km/s in kpc/Gyr
export const MW = { m: 1.0e12, a: 17.5, c: [8.2, 0, 0] };
export const M31 = { m: 1.3e12, a: 21.6, spin: [-0.4102, -0.7623, -0.5007] };
export const V_RAD = -109.3; // km/s, towards the Milky Way
export const MERGED = 10; // kpc: closer than this, the centres count as merged
export const TOUCH = 50; // kpc: closer than this, the discs meet

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Hernquist: mass inside r, and the density at r.
const massIn = (g, r) => (g.m * r * r) / ((r + g.a) * (r + g.a));
const density = (g, r) => (g.m * g.a) / (2 * Math.PI * Math.max(r, 0.1) * (r + g.a) ** 3);
const erf = (x) => {
  const t = 1 / (1 + 0.3275911 * x);
  return 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
};

/* The two centres from now (t = 0) for `years` Gyr, every dt Gyr. m31: Andromeda's position
   (kpc, galactic, from the Sun); vt: its sideways speed in km/s. Returns { dt, n, mw, m31 } as flat
   arrays of positions, when they first turn back and how close they are then, when the discs
   first meet, and when they merge (null if not). */
export function centres(m31, vt, years = 10, dt = 0.001, lnL = 3) {
  const r0 = m31.map((x, k) => x - MW.c[k]);
  const rh = norm(r0), side = norm(cross([0, 0, 1], rh));
  const v0 = rh.map((x, k) => (V_RAD * x + vt * side[k]) * KMS);
  const M = MW.m + M31.m;
  let r = r0.slice(), v = v0.slice();
  const acc = (r, v) => {
    const d = Math.hypot(...r), s = Math.hypot(...v);
    // Each galaxy in the other's gravity (the mass of each inside the distance).
    const pull = (G * (massIn(MW, d) + massIn(M31, d))) / (d * d * d);
    // Dynamical friction on each in the other's halo, with the velocity spread of an
    // isothermal halo of the same circular speed.
    let fr = 0;
    for (const [host, sat] of [[MW, M31], [M31, MW]]) {
      const sig = Math.sqrt((G * massIn(host, d)) / d / 2), X = s / (Math.SQRT2 * sig);
      fr += (4 * Math.PI * G * G * sat.m * lnL * density(host, d) * (erf(X) - ((2 * X) / Math.sqrt(Math.PI)) * Math.exp(-X * X))) / Math.max(s, 1) ** 3;
    }
    return r.map((x, k) => -pull * x - fr * v[k]);
  };
  const n = Math.round(years / dt) + 1;
  const mw = new Float64Array(n * 3), an = new Float64Array(n * 3);
  let closest = { d: Infinity, t: 0 }, merged = null, first = null, touch = null, wasClosing = true;
  for (let i = 0; i < n; i++) {
    // The centre of mass stays where it is.
    for (let k = 0; k < 3; k++) {
      const cm = MW.c[k] + (M31.m / M) * r0[k];
      mw[i * 3 + k] = cm - (M31.m / M) * r[k];
      an[i * 3 + k] = cm + (MW.m / M) * r[k];
    }
    const d = Math.hypot(...r), t = i * dt;
    if (d < closest.d && merged == null) closest = { d, t };
    const closing = dot(r, v) < 0;
    if (wasClosing && !closing && first == null) first = { d, t };
    wasClosing = closing;
    if (merged == null && d < MERGED) merged = t;
    if (touch == null && d < TOUCH) touch = t;
    // Leapfrog (with the friction's velocity taken at the half step).
    const a1 = acc(r, v);
    const vh = v.map((x, k) => x + 0.5 * dt * a1[k]);
    r = r.map((x, k) => x + dt * vh[k]);
    const a2 = acc(r, vh);
    v = vh.map((x, k) => x + 0.5 * dt * a2[k]);
  }
  // Their velocities at the start (kpc/Gyr): the stars move along with their galaxy.
  const vmw = v0.map((x) => -(M31.m / M) * x), vm31 = v0.map((x) => (MW.m / M) * x);
  return { dt, n, mw, m31: an, vmw, vm31, first: first || closest, touch, merged };
}

/* The stars: n test particles in exponential discs (and a small bulge), on circular orbits in
   their galaxy at the start, which moves as centres() found. Particle 0 is the Sun. Returns
   positions and velocities (kpc, kpc/Gyr) and which galaxy each belongs to. */
export function discs(sim, nMw = 9000, nM31 = 11000, seed = 3) {
  const m31 = [sim.m31[0], sim.m31[1], sim.m31[2]];
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = nMw + nM31, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), who = new Uint8Array(n);
  // The Milky Way turns clockwise seen from the north galactic pole: its spin points south.
  const gals = [[MW, MW.c, [0, 0, -1], 3, 15, nMw, sim.vmw], [M31, m31, M31.spin, 5.5, 25, nM31, sim.vm31]];
  let i = 0;
  gals.forEach(([g, c, spin, h, rmax, count, vg], gi) => {
    const e1 = norm(cross(spin, Math.abs(spin[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), e2 = cross(spin, e1);
    for (let j = 0; j < count; j++, i++) {
      let r, p;
      if (gi === 0 && j === 0) {
        // The Sun: 8.2 kpc from the centre, moving towards galactic longitude 90.
        p = [0, 0, 0];
        r = 8.2;
      } else {
        const bulge = rnd() < 0.12;
        r = bulge ? 0.3 + 1.5 * Math.sqrt(-Math.log(1 - rnd() * 0.95)) : Math.min(rmax, -h * Math.log(1 - rnd() * 0.99) + 0.5);
        const a = rnd() * Math.PI * 2, z = (rnd() - 0.5) * (bulge ? r : 0.4);
        p = [0, 1, 2].map((k) => c[k] + r * (Math.cos(a) * e1[k] + Math.sin(a) * e2[k]) + z * spin[k]);
      }
      const d = p.map((x, k) => x - c[k]), dl = Math.hypot(...d);
      const vc = Math.sqrt((G * massIn(g, dl)) / dl);
      const dir = norm(cross(spin, d));
      pos.set(p, i * 3);
      vel.set(dir.map((x, k) => x * vc + vg[k]), i * 3);
      who[i] = gi;
    }
  });
  return { n, pos, vel, who };
}

// One leapfrog step for the stars in the field of the two centres at a and b (kpc).
export function stepStars(st, a, b, dt) {
  const { n, pos, vel } = st;
  const accAt = (i, out) => {
    out[0] = out[1] = out[2] = 0;
    for (const [g, c] of [[MW, a], [M31, b]]) {
      const dx = pos[i * 3] - c[0], dy = pos[i * 3 + 1] - c[1], dz = pos[i * 3 + 2] - c[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.05;
      const k = (G * g.m) / (d * (d + g.a) * (d + g.a));
      out[0] -= k * dx;
      out[1] -= k * dy;
      out[2] -= k * dz;
    }
  };
  const f = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    accAt(i, f);
    for (let k = 0; k < 3; k++) vel[i * 3 + k] += 0.5 * dt * f[k];
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += dt * vel[i * 3 + k];
    accAt(i, f);
    for (let k = 0; k < 3; k++) vel[i * 3 + k] += 0.5 * dt * f[k];
  }
}

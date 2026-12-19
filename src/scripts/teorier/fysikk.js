/* ORBIT, theme: theories. The parts that are worked out, without any drawing, so the tests can
   run them in Node: the fate of the universe from the Friedmann equations, and the rotation of
   a galaxy with and without dark matter, and with MOND. */

// ---------- the fate of the universe ----------
/* Each component: density today as a share of the critical density (Ω), and how pressure
   relates to density (w): matter 0, radiation 1/3, a cosmological constant −1, curvature −1/3.
   The scale factor a (1 today) obeys ä = −(H0²/2) Σ Ω (1 + 3w) a^(−2−3w), starting from
   ȧ = H0 √(Σ Ω) today. Time in billions of years (Gyr) from today. */
export const GYR = 977.792; // 1/H0 in Gyr is GYR / H0 (km/s/Mpc)
export function fate({ H0 = 67.66, parts, tMin = -15, tMax = 80, step = 0.01 }) {
  const h = H0 / GYR, total = parts.reduce((s, p) => s + p.O, 0);
  // Curvature makes up the rest, so that Σ Ω = 1.
  const all = Math.abs(1 - total) > 1e-9 ? [...parts, { O: 1 - total, w: -1 / 3 }] : parts;
  const acc = (a) => -(h * h / 2) * all.reduce((s, p) => s + p.O * (1 + 3 * p.w) * a ** (-2 - 3 * p.w), 0);
  const run = (dir) => {
    let a = 1, v = h * Math.sqrt(all.reduce((s, p) => s + p.O, 0)), t = 0;
    const pts = [[0, 1]];
    let end = null;
    while (Math.abs(t) < Math.abs(dir > 0 ? tMax : tMin)) {
      // smaller steps where a changes fast
      const dt = dir * step * Math.min(1, Math.max(0.02, a / Math.max(Math.abs(v), 1e-9) / 4));
      const k1a = v, k1v = acc(a);
      const k2a = v + 0.5 * dt * k1v, k2v = acc(Math.max(1e-6, a + 0.5 * dt * k1a));
      const k3a = v + 0.5 * dt * k2v, k3v = acc(Math.max(1e-6, a + 0.5 * dt * k2a));
      const k4a = v + dt * k3v, k4v = acc(Math.max(1e-6, a + dt * k3a));
      a += (dt / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
      v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      t += dt;
      if (a <= 1e-3) {
        end = dir > 0 ? "crunch" : "bang";
        pts.push([t, 0]);
        break;
      }
      if (a >= 1e3) {
        end = "rip";
        break;
      }
      pts.push([t, a]);
    }
    return { pts, end, t };
  };
  const past = run(-1), future = run(1);
  return {
    pts: [...past.pts.reverse(), ...future.pts.slice(1)],
    age: past.end === "bang" ? -past.t : null,
    end: future.end,
    tEnd: future.end ? future.t : null,
  };
}

// ---------- galaxies: dark matter or modified gravity ----------
const G = 4.30091e-6; // kpc (km/s)² per solar mass
export const A0 = 1.2e-10 / (1e6 / 3.0857e19); // MOND's a0 in (km/s)²/kpc
// Stars and gas as a Plummer sphere: mass M (solar masses), scale b (kpc). r in kpc, v in km/s.
export const newton = (r, M = 6e10, b = 3) => Math.sqrt((G * M * r * r) / (r * r + b * b) ** 1.5);
// MOND with the "simple" interpolating function: g = gN/2 + √(gN²/4 + gN·a0).
export function mond(r, M = 6e10, b = 3) {
  const vn = newton(r, M, b), gn = (vn * vn) / r;
  return Math.sqrt((gn / 2 + Math.sqrt((gn * gn) / 4 + gn * A0)) * r);
}
// A halo of dark matter (pseudo-isothermal) added to the stars and gas.
export function dark(r, M = 6e10, b = 3, vHalo = 160, rc = 5) {
  const vh2 = vHalo * vHalo * (1 - (rc / r) * Math.atan(r / rc));
  return Math.sqrt(newton(r, M, b) ** 2 + vh2);
}

// ---------- a wormhole ----------
// Flamm's paraboloid: the shape of space round a black hole of Schwarzschild radius rs,
// drawn as height z over a plane: z = 2 √(rs (r − rs)).
export const flamm = (r, rs = 1) => (r < rs ? 0 : 2 * Math.sqrt(rs * (r - rs)));

// ---------- the Hubble tension: measurements of H0 (km/s/Mpc) ----------
export const H0_MEASURED = [
  { key: "planck", value: 67.4, err: 0.5, early: true, no: "Planck 2018: bakgrunnsstrålingen", en: "Planck 2018: the background radiation" },
  { key: "desi", value: 68.52, err: 0.62, early: true, no: "DESI 2024: galaksenes mønster og BBN", en: "DESI 2024: the pattern of galaxies and BBN" },
  { key: "cchp", value: 69.96, err: 1.54, early: false, no: "CCHP 2024: JWST, røde kjemper", en: "CCHP 2024: JWST, red giants" },
  { key: "shoes", value: 73.04, err: 1.04, early: false, no: "SH0ES 2022: cefeider og supernovaer", en: "SH0ES 2022: Cepheids and supernovae" },
];

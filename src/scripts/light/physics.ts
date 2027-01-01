/* ORBIT, theme: light. The sums behind the cards: the glow of a hot body (Planck) and the
   colour the eye sees in it, the wobble a planet gives its star (Doppler), and how many photons
   from a star land in your eye. */

const H = 6.62607015e-34; // J s
const C = 299_792_458; // m/s
const K = 1.380649e-23; // J/K
const G = 6.674e-11;
export const SUN_KG = 1.989e30;
export const JUPITER_KG = 1.898e27;
export const EARTH_KG = 5.972e24;

/** Wien's law: the wavelength (m) where a body at temperature T (K) glows brightest. */
export const peakMetres = (kelvin: number): number => 2.897771955e-3 / kelvin;

/** Planck's law: how brightly a body at T glows at one wavelength (W per m² per sr per m). */
export function planck(metres: number, kelvin: number): number {
  const x = (H * C) / (metres * K * kelvin);
  if (x > 700) return 0;
  return (2 * H * C * C) / metres ** 5 / Math.expm1(x);
}

/** A half-bell with a different width on each side, for the fit of the eye's colour curves. */
function lobe(nm: number, mu: number, left: number, right: number): number {
  const s = nm < mu ? left : right;
  return Math.exp(-0.5 * ((nm - mu) / s) ** 2);
}

/** The eye's three colour curves (CIE 1931), as fitted by Wyman, Sloan and Shirley (2013). */
function eyeCurves(nm: number): [x: number, y: number, z: number] {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31.0) +
      0.362 * lobe(nm, 442.0, 16.0, 26.7) -
      0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
  ];
}

const encode = (v: number): number =>
  Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));

/** The colour of a hot body as red, green and blue from 0 to 255, at its brightest. */
export function glowColour(kelvin: number): [r: number, g: number, b: number] {
  let [x, y, z] = [0, 0, 0];
  for (let nm = 380; nm <= 780; nm += 5) {
    const power = planck(nm * 1e-9, kelvin);
    const [cx, cy, cz] = eyeCurves(nm);
    x += power * cx;
    y += power * cy;
    z += power * cz;
  }
  const rgb = [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ].map((v) => Math.max(0, v));
  const top = Math.max(...rgb) || 1;
  const [r, g, b] = rgb.map((v) => encode(v / top));
  return [r, g, b];
}

/** How much more a square metre of the body gives off than a square metre of the Sun. */
export const powerVsSun = (kelvin: number): number => (kelvin / 5772) ** 4;

/**
 * How fast a star moves towards us and away (m/s, the top of the curve) because a planet pulls
 * it around, for an orbit seen edge on and round: K = (2πG/P)^(1/3) m / (M + m)^(2/3).
 */
export function wobbleSpeed(planetKg: number, starKg: number, periodDays: number): number {
  const p = periodDays * 86_400;
  return ((2 * Math.PI * G) / p) ** (1 / 3) * (planetKg / (starKg + planetKg) ** (2 / 3));
}

/** How far a line at `nm` moves (nm) when the source comes towards us (−) or goes (+) at v m/s. */
export const lineShift = (nm: number, speed: number): number => (nm * speed) / C;

/** Photons a second through a pupil 7 mm wide from a star of magnitude m (V band). */
export function photonsPerSecond(magnitude: number, pupilMm = 7): number {
  // A star of magnitude 0 gives about 1 000 photons per cm² a second per ångström at 550 nm,
  // over the 880 Å of the V band.
  const perCm2 = 1000 * 880 * 10 ** (-0.4 * magnitude);
  const area = Math.PI * (pupilMm / 20) ** 2;
  return perCm2 * area;
}

/** The colour of pure light at one wavelength (nm), as the screen can best show it. */
export function spectralColour(nm: number): string {
  const [x, y, z] = eyeCurves(nm);
  const rgb = [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ].map((v) => Math.max(0, v));
  const top = Math.max(...rgb) || 1;
  // Fade towards the ends, where the eye barely sees.
  const fade = Math.min(1, Math.max(0.25, y / 0.2 + 0.25));
  const [r, g, b] = rgb.map((v) => encode((v / top) * fade));
  return `rgb(${r},${g},${b})`;
}

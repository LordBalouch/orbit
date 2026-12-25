import { orbitSpeed, sStar } from "../src/scripts/black-holes/physics.ts";
import {
  SAGITTARIUS,
  galaxyHoles,
  kindOf,
  mergers,
  orbitVectors,
  parseGaia,
  sStars,
  skyBasis,
} from "./black-holes.ts";

export const S2_ROW =
  "Star\tf_Star\ta\te\ti\tOmega\tw\tTp\tPer\tSpT\tKmag\n\t\tarcsec\t\tdeg\tdeg\tdeg\tyr\tyr\t\tmag\n----\t-\t---\t---\t---\t---\t---\t---\t---\t-\t---\nS2\t\t0.1255\t0.8839\t134.18\t226.94\t65.51\t2002.33\t16.00\te\t13.95\n";

const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const expectClose = (value: number, want: number, within: number) =>
  expect(Math.abs(value - want)).toBeLessThan(within);

test("the sky frame points at the galactic centre", () => {
  const [north, east, away] = skyBasis(SAGITTARIUS.ra, SAGITTARIUS.dec);
  // Sagittarius A* is almost exactly towards galactic longitude 0, latitude 0.
  expectClose(away[0], 1, 2e-3);
  for (const [a, b] of [
    [north, east],
    [north, away],
    [east, away],
  ])
    expectClose(dot(a, b), 0, 1e-12);
  for (const v of [north, east, away]) expectClose(dot(v, v), 1, 1e-12);
});

test("the orbit vectors are orthonormal", () => {
  const [p, q] = orbitVectors(134.18, 226.94, 65.51, skyBasis(SAGITTARIUS.ra, SAGITTARIUS.dec));
  expectClose(dot(p, p), 1, 1e-12);
  expectClose(dot(q, q), 1, 1e-12);
  expectClose(dot(p, q), 0, 1e-12);
});

test("S2: closest approach and top speed", () => {
  const [s2] = sStars(S2_ROW);
  // 0.1255 arcsec at 8.32 kpc is 1044 AU; it comes within 121 AU, about three times Pluto's
  // distance from the Sun, and reaches about 7 700 km/s (2.6 % of light speed; GRAVITY measured
  // 7 650 km/s at the 2018 pericentre).
  expectClose(s2.a, 1044.2, 0.1);
  expectClose(s2.pericentre, 121.2, 0.1);
  expectClose(s2.topSpeed / 7650, 1, 0.02);
  expectClose(Math.hypot(...sStar(s2, s2.pericentreYear)), s2.pericentre, 0.01);
  expectClose(
    Math.hypot(...sStar(s2, s2.pericentreYear + s2.period / 2)) / (s2.a * (1 + s2.e)),
    1,
    1e-6,
  );
  // The 2018 pericentre.
  expectClose(s2.pericentreYear + s2.period, 2018.33, 0.01);
  expect(s2.kind).toBe("early");
});

test("the speed is vis-viva", () => {
  // The Earth: 29.78 km/s at 1 AU round one solar mass.
  expectClose(orbitSpeed(1, 1, 1), 29.78, 0.01);
});

test("galaxy masses mark upper limits", () => {
  const text =
    "Name\tDist\tlogBHMass\tE_logBHMass\te_logBHMass\tlogsigma\tMeth\t_RA\t_DE\n\tMpc\t\t\t\t\t\tdeg\tdeg\n" +
    "---\t---\t---\t---\t---\t---\t---\t---\t---\n" +
    "NGC4486\t16.7\t9.58\t0.10\t0.10\t2.47\tgas\t187.70593\t+12.39112\n" +
    "NGC0205\t0.7\t0.00\t4.34\t0.00\t \tstar\t010.09198\t+41.68530\n" +
    "NGC0300\t2.2\t2.00\t3.00\t2.00\t1.12\tstar\t013.72283\t-37.68439\n";
  const rows = Object.fromEntries(galaxyHoles(text).map((b) => [b.name, b]));
  expect(rows.M87.logMass).toBe(9.58);
  expect(rows.M87.upperLimit).toBe(false);
  expect(rows.M87.logSigma).toBe(2.47);
  expect(rows["NGC 205"].logSigma).toBeUndefined();
  expect([rows["NGC 205"].upperLimit, rows["NGC 205"].logMass]).toEqual([true, 4.34]);
  expect([rows["NGC 300"].upperLimit, rows["NGC 300"].logMass]).toEqual([true, 5]);
  expectClose(Math.hypot(...rows.M87.position) / 16.7, 1, 1e-3);
});

test("mergers and their kinds", () => {
  expect([kindOf(35, 30), kindOf(8, 1.4), kindOf(1.46, 1.27)]).toEqual(["BBH", "NSBH", "BNS"]);
  const events = {
    "GW150914-v3": {
      commonName: "GW150914",
      mass_1_source: 34.6,
      mass_2_source: 30,
      final_mass_source: 61.5,
      luminosity_distance: 440,
      redshift: 0.09,
      chirp_mass_source: 28.6,
      network_matched_filter_snr: 26,
      "catalog.shortName": "GWTC-2.1-confident",
    },
    GW200105: { commonName: "GW200105", mass_1_source: null, luminosity_distance: null },
  };
  const m = mergers({ events });
  expect([m.name, m.date, m.kind]).toEqual([["GW150914"], ["2015-09-14"], ["BBH"]]);
});

test("Gaia's source ids survive as text", () => {
  const answer = parseGaia('{"data": [[4373465352415301632, 262.17, -0.58]]}');
  expect(answer.data[0][0]).toBe("4373465352415301632");
  expect(answer.data[0][1]).toBe(262.17);
});

import { readdirSync, readFileSync } from "node:fs";
import {
  LEGACY_RUNG_KEYS,
  RUNGS,
  SUPERNOVA_MAGNITUDE,
  V1,
  ARISTARCHUS_DEG,
  AU_KM,
  ENCKE_AU_KM,
  auFromGap,
  chordGapArcsec,
  STADION_KM,
  TRUE_HALF_MOON_DEG,
  apparentMagnitude,
  circumferenceStadia,
  coinKm,
  distanceLy,
  echoKm,
  hubbleLy,
  leavitt,
  parallaxArcsec,
  shifted,
  sunOverMoon,
} from "./ladder.ts";

test("the transit of Venus: the gap between the chords gives the distance to the Sun", () => {
  const gap = chordGapArcsec(AU_KM); // 10,000 km seen from 1 AU, times 2.61
  expect(gap).toBeGreaterThan(35);
  expect(gap).toBeLessThan(37);
  expect(auFromGap(gap)).toBeCloseTo(AU_KM, -3);
  expect(auFromGap(chordGapArcsec(ENCKE_AU_KM)) / 1e6).toBeCloseTo(153.3, 3);
});

test("antiquity: Eratosthenes and Aristarchus", () => {
  expect(circumferenceStadia(7.2)).toBeCloseTo(250_000);
  expect(circumferenceStadia(7.2) * STADION_KM).toBeCloseTo(39_375);
  expect(sunOverMoon(ARISTARCHUS_DEG)).toBeCloseTo(19.1, 1);
  expect(sunOverMoon(TRUE_HALF_MOON_DEG)).toBeGreaterThan(385);
  expect(sunOverMoon(TRUE_HALF_MOON_DEG)).toBeLessThan(395); // 149.6 million km / 384,400 km
});

test("each rung gives the known distance", () => {
  expect(echoKm(2.5)).toBeCloseTo(374_741, -2); // 2.5 s there and back
  expect(parallaxArcsec(4.2465)).toBeCloseTo(0.768, 2); // Gaia: 768.07 mas
  const coin = coinKm(parallaxArcsec(4.2465));
  expect(coin).toBeGreaterThan(5);
  expect(coin).toBeLessThan(6);
  const andromeda = distanceLy(V1.magnitude, leavitt(V1.days)); // about 2.5 million light years
  expect(andromeda).toBeGreaterThan(2.2e6);
  expect(andromeda).toBeLessThan(2.7e6);
  expect(leavitt(10)).toBeCloseTo(-4.05);
  const supernova = apparentMagnitude(SUPERNOVA_MAGNITUDE, 1e9); // a billion light years away
  expect(supernova).toBeGreaterThan(17.5);
  expect(supernova).toBeLessThan(19);
  expect(distanceLy(apparentMagnitude(SUPERNOVA_MAGNITUDE, 3e8), SUPERNOVA_MAGNITUDE)).toBeCloseTo(
    3e8,
    -1,
  );
  const coma = hubbleLy(0.0231, 70); // the Coma Cluster
  expect(coma).toBeGreaterThan(3.0e8);
  expect(coma).toBeLessThan(3.4e8);
  expect(shifted(656.3, 1)).toBeCloseTo(1312.6);
});

test("the rungs overlap and climb", () => {
  expect(RUNGS.map((r) => r.key)).toEqual([
    "ancient",
    "laser",
    "transit",
    "parallax",
    "cepheids",
    "supernovae",
    "redshift",
    "ruler",
  ]);
  for (const [low, high] of RUNGS.slice(1).map((r, i) => [RUNGS[i], r])) {
    expect(high.near).toBeGreaterThan(low.near);
    expect(high.far).toBeGreaterThanOrEqual(low.far);
  }
  // From parallax up, each rung is calibrated where it overlaps the one below.
  for (const [low, high] of RUNGS.slice(4).map((r, i) => [RUNGS[i + 3], r])) {
    expect(high.near, `${low.key} to ${high.key}`).toBeLessThan(low.far);
  }
});

test("the links lead to pages and rungs that exist", () => {
  const dir = new URL("../../pages/", import.meta.url);
  const pages = new Set(readdirSync(dir).map((f) => f.replace(/\.astro$/, ".html")));
  for (const rung of RUNGS) expect(pages).toContain(rung.href.split("#")[0]);
  const keys = RUNGS.map((r) => r.key);
  for (const key of Object.values(LEGACY_RUNG_KEYS)) expect(keys).toContain(key);
  const menu = readFileSync(new URL("../shared/pages.ts", import.meta.url), "utf8");
  expect(menu).toContain('href: "distances.html"');
});

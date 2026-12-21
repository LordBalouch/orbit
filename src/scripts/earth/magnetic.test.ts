import { readFileSync } from "node:fs";
import {
  MagneticField,
  coefficients,
  declination,
  dipPole,
  dipoleAxis,
  inclination,
  strength,
  type Igrf,
} from "./magnetic.ts";

const igrf = JSON.parse(readFileSync("public/data/earth/igrf.json", "utf8")) as Igrf;
const at = (year: number) => new MagneticField(coefficients(igrf, year), igrf.n);

test("the compass in Oslo in 2025", () => {
  const f = at(2025).at(59.91, 10.75);
  expect(declination(f)).toBeGreaterThan(3);
  expect(declination(f)).toBeLessThan(6);
  expect(inclination(f)).toBeGreaterThan(73);
  expect(inclination(f)).toBeLessThan(76);
  expect(strength(f)).toBeGreaterThan(49000);
  expect(strength(f)).toBeLessThan(53000);
});

test("the field is weakest over the South Atlantic", () => {
  const f = at(2025);
  expect(strength(f.at(-26, -55))).toBeLessThan(24000);
  expect(strength(f.at(-70, 140))).toBeGreaterThan(60000);
});

test("the north dip pole has wandered from Canada towards Siberia", () => {
  const [lon1900, lat1900] = dipPole(at(1900), [-96, 70]);
  expect(lat1900).toBeGreaterThan(68);
  expect(lat1900).toBeLessThan(73);
  expect(lon1900).toBeGreaterThan(-100);
  expect(lon1900).toBeLessThan(-93);
  const [lon2025, lat2025] = dipPole(at(2025), [140, 86]);
  expect(lat2025).toBeGreaterThan(84.5);
  expect(lon2025).toBeGreaterThan(110);
});

test("the dipole axis comes out near Greenland", () => {
  const [lon, lat] = dipoleAxis(coefficients(igrf, 2025));
  expect(lat).toBeGreaterThan(80);
  expect(lat).toBeLessThan(81.5);
  expect(lon).toBeGreaterThan(-75);
  expect(lon).toBeLessThan(-70);
});

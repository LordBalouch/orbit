import { existsSync, readFileSync, statSync } from "node:fs";
import { comoving } from "../src/scripts/cosmos/cosmology.ts";
import {
  OUT,
  abellId,
  abellPart,
  buildErass,
  buildQuasars,
  buildSupernovae,
  famousX,
} from "./cosmos.ts";
import { equatorialToGalactic } from "./shared/sky.ts";
import { vizierRows } from "./shared/vizier.ts";

test("galactic coordinates", () => {
  const [lon, lat] = equatorialToGalactic(266.40499, -28.93617); // Sgr A*, the centre of the Milky Way
  expect(Math.min(lon, 360 - lon)).toBeLessThan(1e-3);
  expect(Math.abs(lat)).toBeLessThan(1e-3);
  expect(equatorialToGalactic(192.85948, 27.12825)[1]).toBeCloseTo(90); // the galactic north pole
  const [comaLon, comaLat] = equatorialToGalactic(194.9529, 27.9806); // the Coma cluster
  expect(Math.abs(comaLon - 58.1)).toBeLessThan(0.2);
  expect(Math.abs(comaLat - 88.0)).toBeLessThan(0.1);
});

test("Abell names", () => {
  for (const name of ["ABELL 426", "A0426B", "A426"]) expect(abellId(name)).toBe("A0426");
  expect(abellId("RXC J1259.7+2756")).toBe("");
  expect(abellPart("A3558 (B)")).toBe("B");
  expect(abellPart("A3558C")).toBe("C");
  // No letter, or A, is the main part.
  expect(abellPart("A1656")).toBe("");
  expect(abellPart("A2151a")).toBe("");
  expect(famousX("1ES0657-558, Bullet")).toEqual(["Kulehopen", "Bullet Cluster"]);
  expect(famousX("RXC J0000.1+0816")).toBeNull();
});

test("quasars are packed in eight bytes", () => {
  const text = [
    "z\t_Glon\t_Glat",
    "\tdeg\tdeg",
    "---\t---\t---",
    "2.0\t10\t20",
    "0.01\t0\t0",
    "7.0\t200\t-45",
    "\t1\t1",
    "6.1\t90\t0",
  ].join("\n");
  const { data, summary } = buildQuasars(vizierRows(text), 1);
  // Too close (0.01) and no redshift are dropped; everything beyond 5 is kept besides the sample.
  expect(summary).toMatchObject({ total: 3, beyond5: 2, sample: 2 });
  const view = new DataView(data.buffer);
  expect([view.getUint16(6, true) / 2000, view.getUint16(14, true) / 2000]).toEqual([6.1, 7.0]);
  const [x, y, z] = [0, 2, 4].map((o) => view.getInt16(o, true) / 2);
  expect(Math.abs(Math.hypot(x, y, z) - comoving(6.1))).toBeLessThan(1);
  expect(Math.abs(x)).toBeLessThan(1); // l = 90
  expect(Math.abs(z)).toBeLessThan(1);
  expect(y).toBeGreaterThan(0);
});

const read = (name: string) => JSON.parse(readFileSync(`${OUT}${name}`, "utf8"));

describe.runIf(existsSync(`${OUT}meta.json`))("the built files", () => {
  test("hang together", () => {
    const meta = read("meta.json");
    const clusters = read("clusters.json");
    for (const key of ["x", "y", "z", "redshift", "mass", "catalogue", "name"])
      expect(clusters[key]).toHaveLength(meta.clusters);
    expect(meta.perCatalogue.reduce((a: number, b: number) => a + b)).toBe(meta.clusters);
    expect(statSync(`${OUT}quasars.bin`).size).toBe(8 * meta.quasars.sample);
    for (const name of ["Comahopen", "Virgohopen", "Kulehopen", "Perseushopen"])
      expect(clusters.name).toContain(name);
    expect(read("superclusters.json").map((s: { nameEn: string }) => s.nameEn)).toContain(
      "Shapley Supercluster",
    );
  });
});

test("eRASS1 keeps where each cluster is and its redshift", () => {
  const text = [
    "zBest\tM500\t_Glon\t_Glat",
    "\t1e13Msun\tdeg\tdeg",
    "---\t---\t---\t---",
    "0.1234\t5\t200.04\t-30.06",
    "\t5\t210\t10",
    "0.5\t\t300\t40",
  ].join("\n");
  expect(buildErass(vizierRows(text))).toEqual({ l: [200, 300], b: [-30.1, 40], z: [0.123, 0.5] });
});

test("supernovae once each, without calibrators", () => {
  const text = [
    "CID IDSURVEY zHD MU_SH0ES MU_SH0ES_ERR_DIAG IS_CALIBRATOR",
    "2011fe 51 0.00122 28.99 1.5 1",
    "b 4 0.5 42.3 0.15 0",
    "a 1 0.02 34.91234 0.2 0",
    "a 5 0.02 34.95 0.21 0",
    "c 1 0.009 33 0.3 0",
  ].join("\n");
  expect(buildSupernovae(text)).toEqual({ z: [0.02, 0.5], mu: [34.912, 42.3], err: [0.2, 0.15] });
});

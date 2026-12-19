import { existsSync, readFileSync } from "node:fs";
import {
  GROUPS,
  LIGHT_SPEED_KMS,
  OUT,
  groupOf,
  lookbackMyr,
  nearbyName,
  redshiftDistance,
  surveyName,
} from "./galaxies.ts";
import { galacticXyz } from "./shared/sky.ts";
import { vizierRows } from "./shared/vizier.ts";

test("VizieR rows skip comments, units and dashes", () => {
  const text =
    "#comment\n\nID\tcz\tCAT\n \tkm/s\t \n----\t---\t---\nA1\t 1307\tMESSIER_087\nA2\t-300\tNGC_0253\n";
  expect(vizierRows(text)).toEqual([
    { ID: "A1", cz: "1307", CAT: "MESSIER_087" },
    { ID: "A2", cz: "-300", CAT: "NGC_0253" },
  ]);
  expect(vizierRows("#only comments\n")).toEqual([]);
  // Pipe-separated answers (the wrong format) are refused, not misread.
  expect(vizierRows("a|b\nx|y\n---|---\n1|2\n")).toEqual([]);
});

test("names from the catalogues", () => {
  expect(surveyName("MESSIER_031")).toBe("M31");
  expect(surveyName("MESSIER_051a")).toBe("M51a");
  expect(surveyName("NGC_6166_NED01")).toBe("NGC 6166");
  expect(surveyName("ESO_137-_G_006")).toBe("ESO 137-G006");
  expect(surveyName("12593570+2757333")).toBe("");
  expect(surveyName("g1036428-273140")).toBe("");
  expect(nearbyName("MESSIER031")).toEqual(["Andromedagalaksen", "Andromeda Galaxy"]);
  expect(nearbyName("NGC0185")).toEqual(["NGC 185", "NGC 185"]);
  expect(nearbyName("MESSIER032")).toEqual(["M32", "Messier 32"]);
  expect(nearbyName("WLM")).toEqual(["WLM", "WLM"]);
});

const groupName = (t: number | null) => GROUPS[groupOf(t)];

test("galaxy types from the T-type", () => {
  expect([3, -5, -3, 10, 98, null].map(groupName)).toEqual([
    "Spiraler",
    "Elliptiske",
    "Linseformede og sfæroidale",
    "Irregulære",
    "Ukjent type",
    "Ukjent type",
  ]);
});

test("distance and light travel time from the redshift", () => {
  // Flat universe, H0 = 70, 30 % matter: the usual calculators give 418 Mpc and 1.30 Gyr at z = 0.1.
  expect(Math.abs(redshiftDistance(0.1 * LIGHT_SPEED_KMS) - 418.5)).toBeLessThan(0.5);
  expect(Math.abs(lookbackMyr(0.1 * LIGHT_SPEED_KMS) - 1301)).toBeLessThan(3);
  // Close by, Hubble's law: d = cz / H0, and the light time is the distance over c.
  expect(Math.abs(redshiftDistance(700) / 10 - 1)).toBeLessThan(2e-3);
  expect(Math.abs(lookbackMyr(700) / (10 * 3.2616) - 1)).toBeLessThan(3e-3);
});

test("galactic coordinates in space", () => {
  const [x, y, z] = galacticXyz(0, 0, 8.2);
  expect(x).toBeCloseTo(8.2);
  expect(y).toBeCloseTo(0);
  expect(z).toBeCloseTo(0);
  expect(galacticXyz(90, 0, 1)[1]).toBeCloseTo(1);
  expect(galacticXyz(0, 90, 1)[2]).toBeCloseTo(1);
  expect(Math.hypot(...galacticXyz(121.17, -21.57, 0.77))).toBeCloseTo(0.77);
});

describe.runIf(existsSync(`${OUT}nearby.json`))("the built files", () => {
  test("hold both catalogues and the clusters", () => {
    const meta = JSON.parse(readFileSync(`${OUT}meta.json`, "utf8"));
    const nearby = JSON.parse(readFileSync(`${OUT}nearby.json`, "utf8"));
    const survey = JSON.parse(readFileSync(`${OUT}survey.json`, "utf8"));
    expect(nearby).toHaveLength(meta.nearby);
    expect(survey.x).toHaveLength(meta.survey);
    expect(nearby.map((g: { wiki: string }) => g.wiki)).toContain("Andromeda Galaxy");
    expect(meta.groups).toHaveLength(meta.groupsEn.length);
  });
});

import { unescapeHtml } from "./shared/html.ts";
import { existsSync, readFileSync } from "node:fs";

import type { NearEarth } from "../src/scripts/solar-system/data.ts";
import {
  type NearRaw,
  type Sample,
  OUT,
  coverageLimit,
  craftFacts,
  displayName,
  horizonsVectors,
  modulo,
  nearObjects,
  planetElements,
  simplify,
  smallBodies,
  unwrapMoon,
} from "./solar-system.ts";

const TABLE = `<h4>Table 1</h4><pre>
               a              e               I                L            long.peri.      long.node.
-----------------------------------------------------------------------------------------------------------
Mercury   0.38709927      0.20563593      7.00497902      252.25032350     77.45779628     48.33076593
          0.00000037      0.00001906     -0.00594749   149472.67411175      0.16047689     -0.12534081
Venus     0.72333566      0.00677672      3.39467605      181.97909950    131.60246718     76.67984255
          0.00000390     -0.00004107     -0.00078890    58517.81538729      0.00268329     -0.27769418
EM Bary   1.00000261      0.01671123     -0.00001531      100.46457166    102.93768193      0.0
          0.00000562     -0.00004392     -0.01294668    35999.37244981      0.32327364      0.0
Mars      1.52371034      0.09339410      1.84969142       -4.55343205    -23.94362959     49.55953891
          0.00001847      0.00007882     -0.00813131    19140.30268499      0.44441088     -0.29257343
Jupiter   5.20288700      0.04838624      1.30439695       34.39644051     14.72847983    100.47390909
         -0.00011607     -0.00013253     -0.00183714     3034.74612775      0.21252668      0.20469106
Saturn    9.53667594      0.05386179      2.48599187       49.95424423     92.59887831    113.66242448
         -0.00125060     -0.00050991      0.00193609     1222.49362201     -0.41897216     -0.28867794
Uranus   19.18916464      0.04725744      0.77263783      313.23810451    170.95427630     74.01692503
         -0.00196176     -0.00004397     -0.00242939      428.48202785      0.40805281      0.04240589
Neptune  30.06992276      0.00859048      1.77004347      -55.12002969     44.96476227    131.78422574
          0.00026291      0.00005105      0.00035372      218.45945325     -0.32241464     -0.00508664
------------------------------------------------------------------------------------------------------
EM Bary = Earth/Moon Barycenter
</pre><h4>Table 2a</h4>`;

test("the planet table gives twelve numbers per planet and skips the footnote", () => {
  const el = planetElements(TABLE);
  expect(Object.keys(el)).toEqual([
    "Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune",
  ]); // prettier-ignore
  expect(el.Earth.slice(0, 2)).toEqual([1.00000261, 0.01671123]);
  expect(el.Earth[11]).toBe(0);
  expect(el.Neptune[3]).toBe(-55.12002969);
  expect(el.Mars).toHaveLength(12);
});

test("display names", () => {
  expect(displayName("     1 Ceres (A801 AA)")).toBe("1 Ceres");
  expect(displayName("       (2021 AN28)")).toBe("2021 AN28");
  expect(displayName("    1P/Halley")).toBe("1P/Halley");
  expect(displayName("136199 Eris (2003 UB313)")).toBe("136199 Eris");
  expect(displayName("65407 (2002 RP120)")).toBe("65407 (2002 RP120)");
});

test("entities and remainders as Python has them", () => {
  expect(unescapeHtml("a&nbsp;&amp;&pm;&#215;&#x41;&unknown;")).toBe("a\u00a0&±×A&unknown;");
  expect(modulo(-10, 360)).toBe(350);
  expect(modulo(370, 360)).toBe(10);
});

test("small bodies are merged, grouped and given a mean anomaly", () => {
  const fields = ["spkid", "full_name", "pdes", "name", "prefix", "kind", "class", "neo", "pha",
    "a", "e", "i", "om", "w", "ma", "tp", "epoch", "H", "diameter", "albedo"]; // prettier-ignore
  const ceres = [20000001, "     1 Ceres (A801 AA)", "1", "Ceres", null, "an", "MBA", "N", "N",
    "2.7655", "0.0797", "10.588", "80.25", "73.29", "274.42", "2461000.5", "2461200.5", "3.34",
    "939.4", "0.09"]; // prettier-ignore
  const halley = [1000036, "    1P/Halley", "1P", "Halley", "P", "cn", "HTC", "Y", null, "17.93",
    "0.9679", "162.19", "59.10", "112.24", null, "2446469.97", "2439875.5", null, "11.0", "0.04"]; // prettier-ignore
  const oumuamua = [3788040, "'Oumuamua", "1I", null, "I", "au", "HYA", "N", "N", "-1.27", "1.2",
    "122.7", "24.6", "241.8", "0", "2458006.0", "2458080.5", "22.1", null, null]; // prettier-ignore
  const cols = smallBodies([
    { fields, data: [ceres, halley, oumuamua] },
    { fields, data: [ceres] },
  ]);
  // The duplicate and the hyperbolic orbit are gone.
  expect(cols.name).toEqual(["1 Ceres", "1P/Halley"]);
  expect(cols.group).toEqual([1, 5]);
  expect(cols.dwarf).toEqual([1, 0]);
  expect(cols.wiki).toEqual(["1_Ceres", "1P/Halley"]);
  expect(cols.epoch).toEqual([9655.5, -11669.5]);
  // Halley has no mean anomaly; it comes from the time of perihelion: n * (epoch - tp).
  const n = 0.9856076686 / 17.93 ** 1.5;
  expect(cols.ma[1]).toBeCloseTo(modulo(n * (2439875.5 - 2446469.97), 360), 3);
});

test("Horizons vectors and coverage messages", () => {
  const text =
    "head\n$$SOE\n2443392.5, A.D. 1977-Sep-06 00:00:00.0000,  9.6E-01, -2.8E-01,  1.7E-04,\n$$EOE\ntail";
  expect(horizonsVectors(text)).toEqual([[2443392.5, 0.96, -0.28, 0.00017]]);
  const message =
    'No ephemeris for target "Cassini (spacecraft)" prior to A.D. 1997-OCT-15 09:27:11.5724 TDB';
  expect(coverageLimit(message)).toEqual(["prior to", "1997-10-15 09:27"]);
  expect(coverageLimit("after A.D. 2017-SEP-15 10:31:00.0000 TDB")).toEqual([
    "after",
    "2017-09-15 10:31",
  ]);
  expect(coverageLimit("something else")).toBeNull();
});

test("simplify keeps the trajectory within the tolerance", () => {
  const straight: Sample[] = Array.from({ length: 100 }, (_, d) => [d, 0.01 * d, 0, 0]);
  expect(simplify(straight, 1e-6)).toEqual([0, 99]);
  // A circle of radius 1 AU sampled daily: kept points must reproduce every sample within tol.
  const points: Sample[] = Array.from({ length: 366 }, (_, d) => [
    d, Math.cos(d / 58.1), Math.sin(d / 58.1), 0,
  ]); // prettier-ignore
  const keep = simplify(points, 2e-4);
  // Within 2e-4 AU a chord on a 1 AU circle can span about 2.3 days: roughly every other sample.
  expect(keep.length).toBeGreaterThan(150);
  expect(keep.length).toBeLessThan(300);
  for (let j = 0; j + 1 < keep.length; j++) {
    const [lo, hi] = [keep[j], keep[j + 1]];
    for (let k = lo; k < hi; k++) {
      const f = (points[k][0] - points[lo][0]) / (points[hi][0] - points[lo][0]);
      const p = [1, 2, 3].map((q) => points[lo][q] + (points[hi][q] - points[lo][q]) * f);
      expect(Math.hypot(...p.map((x, q) => x - points[k][q + 1]))).toBeLessThanOrEqual(2e-4);
    }
  }
});

const row = (fields: Record<string, string>) =>
  Object.fromEntries(Object.entries(fields).map(([k, value]) => [k, { value }]));

test("craft facts come from one item per designation", () => {
  const raw = {
    results: {
      bindings: [
        row({ item: "http://www.wikidata.org/entity/Q900", cospar: "1997-061A", label_en: "Cassini",
          launch: "1997-10-15T00:00:00Z" }),
        row({ item: "http://www.wikidata.org/entity/Q800", cospar: "1997-061A", label_en: "Huygens",
          enwiki: "https://en.wikipedia.org/wiki/Huygens_(spacecraft)", operatorLabel: "ESA" }),
      ],
    },
  }; // prettier-ignore
  // The item with an English article wins, even with a higher Q number, and nothing is mixed in.
  expect(craftFacts(raw)).toEqual({
    "1997-061A": { wikidata: "Q800", operator: "ESA", wikiEn: "Huygens_(spacecraft)" },
  });
});

test("moon angles are made continuous", () => {
  const rows = [0, 1, 2, 3].map((k) => ({
    jd: 2451545.0 + 73 * k, e: 0.01, i: 1.0, om: (350 + 20 * k) % 360,
    w: modulo(10 - 30 * k, 360), ma: (100 + 73 * 3.7 * k) % 360, n: 3.7, a: 1000.0,
  })); // prettier-ignore
  const m = unwrapMoon(rows);
  expect(m.om).toEqual([350, 370, 390, 410]);
  expect(m.w).toEqual([10, -20, -50, -80]);
  // The mean longitude advances by the mean motion times the step: 270.1 degrees per step,
  // with the node and periapsis changes, not modulo 360.
  for (let k = 1; k < 4; k++) expect(m.l[k] - m.l[k - 1]).toBeCloseTo(73 * 3.7 - 10, 4);
});

const orbit = (name: string) => ({
  object: { fullname: name, pha: true },
  orbit: {
    epoch: "2461200.5",
    elements: [["a", "0.92"], ["e", "0.19"], ["i", "3.3"], ["om", "204"], ["w", "126"],
      ["ma", "142"]].map(([key, value]) => ({ name: key, value })),
  },
  phys_par: [{ name: "H", value: "19.09" }, { name: "diameter", value: "0.34" }],
}); // prettier-ignore

test("near-Earth lists link objects, risks and approaches", () => {
  const fields = ["des", "orbit_id", "jd", "cd", "dist", "dist_min", "dist_max", "v_rel", "v_inf",
    "t_sigma_f", "h", "fullname"]; // prettier-ignore
  const apophis = ["99942", "220", "2462240.4", "2029-Apr-13 21:46", "0.000254", "0.000254",
    "0.000254", "7.42", "5.84", "<00:01", "19.09", " 99942 Apophis (2004 MN4)"]; // prettier-ignore
  const raw: NearRaw = {
    sentry: {
      data: [{ des: "2011 TO", ps_cum: "-6.15", ip: "2.952e-06", ts_max: "0", range: "2064-2064",
        n_imp: 1, v_inf: "8.55", last_obs: "2013-01-12", h: "26.32", diameter: "0.018" }],
    },
    closest: { fields, data: [apophis] },
    next: { fields, data: [] },
    orbits: { "99942": orbit("99942 Apophis (2004 MN4)"), "2011 TO": orbit("(2011 TO)") },
  }; // prettier-ignore
  const near = nearObjects(raw, "2026-12-14T15:30+00:00");
  expect(near.objects.map((o) => o.name)).toEqual(["2011 TO", "99942 Apophis"]);
  const risk = near.objects[0].risk!;
  expect([risk.probability, risk.torino, risk.impacts]).toEqual([2.952e-6, 0, 1]);
  expect(near.lists.closest).toEqual([{ index: 1, approach: 0 }]);
  expect(near.objects[1].approaches[0].date).toBe("2029-Apr-13 21:46");
  expect(near.objects[1].elements[6]).toBe(9655.5);
});

const NEAR = `${OUT}near-earth.json`;

describe.runIf(existsSync(NEAR))("the built files", () => {
  test("the near-Earth file on the page", () => {
    const near = JSON.parse(readFileSync(NEAR, "utf8")) as NearEarth;
    expect(near.objects.length).toBeGreaterThanOrEqual(20);
    const items = Object.values(near.lists).flat();
    expect(items.every((item) => near.objects[item.index])).toBe(true);
    const withApproach = items.filter((item) => item.approach !== undefined);
    expect(withApproach.every((item) => near.objects[item.index].approaches[item.approach!])).toBe(
      true,
    );
  });
});

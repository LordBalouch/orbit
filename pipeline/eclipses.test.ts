import { existsSync, readFileSync } from "node:fs";
import { OUT } from "./earth.ts";
import { type SolarEclipse, parseLunar, parsePath, parseSolar } from "./eclipses.ts";

const SOLAR_ROW = `<tr class="odd">
<td><a href="../SEplot/SEplot2001/SE2027Aug02T.GIF" target=GLOBE>  2027 Aug 02 </a></td>
<td><a href="../SEanimate/SEanimate2001/SE2027Aug02T.GIF" target=ANIMATE> 10:07:49 </a></td>
<td><a href="../SEgoogle/SEgoogle2001/SE2027Aug02Tgoogle.html" target=GOOGLE> Total </a></td>
<td><a href="../SEsaros/SEsaros136.html" target=SAROS> 136 </a></td>
<td> 1.079</td>
<td><a href="../SEpath/SEpath2001/SE2027Aug02Tpath.html" target=PATH> 06m23s </a></td>
<td> Africa, Europe, Mid East, w & s Asia
<br /><strong>[Total:Morocco, Spain, Algeria]</strong></td>
</tr>`;
const LUNAR_ROW = `<tr>
<td><a href="../LEplot/LEplot2001/LE2028Dec31T.pdf" target=GLOBE>  2028 Dec 31 </a></td>
<td> 16:53:15 </td>
<td>Total</td>
<td><a href="../LEsaros/LEsaros125.html" target=SAROS> 125 </a></td>
<td> 1.246</td>
<td> 01h11m </td>
<td> Europe, Africa, Asia</td>
</tr>`;
const PATH_ROWS = ` Limits  28 48.0N 044 56.6W  27 07.3N 044 01.4W  27 57.7N 044 28.6W  1.060   0   -  206  03m06.1s
 08:26   30 43.3N 038 53.6W  30 02.1N 034 13.5W  30 29.3N 036 14.0W  1.063   8  74  213  03m24.6s
 11:48                       11 02.4S 083 31.9E  11 06.1S 086 25.2E  1.058   0   -  211  03m14.9s`;

test("NASA's tables are read", () => {
  const [[s, url]] = parseSolar(SOLAR_ROW);
  expect(s.time).toBe("2027-08-02T10:06:39Z"); // TD less ΔT
  expect([s.type, s.magnitude, s.duration]).toEqual(["T", 1.079, "06m23s"]);
  expect(s.central).toBe("Morocco, Spain, Algeria");
  expect(s.seen).toBe("Africa, Europe, Mid East, w & s Asia");
  expect(url).toBe("https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2027Aug02Tpath.html");
  const [m] = parseLunar(LUNAR_ROW);
  expect([m.type, m.magnitude, m.time]).toEqual(["T", 1.246, "2028-12-31T16:52:05Z"]);
  const rows = parsePath(PATH_ROWS);
  expect(rows[0]).toEqual(["08:26", 30.722, -38.893, 30.035, -34.225, 30.488, -36.233, 213, 204.6]);
  expect([...rows[1].slice(1, 3), ...rows[1].slice(5, 7)]).toEqual([null, null, -11.102, 86.42]);
});

describe.runIf(existsSync(`${OUT}eclipses.json`))("the built eclipses", () => {
  const data = JSON.parse(readFileSync(`${OUT}eclipses.json`, "utf8")) as {
    solar: SolarEclipse[];
    lunar: unknown[];
  };

  test("they cover the coming years", () => {
    expect(data.solar.length).toBeGreaterThanOrEqual(20);
    expect(data.lunar.length).toBeGreaterThanOrEqual(20);
    const august = data.solar.find((e) => e.date === "2027 Aug 02")!;
    expect(august.type).toBe("T");
    expect(august.path.length).toBeGreaterThan(80);
    // The path crosses the Strait of Gibraltar.
    const gibraltar = august.path.reduce((best, r) =>
      Math.abs(r[6] + 5.6) < Math.abs(best[6] + 5.6) ? r : best,
    );
    expect(gibraltar[5]).toBeCloseTo(35.9, 0);
  });

  test("every central eclipse has a path, and no partial one has", () => {
    const wrong = data.solar.filter((e) => Boolean(e.path.length) !== (e.type !== "P"));
    expect(wrong.map((e) => e.date)).toEqual([]);
  });
});

import { existsSync, readFileSync } from "node:fs";
import type { CsvRow } from "./shared/csv.ts";
import {
  type Tle,
  comparable,
  elements,
  family,
  history,
  lines,
  OUT,
  orbitClass,
  problems,
  readCodes,
  readTle,
  readWikidata,
  timeMachine,
} from "./earth.ts";

// A real element set (Fengyun-1C, the satellite China shot down in 2007), from CelesTrak.
const FENGYUN: Tle = [
  "FENGYUN 1C",
  "1 25730U 99025A   26348.19069902  .00001885  00000+0  78387-3 0  9998",
  "2 25730  98.8504  64.0277 0013443 100.4065 259.8631 14.27578555423631",
];

/** A second TLE line with the given inclination, eccentricity and revolutions per day, in the
    fixed columns the format uses (the checksum is not checked here). */
const line2 = (incl: number, ecc: number, revs: number) =>
  `2 99999 ${incl.toFixed(4).padStart(8)} 100.0000 ${String(Math.round(ecc * 1e7)).padStart(7, "0")}  10.0000 350.0000 ${revs.toFixed(8).padStart(11)}    10`;

test("TLE files are read three lines per object, and nothing else", () => {
  const text = `${FENGYUN.join("\n")}\n${FENGYUN.join("\n")}\n`;
  expect(readTle(text)).toEqual([FENGYUN, FENGYUN]);
  expect(() => readTle(`FENGYUN 1C\nnot a line\n${FENGYUN[2]}`)).toThrow("Not a TLE");
});

test("elements from a real TLE", () => {
  const e = elements(FENGYUN[1], FENGYUN[2]);
  expect(e.inclination).toBe(98.85);
  // 1440 / 14.2758 revolutions a day
  expect(e.period).toBeGreaterThan(100.8);
  expect(e.period).toBeLessThan(100.95);
  expect(e.height).toBeGreaterThan(780);
  expect(e.height).toBeLessThan(830);
  expect(e.perigee).toBeLessThan(e.height);
  expect(e.height).toBeLessThan(e.apogee);
  expect(orbitClass(e)).toBe("LEO");
});

test("orbit classes", () => {
  const geo = elements(FENGYUN[1], line2(0.05, 0.0002, 1.00273));
  expect(orbitClass(geo)).toBe("GEO");
  expect(geo.height).toBeGreaterThan(35700);
  expect(geo.height).toBeLessThan(35900);
  expect(orbitClass(elements(FENGYUN[1], line2(55, 0.01, 2.0056)))).toBe("MEO");
  expect(orbitClass(elements(FENGYUN[1], line2(63.4, 0.72, 2.006)))).toBe("HEO");
});

test("families come from the name and do not mix up look-alikes", () => {
  expect(family("STARLINK-31415")).toBe("Starlink");
  expect(family("COSMOS 2433 [GLONASS-M]")).toBe("GLONASS");
  expect(family("GSAT0101 (GALILEO-PFM)")).toBe("Galileo");
  expect(family("GSAT-30")).toBe(""); // an Indian communications satellite, not Galileo
  expect(family("NAVSTAR 43 (USA 132)")).toBe("GPS");
  expect(family("ISS (ZARYA)")).toBe("Space stations");
});

test("owner and site codes are read from the tables", () => {
  const page =
    "<tr align=center><td>NOR </td><td>Norway</td></tr>" +
    '<tr align=center><td>AB  </td><td><a href="x">Arab Satellite Communications Organization</a></td></tr>' +
    '<tr align=center>\n    <td><a href="javascript:x">TYMSC</a></td>\n' +
    "    <td>Tyuratam Missile and Space Center, Kazakhstan<br>(Also known as Baikonur Cosmodrome)</td></tr>";
  expect(readCodes(page)).toEqual({
    NOR: "Norway",
    AB: "Arab Satellite Communications Organization",
    TYMSC: "Tyuratam Missile and Space Center, Kazakhstan",
  });
});

const row = (
  kind: string,
  launched: string,
  { decayed = "", center = "EA", orbit = "ORB", inc = "65.1", apo = "938", peri = "214" } = {},
): CsvRow => ({
  OBJECT_TYPE: kind,
  LAUNCH_DATE: launched,
  DECAY_DATE: decayed,
  ORBIT_CENTER: center,
  ORBIT_TYPE: orbit,
  INCLINATION: inc,
  APOGEE: apo,
  PERIGEE: peri,
});

test("the history counts what is in orbit at the end of each year", () => {
  // The catalogue marks what has come down as IMP (and crewed craft that landed as LAN).
  const cat = new Map([
    [1, row("PAY", "1957-10-04", { decayed: "1958-01-04", orbit: "IMP" })], // Sputnik
    [2, row("DEB", "1958-03-17")], // still up
    [3, row("PAY", "1959-01-02", { center: "SU" })], // left Earth's orbit: not counted
    [4, row("R/B", "1957-11-03", { decayed: "1957-12-01", orbit: "IMP" })], // up and down in 1957
    [5, row("R/B", "1958-05-15", { decayed: "1960-12-03", orbit: "IMP" })], // up for two years
    [6, row("PAY", "1959-08-07", { decayed: "1959-08-08", orbit: "LAN" })], // landed the next day
  ]);
  const h = history(cat, 1959);
  expect(h.years).toEqual([1957, 1958, 1959]);
  expect(h.inOrbit.payloads).toEqual([1, 0, 0]);
  expect(h.inOrbit.debris).toEqual([0, 1, 1]);
  expect(h.inOrbit.rocketBodies).toEqual([0, 1, 1]);
  expect(h.launched).toEqual([1, 0, 1]);
});

test("the time machine has what came down too", () => {
  const cat = new Map([
    [1, row("R/B", "1957-10-04", { decayed: "1957-12-01", orbit: "IMP" })],
    [2, row("PAY", "1958-03-17", { inc: "34.25", apo: "3832", peri: "654" })],
    [3, row("DEB", "1999-01-01", { apo: "" })],
    [4, row("PAY", "1959-01-02", { orbit: "LAN", decayed: "1959-01-05" })],
  ]);
  const [data, meta] = timeMachine(cat);
  expect(meta.n).toBe(3);
  expect(meta.withoutOrbit).toBe(1);
  const n = meta.n;
  const column = (k: number) => [...new Uint16Array(data.buffer, k * 2 * n, n)];
  const [up, down, inc, apo, peri] = [0, 1, 2, 3, 4].map(column);
  expect(up).toEqual([276, 440, 731]); // days from 1 January 1957
  expect([down[0], down[1]]).toEqual([334, 65535]); // Vanguard 1 is still up
  expect([inc[1], apo[1], peri[1]]).toEqual([3425, 383, 65]);
  expect(Array.from(data.slice(10 * n))).toEqual([1, 0, 0]);
});

/** Wikidata's answer rows, from plain fields. */
const r = (fields: Record<string, string>) =>
  Object.fromEntries(Object.entries(fields).map(([k, value]) => [k, { value }]));

test("Wikidata rows for one satellite are merged, never mixed across items", () => {
  const rows = [
    r({
      item: "http://www.wikidata.org/entity/Q1",
      norad: "25544",
      label_en: "ISS",
      operatorLabel: "NASA",
      enwiki: "https://en.wikipedia.org/wiki/International_Space_Station",
    }),
    r({
      item: "http://www.wikidata.org/entity/Q1",
      norad: "25544",
      operatorLabel: "Roscosmos",
      label_nb: "Den internasjonale romstasjonen",
    }),
    r({ item: "http://www.wikidata.org/entity/Q2", norad: "not a number" }),
    // A second item with the same number (Zarya, the first module): it must not leak in.
    r({
      item: "http://www.wikidata.org/entity/Q331785",
      norad: "25544",
      label_nb: "Zarja",
      operatorLabel: "Roscosmos",
      nowiki: "https://no.wikipedia.org/wiki/Zarja",
    }),
  ];
  expect(readWikidata(rows)).toEqual(
    new Map([
      [
        25544,
        {
          wikidata: "Q1",
          nameEn: "ISS",
          nameNo: "Den internasjonale romstasjonen",
          operator: "NASA, Roscosmos",
          wikiEn: "International_Space_Station",
        },
      ],
    ]),
  );
});

test("lines drop points closer than the step", () => {
  const f = {
    geometry: {
      type: "LineString",
      coordinates: [
        [0, 0],
        [0.01, 0.01],
        [1, 1],
        [2, 2],
      ],
    },
  };
  expect(lines([f], 0.04)).toEqual([[0, 0, 1, 1, 2, 2]]);
});

describe.runIf(existsSync(`${OUT}lines.json`))("the built files", () => {
  test("the globe has the borders between countries", () => {
    const { borders } = JSON.parse(readFileSync(`${OUT}lines.json`, "utf8")) as {
      borders: number[][];
    };
    expect(borders.length).toBeGreaterThan(100);
    // The border between Norway and Sweden runs at about 12 degrees east near 60 north.
    const near = borders.some((b) =>
      b.some((lon, k) => k % 2 === 0 && lon > 11 && lon < 13 && b[k + 1] > 59 && b[k + 1] < 61),
    );
    expect(near).toBe(true);
  });
});

// ---------- the check before publishing ----------

const meta = ({ active = 15000, count = 18000, shown = 2000, wiki = true } = {}) => ({
  active,
  count,
  wiki: wiki ? [{ wikidata: "Q1" }] : [],
  events: { fengyun: { date: "", inCatalogue: 0, inOrbit: 0, shown } },
});

test("a build like the live one passes", () => {
  expect(problems(meta(), meta())).toEqual([]);
  expect(problems(meta({ active: 14000 }), meta())).toEqual([]); // satellites do come down
});

test("a build missing much of what is live is stopped", () => {
  expect(problems(meta({ active: 8000, count: 11000 }), meta())).toHaveLength(2);
  expect(problems(meta({ shown: 10 }), meta())).toEqual(["10 ruskbiter fra fengyun, mot 2000 nå"]);
  expect(problems(meta({ wiki: false }), meta())).toEqual(["ingen Wikidata-oppføringer"]);
});

test("without the live data only the floor applies", () => {
  expect(problems(meta(), null)).toEqual([]);
  expect(problems(meta({ active: 300 }), null)).toEqual([
    "bare 300 aktive satellitter (minst 5000)",
  ]);
});

test("the live files from before, with Norwegian keys, are compared too", () => {
  const old = {
    aktive: 15000,
    antall: 18000,
    wiki: [{ wd: "Q1" }],
    hendelser: { kollisjon: { navn: "Kollisjonen 2009", vist: 2000 } },
  };
  const live = comparable(old);
  expect([live.active, live.count, live.events.collision.shown]).toEqual([15000, 18000, 2000]);
  const fresh = meta();
  fresh.events = { collision: { date: "", inCatalogue: 0, inOrbit: 0, shown: 10 } } as never;
  expect(problems(fresh, live)).toEqual(["10 ruskbiter fra collision, mot 2000 nå"]);
});

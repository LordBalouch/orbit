import { existsSync, readFileSync } from "node:fs";

import type { JwstFile } from "../src/scripts/solar-system/data.ts";
import { duration, parse } from "./jwst.ts";
import { DATA_DIR } from "./shared/paths.ts";

const SAMPLE = readFileSync(new URL("fixtures/jwst-week.txt", import.meta.url), "utf8");

test("durations", () => {
  expect(duration("00/01:37:06")).toBe(5826);
  expect(duration("01/00:00:00")).toBe(86400);
  expect(duration("")).toBe(0);
});

test("visits are read from the schedule", () => {
  const visits = parse(SAMPLE);
  expect(visits[0]).toEqual({
    start: "2026-12-14T01:11:00Z",
    duration: 5826,
    instrument: "MIRI Imaging",
    target: "Wolf-1516",
    category: "Star",
    keywords: "White dwarfs",
  });
  // Darks, slews and lines that only continue the row above are left out.
  expect(visits.every((v) => v.target && v.start.endsWith("Z"))).toBe(true);
  expect(visits.some((v) => v.instrument.includes("Dark") || v.target === "MIRI_LRS_Offset")).toBe(
    false,
  );
  const starts = visits.map((v) => v.start);
  expect(starts).toEqual([...starts].sort());
  expect(visits.some((v) => v.target === "SN2026OBC")).toBe(true);
});

const FILE = `${DATA_DIR}jwst.json`;

describe.runIf(existsSync(FILE))("the built file", () => {
  test("the data on the page", () => {
    const data = JSON.parse(readFileSync(FILE, "utf8")) as JwstFile;
    expect(data.source.startsWith("https://www.stsci.edu/")).toBe(true);
    expect(data.visits.length).toBeGreaterThan(5);
    for (const v of data.visits) expect(v.duration > 0 && v.target).toBeTruthy();
  });
});

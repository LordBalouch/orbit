import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { RECORDS, recordOut, recordsHtml } from "./records.ts";

describe("The records", () => {
  it("beats the Milky Way every time", () => {
    for (const r of RECORDS) expect(r.times).toBeGreaterThan(1);
  });

  it("writes each record", () => {
    RECORDS.forEach((r, k) => expect(recordOut(k)).toContain(r.name[0]));
    expect(recordOut(0)).toMatch(/230/);
  });

  it("lands under facts", () => {
    expect(recordsHtml(0)).toContain("Rekordene");
    expect(galaxyGroupOf("Rekordene")).toBe("facts");
  });
});

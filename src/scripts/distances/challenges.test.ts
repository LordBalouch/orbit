import { describe, expect, it } from "vitest";
import { CHALLENGES, solvedFrom, withSolved } from "./challenges.ts";

describe("the challenges", () => {
  it("has one per tab with a right answer among the options", () => {
    expect(CHALLENGES.map((c) => c.key)).toEqual([
      "measure",
      "routes",
      "pedigree",
      "history",
      "far",
    ]);
    for (const c of CHALLENGES) expect(c.options[c.right]).toBeDefined();
  });

  it("reads what the browser kept and drops rubbish", () => {
    expect(solvedFrom(null)).toEqual([]);
    expect(solvedFrom("not json")).toEqual([]);
    expect(solvedFrom('{"a":1}')).toEqual([]);
    expect(solvedFrom('["far","nope","measure"]')).toEqual(["measure", "far"]);
  });

  it("adds a solved one once, in order", () => {
    expect(withSolved(["far"], "routes")).toEqual(["routes", "far"]);
    expect(withSolved(["far"], "far")).toEqual(["far"]);
  });
});

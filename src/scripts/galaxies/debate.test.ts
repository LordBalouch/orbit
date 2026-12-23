import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { TOPICS, debateHtml, debateOut, score } from "./debate.ts";

describe("The Great Debate", () => {
  it("gives Curtis three points and Shapley one", () => {
    expect(score()).toEqual({ shapley: 1, curtis: 3 });
  });

  it("marks the winner", () => {
    const k = TOPICS.findIndex((t) => t.winner === "shapley");
    expect(debateOut(k)).toContain("Shapley ✓");
    expect(debateOut(k)).not.toContain("Curtis ✓");
  });

  it("lands under history", () => {
    expect(debateHtml(0)).toContain("Den store debatten 1920");
    expect(galaxyGroupOf("Den store debatten 1920")).toBe("history");
    expect(galaxyGroupOf("The Great Debate 1920")).toBe("history");
  });
});

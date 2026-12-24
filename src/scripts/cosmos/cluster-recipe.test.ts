import { describe, expect, it } from "vitest";
import { CLUSTER_DEEPEST, clusterRecipeOut } from "./cluster-recipe.ts";

describe("what a cluster is made of", () => {
  it("is mostly dark matter, then hot gas", () => {
    const html = clusterRecipeOut(0);
    expect(html).toMatch(/85 %/);
    expect(html).toMatch(/13 %/);
  });

  it("zooms down to the black holes", () => {
    expect(CLUSTER_DEEPEST).toBe(4);
    expect(clusterRecipeOut(CLUSTER_DEEPEST)).toContain("mk-gone");
  });
});

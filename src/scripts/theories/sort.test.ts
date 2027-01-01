import { expect, test } from "vitest";
import { BASKETS, CLAIMS, score } from "./sort.ts";

test("twelve claims, spread over all three baskets", () => {
  expect(CLAIMS).toHaveLength(12);
  for (const b of BASKETS)
    expect(CLAIMS.filter((c) => c.basket === b.key).length).toBeGreaterThan(2);
});

test("the score counts only the right baskets", () => {
  expect(score(CLAIMS.map((c, k) => [k, c.basket]))).toBe(12);
  expect(score([[0, "speculation"]])).toBe(0);
});

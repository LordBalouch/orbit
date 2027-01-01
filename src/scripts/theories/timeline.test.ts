import { expect, test } from "vitest";
import { IDEAS, longestConfirmed, waited } from "./timeline.ts";

test("gravitational waves waited longest of the confirmed ideas: 99 years", () => {
  expect(waited(longestConfirmed())).toBe(99);
});

test("the ideas come in the order they were put forward", () => {
  for (let k = 1; k < IDEAS.length; k++)
    expect(IDEAS[k].proposed).toBeGreaterThanOrEqual(IDEAS[k - 1].proposed);
});

test("nothing is confirmed before it was proposed", () => {
  for (const idea of IDEAS) expect(idea.confirmed ?? 9999).toBeGreaterThan(idea.proposed);
});

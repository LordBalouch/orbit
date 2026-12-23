import { expect, test } from "vitest";
import { satellitesHtml } from "./satellites.ts";

test("the companions, famous first", () => {
  const html = satellitesHtml([
    { k: 1, name: "Segue 3", label: "Segue 3", mpc: 0.02 },
    { k: 2, name: "Den store magellanske sky", label: "Den store magellanske sky", mpc: 0.05 },
  ]);
  expect(html).toContain("2 små galakser");
  expect(html.indexOf("magellanske")).toBeLessThan(html.indexOf("Segue 3"));
  expect(html).toContain("163 000 lysår");
  expect(html).toContain('data-pick="nearby:1"');
});

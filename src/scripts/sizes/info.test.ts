import { describe, expect, it } from "vitest";
import { INFO, factsHtml } from "./info.ts";
import { layOut } from "./things.ts";

describe("more about each thing", () => {
  const things = layOut(false);

  it("has facts and an English article for every thing", () => {
    const missing = things.filter(
      (t) => !INFO[t.key] || INFO[t.key].facts.length < 3 || !INFO[t.key].wiki[1],
    );
    expect(missing.map((t) => t.key)).toEqual([]);
  });

  it("has nothing for things that are not in the row", () => {
    const keys = new Set(things.map((t) => t.key));
    expect(Object.keys(INFO).filter((k) => !keys.has(k))).toEqual([]);
  });

  it("lists the facts with labels", () => {
    const html = factsHtml("sun");
    expect(html).toContain('<dl class="facts">');
    expect(html.match(/<dt>/g)).toHaveLength(3);
    expect(factsHtml("own-0")).toBe("");
  });
});

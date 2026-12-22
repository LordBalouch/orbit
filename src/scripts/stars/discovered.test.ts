import { describe, expect, it } from "vitest";
import { discoveredHtml } from "./discovered.ts";

describe("the neighbours in the order we found them", () => {
  it("lists the events in order, with buttons only where there is a target", () => {
    const html = discoveredHtml((t) => (t && "star" in t ? `star:${t.star}` : null));
    const years = [...html.matchAll(/<span class="mono">(\d+)<\/span>/g)].map((m) => Number(m[1]));
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(html).toContain('data-pick="star:Proxima Centauri"');
    expect(html).not.toContain('data-pick="star:Gaia');
    expect(html).toMatch(/<b>61 Cygni<\/b>/);
  });
});

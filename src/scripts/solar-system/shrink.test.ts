import { describe, expect, it } from "vitest";
import { lengthWords, likeThing, shrinkHtml, walkWords } from "./shrink.ts";

describe("likeThing", () => {
  it("sets a size against something familiar", () => {
    expect(likeThing(2)).toBe("et pepperkorn");
    expect(likeThing(22)).toBe("en drue");
  });
});

describe("lengthWords and walkWords", () => {
  it("pick a fitting unit", () => {
    expect(lengthWords(0.002)).toBe("2 mm");
    expect(lengthWords(23.6)).toBe("24 m");
    expect(lengthWords(6.35e6).replace(/\s/g, " ")).toBe("6 350 km");
    expect(walkWords(708)).toBe("8 min å gå");
  });
});

describe("shrinkHtml", () => {
  it("puts the Earth a peppercorn about 24 m from a football Sun", () => {
    const html = shrinkHtml(1, [{ name: "Jorda", rKm: 6371, a: 1 }]);
    expect(html).toContain("2 mm, et pepperkorn");
    expect(html).toContain("24 m");
  });
});

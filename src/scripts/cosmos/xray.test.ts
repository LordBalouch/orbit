import { describe, expect, it } from "vitest";
import { xrayHtml } from "./xray.ts";

describe("X-rays against visible light", () => {
  it("fades the X-ray picture over the optical one and credits both", () => {
    const html = xrayHtml(30);
    expect(html).toContain("opacity:0.3");
    expect(html).toContain("a1689-optical.jpg");
    expect(html).toContain("NASA/CXC/MIT");
    expect(html).toContain("NASA/STScI");
  });
});

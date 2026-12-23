import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { handHtml, handOut, lengthText, likeThing } from "./in-hand.ts";

describe("the Milky Way in your hand", () => {
  it("writes lengths in the unit that suits them", () => {
    expect(lengthText(121_000)).toBe("120 km");
    expect(lengthText(6.5)).toBe("6,5 m");
    expect(lengthText(0.07)).toBe("7 cm");
    expect(lengthText(1.1e-5)).toBe("11 µm");
    expect(lengthText(2.5e-9)).toBe("2,5 nm");
  });

  it("holds each length up against something about that size", () => {
    expect(likeThing(8e-6)).toBe("omtrent som et rødt blodlegeme");
    expect(likeThing(44_000_000)).toBe("6,9 ganger jordas radius");
    expect(likeThing(2.5e-9)).toBe("25 ganger et atom");
  });

  it("puts Andromeda six and a half metres from a plate, and the edge of the universe 120 km", () => {
    const plate = handOut(0);
    expect(plate).toContain("6,5 m");
    expect(plate).toContain("120 km");
    expect(handHtml(1)).toContain('aria-pressed="true"');
    expect(galaxyGroupOf("Melkeveien i hånda")).toBe("see");
  });
});

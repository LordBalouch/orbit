import { describe, expect, it } from "vitest";
import { partName } from "./parts.ts";

describe("partName", () => {
  it("keeps the heading up to a · or a colon, where live values start", () => {
    expect(partName("Der du er · Oslo")).toBe("Der du er");
    expect(partName("Neste: Vinter")).toBe("Neste");
    expect(partName("  the  sea ")).toBe("The sea");
  });
});

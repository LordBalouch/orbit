import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";

describe("the groups on level 4", () => {
  it("sorts the parts by their headings", () => {
    expect(galaxyGroupOf("Følgesvennene")).toBe("see");
    expect(galaxyGroupOf("The tuning fork")).toBe("see");
    expect(galaxyGroupOf("Mål Hubbles lov selv")).toBe("try");
    expect(galaxyGroupOf("Rewind the expansion")).toBe("try");
    expect(galaxyGroupOf("Det galaktiske året")).toBe("try");
    expect(galaxyGroupOf("Historien")).toBe("history");
    expect(galaxyGroupOf("Andromedas fart sidelengs")).toBe("facts");
  });
});

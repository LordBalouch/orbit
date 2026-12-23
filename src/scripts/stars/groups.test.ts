import { describe, expect, it } from "vitest";
import { starGroupOf } from "./groups.ts";

describe("the groups on level 3", () => {
  it("sorts the parts by their headings", () => {
    expect(starGroupOf("Hvem kommer nær sola?")).toBe("see");
    expect(starGroupOf("The life of a star")).toBe("try");
    expect(starGroupOf("Reis hit")).toBe("try");
    expect(starGroupOf("Din alder i universet")).toBe("try");
    expect(starGroupOf("Historien")).toBe("history");
    expect(starGroupOf("Rekordene blant naboene")).toBe("facts");
    expect(starGroupOf("De nærmeste")).toBe("facts");
  });
});

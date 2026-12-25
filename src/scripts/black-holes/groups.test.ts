import { describe, expect, it } from "vitest";
import { holeGroupOf } from "./groups.ts";

describe("the groups on the black holes page", () => {
  it("sorts the parts by their headings", () => {
    expect(holeGroupOf("Kommer nærmest")).toBe("see");
    expect(holeGroupOf("M87* beside Sgr A*")).toBe("see");
    expect(holeGroupOf("Hør signalet")).toBe("see");
    expect(holeGroupOf("Massegapene")).toBe("see");
    expect(holeGroupOf("Sgr A* blusser")).toBe("see");
    expect(holeGroupOf("Hull og galakse vokser sammen")).toBe("see");
    expect(holeGroupOf("Bølgene fra pulsarene")).toBe("see");
    expect(holeGroupOf("The area law")).toBe("see");
    expect(holeGroupOf("Kast noe inn")).toBe("try");
    expect(holeGroupOf("Make your own merger")).toBe("try");
    expect(holeGroupOf("Et hull som spinner")).toBe("try");
    expect(holeGroupOf("Shoot a ray of light")).toBe("try");
    expect(holeGroupOf("Fra stjerne til rest")).toBe("try");
    expect(holeGroupOf("Vei et svart hull")).toBe("try");
    expect(holeGroupOf("Kraftverket")).toBe("try");
    expect(holeGroupOf("Fortere enn lyset?")).toBe("try");
    expect(holeGroupOf("Et teleskop like stort som jorda")).toBe("try");
    expect(holeGroupOf("Hvordan rakk de å bli så store?")).toBe("try");
    expect(holeGroupOf("Wikipedia")).toBe("facts");
    expect(holeGroupOf("De største og de minste")).toBe("facts");
    expect(holeGroupOf("Hvor mange finnes det?")).toBe("facts");
    expect(holeGroupOf("Fra mørk stjerne til bilde")).toBe("history");
    expect(holeGroupOf("Michell's dark star")).toBe("history");
  });
});

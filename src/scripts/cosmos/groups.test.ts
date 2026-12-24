import { describe, expect, it } from "vitest";
import { clusterGroupOf } from "./groups.ts";

describe("the groups on level 5", () => {
  it("sorts the parts by their headings", () => {
    expect(clusterGroupOf("Kjente hoper")).toBe("see");
    expect(clusterGroupOf("The void")).toBe("see");
    expect(clusterGroupOf("Vei en hop som Zwicky")).toBe("try");
    expect(clusterGroupOf("The Bullet Cluster")).toBe("try");
    expect(clusterGroupOf("Bygg den kosmiske veven")).toBe("try");
    expect(clusterGroupOf("Din kosmiske adresse")).toBe("facts");
    // The row capitalises the first letter of each heading.
    expect(clusterGroupOf("EROSITA-himmelen")).toBe("see");
  });
});

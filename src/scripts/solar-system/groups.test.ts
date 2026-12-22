import { describe, expect, it } from "vitest";
import { groupOf } from "./groups.ts";

describe("groupOf", () => {
  it("sorts the parts in both languages", () => {
    expect(groupOf("Kast en stein")).toBe("try");
    expect(groupOf("Throw a stone")).toBe("try");
    expect(groupOf("Skygger på Mars")).toBe("see");
    expect(groupOf("Slik trodde de det så ut")).toBe("history");
    expect(groupOf("Dvergplaneter")).toBe("facts");
  });
});

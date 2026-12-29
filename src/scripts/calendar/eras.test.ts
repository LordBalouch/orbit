import { describe, expect, it } from "vitest";
import { YEAR_SECONDS } from "./timeline.ts";
import { eraAt, erasIn } from "./eras.ts";
import { momentOf } from "./sheets.ts";

describe("the ages of the Earth in the calendar", () => {
  it("starts before the Earth and ends in the Holocene", () => {
    expect(eraAt(0).name).toBe("Før jorda");
    expect(eraAt(YEAR_SECONDS - 1).name).toBe("Holocen");
    // The dinosaurs' extinction, 66 million years ago, starts the Paleogene.
    expect(eraAt(momentOf(65e6)).name).toBe("Paleogen");
    expect(eraAt(momentOf(67e6)).name).toBe("Mesozoikum");
  });

  it("shares a stretch out between the eras", () => {
    const year = erasIn(0, YEAR_SECONDS);
    expect(year).toHaveLength(10);
    expect(year[0].start).toBe(0);
    expect(year[year.length - 1].end).toBeCloseTo(1, 9);
    // Before the Earth is two thirds of the year.
    expect(year[0].end).toBeCloseTo(1 - 4.567e9 / 13.787e9, 6);
    // The last minute is the Pleistocene, then the Holocene.
    expect(erasIn(YEAR_SECONDS - 60, YEAR_SECONDS).map((p) => p.era.name)).toEqual([
      "Pleistocen",
      "Holocen",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { MODELS, modelOut, modelsHtml } from "./models.ts";

describe("from Galileo to Gaia", () => {
  it("runs in time order, from Galileo to Gaia", () => {
    for (let i = 1; i < MODELS.length; i++)
      expect(MODELS[i].year).toBeGreaterThan(MODELS[i - 1].year);
    expect(MODELS[0].who).toContain("Galileo");
    expect(MODELS[MODELS.length - 1].who).toBe("Gaia");
  });

  it("had Shapley's galaxy three times too big and Herschel's Sun near the middle", () => {
    const today = MODELS[MODELS.length - 1];
    const shapley = MODELS.find((m) => m.who.includes("Shapley"));
    const herschel = MODELS.find((m) => m.who.includes("Herschel"));
    expect((shapley?.wide ?? 0) / today.wide).toBe(3);
    expect((herschel?.sun ?? 1) / (herschel?.wide ?? 1)).toBeLessThan(0.1);
  });

  it("draws each model and sits under History", () => {
    expect(modelOut(0)).toContain("Ingen ante");
    expect(modelOut(2)).toContain("mod-sun");
    expect(modelsHtml(1)).toContain('data-act="model"');
    expect(galaxyGroupOf("Fra Galileo til Gaia")).toBe("history");
  });
});

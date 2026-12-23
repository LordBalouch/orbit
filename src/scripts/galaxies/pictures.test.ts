import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { galleryQuery } from "./pictures.ts";

describe("Pictures from NASA", () => {
  it("searches by the familiar name", () => {
    expect(galleryQuery("MESSIER031", "Andromeda Galaxy")).toBe("Andromeda Galaxy");
    expect(galleryQuery("LMC", "Large Magellanic Cloud")).toBe("Large Magellanic Cloud");
  });

  it("falls back on the Messier, NGC or IC number", () => {
    expect(galleryQuery("MESSIER032", "Messier 32")).toBe("Messier 32");
    expect(galleryQuery("NGC0185", "NGC 185")).toBe("NGC 185");
    expect(galleryQuery("IC0010", "IC 10")).toBe("IC 10");
  });

  it("asks for nothing for the dwarfs known only by numbers", () => {
    expect(galleryQuery("KK258", "KK258")).toBeNull();
    expect(galleryQuery("UGC04879", "UGC 4879")).toBeNull();
  });

  it("shows the pictures among what you see", () => {
    expect(galaxyGroupOf("Bilder og film fra NASA")).toBe("see");
  });
});

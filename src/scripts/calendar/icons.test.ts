import { describe, expect, it } from "vitest";
import { iconPath, iconSvg } from "./icons.ts";
import { calendarEvents, futureEvents } from "./timeline.ts";

describe("the events' pictures", () => {
  it("has a picture for every event", () => {
    const missing = [...calendarEvents(), ...futureEvents()].filter((e) => !iconPath(e.key));
    expect(missing.map((e) => e.key)).toEqual([]);
  });

  it("draws one as SVG, and nothing for an unknown event", () => {
    expect(iconSvg("fire")).toContain("<path d=");
    expect(iconSvg("nothing")).toBe("");
  });
});

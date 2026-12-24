import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { COLS, ROWS, gridFrom, loudness, pitchOf, soundHtml } from "./sound.ts";

/** A picture COLS wide and ROWS·4 high, black but for one pure-blue pixel and one yellow one. */
function picture(): Uint8ClampedArray {
  const px = new Uint8ClampedArray(COLS * ROWS * 4 * 4);
  const put = (x: number, y: number, rgb: number[]): void => {
    px.set(rgb, (y * COLS + x) * 4);
  };
  put(10, 0, [0, 0, 255]);
  put(100, ROWS * 4 - 1, [255, 255, 0]);
  return px;
}

describe("listen to the galaxy", () => {
  it("puts high notes at the top, three octaves over the rows", () => {
    expect(pitchOf(ROWS - 1)).toBe(110);
    expect(pitchOf(0)).toBeGreaterThan(pitchOf(1));
    expect(pitchOf(0) / pitchOf(ROWS - 1)).toBe(8);
  });

  it("keeps the faint sky silent", () => {
    expect(loudness(0.2)).toBe(0);
    expect(loudness(1)).toBe(1);
  });

  it("hears blue in Chandra at the top and yellow in Hubble at the bottom", () => {
    const [spitzer, hubble, chandra] = gridFrom(picture());
    expect(chandra[10 * ROWS]).toBe(1);
    expect(hubble[100 * ROWS + ROWS - 1]).toBe(1);
    expect(spitzer.every((v) => v === 0)).toBe(true);
  });

  it("sits under See", () => {
    expect(soundHtml(false, [true, true, true])).toContain('data-act="sound-play"');
    expect(galaxyGroupOf("Hør galaksen")).toBe("see");
  });
});

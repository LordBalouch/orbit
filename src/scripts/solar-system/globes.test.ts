/* The surface maps of the globes on level 2: every map named in globes.ts exists, is an
   equirectangular picture (twice as wide as high), and is credited in the README. */

import { existsSync, readFileSync, statSync } from "node:fs";

import { MAPS } from "./globes.ts";

const ROOT = new URL("../../../", import.meta.url);
const MAP_DIR = new URL("public/img/globes/", ROOT);

/** Width and height of a JPEG, from its frame header. */
function jpegSize(path: URL): [number, number] {
  const data = readFileSync(path);
  let k = 2;
  while (k < data.length) {
    if (data[k] !== 0xff) {
      k++;
      continue;
    }
    const marker = data[k + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2)
      return [data.readUInt16BE(k + 7), data.readUInt16BE(k + 5)];
    k += 2 + data.readUInt16BE(k + 2);
  }
  throw new Error(`no size in ${path}`);
}

test("every map exists and is two to one", () => {
  // 8 planets, 21 moons and Pluto.
  expect(Object.keys(MAPS)).toHaveLength(30);
  const wrong: string[] = [];
  for (const [name, { f, hi }] of Object.entries(MAPS)) {
    for (const file of hi ? [f, hi] : [f]) {
      const path = new URL(`${file}.jpg`, MAP_DIR);
      if (!existsSync(path)) {
        wrong.push(`${name}: ${file} missing`);
        continue;
      }
      const [w, h] = jpegSize(path);
      if (w !== 2 * h || w < 720) wrong.push(`${name}: ${file} is ${w}×${h}`);
    }
  }
  expect(wrong).toEqual([]);
});

test("the sharper moon map", () => {
  const path = new URL(`${MAPS.Moon.hi}.jpg`, MAP_DIR);
  expect(jpegSize(path)).toEqual([4096, 2048]);
  expect(statSync(path).size).toBeLessThan(6_000_000);
});

test("the ring and the credits", () => {
  expect(existsSync(new URL("saturn-ring.png", MAP_DIR))).toBe(true);
  const readme = readFileSync(new URL("README.md", ROOT), "utf8");
  for (const source of ["Solar System Scope", "USGS Astrogeology", "DLR"])
    expect(readme).toContain(source);
});

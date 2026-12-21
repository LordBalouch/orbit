/* ORBIT: the main meteor showers and when they peak, for level 1 (the eclipses view) and
   level 2 (the showers and their comets). A shower comes back when the Earth reaches the same
   place on its orbit each year, so its peak is a solar longitude. */

import * as K from "../solar-system/kepler.ts";
import { EN } from "./language.ts";

/** The Earth as planets.json has it: its Keplerian elements. */
interface Earth {
  elements: readonly number[];
}
interface Shower {
  key: string;
  name: string;
  lambda: number;
  zhr: number;
  ra: number;
  dec: number;
  v: number;
  parent: string;
}

const DEG = Math.PI / 180;

/* The main showers (IMO Meteor Shower Calendar): key, name NO, name EN, solar longitude of the
   peak (J2000), zenithal hourly rate, radiant right ascension and declination (degrees), speed
   (km/s), the parent body. */
export const SHOWERS: Shower[] = (
  [
    ["QUA", "Kvadrantidene", "Quadrantids", 283.15, 80, 230, 49, 41, "2003 EH1"],
    ["LYR", "Lyridene", "Lyrids", 32.32, 18, 271, 34, 49, "C/1861 G1 (Thatcher)"],
    ["ETA", "Eta-akvaridene", "Eta Aquariids", 45.5, 50, 338, -1, 66, "1P/Halley"],
    [
      "SDA",
      "Sørlige delta-akvaridene",
      "Southern Delta Aquariids",
      127,
      25,
      340,
      -16,
      41,
      "96P/Machholz",
    ],
    ["PER", "Perseidene", "Perseids", 140.0, 100, 48, 58, 59, "109P/Swift–Tuttle"],
    ["DRA", "Drakonidene", "Draconids", 195.4, 10, 262, 54, 20, "21P/Giacobini–Zinner"],
    ["ORI", "Orionidene", "Orionids", 208, 20, 95, 16, 66, "1P/Halley"],
    ["LEO", "Leonidene", "Leonids", 235.27, 10, 152, 22, 71, "55P/Tempel–Tuttle"],
    ["GEM", "Geminidene", "Geminids", 262.2, 150, 112, 33, 35, "3200 Phaethon"],
    ["URS", "Ursidene", "Ursids", 270.7, 10, 217, 76, 33, "8P/Tuttle"],
  ] as const
).map(([key, no, en, lambda, zhr, ra, dec, v, parent]) => ({
  key,
  name: EN ? en : no,
  lambda,
  zhr,
  ra,
  dec,
  v,
  parent,
}));

// The Sun's longitude (degrees, J2000) seen from the Earth at Julian day jd.
function solarLongitude(earth: Earth, jd: number) {
  const e = K.planetPosition(earth.elements, jd);
  return (((Math.atan2(-e[1], -e[0]) / DEG) % 360) + 360) % 360;
}
// The time (ms) after `from` when the Sun reaches longitude `lambda`.
export function whenLongitude(earth: Earth, lambda: number, from: number) {
  let jd = K.jdOf(from);
  const ahead = (l: number) => (((lambda - l) % 360) + 360) % 360;
  jd += ahead(solarLongitude(earth, jd)) / 0.9856;
  for (let k = 0; k < 4; k++) {
    let d = lambda - solarLongitude(earth, jd);
    d = ((d + 540) % 360) - 180;
    jd += d / 0.9856;
  }
  return (jd - 2440587.5) * 86400000;
}

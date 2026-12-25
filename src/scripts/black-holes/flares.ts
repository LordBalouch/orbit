/* ORBIT, black holes: «Sgr A* blusser». Now and then Sagittarius A* flares in infrared light for
   an hour or so. In 2018 GRAVITY at the VLT followed three flares and saw the light go round in
   small loops: a hot spot of gas going round the hole about 3.5 Schwarzschild radii out, just
   outside the innermost stable orbit, once in about 45 minutes, seen nearly face on (GRAVITY
   Collaboration 2018).

   Here a spot goes round at r (in M) with angular speed r^−1.5 (coordinate time, so one lap is
   2π r^1.5 GM/c³, 21 s for Sgr A*), speed β = 1/√r. Seen at tilt i from face on, the part of its
   speed towards us is β sin i cos φ, and the light is beamed by δ³ with δ = 1/(γ(1 − β sin i cos φ)).
   The bending of light near the hole is left out. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** GM/c³ for Sagittarius A*, seconds. */
const SGR_SECONDS = 4.3e6 * 4.925491e-6;
const STEPS = 48;

/** One lap at r (in M), minutes, for Sagittarius A*. */
export const lapMinutes = (r: number): number => (2 * Math.PI * r ** 1.5 * SGR_SECONDS) / 60;

/** Brightness round one lap, relative to the spot at rest: δ³ at STEPS points. */
export function beamedLight(r: number, tilt: number): number[] {
  const beta = 1 / Math.sqrt(r);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const s = Math.sin((tilt * Math.PI) / 180);
  return Array.from({ length: STEPS + 1 }, (_, n) => {
    const phi = (2 * Math.PI * n) / STEPS;
    const delta = 1 / (gamma * (1 - beta * s * Math.cos(phi)));
    return delta ** 3;
  });
}

/** Slider 0–1000 ↔ r from 6 to 20 M. */
export const flareROf = (s: number): number => 6 + (14 * s) / 1000;
const flareSlider = (r: number) => Math.round(((r - 6) / 14) * 1000);

const W = 320;
const H = 160;
const DUR = 4; // seconds per lap on screen

function flareSvg(r: number, tilt: number): string {
  const light = beamedLight(r, tilt);
  const most = Math.max(...light);
  const least = Math.min(...light);
  // The orbit seen at tilt: a circle squashed by cos i, round the horizon (2 M).
  const cx = 70;
  const cy = 80;
  // The orbit is drawn the same size whatever r; the horizon shrinks instead.
  const scale = 50 / r;
  const rx = r * scale;
  const ry = rx * Math.cos((tilt * Math.PI) / 180);
  const horizon = 2 * scale;
  // φ = 0 on the far left, going down to the near side at the bottom: at φ = 0 it moves straight
  // towards us, at π straight away.
  const points = Array.from({ length: STEPS + 1 }, (_, n) => {
    const phi = (2 * Math.PI * n) / STEPS;
    return [cx - rx * Math.cos(phi), cy + ry * Math.sin(phi)];
  });
  const orbit = points
    .map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join("");
  const opacity = light.map((l) => (0.25 + (0.75 * (l - least)) / (most - least || 1)).toFixed(2));
  const size = light.map((l) => (3 + (4 * (l - least)) / (most - least || 1)).toFixed(1));
  // The light curve on the right, two laps.
  const lx = 150;
  const lw = 160;
  const ly = 120;
  const lh = 80;
  const curve = [0, 1]
    .flatMap((lap) =>
      light.map((l, n) => [lx + ((lap + n / STEPS) * lw) / 2, ly - (lh * l) / (most * 1.1)]),
    )
    .map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join("");
  return `<svg class="bh-flare" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Den varme flekken og lyset fra den", "The hot spot and its light")}">
    <path d="${orbit}" class="fl-orbit"/>
    <circle cx="${cx}" cy="${cy}" r="${horizon.toFixed(1)}" class="fl-shadow"/>
    <circle r="4" class="fl-spot"><animateMotion path="${orbit}" dur="${DUR}s" repeatCount="indefinite"/><animate attributeName="opacity" values="${opacity.join(";")}" dur="${DUR}s" repeatCount="indefinite"/><animate attributeName="r" values="${size.join(";")}" dur="${DUR}s" repeatCount="indefinite"/></circle>
    <text x="${cx}" y="14" class="fl-head">${tr("Flekken rundt hullet", "The spot round the hole")}</text>
    <text x="${lx + lw / 2}" y="14" class="fl-head">${tr("Lyset vi ser", "The light we see")}</text>
    <line x1="${lx}" y1="${ly}" x2="${lx + lw}" y2="${ly}" class="fl-axis"/>
    <path d="${curve}" class="fl-curve"/>
    <line x1="${lx}" y1="${ly - lh}" x2="${lx}" y2="${ly}" class="fl-now"><animate attributeName="x1" values="${lx};${lx + lw / 2}" dur="${DUR}s" repeatCount="indefinite"/><animate attributeName="x2" values="${lx};${lx + lw / 2}" dur="${DUR}s" repeatCount="indefinite"/></line>
    <text x="${lx + lw}" y="${ly + 14}" class="fl-key end">${tr("to runder", "two laps")}: ${fmt0.format(2 * lapMinutes(r))} min</text></svg>`;
}

/** The numbers and words under the picture. */
export function flareOut(r: number, tilt: number): string {
  const light = beamedLight(r, tilt);
  const swing = Math.max(...light) / Math.min(...light);
  return `${flareSvg(r, tilt)}
    <p>${tr(
      `Flekken går ${fmt1.format(r / 2)} Schwarzschild-radier ut, rundt på ${fmt0.format(lapMinutes(r))} minutter, med ${fmt2.format(1 / Math.sqrt(r))} ganger lysfarten. Sett ${fmt0.format(tilt)}° fra rett ovenfra lyser den ${fmt1.format(swing)} ganger sterkere når den kommer mot oss enn når den går fra oss.`,
      `The spot goes round ${fmt1.format(r / 2)} Schwarzschild radii out, once in ${fmt0.format(lapMinutes(r))} minutes, at ${fmt2.format(1 / Math.sqrt(r))} times the speed of light. Seen ${fmt0.format(tilt)}° from face on it shines ${fmt1.format(swing)} times brighter coming towards us than going away.`,
    )}</p>`;
}

/** The box. */
export function flareHtml(r: number, tilt: number): string {
  const button = (t: number, label: string) =>
    `<button type="button" class="btn ghost" data-act="flare" data-tilt="${t}" aria-pressed="${t === tilt}">${label}</button>`;
  return `<div class="kicker spaced">${tr("Sgr A* blusser", "Sgr A* flares")}</div>
    <p class="muted">${tr(
      "Noen ganger om dagen blusser Sagittarius A* opp i infrarødt lys. I 2018 fulgte GRAVITY ved Very Large Telescope tre slike blaff og så lyset gå i små ringer: en varm flekk av gass som gikk rundt hullet på rundt 45 minutter, rett utenfor den innerste stabile banen.",
      "A few times a day Sagittarius A* flares up in infrared light. In 2018 GRAVITY at the Very Large Telescope followed three such flares and saw the light go round in small loops: a hot spot of gas going round the hole in about 45 minutes, just outside the innermost stable orbit.",
    )}</p>
    <div class="row life-presets">${button(30, tr("Nesten ovenfra, som GRAVITY så", "Nearly face on, as GRAVITY saw"))}${button(80, tr("Fra siden", "From the side"))}</div>
    <label class="roche-slider">${tr("Hvor langt ut", "How far out")}
      <input type="range" data-flare min="0" max="1000" value="${flareSlider(r)}"/></label>
    <div data-flare-out>${flareOut(r, tilt)}</div>
    <p class="note">${tr(
      "Lyset forsterkes når flekken kommer mot oss (dopplerstråling) og svekkes når den går fra oss. Bøyningen av lyset nær hullet er ikke med, og tida er slik den går langt unna. Banen og tida fra GRAVITY-samarbeidet (2018).",
      "The light is boosted when the spot comes towards us (Doppler beaming) and dimmed when it goes away. The bending of light near the hole is left out, and time is as it runs far away. Orbit and timing from the GRAVITY Collaboration (2018).",
    )}</p>`;
}

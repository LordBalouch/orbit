/* ORBIT level 4: «Spiralarmer er trafikkø». Stars go round on a flat rotation curve (220 km/s at
   every radius), so the inner ones lap the outer ones. If the arms were made of the same stars,
   they would wind up into a tight coil in a few hundred million years: the winding problem. Lin
   and Shu (1964) answered that the arms are a density wave, a pattern that turns stiffly and more
   slowly (here 25 km/s per kpc, close to the Milky Way's), which the stars drive through and are
   slowed in, like cars in a queue. Each star here keeps its own orbit; in the wave it is only
   shifted a little along it, θ = u + (A/2)·sin 2φ, where φ is its angle from the arm, which makes
   the density 1/(1 + A cos 2φ). Young blue stars light up the queue. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** km/s per kpc in radians per million years. */
const PER_MYR = 1.0227e-3;
const SPEED = 220;
/** How fast the arm pattern turns, km/s per kpc. */
export const PATTERN = 25;
const PITCH = (25 * Math.PI) / 180;
const SQUEEZE = 0.8;
const INNER = 1.5;
const OUTER = 15;
/** The Sun and a star nearer the middle, in kpc from the centre. */
export const SUN_KPC = 8.15;
export const INNER_KPC = 4;

export type SpiralMode = "wave" | "stars";

/** Angular speed at radius r (kpc), radians per million years. */
export const omega = (kpc: number): number => (SPEED / kpc) * PER_MYR;

/** The angle of an arm at radius r: a logarithmic spiral. */
const armAt = (kpc: number): number => Math.log(kpc) / Math.tan(PITCH);

/** How many more turns the inner edge has made than the outer one after t million years. */
export const windings = (myr: number): number =>
  ((omega(INNER) - omega(OUTER)) * myr) / (2 * Math.PI);

/** How many times a star at radius r has gone through one of the two arms in t million years. */
export const passes = (kpc: number, myr: number): number =>
  Math.floor((Math.abs(omega(kpc) - PATTERN * PER_MYR) * myr) / Math.PI);

/** Where the stars are drawn from: the same each time. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Star {
  r: number;
  start: number;
}

const STARS: Star[] = (() => {
  const next = random(11);
  const out: Star[] = [];
  for (let i = 0; i < 2600; i++) {
    const r = INNER + (OUTER - INNER) * Math.sqrt(next());
    out.push({ r, start: next() * Math.PI * 2 });
  }
  return out;
})();

/** Angle of a star after t million years, and how deep in an arm it is (0–1). */
export function starAt(s: Star, myr: number, mode: SpiralMode): [angle: number, arm: number] {
  if (mode === "stars") {
    // The arms are stars: two thin spirals to begin with, then each star goes its own way.
    const start = armAt(s.r) + (s.start < Math.PI ? 0 : Math.PI) + (s.start % Math.PI) * 0.12;
    return [start + omega(s.r) * myr, 1];
  }
  const u = s.start + omega(s.r) * myr;
  const phase = u - PATTERN * PER_MYR * myr - armAt(s.r);
  const angle = u + (SQUEEZE / 2) * Math.sin(2 * phase);
  // 2φ = π is the middle of an arm, where the stars bunch up.
  return [angle, (1 - Math.cos(2 * phase)) / 2];
}

export function paintSpiral(
  ctx: CanvasRenderingContext2D,
  myr: number,
  mode: SpiralMode,
  size: number,
): void {
  const c = size / 2;
  const k = (size * 0.46) / OUTER;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  STARS.forEach((s, i) => {
    const [a, arm] = starAt(s, myr, mode);
    const blue = mode === "wave" && i % 2 === 0 && arm > 0.7;
    ctx.fillStyle = blue ? "rgba(150,190,255,0.85)" : "rgba(255,206,150,0.45)";
    const d = blue ? 2.2 : 1.6;
    ctx.fillRect(c + Math.cos(a) * s.r * k - d / 2, c - Math.sin(a) * s.r * k - d / 2, d, d);
  });
  ctx.globalCompositeOperation = "source-over";
  const mark = (kpc: number, start: number, colour: string) => {
    const [a] = starAt({ r: kpc, start }, myr, "wave");
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * kpc * k, c - Math.sin(a) * kpc * k, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  if (mode === "wave") {
    mark(SUN_KPC, 0.6, "#fbbf24");
    mark(INNER_KPC, 2.4, "#f87171");
  }
}

/** The text under the picture. */
export function spiralOut(myr: number, mode: SpiralMode): string {
  const time = `<tr><td>${tr("Tid", "Time")}</td><td>${fmt.format(myr)} ${tr("millioner år", "million years")}</td></tr>`;
  if (mode === "stars")
    return `<table class="travel">${time}
      <tr><td>${tr("Armene har viklet seg", "The arms have wound")}</td><td>${fmt1.format(windings(myr))} ${tr("ganger rundt", "times round")}</td></tr></table>
      <p class="note">${tr(
        "Stjernene nær midten går mange flere runder enn de ytterst, så armene vikles opp som en fjær. Etter noen hundre millioner år er de borte. Men galakser er milliarder av år gamle og har fortsatt armer.",
        "The stars near the middle go round many more times than those at the edge, so the arms coil up like a spring. After a few hundred million years they are gone. But galaxies are billions of years old and still have arms.",
      )}</p>`;
  return `<table class="travel">${time}
    <tr><td><span class="spiral-dot inner"></span>${tr("Stjerne 13 000 lysår fra midten", "Star 13,000 light-years out")}</td><td>${tr(`gjennom en arm ${passes(INNER_KPC, myr)} ganger`, `through an arm ${passes(INNER_KPC, myr)} times`)}</td></tr>
    <tr><td><span class="spiral-dot sun"></span>${tr("Sola", "The Sun")}</td><td>${tr(`gjennom en arm ${passes(SUN_KPC, myr)} ganger`, `through an arm ${passes(SUN_KPC, myr)} times`)}</td></tr></table>
    <p class="note">${tr(
      "Armene snurrer saktere enn stjernene. Stjernene kjører inn i armen bakfra, bremses i køen og kjører ut igjen. Gassen presses sammen der, og nye blå stjerner tennes. Sola går nesten like fort som armene, så den kommer sjelden gjennom en.",
      "The arms turn more slowly than the stars. The stars drive into an arm from behind, are slowed in the queue and drive out again. The gas is squeezed there, and new blue stars light up. The Sun moves almost as fast as the arms, so it rarely goes through one.",
    )}</p>`;
}

/** The box. */
export function spiralHtml(myr: number, mode: SpiralMode, playing: boolean): string {
  const modes: [SpiralMode, string, string][] = [
    ["wave", "Armene er en kø", "The arms are a queue"],
    ["stars", "Armene er stjerner", "The arms are stars"],
  ];
  return `<div class="kicker spaced">${tr("Spiralarmer er trafikkø", "Spiral arms are traffic jams")}</div>
    <p class="muted">${tr(
      "Hvorfor vikler ikke spiralarmene seg opp? Sammenlign de to forklaringene.",
      "Why don't the spiral arms wind up? Compare the two explanations.",
    )}</p>
    <div class="row life-presets">${modes.map(([m, no, en]) => `<button type="button" class="btn ghost" data-act="spiral-mode" data-mode="${m}" aria-pressed="${m === mode}">${tr(no, en)}</button>`).join("")}</div>
    <canvas class="web-sim spiral-sim" width="300" height="300"></canvas>
    <div class="row"><button type="button" class="btn" data-act="spiral-play">${playing ? "❚❚" : "▶"}</button><button type="button" class="btn ghost" data-act="spiral-reset">${tr("Start på nytt", "Start again")}</button></div>
    <div data-spiral-out>${spiralOut(myr, mode)}</div>`;
}

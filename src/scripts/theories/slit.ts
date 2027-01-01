/* ORBIT, theme: theories. «Dobbeltspalten»: particles sent one at a time through two slits land
   one by one, and the stripes of a wave build up. Look at which slit each one takes, and the
   stripes are gone. The hits are simulated, drawn at random from the pattern quantum mechanics
   gives; three interpretations of what happens to each particle sit under it. */

import { tr } from "../shared/language.ts";
import { drawLabel, polyline, seededRandom } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

const sinc = (x: number): number => (Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x);

/** How likely a hit is at height u on the screen (−1 to 1, the largest 1), with both slits
    open and no one looking, or with a detector at the slits. */
export function chance(u: number, watched: boolean): number {
  const spread = sinc(Math.PI * u) ** 2;
  return watched ? spread : Math.cos(3 * Math.PI * u) ** 2 * spread;
}

/** A hit drawn from the pattern: rejection sampling with a given random source. */
export function sample(random: () => number, watched: boolean): number {
  for (;;) {
    const u = random() * 2 - 1;
    if (random() < chance(u, watched)) return u;
  }
}

const MAX_HITS = 5000;
let watched = false;
let hits: [u: number, jitter: number][] = [];
let random = seededRandom(1801);
let clock = 0;

function restart(): void {
  hits = [];
  random = seededRandom(1801);
  clock = 0;
}

function out(): string {
  return watched
    ? tr(
        "Med en måler ved spaltene: nå vet vi hvilken spalte hver partikkel gikk gjennom, og stripene er borte. Igjen er en jevn klump, summen av partikler som gikk gjennom den ene eller den andre.",
        "With a detector at the slits: now we know which slit each particle went through, and the stripes are gone. What is left is a smooth lump, the sum of particles that went through one or the other.",
      )
    : tr(
        "Ingen ser etter: hver partikkel lander på ett sted, men sammen tegner de stripene til en bølge som gikk gjennom begge spaltene.",
        "No one looking: each particle lands in one place, but together they draw the stripes of a wave that went through both slits.",
      );
}

const VIEWS: readonly [string, string][] = [
  [
    tr("København", "Copenhagen"),
    tr(
      "Bølgen er det vi kan vite. Ved målingen velges ett treff tilfeldig. Hvor partikkelen var før, er et spørsmål uten svar.",
      "The wave is what we can know. At the measurement one hit is chosen at random. Where the particle was before is a question with no answer.",
    ),
  ],
  [
    tr("Mange verdener", "Many worlds"),
    tr(
      "Alle treffene skjer, hvert i sin gren av verden. Du ser bare det i din gren.",
      "Every hit happens, each in its own branch of the world. You only see the one in yours.",
    ),
  ],
  [
    tr("Pilotbølge", "Pilot wave"),
    tr(
      "Partikkelen går alltid gjennom én spalte, men den styres av en bølge som går gjennom begge.",
      "The particle always goes through one slit, but it is steered by a wave that goes through both.",
    ),
  ],
];

function controls(): string {
  return `<div class="th-drake">
    <div class="row life-presets">
      <button type="button" class="btn" data-slit="watch" aria-pressed="${watched}">${tr("Se hvilken spalte", "Watch which slit")}</button>
      <button type="button" class="btn ghost" data-slit="again">${tr("Begynn på nytt", "Start again")}</button>
    </div>
    <p data-slit-out aria-live="polite">${out()}</p>
    <table class="travel">${VIEWS.map(([name, text]) => `<tr><td>${name}</td><td>${text}</td></tr>`).join("")}</table></div>`;
}

function act(el: HTMLElement, article: HTMLElement): void {
  const what = el.dataset.slit;
  if (!what) return;
  if (what === "watch") {
    watched = !watched;
    el.setAttribute("aria-pressed", String(watched));
    const result = article.querySelector("[data-slit-out]");
    if (result) result.innerHTML = out();
  }
  restart();
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, _t: number, dt: number): void {
  clock += dt;
  // Slowly at first, one at a time, then faster.
  const wanted = Math.min(MAX_HITS, Math.floor(clock < 4 ? clock * 3 : 12 + (clock - 4) ** 2 * 40));
  while (hits.length < wanted) hits.push([sample(random, watched), random()]);

  const top = 30;
  const bottom = h - 30;
  const mid = (top + bottom) / 2;
  const half = (bottom - top) / 2;
  const source = w * 0.08;
  const wall = w * 0.3;
  const screen = w * 0.66;
  const screenWidth = w * 0.08;
  const bars = w * 0.78;

  // The source and the wall with its two slits.
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(source, mid, 6, 0, Math.PI * 2);
  ctx.fill();
  const gap = half * 0.16;
  const slit = 7;
  ctx.fillStyle = "rgba(148,163,184,0.7)";
  ctx.fillRect(wall - 3, top, 6, mid - gap - slit - top);
  ctx.fillRect(wall - 3, mid - gap + slit, 6, 2 * (gap - slit));
  ctx.fillRect(wall - 3, mid + gap + slit, 6, bottom - mid - gap - slit);
  if (watched) {
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(wall + 6, mid - gap - 6, 8, 12);
    ctx.fillRect(wall + 6, mid + gap - 6, 8, 12);
  }

  // The screen, where every hit leaves a dot.
  ctx.fillStyle = "rgba(15,23,42,0.9)";
  ctx.fillRect(screen, top, screenWidth, bottom - top);
  ctx.fillStyle = "rgba(125,211,252,0.85)";
  for (const [u, jitter] of hits)
    ctx.fillRect(screen + jitter * (screenWidth - 2), mid + u * half, 1.6, 1.6);

  // How the hits pile up, and the pattern they follow.
  const bins = 80;
  const counts: number[] = Array.from({ length: bins }, () => 0);
  for (const [u] of hits) counts[Math.min(bins - 1, Math.floor(((u + 1) / 2) * bins))]++;
  const peak = Math.max(1, ...counts);
  const room = w - 16 - bars;
  ctx.fillStyle = "rgba(125,211,252,0.35)";
  counts.forEach((n, k) => {
    const y = top + (k / bins) * (bottom - top);
    ctx.fillRect(bars, y, (n / peak) * room, (bottom - top) / bins - 0.5);
  });
  const curve: [number, number][] = [];
  let most = 0;
  for (let k = 0; k <= 200; k++) most = Math.max(most, chance(-1 + k / 100, watched));
  for (let k = 0; k <= 200; k++) {
    const u = -1 + k / 100;
    curve.push([bars + (chance(u, watched) / most) * room, mid + u * half]);
  }
  if (hits.length > 300) polyline(ctx, curve, "#e2e8f0", 1.2, [3, 3]);

  drawLabel(ctx, 14, 20, tr(`${hits.length} partikler`, `${hits.length} particles`), "#cbd5e1");
  drawLabel(ctx, wall, bottom + 18, tr("to spalter", "two slits"), "#94a3b8", "center");
  drawLabel(
    ctx,
    screen + screenWidth / 2,
    bottom + 18,
    tr("skjerm", "screen"),
    "#94a3b8",
    "center",
  );
  drawLabel(ctx, 14, 38, tr("Simulert", "Simulated"), "#94a3b8");
}

export const slitCard: TheoryCard = {
  id: "double-slit",
  group: "meaning",
  kind: "computed",
  support: "solid",
  title: tr("Dobbeltspalten", "The double slit"),
  status: tr(
    "Forsøket er gjort tusenvis av ganger. Hva det betyr, er uavklart.",
    "The experiment has been done thousands of times. What it means is unsettled.",
  ),
  text: tr(
    "Send partikler, ett elektron eller foton om gangen, mot en vegg med to spalter. Hver av dem lander på ett punkt, som en kule. Men etter tusenvis av treff danner punktene striper, slik bare en bølge som går gjennom begge spaltene samtidig kan lage. Sett en måler ved spaltene for å se hvilken vei hver partikkel tar, og stripene forsvinner. Richard Feynman kalte dette det eneste mysteriet i kvantefysikken. Tolkningene under er enige om alt som kan måles, men ikke om hva som skjer på veien.",
    "Send particles, one electron or photon at a time, at a wall with two slits. Each lands at one point, like a bullet. But after thousands of hits the points form stripes, which only a wave going through both slits at once can make. Put a detector at the slits to see which way each particle takes, and the stripes vanish. Richard Feynman called this the only mystery of quantum physics. The interpretations below agree on everything that can be measured, but not on what happens on the way.",
  ),
  note: tr(
    "Treffene er simulert: hvert punkt er trukket tilfeldig fra mønsteret kvantemekanikken gir for to spalter. Den stiplede kurven er selve mønsteret. Forsøket med enkeltelektroner ble gjort av Tonomura og kolleger i 1989.",
    "The hits are simulated: each point is drawn at random from the pattern quantum mechanics gives for two slits. The dashed curve is the pattern itself. The experiment with single electrons was done by Tonomura and colleagues in 1989.",
  ),
  controls,
  act,
  draw,
};

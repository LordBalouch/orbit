/* ORBIT level 5: «Bygg den kosmiske veven». A toy simulation in 2D: 500 lumps of matter start
   almost evenly spread, with small ripples like those in the background radiation. Gravity
   pulls them together and the expansion of the universe holds them back (as a drag on their
   speed). Knots and empty voids grow out of nothing; the real simulations, with billions of
   lumps in 3D, also show the threads between them.
   With only ordinary matter (a sixth of the mass) the pull is too weak to build much by today:
   that is one of the reasons we think dark matter exists. It is an illustration, not a real
   cosmological simulation: the box wraps round at the edges, and the clock is only roughly
   linked to the age of the universe. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const N = 500;
const SOFT2 = 0.012 ** 2;
const PULL = 0.0002;
const DRAG = 1.6;
/** Ordinary matter is about a sixth of all matter (Planck 2018: 0.049 / 0.315). */
const ORDINARY = 0.049 / 0.315;
/** The run ends at 1, which stands for today. */
const END = 1;
const AGE = 13.8;
const START_AGE = 0.38e-3; // billion years: the background radiation

interface Web {
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  t: number;
  dark: boolean;
}

/** A seeded random number generator, so the same web grows every time. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Almost even, with a few gentle ripples and a little noise. */
export function createWeb(dark = true, seed = 1989): Web {
  const r = random(seed);
  const side = Math.ceil(Math.sqrt(N));
  const waves = Array.from({ length: 6 }, () => [
    1 + Math.floor(r() * 4),
    1 + Math.floor(r() * 4),
    r() * Math.PI * 2,
  ]);
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let px = ((i % side) + 0.5) / side;
    let py = (Math.floor(i / side) + 0.5) / side;
    for (const [kx, ky, p] of waves) {
      const s = Math.sin(2 * Math.PI * (kx * px + ky * py) + p) * 0.0025;
      px += s * kx;
      py += s * ky;
    }
    x[i] = (px + (r() - 0.5) * 0.004 + 1) % 1;
    y[i] = (py + (r() - 0.5) * 0.004 + 1) % 1;
  }
  return { x, y, vx: new Float64Array(N), vy: new Float64Array(N), t: 0, dark };
}

const wrap = (d: number) => d - Math.round(d);

/** One step of dt (in the run's own time, 0 to 1). */
export function stepWeb(w: Web, dt: number): void {
  const pull = (w.dark ? 1 : ORDINARY) * PULL;
  const { x, y, vx, vy } = w;
  for (let i = 0; i < N; i++) {
    let ax = 0;
    let ay = 0;
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const dx = wrap(x[j] - x[i]);
      const dy = wrap(y[j] - y[i]);
      const r2 = dx * dx + dy * dy + SOFT2;
      const f = 1 / (r2 * Math.sqrt(r2));
      ax += dx * f;
      ay += dy * f;
    }
    vx[i] = (vx[i] + ax * pull * dt) * (1 - DRAG * dt);
    vy[i] = (vy[i] + ay * pull * dt) * (1 - DRAG * dt);
  }
  for (let i = 0; i < N; i++) {
    x[i] = (x[i] + vx[i] * dt + 1) % 1;
    y[i] = (y[i] + vy[i] * dt + 1) % 1;
  }
  w.t = Math.min(END, w.t + dt);
}

export const done = (w: Web): boolean => w.t >= END;

/** How clumped it is: the share of lumps with five or more others within 0.03 of the box. */
export function clumped(w: Web): number {
  let n = 0;
  for (let i = 0; i < N; i++) {
    let near = 0;
    for (let j = 0; j < N && near < 5; j++) {
      if (j === i) continue;
      const dx = wrap(w.x[j] - w.x[i]);
      const dy = wrap(w.y[j] - w.y[i]);
      if (dx * dx + dy * dy < 0.0009) near++;
    }
    if (near >= 5) n++;
  }
  return n / N;
}

/** The age of the universe the run stands for, in billions of years (grows as t squared, so the
    early part, where little happens, goes quickly). */
export const ageOf = (t: number): number => START_AGE + (AGE - START_AGE) * t * t;

export function paintWeb(ctx: CanvasRenderingContext2D, w: Web, size: number): void {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = w.dark ? "rgba(168,140,255,0.55)" : "rgba(125,211,252,0.55)";
  for (let i = 0; i < N; i++) {
    ctx.beginPath();
    ctx.arc(w.x[i] * size, w.y[i] * size, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}

/** The line under the picture. */
export function webOut(w: Web): string {
  const age = ageOf(w.t);
  const when =
    age < 0.01
      ? tr(
          "Bakgrunnsstrålingen: nesten helt jevnt",
          "The background radiation: almost perfectly even",
        )
      : tr(
          `Universet er ${fmt1.format(age)} milliarder år`,
          `The universe is ${fmt1.format(age)} billion years old`,
        );
  const share = Math.round(clumped(w) * 100);
  return `${when}. ${tr(`${share} % av stoffet ligger i klumper.`, `${share}% of the matter lies in clumps.`)}${
    done(w)
      ? ` ${
          w.dark
            ? tr(
                "I dag: knuter med tomrom imellom, slik hopene ligger. Med millioner av klumper i 3D blir knutene bundet sammen av tråder.",
                "Today: knots with voids between, as the clusters lie. With millions of lumps in 3D the knots are tied together by threads.",
              )
            : tr(
                "I dag, uten mørk materie: nesten ingen struktur. Tyngdekraften fra vanlig stoff alene rekker ikke.",
                "Today, without dark matter: almost no structure. The pull of ordinary matter alone is not enough.",
              )
        }`
      : ""
  }`;
}

/** The box. */
export function webHtml(dark: boolean, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Bygg den kosmiske veven", "Build the cosmic web")}</div>
    <p class="muted">${tr(
      "Hopene og superhopene vokste fra små krusninger. Trykk spill og se tyngdekraften dra 500 klumper sammen til knuter, mens utvidelsen holder igjen. Prøv så uten mørk materie.",
      "The clusters and superclusters grew from small ripples. Press play and watch gravity pull 500 lumps together into knots, while the expansion holds back. Then try without dark matter.",
    )}</p>
    <canvas class="web-sim" width="300" height="300"></canvas>
    <p class="note" data-web-out></p>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="web-play">${playing ? "❚❚" : "▶"}</button>
      <button type="button" class="btn ghost" data-act="web-dark" aria-pressed="${dark}">${tr("Med mørk materie", "With dark matter")}</button>
      <button type="button" class="btn ghost" data-act="web-plain" aria-pressed="${!dark}">${tr("Bare vanlig stoff", "Ordinary matter only")}</button>
    </div>
    <p class="note">${tr("En leke-simulering i 2D, ikke en ekte kosmologisk simulering. Klokka er omtrentlig.", "A toy simulation in 2D, not a real cosmological simulation. The clock is rough.")}</p>`;
}

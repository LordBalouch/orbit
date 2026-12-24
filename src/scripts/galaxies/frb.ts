/* ORBIT level 4: «Raske radioglimt». A fast radio burst lasts a few milliseconds, but the free
   electrons it passes on the way slow the low frequencies more than the high ones: the delay is
   4.149 ms · DM · (f⁻² − f_top⁻²), f in GHz, where the dispersion measure DM (pc/cm³) counts the
   electrons along the path. The picture is a waterfall like the ones from ASKAP: 64 channels from
   1.1 to 1.5 GHz against time, with seeded noise. Slide the guess until the sweep stands straight
   up; then the summed pulse on top is at its tallest, and DM tells how far the burst came.
   Bursts: FRB 20200428A from the magnetar SGR 1935+2154 inside the Milky Way (CHIME and STARE2,
   DM 332.7); FRB 20121102A, the first known repeater (DM 557, host at z = 0.193, Tendulkar et al.
   2017); FRB 20220610A (DM 1458, z = 1.016, Ryder et al. 2023). The distance guess takes off the
   Milky Way's own share in that direction, 50 for its halo and 50 for the host, and divides the
   rest by about 935 per unit of redshift (the Macquart relation, 2020). */

import { LOCALE, tr } from "../shared/language.ts";
import { ageAt } from "./too-early.ts";

const K_MS = 4.149;
const F_LOW = 1.1;
const F_TOP = 1.5;
const CHANNELS = 64;
const PER_Z = 935;
const HALO_AND_HOST = 100;

interface Burst {
  name: string;
  dm: number;
  /** Electrons from the Milky Way's disc in that direction, pc/cm³. */
  ownDm: number;
  /** Measured redshift of the host, or null for one inside the Milky Way. */
  z: number | null;
  no: string;
  en: string;
}

export const BURSTS: Burst[] = [
  {
    name: "FRB 20200428A",
    dm: 332.7,
    ownDm: 332.7,
    z: null,
    no: "fra magnetaren SGR 1935+2154 i Melkeveien",
    en: "from the magnetar SGR 1935+2154 in the Milky Way",
  },
  {
    name: "FRB 20121102A",
    dm: 557,
    ownDm: 188,
    z: 0.193,
    no: "det første glimtet som kom igjen",
    en: "the first burst that came back",
  },
  {
    name: "FRB 20220610A",
    dm: 1458,
    ownDm: 31,
    z: 1.016,
    no: "det fjerneste med kjent vertsgalakse",
    en: "the furthest with a known host galaxy",
  },
];

/** Delay at frequency f (GHz) behind the top of the band, ms. */
export const delayMs = (dm: number, f: number): number => K_MS * dm * (f ** -2 - F_TOP ** -2);

/** Redshift guessed from the electrons. */
export const zFromDm = (b: Burst): number => Math.max(0, (b.dm - b.ownDm - HALO_AND_HOST) / PER_Z);

/** How long the light has travelled from redshift z, billion years. */
export const travelGyr = (z: number): number => (ageAt(0) - ageAt(z)) / 1000;

/** Whether the guess straightens the sweep: within 3 %. */
export const straight = (b: Burst, guess: number): boolean => Math.abs(guess - b.dm) <= 0.03 * b.dm;

const windowMs = (b: Burst): number => Math.max(500, 1.25 * delayMs(b.dm, F_LOW) + 120);

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Draw the waterfall with the guess taken out, and the summed pulse above it. */
export function paintFrb(
  ctx: CanvasRenderingContext2D,
  b: Burst,
  guess: number,
  w: number,
  h: number,
): void {
  const top = 70;
  const bottom = 34;
  const rowH = (h - top - bottom) / CHANNELS;
  const span = windowMs(b);
  const x0 = 86;
  const xOf = (ms: number): number => x0 + (ms / span) * (w - x0 - 8);
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, w, h);
  const rnd = random(99);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = `rgba(148,163,184,${(0.08 + rnd() * 0.18).toFixed(2)})`;
    ctx.fillRect(x0 + rnd() * (w - x0 - 8), top + rnd() * (h - top - bottom), 3, rowH);
  }
  const sums = new Float64Array(Math.ceil(w));
  ctx.fillStyle = straight(b, guess) ? "#4ade80" : "#fde047";
  for (let c = 0; c < CHANNELS; c++) {
    const f = F_TOP - ((c + 0.5) / CHANNELS) * (F_TOP - F_LOW);
    const at = 60 + delayMs(b.dm, f) - delayMs(guess, f);
    const x = xOf(at);
    if (x < x0 || x > w - 8) continue;
    ctx.fillRect(x - 2.5, top + c * rowH, 5, rowH + 0.5);
    for (let dx = -3; dx <= 3; dx++) {
      const k = Math.round(x) + dx;
      if (k >= 0 && k < sums.length) sums[k] += 1;
    }
  }
  ctx.strokeStyle = straight(b, guess) ? "#4ade80" : "#94a3b8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = x0; x < w - 8; x++) {
    const y = top - 8 - (sums[x] / CHANNELS) * (top - 16);
    if (x === x0) ctx.moveTo(x, y);
    else ctx.lineTo(x, Math.max(4, y));
  }
  ctx.stroke();
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.75)";
  ctx.textAlign = "right";
  ctx.fillText("1,5 GHz", x0 - 8, top + 16);
  ctx.fillText("1,1 GHz", x0 - 8, h - bottom);
  ctx.fillText(tr("samlet puls", "summed pulse"), w - 8, 22);
  ctx.textAlign = "right";
  const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  ctx.fillText(`${fmt.format(span)} ms`, w - 8, h - 8);
  ctx.textAlign = "left";
  ctx.fillText(tr("tid →", "time →"), x0, h - 8);
}

/** The numbers under the picture. */
export function frbOut(k: number, guess: number): string {
  const b = BURSTS[k];
  const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  const two = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
  const rows = [
    `<tr><td>${tr("Glimtet", "The burst")}</td><td>${b.name}, ${tr(b.no, b.en)}</td></tr>`,
    `<tr><td>${tr("Ditt anslag for DM", "Your DM guess")}</td><td>${whole.format(guess)} pc/cm³</td></tr>`,
    `<tr><td>${tr("Forsinkelse over båndet", "Delay across the band")}</td><td>${whole.format(delayMs(b.dm, F_LOW))} ms</td></tr>`,
  ];
  if (straight(b, guess)) {
    if (b.z === null) {
      rows.push(
        `<tr><td>${tr("Hvor langt", "How far")}</td><td>${tr("Alle elektronene er i Melkeveien: glimtet kom herfra, rundt 30 000 lysår unna", "All the electrons are in the Milky Way: the burst came from here, about 30,000 light-years away")}</td></tr>`,
      );
    } else {
      const zGuess = zFromDm(b);
      rows.push(
        `<tr><td>${tr("Anslått ut fra elektronene", "Guessed from the electrons")}</td><td>z ≈ ${two.format(zGuess)}, ${one.format(travelGyr(zGuess))} ${tr("milliarder år underveis", "billion years on the way")}</td></tr>`,
        `<tr><td>${tr("Målt i vertsgalaksen", "Measured in the host galaxy")}</td><td>z = ${two.format(b.z)}, ${one.format(travelGyr(b.z))} ${tr("milliarder år underveis", "billion years on the way")}</td></tr>`,
      );
    }
  }
  const state = straight(b, guess)
    ? `<p class="frb-hit">${tr("Rett opp! Pulsen står samlet.", "Straight! The pulse is all together.")}</p>`
    : `<p class="muted">${tr("Dra til sveipet står rett opp.", "Slide until the sweep stands straight up.")}</p>`;
  return `${state}<table class="travel">${rows.join("")}</table>`;
}

/** The box. */
export function frbHtml(k: number, guess: number): string {
  const buttons = BURSTS.map(
    (b, i) =>
      `<button type="button" class="btn" data-act="frb-pick" data-k="${i}" aria-pressed="${i === k}">${b.name}</button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Raske radioglimt", "Fast radio bursts")}</div>
    <p class="muted">${tr(
      "Et radioglimt varer noen få millisekunder, men elektronene på veien bremser de lave frekvensene mer enn de høye, så glimtet kommer som et sveip. Rett det opp, så vet du hvor mange elektroner lyset har passert, og dermed omtrent hvor langt det har gått.",
      "A radio burst lasts a few milliseconds, but the electrons on the way slow the low frequencies more than the high ones, so the burst arrives as a sweep. Straighten it, and you know how many electrons the light has passed, and so roughly how far it has come.",
    )}</p>
    <div class="row life-presets">${buttons}</div>
    <canvas class="frb-sim" width="600" height="360"></canvas>
    <label class="roche-slider"><span>${tr("Elektroner på veien (DM)", "Electrons on the way (DM)")}</span><input type="range" min="0" max="2000" step="1" value="${guess}" data-frb/></label>
    <div data-frb-out>${frbOut(k, guess)}</div>
    <p class="note">${tr(
      "Det første glimtet ble funnet i 2007 av Duncan Lorimer i gamle data fra Parkes-teleskopet. I 2020 kom et fra en magnetar i vår egen galakse, og det viste hva som lager i det minste noen av dem. Anslaget ut fra elektronene bommer ofte, fordi mange glimt sitter i gassrike vertsgalakser.",
      "The first burst was found in 2007 by Duncan Lorimer in old data from the Parkes telescope. In 2020 one came from a magnetar in our own galaxy, which showed what makes at least some of them. The guess from the electrons often misses, because many bursts sit in gas-rich host galaxies.",
    )}</p>`;
}

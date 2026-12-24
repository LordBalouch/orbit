/* ORBIT level 4: «Lysforurensning». John Bortle's scale (Sky & Telescope, 2001) from class 1, the
   darkest sky on Earth, to class 9, a city centre. Each class gives the faintest star the eye can
   see, and so how many stars are up: the number of stars brighter than magnitude m over the whole
   sky is close to N = 10^(0.48·m + 0.83) (about 5,000 at m = 6), half of them over the horizon at
   once. The picture is drawn: seeded stars with that spread of magnitudes, more of them along the
   Milky Way, a band of soft light that fades as the sky brightens, and an orange city glow from the
   horizon. Falchi et al. (2016): the Milky Way is hidden from more than a third of humanity. */

import { LOCALE, tr } from "../shared/language.ts";

const whole = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

interface BortleClass {
  /** Faintest star seen by eye, magnitude (lower end of Bortle's range). */
  limit: number;
  /** How much of the Milky Way's light is left, 0–1. */
  band: number;
  /** City glow at the horizon, 0–1. */
  glow: number;
  /** Background sky, rgb. */
  sky: [number, number, number];
  no: string;
  en: string;
  placeNo: string;
  placeEn: string;
}

export const CLASSES: BortleClass[] = [
  {
    limit: 7.6,
    band: 1,
    glow: 0,
    sky: [3, 5, 12],
    no: "Kaster svake skygger",
    en: "Casts faint shadows",
    placeNo: "Finnmarksvidda en vinternatt",
    placeEn: "Finnmarksvidda on a winter night",
  },
  {
    limit: 7.1,
    band: 0.9,
    glow: 0.02,
    sky: [5, 8, 16],
    no: "Full av mørke striper og detaljer",
    en: "Full of dark lanes and detail",
    placeNo: "Høyfjellet",
    placeEn: "The high mountains",
  },
  {
    limit: 6.6,
    band: 0.75,
    glow: 0.05,
    sky: [8, 11, 22],
    no: "Tydelig, men svakere ved horisonten",
    en: "Clear, but fainter near the horizon",
    placeNo: "Bygda langt fra byen",
    placeEn: "The countryside far from town",
  },
  {
    limit: 6.1,
    band: 0.5,
    glow: 0.1,
    sky: [14, 17, 30],
    no: "Synlig, men uten detaljer",
    en: "Visible, but without detail",
    placeNo: "Utkanten av en småby",
    placeEn: "The edge of a small town",
  },
  {
    limit: 5.6,
    band: 0.3,
    glow: 0.18,
    sky: [22, 24, 38],
    no: "Svak, borte nær horisonten",
    en: "Faint, gone near the horizon",
    placeNo: "Forstaden",
    placeEn: "The suburbs",
  },
  {
    limit: 5.1,
    band: 0.12,
    glow: 0.28,
    sky: [32, 32, 46],
    no: "Bare rett over hodet, knapt",
    en: "Only straight overhead, barely",
    placeNo: "En lys forstad",
    placeEn: "A bright suburb",
  },
  {
    limit: 4.6,
    band: 0.03,
    glow: 0.4,
    sky: [44, 40, 54],
    no: "Borte",
    en: "Gone",
    placeNo: "Bykanten",
    placeEn: "The edge of the city",
  },
  {
    limit: 4.1,
    band: 0,
    glow: 0.52,
    sky: [56, 48, 60],
    no: "Borte",
    en: "Gone",
    placeNo: "Byen",
    placeEn: "The city",
  },
  {
    limit: 4,
    band: 0,
    glow: 0.62,
    sky: [68, 56, 64],
    no: "Borte",
    en: "Gone",
    placeNo: "Oslo sentrum",
    placeEn: "Central Oslo",
  },
];

/** Stars over the horizon at once when the faintest you see has magnitude m. */
export const starsUp = (m: number): number => 10 ** (0.48 * m + 0.83) / 2;

interface Dot {
  x: number;
  y: number;
  m: number;
}

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Where the band runs: from low left to high right, as a fraction of the picture. */
const bandY = (x: number): number => 0.95 - x * 1.1;

function makeSky(): { stars: Dot[]; blobs: Dot[]; lanes: Dot[] } {
  const rnd = random(4242);
  const stars: Dot[] = [];
  const faint = (): number => 8 + Math.log10(Math.max(rnd(), 1e-6)) / 0.48;
  for (let i = 0; i < 2600; i += 1) stars.push({ x: rnd(), y: rnd(), m: faint() });
  for (let i = 0; i < 1400; i += 1) {
    const x = rnd();
    stars.push({ x, y: bandY(x) + (rnd() - 0.5) * 0.18 * (rnd() + 0.3), m: faint() + 0.4 });
  }
  const blobs: Dot[] = [];
  for (let i = 0; i < 90; i += 1) {
    const x = rnd() * 1.05 - 0.02;
    blobs.push({ x, y: bandY(x) + (rnd() - 0.5) * 0.1, m: 0.05 + rnd() * 0.09 });
  }
  const lanes: Dot[] = [];
  for (let i = 0; i < 70; i += 1) {
    const x = 0.1 + rnd() * 0.55;
    lanes.push({ x, y: bandY(x) + 0.02 + (rnd() - 0.5) * 0.03, m: 0.015 + rnd() * 0.025 });
  }
  return { stars, blobs, lanes };
}

let sky: { stars: Dot[]; blobs: Dot[]; lanes: Dot[] } | null = null;

/** Draw the sky for class k (0–8) on a canvas of size w × h. */
export function paintBortle(ctx: CanvasRenderingContext2D, k: number, w: number, h: number): void {
  sky ??= makeSky();
  const c = CLASSES[k];
  const [r, g, b] = c.sky;
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, w, h);
  if (c.band > 0) {
    for (const blob of sky.blobs) {
      const radius = blob.m * w;
      const grad = ctx.createRadialGradient(
        blob.x * w,
        blob.y * h,
        0,
        blob.x * w,
        blob.y * h,
        radius,
      );
      grad.addColorStop(0, `rgba(220,215,200,${0.11 * c.band})`);
      grad.addColorStop(1, "rgba(220,215,200,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(blob.x * w - radius, blob.y * h - radius, radius * 2, radius * 2);
    }
  }
  for (const lane of sky.lanes) {
    if (c.band === 0) break;
    const radius = lane.m * w;
    const grad = ctx.createRadialGradient(
      lane.x * w,
      lane.y * h,
      0,
      lane.x * w,
      lane.y * h,
      radius,
    );
    grad.addColorStop(0, `rgba(${r},${g},${b},${0.2 * c.band})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(lane.x * w - radius, lane.y * h - radius, radius * 2, radius * 2);
  }
  for (const s of sky.stars) {
    if (s.m > c.limit) continue;
    const alpha = Math.min(1, (c.limit - s.m) / 1.6 + 0.2);
    ctx.fillStyle = `rgba(240,244,255,${alpha.toFixed(2)})`;
    const size = Math.max(0.6, 2.2 - 0.28 * s.m);
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, size, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = ctx.createLinearGradient(0, h, 0, h * 0.35);
  glow.addColorStop(0, `rgba(255,150,80,${c.glow})`);
  glow.addColorStop(1, "rgba(255,150,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#020306";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.9);
  ctx.quadraticCurveTo(w * 0.15, h * 0.84, w * 0.3, h * 0.89);
  ctx.quadraticCurveTo(w * 0.5, h * 0.93, w * 0.65, h * 0.87);
  ctx.quadraticCurveTo(w * 0.85, h * 0.82, w, h * 0.9);
  ctx.lineTo(w, h);
  ctx.fill();
}

/** The part that changes with the slider. */
export function bortleOut(k: number): string {
  const c = CLASSES[k];
  const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  return `<table class="travel">
    <tr><td>${tr("Bortle-klasse", "Bortle class")}</td><td>${k + 1}, ${tr(c.placeNo, c.placeEn)}</td></tr>
    <tr><td>${tr("Svakeste stjerne", "Faintest star")}</td><td>${tr("størrelsesklasse", "magnitude")} ${fmt1.format(c.limit)}</td></tr>
    <tr><td>${tr("Stjerner over horisonten", "Stars over the horizon")}</td><td>${tr("rundt", "about")} ${whole.format(starsUp(c.limit))}</td></tr>
    <tr><td>${tr("Melkeveien", "The Milky Way")}</td><td>${tr(c.no, c.en)}</td></tr></table>`;
}

/** The box. */
export function bortleHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Lysforurensning", "Light pollution")}</div>
    <p class="muted">${tr(
      "Samme himmel, sett fra ni steder. Dra fra Oslo sentrum ut på vidda og se Melkeveien komme fram.",
      "The same sky, seen from nine places. Drag from central Oslo out onto the plateau and watch the Milky Way appear.",
    )}</p>
    <canvas class="bortle-sim" width="600" height="360"></canvas>
    <label class="roche-slider"><span>${tr("Mørkere", "Darker")}</span><input type="range" min="0" max="8" step="1" value="${8 - k}" data-bortle/></label>
    <div data-bortle-out>${bortleOut(k)}</div>
    <p class="note">${tr(
      "John Bortle laget skalaen i 2001, fra klasse 1, den mørkeste himmelen på jorda, til 9, en bykjerne. Over en tredjedel av menneskene, og 60 % av europeerne, kan ikke se Melkeveien der de bor (Falchi m.fl. 2016). I Sør-Norge blir det heller aldri helt mørkt fra mai til begynnelsen av august, og lenger nord er det enda lenger.",
      "John Bortle made the scale in 2001, from class 1, the darkest sky on Earth, to 9, a city centre. More than a third of humanity, and 60% of Europeans, cannot see the Milky Way where they live (Falchi et al. 2016). In southern Norway it never gets fully dark from May to early August either, and further north it lasts even longer.",
    )}</p>`;
}

/* ORBIT, theme: the cosmic calendar. A painting behind each month, of the universe at the time:
   the fire of the Big Bang in January, the first stars and galaxies through the spring and the
   summer, the cloud the Sun forms from in August, the young Solar System in September, and then
   the Earth: orange with haze in October, bare brown land in November, and in December ice, then
   blue oceans and green land under clouds. All drawn here, with no pictures to load. */

import { AGE_OF_UNIVERSE, MONTH_DAYS, SPAN } from "./timeline.ts";

type G = CanvasRenderingContext2D;
type Random = () => number;

function seeded(seed: number): Random {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
/** Roughly normal, mostly between -1 and 1. */
const spread = (r: Random) => (r() + r() + r() - 1.5) / 1.5;
/** A seed for noise, from the month's random numbers. */
const seedOf = (r: Random) => Math.floor(r() * 1e6);
const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

function glow(g: G, x: number, y: number, radius: number, rgb: string, alpha: number): void {
  const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, rgba(rgb, alpha));
  gradient.addColorStop(0.4, rgba(rgb, alpha * 0.4));
  gradient.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gradient;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const STAR_TINTS = ["255,255,255", "205,222,255", "255,236,205", "255,214,170", "190,210,255"];

function stars(g: G, r: Random, w: number, h: number, count: number, scale: number): void {
  for (let k = 0; k < count; k++) {
    const x = r() * w;
    const y = r() * h;
    const bright = r() ** 6;
    const tint = STAR_TINTS[k % STAR_TINTS.length];
    g.fillStyle = rgba(tint, 0.25 + bright * 0.75);
    const size = (0.6 + bright * 1.6) * scale;
    g.fillRect(x, y, size, size);
    if (bright > 0.35) glow(g, x, y, size * 5, tint, 0.35);
  }
}

/** Soft clouds of gas, many faint blobs added together. */
function nebula(
  g: G,
  r: Random,
  cx: number,
  cy: number,
  w: number,
  h: number,
  colours: readonly string[],
  count: number,
  alpha = 0.09,
): void {
  for (let k = 0; k < count; k++) {
    const x = cx + spread(r) * w;
    const y = cy + spread(r) * h;
    glow(g, x, y, (0.15 + r() * 0.5) * Math.max(w, h), colours[k % colours.length], alpha);
  }
}

function galaxy(
  g: G,
  r: Random,
  x: number,
  y: number,
  size: number,
  angle: number,
  tilt: number,
  rgb = "200,215,255",
): void {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(1, tilt);
  glow(g, 0, 0, size * 0.9, "150,170,230", 0.25);
  for (let arm = 0; arm < 2; arm++)
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const theta = t * 4.2 + arm * Math.PI;
      glow(
        g,
        Math.cos(theta) * t * size,
        Math.sin(theta) * t * size,
        size * 0.22,
        "140,160,230",
        0.12,
      );
    }
  for (let arm = 0; arm < 2; arm++)
    for (let k = 0; k < 90 + size * 4; k++) {
      const t = r() ** 0.8;
      const theta = t * 4.2 + arm * Math.PI;
      const d = t * size + spread(r) * size * 0.07;
      const px = Math.cos(theta) * d + spread(r) * size * 0.05;
      const py = Math.sin(theta) * d + spread(r) * size * 0.05;
      g.fillStyle = rgba(r() < 0.18 ? "255,160,200" : rgb, 0.25 + r() * 0.5);
      const dot = 0.6 + r() * 1.4;
      g.fillRect(px, py, dot, dot);
    }
  glow(g, 0, 0, size * 0.35, "255,236,200", 0.9);
  g.restore();
}

function cluster(g: G, r: Random, x: number, y: number, size: number, rgb = "255,225,160"): void {
  glow(g, x, y, size * 1.4, rgb, 0.18);
  for (let k = 0; k < 60; k++) {
    const px = x + spread(r) * size;
    const py = y + spread(r) * size;
    const dot = 0.8 + r() ** 3 * 2.4;
    g.fillStyle = rgba(rgb, 0.5 + r() * 0.5);
    g.fillRect(px, py, dot, dot);
    if (dot > 2.4) glow(g, px, py, dot * 4, rgb, 0.4);
  }
}

/** A lit ball, light from the upper left, with what is drawn on its face. */
function planet(
  g: G,
  x: number,
  y: number,
  radius: number,
  light: string,
  dark: string,
  face?: () => void,
): void {
  g.save();
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = dark;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  face?.();
  const shade = g.createRadialGradient(
    x - radius * 0.45,
    y - radius * 0.45,
    radius * 0.1,
    x,
    y,
    radius * 1.05,
  );
  shade.addColorStop(0, rgba(light, 0.55));
  shade.addColorStop(0.5, rgba(light, 0.08));
  shade.addColorStop(0.85, "rgba(0,0,0,0.45)");
  shade.addColorStop(1, "rgba(0,0,0,0.85)");
  g.fillStyle = shade;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  g.restore();
}

function comet(g: G, x: number, y: number, length: number, angle: number): void {
  const tx = x + Math.cos(angle) * length;
  const ty = y + Math.sin(angle) * length;
  const tail = g.createLinearGradient(x, y, tx, ty);
  tail.addColorStop(0, "rgba(200,240,255,0.7)");
  tail.addColorStop(1, "rgba(120,180,255,0)");
  g.strokeStyle = tail;
  g.lineCap = "round";
  for (const [width, spreadAngle] of [
    [length * 0.08, 0],
    [length * 0.03, 0.06],
  ]) {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(
      x + Math.cos(angle + spreadAngle) * length,
      y + Math.sin(angle + spreadAngle) * length,
    );
    g.stroke();
  }
  glow(g, x, y, length * 0.12, "230,250,255", 0.9);
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1], five octaves, from a seed. */
function noise(seed: number): (x: number, y: number) => number {
  const hash = (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const one = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
    const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
    return top + (bottom - top) * fy;
  };
  return (x, y) => {
    let sum = 0;
    let weight = 0.5;
    for (let octave = 0; octave < 5; octave++) {
      sum += one(x * 2 ** octave, y * 2 ** octave) * weight;
      weight /= 2;
    }
    return sum / 0.97;
  };
}

/** A picture made pixel by pixel from noise, at a quarter of the size and scaled up. The colour
    function gets the noise, where it is (0 to 1 across and down) and fills in rgba (0 to 255). */
function surface(
  g: G,
  w: number,
  h: number,
  seed: number,
  scale: number,
  colour: (n: number, u: number, v: number, out: number[]) => void,
): void {
  const cw = Math.max(1, Math.round(w / 3));
  const ch = Math.max(1, Math.round(h / 3));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const small = canvas.getContext("2d");
  if (!small) return;
  const image = small.createImageData(cw, ch);
  const n = noise(seed);
  const out = [0, 0, 0, 0];
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      colour(n((x / cw) * scale, (y / ch) * scale * (h / w)), x / cw, y / ch, out);
      const at = (y * cw + x) * 4;
      image.data[at] = out[0];
      image.data[at + 1] = out[1];
      image.data[at + 2] = out[2];
      image.data[at + 3] = out[3];
    }
  small.putImageData(image, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(canvas, 0, 0, w, h);
}

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

/** Ocean and land seen from above, with the land's colours and how much of it there is. */
function earth(
  g: G,
  w: number,
  h: number,
  seed: number,
  ocean: readonly [number, number, number],
  low: readonly [number, number, number],
  high: readonly [number, number, number],
  sea: number,
): void {
  surface(g, w, h, seed, 3.2, (n, _u, _v, out) => {
    if (n < sea) {
      const deep = (sea - n) * 4;
      out[0] = mix(ocean[0] * 1.5, ocean[0], deep);
      out[1] = mix(ocean[1] * 1.4, ocean[1], deep);
      out[2] = mix(ocean[2] * 1.2, ocean[2], deep);
    } else {
      const t = (n - sea) * 5;
      out[0] = mix(low[0], high[0], t);
      out[1] = mix(low[1], high[1], t);
      out[2] = mix(low[2], high[2], t);
    }
    out[3] = 255;
  });
}

/** Clouds seen from above. */
function clouds(g: G, w: number, h: number, seed: number, amount: number): void {
  surface(g, w, h, seed, 5, (n, _u, _v, out) => {
    out[0] = out[1] = out[2] = 255;
    out[3] = Math.max(0, Math.min(1, (n - (1 - amount)) * 4)) * 230;
  });
}

/** Cracks of glowing rock on dark crust. */
function cracks(g: G, r: Random, x: number, y: number, w: number, h: number, count: number): void {
  g.lineCap = "round";
  for (let k = 0; k < count; k++) {
    let px = x + r() * w;
    let py = y + r() * h;
    let a = r() * Math.PI * 2;
    g.beginPath();
    g.moveTo(px, py);
    for (let j = 0; j < 8; j++) {
      a += spread(r) * 0.9;
      px += Math.cos(a) * w * 0.04;
      py += Math.sin(a) * w * 0.04;
      g.lineTo(px, py);
    }
    g.strokeStyle = "rgba(255,120,30,0.35)";
    g.lineWidth = w * 0.012;
    g.stroke();
    g.strokeStyle = "rgba(255,210,120,0.8)";
    g.lineWidth = w * 0.003;
    g.stroke();
  }
}

function fill(
  g: G,
  w: number,
  h: number,
  stops: readonly [number, string][],
  vertical = false,
): void {
  const gradient = vertical
    ? g.createLinearGradient(0, 0, 0, h)
    : g.createLinearGradient(0, 0, w, 0);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  g.fillStyle = gradient;
  g.fillRect(0, 0, w, h);
}

/** Each month's painting, on a w by h area from the origin, with "lighter" blending set. */
const PAINTERS: readonly ((g: G, r: Random, w: number, h: number) => void)[] = [
  // January: the Big Bang, a blinding glow fading into the dark where the first stars come on.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#4a1408"],
      [0.5, "#1a0612"],
      [1, "#05030a"],
    ]);
    glow(g, w * 0.02, h * 0.05, w * 0.9, "255,120,40", 0.8);
    glow(g, w * 0.02, h * 0.05, w * 0.45, "255,220,150", 0.9);
    glow(g, w * 0.02, h * 0.05, w * 0.18, "255,255,240", 1);
    nebula(g, r, w * 0.55, h * 0.6, w * 0.3, h * 0.4, ["160,40,120", "90,40,160", "200,60,40"], 26);
    stars(g, r, w, h, 260, 1);
  },
  // February: the first galaxies, small and far apart, and clusters of the first stars.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#0d0618"],
      [1, "#04040c"],
    ]);
    nebula(g, r, w * 0.3, h * 0.5, w * 0.3, h * 0.4, ["90,40,140", "140,40,110"], 18, 0.06);
    stars(g, r, w, h, 420, 1);
    for (let k = 0; k < 6; k++)
      cluster(g, r, w * (0.2 + r() * 0.75), h * (0.15 + r() * 0.75), w * 0.025);
    galaxy(g, r, w * 0.75, h * 0.18, w * 0.05, 0.4, 0.35);
    galaxy(g, r, w * 0.85, h * 0.55, w * 0.045, -0.6, 0.6);
  },
  // March: the Milky Way takes shape.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#06060f"],
      [1, "#0a0712"],
    ]);
    stars(g, r, w, h, 380, 1);
    galaxy(g, r, w * 0.45, h * 0.5, w * 0.22, 0.3, 0.75, "190,200,255");
    galaxy(g, r, w * 0.93, h * 0.12, w * 0.05, 0.8, 0.3);
    galaxy(g, r, w * 0.78, h * 0.8, w * 0.03, -0.3, 0.5, "255,200,220");
  },
  // April: clouds where stars form, and the clusters they form in.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#070710"],
      [1, "#120814"],
    ]);
    nebula(
      g,
      r,
      w * 0.7,
      h * 0.35,
      w * 0.3,
      h * 0.35,
      ["170,60,110", "220,120,140", "90,50,140"],
      30,
      0.08,
    );
    stars(g, r, w, h, 380, 1);
    for (let k = 0; k < 4; k++)
      cluster(g, r, w * (0.1 + r() * 0.5), h * (0.2 + r() * 0.6), w * 0.035);
  },
  // May: a black hole feeding, and a blue cloud of gas.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#05060f"],
      [1, "#0b0a1c"],
    ]);
    nebula(
      g,
      r,
      w * 0.55,
      h * 0.6,
      w * 0.35,
      h * 0.3,
      ["70,60,170", "60,110,200", "130,70,170"],
      30,
      0.07,
    );
    stars(g, r, w, h, 380, 1);
    const x = w * 0.3;
    const y = h * 0.3;
    const radius = h * 0.12;
    glow(g, x, y, radius * 3, "90,200,220", 0.5);
    const ring = (from: number, to: number) => {
      g.save();
      g.translate(x, y);
      g.scale(1, 0.28);
      const disc = g.createRadialGradient(0, 0, radius * 1.1, 0, 0, radius * 2.6);
      disc.addColorStop(0, "rgba(255,240,200,0.95)");
      disc.addColorStop(0.4, "rgba(255,160,70,0.8)");
      disc.addColorStop(1, "rgba(160,40,20,0)");
      g.fillStyle = disc;
      g.beginPath();
      g.arc(0, 0, radius * 2.6, from, to);
      g.arc(0, 0, radius * 1.1, to, from, true);
      g.fill();
      g.restore();
    };
    ring(Math.PI, Math.PI * 2);
    // The light from behind, bent over the top and under the bottom of the hole.
    g.strokeStyle = "rgba(255,210,150,0.7)";
    g.lineWidth = radius * 0.12;
    g.beginPath();
    g.arc(x, y, radius * 1.12, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
    ring(0, Math.PI);
    planet(g, w * 0.82, h * 0.75, h * 0.1, "255,230,200", "#5a4232");
  },
  // June: new stars light up the gas around them, and planets around other stars.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#04070f"],
      [1, "#06101a"],
    ]);
    nebula(
      g,
      r,
      w * 0.7,
      h * 0.4,
      w * 0.25,
      h * 0.35,
      ["40,150,190", "60,90,200", "120,200,220"],
      30,
      0.08,
    );
    stars(g, r, w, h, 380, 1);
    glow(g, w * 0.66, h * 0.35, w * 0.08, "220,245,255", 0.9);
    planet(g, w * 0.72, h * 0.5, h * 0.09, "220,240,255", "#26507a");
    planet(g, w * 0.6, h * 0.62, h * 0.05, "255,220,200", "#7a3a26");
  },
  // July: comets and the cold dark clouds the next stars will form from.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#05060a"],
      [1, "#0b0c12"],
    ]);
    nebula(g, r, w * 0.35, h * 0.6, w * 0.4, h * 0.3, ["90,100,120", "60,70,95"], 26, 0.08);
    stars(g, r, w, h, 380, 1);
    comet(g, w * 0.62, h * 0.18, w * 0.3, Math.PI * 1.05);
    comet(g, w * 0.55, h * 0.72, w * 0.12, Math.PI * 1.1);
  },
  // August: the cloud the Sun forms from collapses, pushed by a supernova nearby.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#08050a"],
      [1, "#1a0c08"],
    ]);
    nebula(
      g,
      r,
      w * 0.6,
      h * 0.55,
      w * 0.35,
      h * 0.35,
      ["170,90,40", "120,60,40", "200,140,80"],
      34,
      0.09,
    );
    stars(g, r, w, h, 320, 1);
    glow(g, w * 0.15, h * 0.2, w * 0.25, "120,200,255", 0.55);
    glow(g, w * 0.15, h * 0.2, w * 0.04, "255,255,255", 1);
    glow(g, w * 0.68, h * 0.58, w * 0.14, "255,190,110", 0.7);
  },
  // September: the young Sun in its disc of dust, and the molten Earth.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#0b0905"],
      [1, "#07060a"],
    ]);
    stars(g, r, w, h, 260, 1);
    g.save();
    g.translate(w * 0.42, h * 0.32);
    g.rotate(-0.12);
    g.scale(1, 0.22);
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = rgba(k % 2 ? "200,170,90" : "150,120,70", 0.25);
      g.lineWidth = w * 0.02;
      g.beginPath();
      g.arc(0, 0, w * (0.08 + k * 0.045), 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
    glow(g, w * 0.42, h * 0.32, w * 0.12, "255,230,150", 0.95);
    planet(g, w * 0.8, h * 0.72, h * 0.2, "255,200,120", "#2a1006", () =>
      cracks(g, r, w * 0.6, h * 0.5, w * 0.4, h * 0.45, 26),
    );
  },
  // October: the young Earth under an orange haze, and the Moon close by.
  (g, r, w, h) => {
    fill(g, w, h, [
      [0, "#060509"],
      [1, "#140806"],
    ]);
    stars(g, r, w, h * 0.5, 200, 1);
    const radius = w * 0.9;
    glow(g, w * 0.5, h + radius * 0.75, radius * 1.15, "255,140,60", 0.55);
    planet(g, w * 0.5, h + radius * 0.72, radius, "255,170,90", "#5a2810", () => {
      g.globalAlpha = 0.7;
      earth(g, w, h, seedOf(r), [70, 40, 30], [110, 60, 30], [150, 90, 50], 0.55);
      g.globalAlpha = 1;
    });
    planet(g, w * 0.2, h * 0.28, h * 0.12, "235,230,220", "#3a3632");
  },
  // November: bare land of rock with no life yet, and oceans around it.
  (g, r, w, h) => {
    earth(g, w, h, seedOf(r), [10, 50, 70], [120, 80, 50], [170, 120, 80], 0.44);
    clouds(g, w, h, seedOf(r), 0.28);
  },
  // December: ice at first, then blue oceans, green land and clouds.
  (g, r, w, h) => {
    earth(g, w, h, seedOf(r), [8, 50, 95], [50, 110, 45], [140, 125, 80], 0.52);
    const ice = g.createLinearGradient(0, 0, w * 0.4, 0);
    ice.addColorStop(0, "rgba(235,245,255,0.95)");
    ice.addColorStop(1, "rgba(235,245,255,0)");
    g.fillStyle = ice;
    g.fillRect(0, 0, w * 0.4, h);
    clouds(g, w, h, seedOf(r), 0.38);
  },
];

/** The painting for a month of this calendar: the one for the same time in the universe's year,
    so a calendar of the Earth starts with the young Solar System and one of the humans is all
    Earth. Months sharing a painting are drawn with different seeds. */
function painterFor(month: number): number {
  const age = SPAN * (1 - (month + 0.5) / 12);
  const day = (1 - age / AGE_OF_UNIVERSE) * 365;
  let painter = 0;
  for (let m = 0, start = 0; m < 12; start += MONTH_DAYS[m++]) if (day >= start) painter = m;
  return painter;
}

/** Paint a month's picture into a w by h area at (x, y). */
export function paintMonth(
  g: G,
  month: number,
  x: number,
  y: number,
  w: number,
  h: number,
  painter = painterFor(month),
): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  PAINTERS[painter](g, seeded(month * 7919 + 17), w, h);
  g.restore();
}

const pictures = new Map<string, string>();

/** A month's picture as a data URL, for a CSS background, made once per size. */
export function monthPicture(month: number, w = 720, h = 420): string {
  const key = `${month}:${w}x${h}`;
  const known = pictures.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) return "";
  paintMonth(g, month, 0, 0, w, h);
  const url = canvas.toDataURL("image/jpeg", 0.86);
  pictures.set(key, url);
  return url;
}

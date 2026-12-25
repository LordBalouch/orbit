/* ORBIT, black holes: «Et teleskop like stort som jorda». The Event Horizon Telescope links radio
   dishes across the Earth at 1.3 mm. Each pair of dishes is one baseline; as the Earth turns, its
   length and direction seen from M87 change and it draws a track in the uv plane (Thompson, Moran
   & Swenson):

     u = sin H · Bx + cos H · By,
     v = −sin δ cos H · Bx + sin δ sin H · By + cos δ · Bz,

   with H the hour angle of M87 at Greenwich, δ its declination, and B in wavelengths. A pair only
   counts while M87 is at least 10° above the horizon at both. The sharpest detail in each
   direction is about 1 over the longest baseline that way; the picture is the ring of M87* (42
   µas across, brighter to the south) blurred by that much. The South Pole Telescope never sees
   M87, which is 12° north of the sky's equator. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const deg = Math.PI / 180;
const EARTH_KM = 6371;
const WAVELENGTH_KM = 1.3e-6;
const DEC = 12.39 * deg;
const LOWEST = 10 * deg;
/** Microarcseconds per radian. */
const UAS = 206264.806e6;
const RING_UAS = 42;

interface Site {
  name: string;
  lat: number;
  lon: number;
  /** In the first picture, in 2017. */
  first: boolean;
}

const SITES: Site[] = [
  { name: "ALMA/APEX", lat: -23.03, lon: -67.75, first: true },
  { name: "LMT", lat: 18.99, lon: -97.31, first: true },
  { name: "SMT", lat: 32.7, lon: -109.89, first: true },
  { name: "JCMT/SMA", lat: 19.82, lon: -155.48, first: true },
  { name: "IRAM 30 m", lat: 37.07, lon: -3.39, first: true },
  { name: "SPT", lat: -90, lon: 0, first: true },
  { name: "GLT", lat: 76.53, lon: -68.69, first: false },
  { name: "NOEMA", lat: 44.63, lon: 5.91, first: false },
];

/** Where each site is, km, x towards Greenwich, z north. */
const xyz = (s: Site): [number, number, number] => [
  EARTH_KM * Math.cos(s.lat * deg) * Math.cos(s.lon * deg),
  EARTH_KM * Math.cos(s.lat * deg) * Math.sin(s.lon * deg),
  EARTH_KM * Math.sin(s.lat * deg),
];

/** How high M87 stands at a site when its hour angle at Greenwich is h (radians). */
const heightOf = (s: Site, h: number) =>
  Math.asin(
    Math.sin(s.lat * deg) * Math.sin(DEC) +
      Math.cos(s.lat * deg) * Math.cos(DEC) * Math.cos(h + s.lon * deg),
  );

/** The uv tracks for the sites switched on: a list of pieces, each a list of [u, v] in
    gigawavelengths. */
export function tracksOf(on: boolean[]): [number, number][][] {
  const picked = SITES.filter((_, k) => on[k]);
  const tracks: [number, number][][] = [];
  for (let i = 0; i < picked.length; i++)
    for (let j = i + 1; j < picked.length; j++) {
      const a = xyz(picked[i]);
      const b = xyz(picked[j]);
      const [bx, by, bz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]].map(
        (x) => x / WAVELENGTH_KM / 1e9,
      );
      let piece: [number, number][] = [];
      for (let step = 0; step <= 144; step++) {
        const h = (step / 144) * 2 * Math.PI;
        if (heightOf(picked[i], h) < LOWEST || heightOf(picked[j], h) < LOWEST) {
          if (piece.length > 1) tracks.push(piece);
          piece = [];
          continue;
        }
        const u = Math.sin(h) * bx + Math.cos(h) * by;
        const v =
          -Math.sin(DEC) * Math.cos(h) * bx + Math.sin(DEC) * Math.sin(h) * by + Math.cos(DEC) * bz;
        piece.push([u, v]);
      }
      if (piece.length > 1) tracks.push(piece);
    }
  return tracks;
}

/** The finest detail, µas, a baseline of g gigawavelengths can see. */
const detailOf = (g: number) => (g > 0 ? UAS / (g * 1e9) : Infinity);

/** The sharpest detail, µas, across (x) and up (y); Infinity if no baseline sees M87. */
export function sharpness(tracks: [number, number][][]): { x: number; y: number } {
  let u = 0;
  let v = 0;
  for (const piece of tracks)
    for (const [a, b] of piece) {
      u = Math.max(u, Math.abs(a));
      v = Math.max(v, Math.abs(b));
    }
  return { x: detailOf(u), y: detailOf(v) };
}

const SIZE = 150;
const UV_MAX = 10; // Gλ

function uvSvg(tracks: [number, number][][]): string {
  const k = SIZE / 2 / UV_MAX;
  const c = SIZE / 2;
  const line = (piece: [number, number][], sign: number) =>
    piece
      .map(
        ([u, v], n) =>
          `${n ? "L" : "M"}${(c + sign * u * k).toFixed(1)},${(c - sign * v * k).toFixed(1)}`,
      )
      .join("");
  return `<svg class="bh-uv" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="${tr("Sporene i uv-planet", "The tracks in the uv plane")}">
    <circle cx="${c}" cy="${c}" r="${(EARTH_KM * 2 * k) / WAVELENGTH_KM / 1e9}" class="uv-earth"/>
    <line x1="0" y1="${c}" x2="${SIZE}" y2="${c}" class="uv-axis"/><line x1="${c}" y1="0" x2="${c}" y2="${SIZE}" class="uv-axis"/>
    ${tracks.map((p) => `<path d="${line(p, 1)}" class="uv-track"/><path d="${line(p, -1)}" class="uv-track"/>`).join("")}
    <text x="4" y="12" class="uv-key">${tr("grunnlinjer sett fra M87", "baselines seen from M87")}</text>
    <text x="4" y="${SIZE - 4}" class="uv-key">${tr("ring: jordas diameter", "ring: Earth's diameter")}</text></svg>`;
}

/** The picture: the ring of M87* blurred by the sharpness, on a canvas of PX × PX. */
const PX = 96;
const FIELD = 100; // µas across

export function paintEht(canvas: HTMLCanvasElement, on: boolean[]): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { x, y } = sharpness(tracksOf(on));
  const scale = PX / FIELD;
  const ring = new Float32Array(PX * PX);
  for (let j = 0; j < PX; j++)
    for (let i = 0; i < PX; i++) {
      const dx = (i - PX / 2) / scale;
      const dy = (j - PX / 2) / scale;
      const r = Math.hypot(dx, dy);
      const south = dy / Math.max(r, 1e-6);
      ring[j * PX + i] = Math.exp(-(((r - RING_UAS / 2) / 3) ** 2)) * (1 + 0.6 * south);
    }
  // Blur with a Gaussian of the sharpness as its full width, one direction at a time.
  const blur = (src: Float32Array, fwhm: number, across: boolean) => {
    const out = new Float32Array(PX * PX);
    if (!Number.isFinite(fwhm)) {
      let mean = 0;
      src.forEach((s) => (mean += s));
      return out.fill(mean / src.length);
    }
    const sigma = Math.max(0.5, (fwhm / 2.355) * scale);
    const reach = Math.min(PX, Math.ceil(3 * sigma));
    const weights = Array.from({ length: 2 * reach + 1 }, (_, n) =>
      Math.exp(-0.5 * ((n - reach) / sigma) ** 2),
    );
    for (let j = 0; j < PX; j++)
      for (let i = 0; i < PX; i++) {
        let sum = 0;
        let w = 0;
        for (let n = -reach; n <= reach; n++) {
          const a = across ? i + n : i;
          const b = across ? j : j + n;
          if (a < 0 || b < 0 || a >= PX || b >= PX) continue;
          sum += src[b * PX + a] * weights[n + reach];
          w += weights[n + reach];
        }
        out[j * PX + i] = sum / w;
      }
    return out;
  };
  const seen = blur(blur(ring, x, true), y, false);
  // Against the sharp ring, so a smeared one is dim rather than a bright wash.
  let most = 0;
  seen.forEach((s) => (most = Math.max(most, s)));
  let sharpest = 0;
  ring.forEach((s) => (sharpest = Math.max(sharpest, s)));
  most = Math.max(most, 0.3 * sharpest);
  const image = ctx.createImageData(PX, PX);
  seen.forEach((s, n) => {
    const t = most > 0 ? s / most : 0;
    image.data[4 * n] = 255 * Math.min(1, t * 1.4);
    image.data[4 * n + 1] = 255 * Math.min(1, t * t * 1.1);
    image.data[4 * n + 2] = 60 * t * t * t;
    image.data[4 * n + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
}

/** The words under the pictures. */
export function ehtOut(on: boolean[]): string {
  const tracks = tracksOf(on);
  const { x, y } = sharpness(tracks);
  const count = on.filter(Boolean).length;
  const sharp = Math.max(x, y);
  const words = !tracks.length
    ? count === 0
      ? tr("Slå på noen teleskoper.", "Switch on some telescopes.")
      : tr(
          "Ingen par ser M87 samtidig. Ett teleskop alene på 30 meter ser bare en flekk på 9 buesekunder, 200 000 ganger større enn ringen.",
          "No pair sees M87 at the same time. One 30 metre dish on its own sees only a blur of 9 arcseconds, 200,000 times the size of the ring.",
        )
    : sharp > RING_UAS
      ? tr(
          `Skarpest ${fmt0.format(Math.min(x, y))} µas den ene veien og ${fmt0.format(sharp)} µas den andre. Ringen er ${RING_UAS} µas, så den blir smurt ut. Trenger flere og lengre grunnlinjer i flere retninger.`,
          `Sharpest ${fmt0.format(Math.min(x, y))} µas one way and ${fmt0.format(sharp)} µas the other. The ring is ${RING_UAS} µas, so it gets smeared out. It needs more and longer baselines in more directions.`,
        )
      : tr(
          `Skarpest ${fmt0.format(x)} µas på tvers og ${fmt0.format(y)} µas opp og ned. Ringen er ${RING_UAS} µas, så den synes. Som å se en appelsin på månen fra jorda.`,
          `Sharpest ${fmt0.format(x)} µas across and ${fmt0.format(y)} µas up and down. The ring is ${RING_UAS} µas, so it shows. Like seeing an orange on the Moon from Earth.`,
        );
  return `<p>${words}</p>`;
}

/** The box. */
export function ehtHtml(on: boolean[]): string {
  return `<div class="kicker spaced">${tr("Et teleskop like stort som jorda", "A telescope as big as the Earth")}</div>
    <p class="muted">${tr(
      "Ringen rundt M87* er så liten på himmelen at bare et teleskop like stort som jorda kan se den. Event Horizon Telescope kobler sammen radioteleskoper over hele kloden. Slå dem av og på, og se hvordan jorda dreier og fyller inn bildet.",
      "The ring round M87* is so small on the sky that only a telescope as big as the Earth can see it. The Event Horizon Telescope links radio telescopes all over the globe. Switch them on and off, and see the Earth turn and fill in the picture.",
    )}</p>
    <div class="row life-presets">${SITES.map(
      (s, k) =>
        `<button type="button" class="btn ghost" data-act="eht" data-k="${k}" aria-pressed="${on[k]}" title="${s.first ? tr("Med i 2017", "Part of 2017") : tr("Kom senere", "Joined later")}">${s.name}${s.first ? "" : " +"}</button>`,
    ).join("")}</div>
    <div class="eht-row"><div data-eht-uv>${uvSvg(tracksOf(on))}</div><canvas class="eht-img" width="${PX}" height="${PX}" aria-label="${tr("Ringen slik teleskopene ser den", "The ring as the telescopes see it")}"></canvas></div>
    <div data-eht-out>${ehtOut(on)}</div>
    <p class="note">${tr(
      "Ved 1,3 mm. Hvert par teleskoper tegner et spor mens jorda dreier, så lenge M87 står minst 10° over horisonten hos begge. Det skarpeste i en retning er omtrent bølgelengden delt på den lengste grunnlinja den veien, og bildet er ringen smurt ut så mye, ikke et ekte bilde fra dataene. SPT på Sydpolen ser aldri M87, som står nord for himmelekvator, men var med på Sgr A*. Med + kom senere: GLT på Grønland i 2018 og NOEMA i Frankrike i 2021.",
      "At 1.3 mm. Each pair of telescopes draws a track as the Earth turns, as long as M87 stands at least 10° above the horizon for both. The sharpest detail in one direction is about the wavelength divided by the longest baseline that way, and the picture is the ring smeared out by that much, not a real image from the data. SPT at the South Pole never sees M87, which is north of the sky's equator, but took part for Sgr A*. Marked + joined later: GLT in Greenland in 2018 and NOEMA in France in 2021.",
    )}</p>`;
}

export function ehtUv(on: boolean[]): string {
  return uvSvg(tracksOf(on));
}

/** Which sites are on at first: those of 2017. */
export const EHT_FIRST = (): boolean[] => SITES.map((s) => s.first);

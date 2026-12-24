/* ORBIT level 5: «Farten vår gjennom universet». The background radiation is a little warmer in
   the direction we move and a little colder behind us, by T·v/c: the dipole. The Sun moves at
   369.8 km/s towards galactic l = 264.0°, b = 48.3° (Planck 2018), which is 3.36 thousandths of
   a degree. Take away the Sun's path round the Milky Way and the Milky Way's pull towards
   Andromeda, and the Local Group itself moves at about 620 km/s towards l = 272°, b = 30°. Tully
   et al. (2008) split that into about 260 km/s away from the Local Void, 185 km/s towards Virgo
   and 455 km/s from further out (the Great Attractor and Shapley), added as arrows. The map is
   the whole sky in galactic coordinates (Mollweide), the middle of the Milky Way in the middle. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const LIGHT_KMS = 299792.458;
const T0 = 2.7255;
const RAD = Math.PI / 180;

/** Who is moving: speed (km/s) and direction (galactic l, b). */
export const MOVERS: readonly {
  no: string;
  en: string;
  speed: number;
  l: number;
  b: number;
}[] = [
  { no: "Sola", en: "The Sun", speed: 369.8, l: 264.0, b: 48.3 },
  { no: "Lokalgruppen", en: "The Local Group", speed: 620, l: 272, b: 30 },
  { no: "Uten bevegelsen", en: "Without the motion", speed: 0, l: 0, b: 0 },
];

/** The warming ahead, kelvin. */
export const dipoleKelvin = (kms: number): number => (T0 * kms) / LIGHT_KMS;

/** A direction on the sky as a unit vector. */
const unit = (l: number, b: number): [number, number, number] => [
  Math.cos(b * RAD) * Math.cos(l * RAD),
  Math.cos(b * RAD) * Math.sin(l * RAD),
  Math.sin(b * RAD),
];

/** Galactic l, b (degrees) at a point of the Mollweide map (x in −2..2, y in −1..1), or null
    outside it. */
export function skyAt(x: number, y: number): [number, number] | null {
  if ((x / 2) ** 2 + y ** 2 > 1) return null;
  const t = Math.asin(y);
  const lon = (Math.PI * x) / (2 * Math.cos(t) || 1e-9);
  const lat = Math.asin((2 * t + Math.sin(2 * t)) / Math.PI);
  // Longitude grows to the left, from 0 in the middle.
  return [(((-lon / RAD) % 360) + 360) % 360, lat / RAD];
}

/** Paints the map: warm red ahead, cold blue behind, scaled to the Local Group's dipole. */
export function paintDipole(ctx: CanvasRenderingContext2D, k: number, w: number, h: number): void {
  const m = MOVERS[k];
  const dir = unit(m.l, m.b);
  const full = dipoleKelvin(MOVERS[1].speed);
  const amp = dipoleKelvin(m.speed) / full;
  const image = ctx.createImageData(w, h);
  // A faint, fixed mottling: the real ripples, a hundred times weaker than the dipole.
  let s = 7;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296 - 0.5;
  };
  const noise = new Float32Array(64 * 32).map(() => rnd() * 0.12);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const sky = skyAt(((px + 0.5) / w) * 4 - 2, 1 - ((py + 0.5) / h) * 2);
      const i = (py * w + px) * 4;
      if (!sky) continue;
      const v = unit(sky[0], sky[1]);
      const c =
        amp * (v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) +
        noise[Math.floor((py / h) * 32) * 64 + Math.floor((px / w) * 64)];
      const t = Math.max(-1, Math.min(1, c));
      image.data[i] = t > 0 ? 120 + 135 * t : 120 * (1 + t);
      image.data[i + 1] = 90 - 40 * Math.abs(t);
      image.data[i + 2] = t < 0 ? 120 - 135 * t : 120 * (1 - t);
      image.data[i + 3] = 255;
    }
  ctx.clearRect(0, 0, w, h);
  ctx.putImageData(image, 0, 0);
  ctx.font = "18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "center";
  ctx.fillText(tr("Melkeveiens sentrum", "Milky Way centre"), w / 2, h / 2 + 6);
  if (m.speed > 0) {
    // Where we head: Mollweide forward for the dot.
    const lon = -(((m.l + 180) % 360) - 180) * RAD;
    let t = m.b * RAD;
    for (let n = 0; n < 20; n++)
      t -= (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(m.b * RAD)) / (2 + 2 * Math.cos(2 * t));
    const x = ((2 * Math.SQRT2) / Math.PI) * lon * Math.cos(t);
    const y = Math.SQRT2 * Math.sin(t);
    const px = ((x / (2 * Math.SQRT2)) * 0.5 + 0.5) * w;
    const py = (0.5 - (y / Math.SQRT2) * 0.5) * h;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillText(tr("dit vi farer", "where we head"), px, py - 16);
  }
}

/** The live numbers. */
export function dipoleOut(k: number): string {
  const m = MOVERS[k];
  if (m.speed === 0)
    return `<p>${tr(
      "Uten bevegelsen er bakgrunnsstrålingen like varm i alle retninger, med bare de små krusningene igjen, hundre ganger svakere. Det er slik kartene fra Planck og WMAP blir laget: dipolen trekkes fra.",
      "Without the motion the background radiation is equally warm in every direction, with only the small ripples left, a hundred times weaker. That is how the maps from Planck and WMAP are made: the dipole is taken away.",
    )}</p>`;
  return `<table class="travel">
      <tr><td>${tr("Fart", "Speed")}</td><td><b>${fmt.format(m.speed)} km/s</b> (${fmt.format(m.speed * 3.6)} ${tr("km/t", "km/h")})</td></tr>
      <tr><td>${tr("Varmere foran oss", "Warmer ahead of us")}</td><td>${fmt2.format(dipoleKelvin(m.speed) * 1000)} ${tr("tusendels grader", "thousandths of a degree")}</td></tr>
      <tr><td>${tr("Retning", "Direction")}</td><td>l = ${fmt.format(m.l)}°, b = ${fmt.format(m.b)}°</td></tr>
    </table>`;
}

/** The box. */
export function dipoleHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Farten vår gjennom universet", "Our speed through the universe")}</div>
    <p class="muted">${tr(
      "Bakgrunnsstrålingen er litt varmere i den retningen vi farer, og litt kaldere bak oss. Slik vet vi hvor fort vi beveger oss gjennom universet: Lokalgruppen farer av gårde med 620 km/s, mot Hydra og Kentauren.",
      "The background radiation is a little warmer in the direction we move, and a little colder behind us. That is how we know how fast we move through the universe: the Local Group rushes along at 620 km/s, towards Hydra and Centaurus.",
    )}</p>
    <canvas class="dipole-map" width="600" height="300"></canvas>
    <div class="row life-presets">${MOVERS.map(
      (m, i) =>
        `<button type="button" class="btn ghost" data-act="dipole" data-k="${i}" aria-pressed="${i === k}">${tr(m.no, m.en)}</button>`,
    ).join("")}</div>
    <div data-dipole-out>${dipoleOut(k)}</div>
    <p>${tr(
      "Hvor kommer de 620 km/s fra? Omtrent 260 km/s bort fra Det lokale tomrommet, som presser oss ut, 185 km/s mot Virgohopen, og 455 km/s fra lenger ute: Den store attraktoren og Shapley-superhopen. Lagt sammen som piler blir det 620.",
      "Where do the 620 km/s come from? About 260 km/s away from the Local Void, which pushes us out, 185 km/s towards the Virgo Cluster, and 455 km/s from further out: the Great Attractor and the Shapley Supercluster. Added as arrows they make 620.",
    )}</p>
    <p class="note">${tr(
      "Sola: 369,8 km/s mot l = 264°, b = 48° (Planck 2018). Lokalgruppen: rundt 620 km/s. Oppdelingen fra Tully mfl. 2008. Hele himmelen i galaktiske koordinater, Melkeveiens sentrum i midten; fargene er forsterket.",
      "The Sun: 369.8 km/s towards l = 264°, b = 48° (Planck 2018). The Local Group: about 620 km/s. The split from Tully et al. 2008. The whole sky in galactic coordinates, the Milky Way's centre in the middle; the colours are strengthened.",
    )}</p>`;
}

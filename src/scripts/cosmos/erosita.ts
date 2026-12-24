/* ORBIT level 5: «eROSITA-himmelen». In its first half-year (2019–2020) the X-ray telescope
   eROSITA on the Russian–German satellite SRG swept the whole sky; the German half, west of the
   line through the galactic poles, was released in 2024 with 12,247 galaxy clusters and groups
   (Bulbul et al. 2024). The map is drawn here from that catalogue, not copied from a picture: the
   whole sky in galactic coordinates (Mollweide), the middle of the Milky Way in the middle, each
   cluster a dot coloured by how far away it is. The slider shows them out to a redshift, so the
   map fills from near to far. Data: eROSITA-DE DR1, via VizieR. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const RAD = Math.PI / 180;
const Z_MAX = 1.3;

export interface ErassFile {
  l: number[];
  b: number[];
  z: number[];
}

/** The slider (0–100) as a redshift, on a log scale from 0.02 to 1.3. */
export const erassZ = (s: number): number => 0.02 * (Z_MAX / 0.02) ** (s / 100);

/** Where l, b (degrees) land on a Mollweide map 4 wide and 2 high, longitude growing to the
    left from 0 in the middle. */
export function mollweide(l: number, b: number): [number, number] {
  const lon = -(((l + 180) % 360) - 180) * RAD;
  const phi = b * RAD;
  if (Math.abs(b) >= 89.999) return [0, Math.sign(b)];
  let t = phi;
  for (let n = 0; n < 12; n++) {
    const d = (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(phi)) / (2 + 2 * Math.cos(2 * t));
    t -= d;
    if (Math.abs(d) < 1e-9) break;
  }
  return [(2 / Math.PI) * lon * Math.cos(t), Math.sin(t)];
}

/** How many clusters are closer than z. */
export const countTo = (f: ErassFile, z: number): number => f.z.filter((v) => v <= z).length;

/** A colour from blue (near) to red (far). */
const colourOf = (z: number) => {
  const t = Math.min(1, Math.log(z / 0.02) / Math.log(Z_MAX / 0.02));
  return `rgb(${Math.round(96 + 150 * t)},${Math.round(165 - 60 * t)},${Math.round(250 - 170 * t)})`;
};

/** Paints the sky with the clusters out to z. */
export function paintErass(
  ctx: CanvasRenderingContext2D,
  f: ErassFile,
  z: number,
  w: number,
  h: number,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#020617";
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, 2 * Math.PI);
  ctx.fill();
  // The Milky Way's band, where dust and stars hide the clusters, inside the sky only.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(148,163,184,0.12)";
  ctx.fillRect(0, h / 2 - h * 0.05, w, h * 0.1);
  ctx.restore();
  const px = (x: number) => w / 2 + (x / 2) * (w / 2 - 1);
  const py = (y: number) => h / 2 - y * (h / 2 - 1);
  for (let i = 0; i < f.l.length; i++) {
    if (f.z[i] > z) continue;
    const [x, y] = mollweide(f.l[i], f.b[i]);
    ctx.fillStyle = colourOf(f.z[i]);
    ctx.fillRect(px(x) - 1, py(y) - 1, 2.2, 2.2);
  }
  ctx.font = "18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.75)";
  ctx.textAlign = "center";
  ctx.fillText(tr("Melkeveiens sentrum", "Milky Way centre"), w / 2, h / 2 + 6);
  ctx.fillText(tr("ikke frigitt ennå", "not released yet"), w * 0.27, h * 0.3);
}

/** The live numbers. */
export function erassOut(f: ErassFile | null, z: number): string {
  if (!f) return `<p class="muted">${tr("Henter katalogen …", "Fetching the catalogue …")}</p>`;
  return `<p>${tr(
    `Ut til z = ${fmt2.format(z)}: <b>${fmt.format(countTo(f, z))}</b> av ${fmt.format(f.l.length)} hoper og grupper.`,
    `Out to z = ${fmt2.format(z)}: <b>${fmt.format(countTo(f, z))}</b> of ${fmt.format(f.l.length)} clusters and groups.`,
  )}</p>`;
}

/** The box. */
export function erassHtml(s: number, f: ErassFile | null): string {
  return `<div class="kicker spaced">${tr("eROSITA-himmelen", "The eROSITA sky")}</div>
    <p class="muted">${tr(
      "Røntgenteleskopet eROSITA sveipet over hele himmelen i 2019–2020. Den tyske halvdelen ble frigitt i 2024, med 12 247 galaksehoper og grupper, nesten dobbelt så mange som i hele kartet her. Hver prikk er en hop, blå nær og rød langt unna. Dra ut i rødforskyvning.",
      "The X-ray telescope eROSITA swept the whole sky in 2019–2020. The German half was released in 2024, with 12,247 galaxy clusters and groups, nearly twice as many as in the whole map here. Each dot is a cluster, blue near and red far away. Drag out in redshift.",
    )}</p>
    <canvas class="er-map" width="600" height="300"></canvas>
    <label class="roche-slider">${tr("Ut til rødforskyvning", "Out to redshift")}
      <input type="range" data-erass min="0" max="100" value="${s}"/></label>
    <div data-erass-out>${erassOut(f, erassZ(s))}</div>
    <p class="note">${tr(
      "Kartet er tegnet her fra katalogen (Bulbul mfl. 2024, eROSITA-DE DR1, via VizieR): hele himmelen i galaktiske koordinater, Melkeveiens sentrum i midten. Den østlige halvdelen tilhører det russiske teamet og er ikke frigitt. Det grå båndet er Melkeveien, der støv og stjerner skjuler hopene.",
      "The map is drawn here from the catalogue (Bulbul et al. 2024, eROSITA-DE DR1, via VizieR): the whole sky in galactic coordinates, the Milky Way's centre in the middle. The eastern half belongs to the Russian team and has not been released. The grey band is the Milky Way, where dust and stars hide the clusters.",
    )}</p>`;
}

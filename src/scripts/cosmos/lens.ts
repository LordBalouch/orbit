/* ORBIT level 5: «Gravitasjonslinse». A heavy cluster bends the light from galaxies far behind
   it into arcs, and into a ring when one lies right behind. The cluster is a singular isothermal
   sphere: its speed spread σ from the mass in the catalogue (M500, within the radius where the
   density is 500 times the critical density), σ² = GM/(2r), and the Einstein radius
   θE = 4π (σ/c)² D_ls/D_s for galaxies at redshift 1. Every pixel of the picture is traced back
   to where its light came from (β = θ − θE θ/|θ|), so the brightness of each spot is kept, as
   in a real lens. Real clusters are denser in the middle, so their rings are often larger. */

import { LOCALE, tr } from "../shared/language.ts";
import { DARK_ENERGY, HUBBLE, LIGHT_SPEED_KMS, MATTER, comoving } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
/** Mpc (km/s)² per solar mass. */
const G = 4.30091e-9;
const ARCSEC = 206264.806;
/** The background galaxies lie at this redshift. */
const SOURCE_Z = 1;
/** Half the width of the picture, in Einstein radii. */
export const VIEW = 2.6;

/** The Einstein radius in arcseconds, for a cluster of M500 (solar masses) at redshift z. */
export function einsteinRadius(mass: number, z: number, zs = SOURCE_Z): number {
  if (z >= zs) return 0;
  const h = HUBBLE * Math.sqrt(MATTER * (1 + z) ** 3 + DARK_ENERGY);
  const critical = (3 * h * h) / (8 * Math.PI * G);
  const r500 = Math.cbrt(mass / ((500 * critical * 4 * Math.PI) / 3));
  const sigma2 = (G * mass) / (2 * r500);
  const ds = comoving(zs) / (1 + zs);
  const dls = (comoving(zs) - comoving(z)) / (1 + zs);
  return ((4 * Math.PI * sigma2) / LIGHT_SPEED_KMS ** 2) * (dls / ds) * ARCSEC;
}

/** A galaxy behind the cluster: where (Einstein radii), size, flattening, tilt, colour. */
export interface Source {
  x: number;
  y: number;
  size: number;
  flat: number;
  angle: number;
  rgb: readonly [number, number, number];
}

/** A dozen faint galaxies scattered behind, the same every time. */
export function backdrop(): Source[] {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 14 }, () => ({
    x: (random() * 2 - 1) * VIEW,
    y: (random() * 2 - 1) * VIEW,
    size: 0.05 + random() * 0.07,
    flat: 0.4 + random() * 0.5,
    angle: random() * Math.PI,
    rgb: random() < 0.5 ? [150, 190, 255] : [255, 220, 170],
  }));
}

/** Paint the lensed sky into RGBA pixels (size × size). k scales the Einstein radius (0: no
    lens). The cluster's own galaxies are painted on top, unbent. */
export function paintLens(
  pixels: Uint8ClampedArray,
  size: number,
  k: number,
  sources: readonly Source[],
) {
  const cosines = sources.map((s) => [Math.cos(s.angle), Math.sin(s.angle)]);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const tx = ((px + 0.5) / size - 0.5) * 2 * VIEW;
      const ty = (0.5 - (py + 0.5) / size) * 2 * VIEW;
      const r = Math.hypot(tx, ty) || 1e-9;
      const bx = tx - (k * tx) / r;
      const by = ty - (k * ty) / r;
      // The model's central image is infinitely faint: fade the bent light out near the middle.
      const fade = k > 0 ? Math.min(1, (r / (0.4 * k)) ** 3) : 1;
      let red = 6;
      let green = 9;
      let blue = 18;
      sources.forEach((s, i) => {
        const dx = bx - s.x;
        const dy = by - s.y;
        const [c, sn] = cosines[i];
        const u = dx * c + dy * sn;
        const v = (-dx * sn + dy * c) / s.flat;
        const glow = fade * Math.exp(-(u * u + v * v) / (2 * s.size * s.size));
        if (glow < 0.004) return;
        red += s.rgb[0] * glow;
        green += s.rgb[1] * glow;
        blue += s.rgb[2] * glow;
      });
      // The cluster's own big galaxy in the middle, soft and yellow.
      const own = 0.55 * Math.exp(-(r * r) / 0.06) * Math.min(1, k * 2);
      red += 255 * own;
      green += 214 * own;
      blue += 140 * own;
      const o = (py * size + px) * 4;
      pixels[o] = red;
      pixels[o + 1] = green;
      pixels[o + 2] = blue;
      pixels[o + 3] = 255;
    }
  }
}

/** The mass slider: 0 to 200 % of the catalogue's mass; the Einstein radius grows as M^(2/3). */
export const lensScale = (percent: number): number => (percent / 100) ** (2 / 3);

/** The box in the panel of a cluster. */
export function lensHtml(theta: number, percent: number): string {
  return `<div class="kicker spaced">${tr("Gravitasjonslinse", "Gravitational lens")}</div>
    <p class="muted">${tr(
      "Massen i hopen bøyer lyset fra galakser langt bak den, som et ujevnt glass. Dra den blå galaksen bak hopen, og se den bli til buer, og til en ring når den ligger rett bak. Den stiplede ringen viser hvor den egentlig er.",
      "The mass of the cluster bends the light from galaxies far behind it, like uneven glass. Drag the blue galaxy behind the cluster, and see it turn into arcs, and a ring when it lies right behind. The dashed circle shows where it really is.",
    )}</p>
    <canvas id="lens" class="lens" width="260" height="260" aria-label="${tr("Galakser bak hopen, bøyd av massen", "Galaxies behind the cluster, bent by its mass")}"></canvas>
    <label class="roche-slider">${tr("Massen", "The mass")} <span data-lens-pct>${fmt.format(percent)} %</span>
      <input type="range" data-lens min="0" max="200" value="${percent}"/></label>
    <p class="muted">${tr(
      `Einstein-ringen er ${fmt.format(theta)} buesekunder for galakser ved rødforskyvning 1, regnet fra massen i katalogen. Bildet er ${fmt.format(2 * VIEW * theta)}″ på tvers, omtrent 1/${fmt.format(1865 / (2 * VIEW * theta))} av bredden til fullmånen.`,
      `The Einstein ring is ${fmt.format(theta)} arcseconds for galaxies at redshift 1, worked out from the mass in the catalogue. The picture is ${fmt.format(2 * VIEW * theta)}″ across, about 1/${fmt.format(1865 / (2 * VIEW * theta))} of the full Moon's width.`,
    )}</p>
    <p class="note">${tr(
      "En enkel modell: hopen som en kule der tettheten faller som én over avstanden i andre. Ekte hoper er tettere i midten og ujevne, så ringene blir større og buene flere. For Abell 1689 er ringen målt til rundt 45″. Linsene lar Hubble og James Webb se galakser som ellers ville vært for svake.",
      "A simple model: the cluster as a ball whose density falls as one over the distance squared. Real clusters are denser in the middle and lumpy, so the rings are larger and the arcs more. For Abell 1689 the ring is measured at about 45″. Lenses let Hubble and James Webb see galaxies that would otherwise be too faint.",
    )}</p>`;
}

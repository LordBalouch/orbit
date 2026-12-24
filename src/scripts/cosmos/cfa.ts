/* ORBIT level 5: «Kakestykket fra 1986». Valérie de Lapparent, Margaret Geller and John Huchra
   measured the redshifts of 1,100 galaxies in a thin slice of sky (right ascension 8h to 17h,
   declination 26.5° to 32.5°) and drew them as a fan, with us at the tip. Instead of being
   scattered evenly, the galaxies lay on thin walls round empty bubbles, and the Coma Cluster in
   the middle looked like a stick figure: its body is the Finger of God. Three years later the
   Great Wall showed up in the same survey. Here the same fan from the 2MASS Redshift Survey,
   which is shallower, so the slice is 10° thick; the slider moves it across the sky. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DEG = 180 / Math.PI;
/** Galactic from equatorial (J2000): galactic = T · equatorial, so equatorial = Tᵀ · galactic. */
const T = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.4482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];
const RA_FROM = 8;
const RA_TO = 17;
const DEPTH = 12000; // km/s
const THICK = 10; // degrees
const R = 260; // px for DEPTH
/** The slider moves the middle of the slice; the CfA slice was centred on 29.5°. */
export const CFA_DEC = 29.5;

interface Survey {
  x: number[];
  y: number[];
  z: number[];
  cz: number[];
}

/** Right ascension (hours) and declination (degrees) of a point in galactic coordinates. */
export function equatorialOf(x: number, y: number, z: number): [number, number] {
  const r = Math.hypot(x, y, z) || 1;
  const g = [x / r, y / r, z / r];
  const e = [0, 1, 2].map((j) => T[0][j] * g[0] + T[1][j] * g[1] + T[2][j] * g[2]);
  const ra = ((Math.atan2(e[1], e[0]) * DEG + 360) % 360) / 15;
  return [ra, Math.asin(Math.max(-1, Math.min(1, e[2]))) * DEG];
}

interface Point {
  ra: number;
  dec: number;
  cz: number;
}

/** All the galaxies of the survey within the hours and depth of the fan. */
export function fanOf(survey: Survey): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < survey.x.length; i++) {
    if (survey.cz[i] > DEPTH) continue;
    const [ra, dec] = equatorialOf(survey.x[i], survey.y[i], survey.z[i]);
    if (ra >= RA_FROM && ra <= RA_TO) out.push({ ra, dec, cz: survey.cz[i] });
  }
  return out;
}

/** Where a galaxy goes in the fan: right ascension grows to the left, as on the sky. */
function place(ra: number, cz: number): [number, number] {
  const angle = ((ra - (RA_FROM + RA_TO) / 2) * 15) / DEG;
  const r = (cz / DEPTH) * R;
  return [250 - r * Math.sin(angle), 280 - r * Math.cos(angle)];
}

function picture(points: Point[], dec: number): string {
  const inside = points.filter((p) => Math.abs(p.dec - dec) <= THICK / 2);
  const dots = inside
    .map((p) => {
      const [x, y] = place(p.ra, p.cz);
      return `<circle class="cfa-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4"/>`;
    })
    .join("");
  const edge = (ra: number) =>
    place(ra, DEPTH)
      .map((v) => v.toFixed(1))
      .join(" ");
  const arcs = [4000, 8000, 12000]
    .map((cz) => {
      const [x1, y1] = place(RA_TO, cz);
      const [x2, y2] = place(RA_FROM, cz);
      const r = (cz / DEPTH) * R;
      const [lx, ly] = place(RA_FROM, cz);
      const label =
        cz < DEPTH
          ? `<text class="cfa-label" x="${(lx + 4).toFixed(1)}" y="${(ly + 10).toFixed(1)}">${fmt.format(cz)} km/s</text>`
          : "";
      return `<path class="cfa-arc" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}"/>${label}`;
    })
    .join("");
  const hours = [RA_TO, 13, RA_FROM]
    .map((h) => {
      const [x, y] = place(h, DEPTH * 1.04);
      return `<text class="cfa-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle">${h}h</text>`;
    })
    .join("");
  const coma = Math.abs(28 - dec) <= THICK / 2 ? place(12.99, 6925) : null;
  return `<svg class="cfa-fan" viewBox="-24 0 548 296" role="img" aria-label="${tr("Galaksene i en skive av himmelen", "The galaxies in a slice of sky")}">
    <path class="cfa-edge" d="M 250 280 L ${edge(RA_TO)} M 250 280 L ${edge(RA_FROM)}"/>
    ${arcs}${hours}${dots}
    ${coma ? `<text class="cfa-name" x="${(coma[0] + 10).toFixed(1)}" y="${(coma[1] + 40).toFixed(1)}">${tr("Comahopen", "Coma Cluster")}</text>` : ""}
    <text class="cfa-label" x="250" y="294" text-anchor="middle">${tr("oss", "us")}</text>
  </svg>
  <p>${tr(
    `Deklinasjon ${fmt.format(dec - THICK / 2)}° til ${fmt.format(dec + THICK / 2)}°: ${fmt.format(inside.length)} galakser.`,
    `Declination ${fmt.format(dec - THICK / 2)}° to ${fmt.format(dec + THICK / 2)}°: ${fmt.format(inside.length)} galaxies.`,
  )}</p>`;
}

/** The live part. */
export const cfaOut = (points: Point[], dec: number): string => picture(points, dec);

/** The box. */
export function cfaHtml(points: Point[], dec: number): string {
  return `<div class="kicker spaced">${tr("Kakestykket fra 1986", "The 1986 slice")}</div>
    <p class="muted">${tr(
      "I 1986 målte Valérie de Lapparent, Margaret Geller og John Huchra rødforskyvningen til 1 100 galakser i en tynn skive av himmelen, og tegnet dem som et kakestykke med oss i spissen. De ventet galaksene jevnt strødd. I stedet lå de på tynne vegger rundt tomme bobler, og Comahopen i midten så ut som en pinnemann: kroppen er Gudsfingeren. Her er samme kakestykke fra 2MRS. Flytt skiva over himmelen.",
      "In 1986 Valérie de Lapparent, Margaret Geller and John Huchra measured the redshifts of 1,100 galaxies in a thin slice of sky, and drew them as a slice of cake with us at the tip. They expected the galaxies evenly strewn. Instead they lay on thin walls round empty bubbles, and the Coma Cluster in the middle looked like a stick figure: its body is the Finger of God. Here is the same slice from 2MRS. Move it across the sky.",
    )}</p>
    <div data-cfa-out>${cfaOut(points, dec)}</div>
    <label class="roche-slider">${tr("Deklinasjon", "Declination")}
      <input type="range" data-cfa min="-30" max="70" step="1" value="${dec}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="cfa">${tr("CfA-skiva", "The CfA slice")}</button></div>
    <p class="note">${tr(
      "de Lapparent, Geller og Huchra 1986; Geller og Huchra 1989 («Den store muren»). CfA-skiva var 6° tykk og gikk til galakser med størrelsesklasse 15,5; 2MRS har færre galakser, så skiva her er 10° tykk. Rektascensjon fra 8 til 17 timer, dybde 12 000 km/s (rundt 570 millioner lysår).",
      "de Lapparent, Geller and Huchra 1986; Geller and Huchra 1989 («the Great Wall»). The CfA slice was 6° thick and went to galaxies of magnitude 15.5; 2MRS has fewer galaxies, so the slice here is 10° thick. Right ascension from 8 to 17 hours, depth 12,000 km/s (about 570 million light years).",
    )}</p>`;
}

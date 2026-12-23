/* ORBIT level 4: «Spektroskopet». The light of a galaxy spread out into a rainbow, with the dark
   lines its atoms leave. The same lines from a lamp in the laboratory sit further to the blue.
   Slide the laboratory lines along until they fit, and the shift gives the redshift z, the speed
   cz, and with Hubble's law (70 km/s per megaparsec) the distance. This is how Slipher and Hubble
   did it, and how Maarten Schmidt in 1963 saw that the lines of the «star» 3C 273 were hydrogen
   moved 16 % to the red: the first quasar. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const fmt3 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

const C_KMS = 299_792;
const HUBBLE = 70;
const MLY_PER_MPC = 3.26156;
export const Z_MAX = 0.2;
const FROM = 360;
const TO = 800;

type Two = [string, string];

/** Lines in nanometres, as measured in the laboratory, with where the name sits. */
const ABSORPTION: [number, string, string][] = [
  [393.4, "Ca H+K", "start"],
  [396.8, "", "middle"],
  [486.1, "Hβ", "middle"],
  [517.5, "Mg", "middle"],
  [589.3, "Na", "middle"],
  [656.3, "Hα", "middle"],
];
const EMISSION: [number, string, string][] = [
  [434.0, "Hγ", "middle"],
  [486.1, "Hβ", "end"],
  [500.7, "O III", "start"],
  [656.3, "Hα", "middle"],
];

interface Target {
  name: Two;
  z: number;
  /** The measured distance, million light-years. */
  known: number;
  emission: boolean;
  about: Two;
}

export const TARGETS: Target[] = [
  {
    name: ["M87", "M87"],
    z: 0.00428,
    known: 53.5,
    emission: false,
    about: [
      "Den store elliptiske galaksen midt i Virgohopen, den nærmeste store hopen.",
      "The big elliptical galaxy in the middle of the Virgo cluster, the nearest big cluster.",
    ],
  },
  {
    name: ["NGC 4889 i Coma", "NGC 4889 in Coma"],
    z: 0.0217,
    known: 320,
    emission: false,
    about: [
      "Den lyseste galaksen i Comahopen, der Fritz Zwicky i 1933 først så tegn til mørk materie.",
      "The brightest galaxy in the Coma cluster, where Fritz Zwicky first saw signs of dark matter in 1933.",
    ],
  },
  {
    name: ["IC 1101", "IC 1101"],
    z: 0.078,
    known: 1040,
    emission: false,
    about: [
      "En av de største galaksene vi kjenner, midt i hopen Abell 2029.",
      "One of the largest galaxies we know, in the middle of the cluster Abell 2029.",
    ],
  },
  {
    name: ["Kvasaren 3C 273", "The quasar 3C 273"],
    z: 0.158,
    known: 2400,
    emission: true,
    about: [
      "Så ut som en stjerne, med lyse linjer ingen kjente igjen. I 1963 så Maarten Schmidt at det var hydrogen, flyttet 16 % mot rødt. Den måtte være utrolig langt unna og utrolig lyssterk: et sluk rundt et svart hull.",
      "It looked like a star, with bright lines nobody recognised. In 1963 Maarten Schmidt saw they were hydrogen, moved 16 % to the red. It had to be incredibly far away and incredibly bright: a feeding black hole.",
    ],
  },
];

/** The lines where they land at redshift z. */
export const shifted = (nm: number, z: number): number => nm * (1 + z);

/** Close enough to count: a little slack, more for the far ones. */
export const fits = (guess: number, z: number): boolean =>
  Math.abs(guess - z) <= Math.max(0.0012, z * 0.03);

/** Speed in km/s and Hubble distance in million light-years for a redshift. */
export const redshiftSpeed = (z: number): number => C_KMS * z;
export const hubbleMly = (z: number): number => (redshiftSpeed(z) / HUBBLE) * MLY_PER_MPC;

/** The colour of light of a wavelength, roughly, as the eye sees it. */
export function colourOf(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else r = 1;
  // Fade out at the edges of what the eye sees.
  const edge =
    nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
  const f = Math.max(0.15, Math.min(1, edge));
  const c = (v: number) => Math.round(255 * Math.max(0, Math.min(1, v)) * f);
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

function spectrumSvg(t: Target, guess: number): string {
  const W = 320;
  const L = 6;
  const R = W - 6;
  const x = (nm: number) => L + ((nm - FROM) / (TO - FROM)) * (R - L);
  const bar = (y: number, h: number) => {
    let out = "";
    for (let nm = FROM; nm < TO; nm += 4)
      out += `<rect x="${x(nm)}" y="${y}" width="${x(nm + 4) - x(nm) + 0.4}" height="${h}" fill="${colourOf(nm + 2)}"/>`;
    return out;
  };
  const lines = t.emission ? EMISSION : ABSORPTION;
  const seen = lines
    .map(([nm]) => {
      const at = x(shifted(nm, t.z));
      return t.emission
        ? `<line x1="${at}" x2="${at}" y1="16" y2="44" class="spec-bright"/>`
        : `<line x1="${at}" x2="${at}" y1="16" y2="44" class="spec-dark"/>`;
    })
    .join("");
  const lab = lines
    .map(([nm, name, anchor]) => {
      const at = x(shifted(nm, guess));
      return `<line x1="${at}" x2="${at}" y1="64" y2="88" class="spec-lab"/><text x="${at}" y="100" text-anchor="${anchor}" class="rc-tick">${name}</text>`;
    })
    .join("");
  const ticks = [400, 500, 600, 700]
    .map((nm) => `<text x="${x(nm)}" y="56" text-anchor="middle" class="rc-tick">${nm} nm</text>`)
    .join("");
  return `<svg class="spec" viewBox="0 0 ${W} 104" role="img" aria-label="${tr("Spekteret til galaksen og linjene fra laboratoriet", "The spectrum of the galaxy and the lines from the laboratory")}">
    <text x="${L}" y="11" class="rc-tick">${tr("Galaksen", "The galaxy")}</text>
    <g ${t.emission ? 'opacity="0.35"' : ""}>${bar(16, 28)}</g>${seen}${ticks}
    <rect x="${L}" y="64" width="${R - L}" height="24" class="spec-lamp"/>${lab}</svg>`;
}

/** The part that changes with the slider. */
export function spectroOut(k: number, guess: number): string {
  const t = TARGETS[k];
  const hit = fits(guess, t.z);
  const rows = `<tr><td>${tr("Rødforskyvning z", "Redshift z")}</td><td>${fmt3.format(guess)}</td></tr>
    <tr><td>${tr("Fart bort fra oss", "Speed away from us")}</td><td>${fmt.format(redshiftSpeed(guess))} km/s</td></tr>
    <tr><td>${tr("Avstand etter Hubbles lov", "Distance by Hubble's law")}</td><td>${fmt.format(hubbleMly(guess))} ${tr("millioner lysår", "million light-years")}</td></tr>`;
  const verdict = hit
    ? `<p class="note"><strong>${tr("Linjene passer!", "The lines fit!")}</strong> ${tr(
        `Målt på andre måter: rundt ${fmt.format(t.known)} millioner lysår. Lyset er strukket ${fmt2.format(t.z * 100)} %.`,
        `Measured in other ways: about ${fmt.format(t.known)} million light-years. The light is stretched ${fmt2.format(t.z * 100)} %.`,
      )} ${tr(t.about[0], t.about[1])}</p>`
    : `<p class="note">${tr(
        "Dra linjene fra lampa til de står rett under linjene i galaksen.",
        "Drag the lines from the lamp until they sit right under the lines in the galaxy.",
      )}</p>`;
  return `${spectrumSvg(t, guess)}<table class="travel">${rows}</table>${verdict}`;
}

/** The box. */
export function spectroHtml(k: number, guess: number): string {
  return `<div class="kicker spaced">${tr("Spektroskopet", "The spectroscope")}</div>
    <p class="muted">${tr(
      "Lyset fra en galakse har mørke eller lyse linjer fra atomene i den. Jo lenger unna, jo mer er linjene flyttet mot rødt. Finn ut hvor mye.",
      "The light from a galaxy has dark or bright lines from the atoms in it. The further away, the more the lines are moved towards red. Find out how much.",
    )}</p>
    <div class="row life-presets">${TARGETS.map((t, j) => `<button type="button" class="btn ghost" data-act="spectro" data-k="${j}" aria-pressed="${j === k}">${tr(t.name[0], t.name[1])}</button>`).join("")}</div>
    <label class="roche-slider"><span>${tr("Flytt linjene fra lampa", "Move the lines from the lamp")}</span><input type="range" min="0" max="${Z_MAX * 10_000}" step="1" value="${Math.round(guess * 10_000)}" data-spectro/></label>
    <div data-spectro-out>${spectroOut(k, guess)}</div>`;
}

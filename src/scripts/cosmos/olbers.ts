/* ORBIT level 6: «Hvorfor er natta mørk?» (Olbers' paradox). If the universe were endless,
   unchanging and eternal, every line of sight would end on the surface of a star, and the whole
   sky would blaze like the Sun. It is dark because we can only see as far as light has travelled
   since the universe began, and stars are so sparse that a line of sight would on average need
   about 10²⁴ light years to hit one. The numbers: about a billion stars per cubic megaparsec on
   average, each the size of the Sun. Expansion makes it darker still, by stretching the light. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const MPC_M = 3.0857e22;
const LY_M = 9.4607e15;
/** Average number of stars per cubic metre: a billion per cubic megaparsec. */
const STARS = 1e9 / MPC_M ** 3;
/** The Sun's cross-section, m². */
const DISC = Math.PI * 6.957e8 ** 2;
/** How far a line of sight goes, on average, before it hits a star: light years. */
export const FREE_PATH = 1 / (STARS * DISC) / LY_M;
/** How far we can see now (light years): the light travel time since the Big Bang. */
export const SEEN = 13.8e9;
const LOW = 9;
const HIGH = 27;

/** The share of the sky covered by star surfaces, looking out to `ly`. */
export const covered = (ly: number): number => -Math.expm1(-ly / FREE_PATH);

/** The slider: 0..1000 on log10 of the light years, 10⁹ to 10²⁷. */
export const reachOf = (s: number): number => 10 ** (LOW + ((HIGH - LOW) * s) / 1000);
export const sliderOfReach = (ly: number): number =>
  Math.round((1000 * (Math.log10(ly) - LOW)) / (HIGH - LOW));

/** A power of ten as text: 10<sup>n</sup>. */
const power = (x: number) => {
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  const round = m >= 9.5 || fmt2.format(m) === "1";
  return `${round ? "" : `${fmt2.format(m)}·`}10<sup>${m >= 9.5 ? e + 1 : e}</sup>`;
};

/** What the sky looks like. */
export function olbersOut(ly: number): string {
  const f = covered(ly);
  const verdict =
    f > 0.99
      ? tr(
          "Hele himmelen gløder like sterkt som overflaten på sola, dag og natt. Jorda ville stekt ved 5 500 grader.",
          "The whole sky glows as bright as the surface of the Sun, day and night. The Earth would roast at 5,500 degrees.",
        )
      : f > 0.3
        ? tr(
            "Mer av himmelen er stjerneoverflate enn mørke. Natta er blendende.",
            "More of the sky is star surface than darkness. The night is dazzling.",
          )
        : f > 0.01
          ? tr(
              "Himmelen begynner å lysne mellom stjernene.",
              "The sky begins to brighten between the stars.",
            )
          : tr(
              "Natta er mørk: nesten alle siktlinjer ender i tomt rom.",
              "The night is dark: almost every line of sight ends in empty space.",
            );
  return `<table class="travel">
      <tr><td>${tr("Vi ser ut til", "We see out to")}</td><td><b>${power(ly)}</b> ${tr("lysår", "light years")}</td></tr>
      <tr><td>${tr("Himmelen dekket av stjerner", "Sky covered by stars")}</td><td><b>${f < 1e-3 ? `${power(f * 100)} %` : `${fmt.format(f * 100)} %`}</b></td></tr>
    </table>
    <p class="${f > 0.99 ? "warn" : "muted"}">${verdict}</p>`;
}

/** The box in the overview. */
export function olbersHtml(ly: number): string {
  return `<div class="kicker spaced">${tr("Hvorfor er natta mørk?", "Why is the night dark?")}</div>
    <p class="muted">${tr(
      `Hvis universet var uendelig, evig og uforanderlig, ville hver siktlinje til slutt treffe en stjerne, og hele himmelen ville vært like lys som sola. Men stjernene er så spredt at en siktlinje i snitt må gå ${power(FREE_PATH)} lysår før den treffer en, og vi ser bare så langt lyset har rukket siden Big Bang. Dra og se hvor langt du må se før natta blir lys.`,
      `If the universe were endless, eternal and unchanging, every line of sight would end on a star, and the whole sky would be as bright as the Sun. But the stars are so spread out that a line of sight must on average go ${power(FREE_PATH)} light years to hit one, and we only see as far as light has got since the Big Bang. Drag and see how far you must look before the night turns bright.`,
    )}</p>
    <canvas id="olbers" class="olbers" width="280" height="120" aria-label="${tr("En bit av nattehimmelen", "A patch of the night sky")}"></canvas>
    <label class="roche-slider">${tr("Hvor langt vi ser", "How far we see")}
      <input type="range" data-olbers min="0" max="1000" value="${sliderOfReach(ly)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="olbers" data-ly="${SEEN}">${tr("Universet i dag", "The universe today")}</button><button type="button" class="btn ghost" data-act="olbers" data-ly="1e27">${tr("Uendelig og evig", "Endless and eternal")}</button></div>
    <div data-olbers-out>${olbersOut(ly)}</div>
    <p class="note">${tr(
      "Heinrich Olbers stilte spørsmålet i 1823. Det første svaret som holdt, kom fra en dikter: Edgar Allan Poe skrev i 1848 at lyset fra de fjerneste stjernene ikke har rukket fram ennå. Utvidelsen gjør det enda mørkere ved å strekke lyset. Og stjernene kunne uansett ikke fylt rommet med så mye lys: de brenner bare i milliarder av år, ikke 10²⁴. Regnet med en milliard stjerner per kubikk-megaparsec, hver på størrelse med sola.",
      "Heinrich Olbers asked the question in 1823. The first answer that held came from a poet: Edgar Allan Poe wrote in 1848 that the light from the furthest stars has not arrived yet. Expansion makes it darker still by stretching the light. And the stars could never have filled space with that much light anyway: they burn for billions of years, not 10²⁴. Worked out with a billion stars per cubic megaparsec, each the size of the Sun.",
    )}</p>`;
}

/** Paint a patch of sky: a few stars always, and the share covered lit up like the Sun. */
export function paintSky(pixels: Uint8ClampedArray, n: number, f: number): void {
  let seed = 11;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    const o = i * 4;
    const lit = r < f;
    const star = r > 0.9985;
    pixels[o] = lit ? 255 : star ? 230 : 6;
    pixels[o + 1] = lit ? 236 : star ? 235 : 9;
    pixels[o + 2] = lit ? 190 : star ? 255 : 18;
    pixels[o + 3] = 255;
  }
}

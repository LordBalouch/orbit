/* ORBIT level 6: «Hvor stort er universet utenfor det vi ser?». If space curves back on itself
   like the surface of a ball, only in three dimensions, the universe is finite, with a radius of
   curvature R = c / (H0 √|Ω_k|) and a volume 2π²R³. Planck with BAO measures the curvature as
   Ω_k = 0.0007 ± 0.0019 (Planck 2018 VI), so a closed universe needs |Ω_k| under about 0.003
   (two standard deviations), which makes it at least some 800 times the volume we can see. If
   space is flat or open, it may be infinite. The slider sets |Ω_k| for a closed universe. */

import { LOCALE, tr } from "../shared/language.ts";
import { HORIZON, HUBBLE, LIGHT_SPEED_KMS, MLY_PER_MPC } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

/** The largest |Ω_k| a closed universe may have: Planck with BAO, two standard deviations. */
export const PLANCK_LIMIT = 0.0031;

/** The radius of curvature (Mpc) for a curvature |Ω_k|. */
export const radiusOf = (k: number): number => LIGHT_SPEED_KMS / HUBBLE / Math.sqrt(k);

/** How many times the volume we see a closed universe holds. */
export const volumeRatio = (k: number): number => {
  const r = radiusOf(k);
  const chi = HORIZON / r;
  // The volume inside a radius χR on a 3-sphere: πR³(2χ − sin 2χ), against the whole, 2π²R³.
  const seen = chi >= Math.PI ? 2 * Math.PI ** 2 : Math.PI * (2 * chi - Math.sin(2 * chi));
  return (2 * Math.PI ** 2) / seen;
};

/** The slider: 0..1000 for |Ω_k| from 0.0003 to 0.1 on a log scale. */
const K_LOW = 3e-4;
const K_HIGH = 0.1;
export const curvatureOf = (s: number): number => K_LOW * (K_HIGH / K_LOW) ** (s / 1000);
export const sliderOfCurvature = (k: number): number =>
  Math.round((1000 * Math.log(k / K_LOW)) / Math.log(K_HIGH / K_LOW));

const glyText = (mpc: number) => {
  const gly = (mpc * MLY_PER_MPC) / 1000;
  return gly >= 1000
    ? `${fmt2s.format(gly / 1000)} ${tr("billioner lysår", "trillion light years")}`
    : `${fmt.format(gly)} ${tr("milliarder lysår", "billion light years")}`;
};

function beyondSvg(k: number): string {
  const w = 300;
  const h = 130;
  const big = 58;
  const cx = w / 2;
  const cy = h / 2;
  const small = Math.max(1.2, big * Math.min(1, HORIZON / radiusOf(k)));
  return `<svg class="bh-beyond" viewBox="0 0 ${w} ${h}" role="img" aria-label="${tr("Det vi ser, mot hele universet", "What we see, against the whole universe")}">
    <circle class="by-all" cx="${cx}" cy="${cy}" r="${big}"/>
    <circle class="by-seen" cx="${cx}" cy="${(cy - big + small).toFixed(1)}" r="${small.toFixed(1)}"/>
    <text class="by-tick" x="${cx + big + 8}" y="${cy}">${tr("hele universet", "the whole universe")}</text>
    <text class="by-tick" x="${cx - big - 8}" y="${(cy - big + small + 3).toFixed(1)}" text-anchor="end">${tr("det vi ser", "what we see")}</text>
  </svg>`;
}

/** The drawing and the numbers for a curvature. */
export function beyondOut(k: number): string {
  const r = radiusOf(k);
  const ratio = volumeRatio(k);
  const ruled = k > PLANCK_LIMIT;
  const verdict = ruled
    ? tr(
        "Utelukket: så krumt rom ville Planck ha sett i flekkene i bakgrunnsstrålingen.",
        "Ruled out: Planck would have seen space this curved in the spots of the background radiation.",
      )
    : tr(
        "Tillatt. Og jo flatere, jo større. Er rommet helt flatt eller åpent, kan det være uendelig.",
        "Allowed. And the flatter, the bigger. If space is quite flat or open, it may be infinite.",
      );
  return `${beyondSvg(k)}
    <table class="travel">
      <tr><td>${tr("Krumning |Ω<sub>k</sub>|", "Curvature |Ω<sub>k</sub>|")}</td><td><b>${fmt2s.format(k)}</b></td></tr>
      <tr><td>${tr("Rundt hele universet", "Round the whole universe")}</td><td><b>${glyText(2 * Math.PI * r)}</b></td></tr>
      <tr><td>${tr("Hele universet mot det vi ser", "The whole universe against what we see")}</td><td><b>${ratio < 1.05 ? tr("vi ser alt", "we see all of it") : `${fmt.format(ratio)} ${tr("ganger større", "times bigger")}`}</b></td></tr>
    </table>
    <p class="${ruled ? "warn" : "muted"}">${verdict}</p>`;
}

/** The box in the overview. */
export function beyondHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Hvor stort er universet utenfor det vi ser?", "How big is the universe beyond what we see?")}</div>
    <p class="muted">${tr(
      `Vi ser 46 milliarder lysår ut, men universet slutter ikke der. Hvis rommet krummer seg tilbake på seg selv, som overflaten på en ball, bare i tre dimensjoner, er det endelig. Jo mindre krumt, jo større. Planck finner rommet flatt så langt vi kan måle, så et lukket univers må være minst ${fmt.format(Math.floor(volumeRatio(PLANCK_LIMIT) / 100) * 100)} ganger så stort som det vi ser. Dra krumningen.`,
      `We see 46 billion light years out, but the universe does not end there. If space curves back on itself, like the surface of a ball, only in three dimensions, it is finite. The less curved, the bigger. Planck finds space flat as far as we can measure, so a closed universe must be at least ${fmt.format(Math.floor(volumeRatio(PLANCK_LIMIT) / 100) * 100)} times as big as what we see. Drag the curvature.`,
    )}</p>
    <label class="roche-slider">${tr("Krumning", "Curvature")}
      <input type="range" data-beyond min="0" max="1000" value="${sliderOfCurvature(k)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="beyond" data-k="0.05">${tr("Svært krumt", "Very curved")}</button><button type="button" class="btn ghost" data-act="beyond" data-k="${PLANCK_LIMIT}">${tr("Plancks grense", "Planck's limit")}</button><button type="button" class="btn ghost" data-act="beyond" data-k="0.0005">${tr("Nesten flatt", "Nearly flat")}</button></div>
    <div data-beyond-out>${beyondOut(k)}</div>
    <p class="note">${tr(
      "Planck med BAO måler Ω<sub>k</sub> = 0,0007 ± 0,0019 (Planck 2018). Grensen her er to standardavvik på den lukkede siden. Ingen måling kan vise at rommet er uendelig, bare at det er større enn en grense.",
      "Planck with BAO measures Ω<sub>k</sub> = 0.0007 ± 0.0019 (Planck 2018). The limit here is two standard deviations on the closed side. No measurement can show that space is infinite, only that it is bigger than a limit.",
    )}</p>`;
}

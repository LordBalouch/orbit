/* ORBIT level 6: «Inflasjonen og horisontproblemet». When the background radiation was sent out,
   light had only had 372 000 years to travel: 282 comoving megaparsecs, the edge of the universe
   minus the distance to the background radiation. Seen from here that is only 1.2° on the sky.
   So the sky is made of some 30 000 patches that had never been in touch, and yet they all have
   the same temperature to one part in 100 000. Inflation solves it: a moment of runaway growth
   before the hot Big Bang, which blew one small patch in touch with itself up to more than all we
   see. The slider sets how many times space grew by e (e-folds); the standard answer is about 60,
   though it depends on when inflation happened. The drawing is an illustration: the patches grow
   smoothly with the e-folds so that at 60 one patch covers the sky. */

import { LOCALE, tr } from "../shared/language.ts";
import { CMB_DISTANCE, HORIZON } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** How far light had got when the background radiation was sent out (comoving Mpc). */
export const HORIZON_THEN = HORIZON - CMB_DISTANCE;
/** That distance seen from here, in degrees. */
export const HORIZON_DEGREES = (HORIZON_THEN / CMB_DISTANCE) * (180 / Math.PI);
/** The whole sky in square degrees. */
const SKY = 41252.96;
/** How many patches of that size fill the sky. */
export const patchesWithout = SKY / HORIZON_DEGREES ** 2;

const NEEDED = 60;

/** The size of a patch in touch with itself (degrees) after so many e-folds, in the drawing. */
export const patchDegrees = (efolds: number): number =>
  HORIZON_DEGREES * Math.exp((efolds / NEEDED) * Math.log(360 / HORIZON_DEGREES));

/** How many patches never in touch with each other, at least one. */
export const patchesAfter = (efolds: number): number =>
  Math.max(1, SKY / patchDegrees(efolds) ** 2);

/** Paints the sky: patches of random temperature, one colour when one patch covers it all. */
export function paintInflation(canvas: HTMLCanvasElement, efolds: number): void {
  const g = canvas.getContext("2d");
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);
  const whole = efolds >= NEEDED;
  // One patch: draw the faint ripples finely instead.
  const cell = whole ? 3 : Math.max(1, (w * patchDegrees(efolds)) / 360);
  let seed = 17;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  g.save();
  g.beginPath();
  g.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, 2 * Math.PI);
  g.clip();
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      // Unrelated patches could be any temperature; one patch is the same everywhere, with
      // only the faint ripples inflation itself made.
      const t = whole ? 0.5 + (rnd() - 0.5) * 0.12 : rnd();
      const r = Math.round(40 + 200 * t);
      const b = Math.round(240 - 200 * t);
      g.fillStyle = `rgb(${r},${Math.round(70 + 60 * (1 - Math.abs(t - 0.5) * 2))},${b})`;
      g.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
    }
  }
  g.restore();
}

/** The numbers for some e-folds. */
export function inflationOut(efolds: number): string {
  const n = patchesAfter(efolds);
  const grown = efolds * Math.log10(Math.E);
  const verdict =
    efolds >= NEEDED
      ? tr(
          "Alt vi ser, var en gang ett lite område som hadde rukket å bli likt. Derfor er temperaturen den samme i alle retninger. Og de små ujevnhetene inflasjonen selv laget, ble frøene til galaksene.",
          "All we see was once one small region that had time to even out. That is why the temperature is the same in every direction. And the tiny ripples inflation itself made became the seeds of the galaxies.",
        )
      : efolds === 0
        ? tr(
            "Uten inflasjon har disse flekkene aldri hatt kontakt. Hvorfor skulle de ha samme temperatur? Men det har de, til 1 av 100 000.",
            "Without inflation these patches have never been in touch. Why should they have the same temperature? But they do, to 1 part in 100,000.",
          )
        : tr("Flekkene vokser, men ikke nok ennå.", "The patches grow, but not enough yet.");
  return `<table class="travel">
      <tr><td>${tr("Rommet ble blåst opp", "Space was blown up")}</td><td><b>${efolds ? `10<sup>${fmt.format(grown)}</sup> ${tr("ganger", "times")}` : tr("ikke", "not at all")}</b></td></tr>
      <tr><td>${tr("Flekker uten kontakt", "Patches never in touch")}</td><td><b>${n > 1.5 ? fmt.format(n) : tr("ingen", "none")}</b></td></tr>
    </table>
    <p class="${efolds >= NEEDED ? "muted" : "warn"}">${verdict}</p>`;
}

/** The box in the overview. */
export function inflationHtml(efolds: number): string {
  return `<div class="kicker spaced">${tr("Inflasjonen og horisontproblemet", "Inflation and the horizon problem")}</div>
    <p class="muted">${tr(
      `Da bakgrunnsstrålingen ble sendt ut, hadde lyset bare rukket ${fmt.format(HORIZON_THEN)} megaparsec. Sett herfra er det bare ${fmt1.format(HORIZON_DEGREES)} grader på himmelen. Himmelen består altså av rundt ${fmt.format(Math.round(patchesWithout / 1000) * 1000)} flekker som aldri hadde hatt kontakt med hverandre, og likevel har alle samme temperatur. Inflasjonen er en idé om et øyeblikk med enorm vekst før det varme Big Bang. Dra og se.`,
      `When the background radiation was sent out, light had only got ${fmt.format(HORIZON_THEN)} megaparsecs. Seen from here that is only ${fmt1.format(HORIZON_DEGREES)} degrees on the sky. So the sky is made of some ${fmt.format(Math.round(patchesWithout / 1000) * 1000)} patches that had never been in touch, and yet they all have the same temperature. Inflation is the idea of a moment of enormous growth before the hot Big Bang. Drag and see.`,
    )}</p>
    <canvas id="inflation" class="olbers" width="280" height="140" aria-label="${tr("Himmelen delt i flekker uten kontakt", "The sky split into patches never in touch")}"></canvas>
    <label class="roche-slider">${tr("Doblinger med e", "E-folds")}
      <input type="range" data-inflation min="0" max="70" value="${efolds}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="inflation" data-n="0">${tr("Uten inflasjon", "No inflation")}</button><button type="button" class="btn ghost" data-act="inflation" data-n="30">30</button><button type="button" class="btn ghost" data-act="inflation" data-n="60">60</button></div>
    <div data-inflation-out>${inflationOut(efolds)}</div>
    <p class="note">${tr(
      "Tegningen er en illustrasjon. Hvor mye vekst som trengs, avhenger av når inflasjonen skjedde; det vanlige svaret er rundt 60 doblinger med e, 10<sup>26</sup> ganger, på kanskje 10<sup>−32</sup> sekunder. Inflasjonen løser også hvorfor rommet er så flatt, og ujevnhetene den laget passer med flekkene Planck måler. Men ingen har sett den direkte. Alan Guth foreslo den i 1980.",
      "The drawing is an illustration. How much growth is needed depends on when inflation happened; the usual answer is about 60 e-folds, 10<sup>26</sup> times, in perhaps 10<sup>−32</sup> seconds. Inflation also explains why space is so flat, and the ripples it made match the spots Planck measures. But nobody has seen it directly. Alan Guth proposed it in 1980.",
    )}</p>`;
}

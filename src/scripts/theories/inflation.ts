/* ORBIT, theme: theories. «Inflasjonen og horisontproblemet»: the background radiation has the
   same temperature in every direction, yet without inflation no two patches more than about
   two degrees apart could ever have touched. The size of a patch is worked out from the same
   cosmology as the rest of ORBIT; the sky itself is drawn, not a map. */

import { LOCALE, tr } from "../shared/language.ts";
import { CMB_DISTANCE, HORIZON } from "../cosmos/cosmology.ts";
import { drawLabel, seededRandom } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

/** How far light had gone since the Big Bang when the background radiation set off, seen from
    here: the radius of a patch that could have evened out, in degrees. */
export function patchDegrees(): number {
  return ((HORIZON - CMB_DISTANCE) / CMB_DISTANCE) * (180 / Math.PI);
}

/** How many such patches it takes to cover the sky. */
export function patchCount(): number {
  const radians = (patchDegrees() * Math.PI) / 180;
  return Math.round(4 / (radians * radians));
}

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

let inflated = false;
/** When the button was last pressed, in seconds of the drawing's clock; set on the next frame. */
let pressedAt: number | null = null;

function out(): string {
  const count = fmt0.format(Math.round(patchCount() / 1000) * 1000);
  return inflated
    ? tr(
        `Med inflasjon: før alt dette vokste universet minst 10²⁶ ganger på en brøkdel av et sekund. Hele himmelen vi ser, var før det et område så lite at det rakk å jevne seg ut. Derfor har de ${count} områdene samme temperatur.`,
        `With inflation: before all this, the universe grew at least 10²⁶ times in a fraction of a second. The whole sky we see was before that a region so small that it had time to even out. That is why the ${count} patches share one temperature.`,
      )
    : tr(
        `Uten inflasjon: hver flekk er ${fmt1.format(patchDegrees() * 2)}° over, så langt lyset rakk fra Big Bang til bakgrunnsstrålingen ble sendt ut. Himmelen har rundt ${count} slike flekker som aldri har kunnet påvirke hverandre. Likevel er temperaturen den samme, 2,7255 K, til én del av 100 000.`,
        `Without inflation: each patch is ${fmt1.format(patchDegrees() * 2)}° across, as far as light had got from the Big Bang to when the background radiation set off. The sky has about ${count} such patches that could never have touched. Yet the temperature is the same, 2.7255 K, to one part in 100,000.`,
      );
}

function controls(): string {
  return `<div class="th-drake">
    <button type="button" class="btn" data-inflation aria-pressed="${inflated}">${tr("Med inflasjon", "With inflation")}</button>
    <p data-inflation-out aria-live="polite">${out()}</p></div>`;
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (!el.hasAttribute("data-inflation")) return;
  inflated = !inflated;
  pressedAt = null;
  el.setAttribute("aria-pressed", String(inflated));
  const result = article.querySelector("[data-inflation-out]");
  if (result) result.innerHTML = out();
}

/** A faint, fixed mottle for the sky: the real one is a part in 100,000. */
const random = seededRandom(1965);
const MOTTLE = Array.from({ length: 900 }, () => [random(), random(), random()] as const);

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (pressedAt === null) pressedAt = t;
  const grow = Math.min(1, (t - pressedAt) / 2.5);
  const cx = w / 2;
  const cy = h / 2 + 6;
  const rx = w * 0.44;
  const ry = Math.min(h * 0.4, rx / 2);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#7c2d12";
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  for (const [u, v, s] of MOTTLE) {
    ctx.fillStyle = s > 0.5 ? "rgba(251,146,60,0.18)" : "rgba(30,64,175,0.14)";
    ctx.beginPath();
    ctx.arc(cx - rx + u * rx * 2, cy - ry + v * ry * 2, 3 + s * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The patches that could have evened out, at their true size (degrees across the 360° width).
  const r = (patchDegrees() / 360) * rx * 2;
  if (!inflated) {
    ctx.strokeStyle = "rgba(226,232,240,0.35)";
    ctx.lineWidth = 1;
    const step = r * 2;
    ctx.beginPath();
    for (let row = 0; cy - ry + r + row * step * 0.87 < cy + ry; row++) {
      const y = cy - ry + r + row * step * 0.87;
      for (let x = cx - rx + r + (row % 2) * r; x < cx + rx; x += step) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.stroke();
  } else {
    const radius = r + grow * (rx * 1.2 - r);
    ctx.fillStyle = `rgba(74,222,128,${0.1 + 0.15 * (1 - grow)})`;
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(226,232,240,0.6)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  drawLabel(
    ctx,
    14,
    22,
    inflated
      ? tr("Ett område, blåst opp til hele himmelen", "One region, blown up to the whole sky")
      : tr("Flekkene i riktig størrelse", "The patches at their true size"),
    "#cbd5e1",
  );
  drawLabel(
    ctx,
    14,
    h - 12,
    tr("Hele himmelen, som et kart", "The whole sky, as a map"),
    "#94a3b8",
  );
}

export const inflationCard: TheoryCard = {
  id: "inflation",
  group: "universe",
  kind: "computed",
  support: "open",
  title: tr("Inflasjonen og horisontproblemet", "Inflation and the horizon problem"),
  status: tr(
    "Løser tre gåter på én gang, men ingen har målt selve inflasjonen.",
    "Solves three riddles at once, but no one has measured inflation itself.",
  ),
  text: tr(
    "Bakgrunnsstrålingen kommer fra alle kanter med samme temperatur. Det er rart: ting får samme temperatur ved å utveksle varme, og ingenting går fortere enn lyset. Da strålingen ble sendt ut, hadde lyset bare rukket et lite stykke, så to punkter på hver sin side av himmelen har aldri vært i kontakt. Alan Guth foreslo i 1980 at universet vokste eksplosivt den første brøkdelen av et sekund. Da var hele den synlige himmelen først et lite område som rakk å jevne seg ut. Den samme idéen forklarer hvorfor rommet er så flatt, og hvor de første små ujevnhetene som ble til galakser, kom fra.",
    "The background radiation comes from every side at the same temperature. That is odd: things reach the same temperature by trading heat, and nothing goes faster than light. When the radiation set off, light had only got a short way, so two points on opposite sides of the sky have never been in touch. Alan Guth proposed in 1980 that the universe grew explosively in the first fraction of a second. Then the whole visible sky was first a small region that had time to even out. The same idea explains why space is so flat, and where the first small ripples that became galaxies came from.",
  ),
  note: tr(
    "Størrelsen på flekkene er regnet ut fra den samme kosmologien som resten av ORBIT (Planck 2018): hvor langt lyset rakk før strålingen ble sendt ut, delt på hvor langt unna den er nå. Himmelen er tegnet, ikke et ekte kart.",
    "The size of the patches is worked out from the same cosmology as the rest of ORBIT (Planck 2018): how far light had got before the radiation set off, divided by how far away it is now. The sky is drawn, not a real map.",
  ),
  controls,
  act,
  draw,
};

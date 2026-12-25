/* ORBIT, black holes: «Fortere enn lyset?». A blob shot out in a jet at speed β (share of the
   speed of light), at an angle θ from our line of sight, seems to cross the sky at

     β_app = β sin θ / (1 − β cos θ),

   because it nearly keeps up with its own light: light from where it is now set off later, but
   has less far to go. At most γβ, when cos θ = β. Hubble saw blobs in the jet of M87 cross at
   about 6 times the speed of light (Biretta et al. 1999); in 3C 279, the first jet where this was
   seen (Whitney et al. 1971), they reach about 20. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt3 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });

const deg = Math.PI / 180;
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
/** Two digits below ten, whole numbers above. */
const speedText = (v: number) => (v < 10 ? fmtS.format(v) : fmt0.format(v));

/** How fast it seems to cross the sky, in units of the speed of light. */
export const apparentSpeed = (beta: number, theta: number): number =>
  (beta * Math.sin(theta * deg)) / (1 - beta * Math.cos(theta * deg));

/** The fastest it can seem at speed β, and the angle for it (degrees). */
export function fastestSeen(beta: number): { speed: number; angle: number } {
  return { speed: beta / Math.sqrt(1 - beta * beta), angle: Math.acos(beta) / deg };
}

/** Speed slider 0–1000 ↔ 0.5 to 0.999, finer near the speed of light. */
export const jetSpeedOf = (s: number): number => 1 - 0.5 * 10 ** ((-2.7 * s) / 1000);
export const jetSpeedSlider = (beta: number): number =>
  Math.round((-1000 * Math.log10((1 - beta) / 0.5)) / 2.7);

const PRESETS = (): [string, number, number][] => [
  ["M87", 0.99, 14],
  ["3C 279", 0.999, 2.6],
  [tr("Sett fra siden", "Seen from the side"), 0.99, 90],
];

// The picture: the geometry on the left, the sky on the right.
const W = 320;
const H = 150;

function jetSvg(beta: number, theta: number): string {
  const seen = apparentSpeed(beta, theta);
  // Geometry: the hole at the top, we are far below; the jet leaves at θ from straight down.
  const hx = 70;
  const hy = 26;
  const len = 92;
  const ex = hx + len * Math.sin(theta * deg);
  const ey = hy + len * Math.cos(theta * deg);
  // The sky: the light dot crosses in LAP seconds, the blob in LAP / seen.
  const LAP = 4;
  const sky = (y: number, speed: number, cls: string, label: string) => {
    const dur = speed > 0 ? LAP / Math.min(speed, 60) : 1e6;
    const reach = Math.min(1, speed) * 150;
    return `<text x="168" y="${y - 8}" class="jt-key">${label}</text>
      <line x1="168" y1="${y}" x2="${168 + 150}" y2="${y}" class="jt-track"/>
      <circle cx="168" cy="${y}" r="4" class="${cls}"><animate attributeName="cx" values="168;${(168 + (speed >= 1 ? 150 : reach)).toFixed(1)}" dur="${(speed >= 1 ? dur : LAP).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
  };
  return `<svg class="bh-jet" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Strålen og det vi ser", "The jet and what we see")}">
    <text x="${hx}" y="12" class="jt-head">${tr("Fra siden", "From the side")}</text>
    <line x1="${hx}" y1="${hy}" x2="${hx}" y2="${H - 14}" class="jt-sight"/>
    <text x="${hx}" y="${H - 3}" class="jt-key mid">↓ ${tr("til oss", "to us")}</text>
    <line x1="${hx}" y1="${hy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" class="jt-jet"/>
    <circle cx="${hx}" cy="${hy}" r="5" class="jt-hole"/>
    <circle cx="${hx}" cy="${hy}" r="3.5" class="jt-blob"><animate attributeName="cx" values="${hx};${ex.toFixed(1)}" dur="3s" repeatCount="indefinite"/><animate attributeName="cy" values="${hy};${ey.toFixed(1)}" dur="3s" repeatCount="indefinite"/></circle>
    <text x="${(hx + 8).toFixed(1)}" y="${(hy + 22).toFixed(1)}" class="jt-key">${fmt0.format(theta)}°</text>
    <text x="243" y="12" class="jt-head">${tr("På himmelen", "On the sky")}</text>
    ${sky(48, 1, "jt-light", tr("lys på tvers", "light across"))}
    ${sky(98, seen, "jt-blob", tr(`klumpen: ${speedText(seen)} × lysfarten`, `the blob: ${speedText(seen)} × light`))}</svg>`;
}

/** The words under the picture. */
export function jetOut(beta: number, theta: number): string {
  const seen = apparentSpeed(beta, theta);
  const best = fastestSeen(beta);
  const head = tr(
    `Klumpen går med ${fmt3.format(beta)} ganger lysfarten, ${fmt0.format(theta)}° fra siktlinja vår. Fra jorda ser den ut til å fare over himmelen med <b>${speedText(seen)}</b> ganger lysfarten.`,
    `The blob moves at ${fmt3.format(beta)} times the speed of light, ${fmt0.format(theta)}° from our line of sight. From Earth it seems to cross the sky at <b>${speedText(seen)}</b> times the speed of light.`,
  );
  const why =
    seen > 1
      ? tr(
          "Ingenting går fortere enn lyset. Men klumpen kommer nesten mot oss og løper nesten like fort som sitt eget lys. Lyset fra der den er nå, har kortere vei enn lyset fra der den var, og kommer fram nesten samtidig. Da ser det ut som klumpen hoppet langt på kort tid.",
          "Nothing goes faster than light. But the blob comes almost towards us and nearly keeps up with its own light. Light from where it is now has less far to go than light from where it was, and arrives almost at the same time. So the blob seems to have jumped far in a short time.",
        )
      : tr(
          "Sett fra siden er det ingen snarvei for lyset, og klumpen ser ut til å gå med farten den har.",
          "Seen from the side there is no short cut for the light, and the blob seems to move at the speed it has.",
        );
  return `<p>${head}</p><p class="muted">${why} ${tr(
    `Med denne farten blir det mest ${fmt1.format(best.speed)} ganger lysfarten, når strålen peker ${fmt0.format(best.angle)}° fra siktlinja.`,
    `At this speed it gets at most ${fmt1.format(best.speed)} times the speed of light, when the jet points ${fmt0.format(best.angle)}° from our line of sight.`,
  )}</p>`;
}

/** The box. */
export function jetHtml(beta: number, theta: number): string {
  return `<div class="kicker spaced">${tr("Fortere enn lyset?", "Faster than light?")}</div>
    <p class="muted">${tr(
      "Noen svarte hull skyter ut stråler av gass nesten like fort som lyset. I strålen fra M87 så Hubble klumper som syntes å gå seks ganger fortere enn lyset. Dra i farten og vinkelen og se hvordan.",
      "Some black holes shoot out jets of gas almost as fast as light. In the jet from M87, Hubble saw blobs that seemed to move six times faster than light. Drag the speed and the angle and see how.",
    )}</p>
    <div class="row life-presets">${PRESETS()
      .map(
        ([name, b, t]) =>
          `<button type="button" class="btn ghost" data-act="jet" data-beta="${b}" data-theta="${t}">${name}</button>`,
      )
      .join("")}</div>
    <label class="roche-slider">${tr("Farten", "The speed")}
      <input type="range" data-jet="speed" min="0" max="1000" value="${jetSpeedSlider(beta)}"/></label>
    <label class="roche-slider">${tr("Vinkelen fra siktlinja", "Angle from our line of sight")}
      <input type="range" data-jet="angle" min="1" max="90" value="${Math.round(theta)}"/></label>
    <div data-jet-out>${jetSvg(beta, theta)}${jetOut(beta, theta)}</div>
    <p class="note">${tr(
      "Tilsynelatende fart: β sin θ / (1 − β cos θ). Vinkelen og farten for M87 og 3C 279 er anslag som gir det som er målt: rundt 6 ganger lysfarten for M87 (Biretta mfl. 1999) og rundt 20 for 3C 279, den første strålen der dette ble sett (Whitney mfl. 1971).",
      "Apparent speed: β sin θ / (1 − β cos θ). The angle and speed for M87 and 3C 279 are estimates that give what is measured: about 6 times the speed of light for M87 (Biretta et al. 1999) and about 20 for 3C 279, the first jet where this was seen (Whitney et al. 1971).",
    )}</p>`;
}

export { jetSvg };

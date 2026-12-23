/* ORBIT, black holes: «Kast noe inn». A clock held still at a distance r from a black hole
   (Schwarzschild, no spin), and a person of 2 metres there. Seen from far away the clock ticks
   slower by √(1 − Rs/r) and its light is stretched by the same factor; at the horizon it stops
   and fades to black. The pull of the hole differs between head and feet by 2GM·L/r³: near a
   small hole that tears a person apart long before the horizon, while a giant hole lets you
   through without a twinge. From the horizon to the middle takes at most πGM/c³ of your own
   time. */

import { LOCALE, tr } from "../shared/language.ts";
import { G_KM, G_S } from "./physics.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const G0 = 9.81;
/** A person, metres. */
const BODY = 2;
/** More than this difference in pull between head and feet (in g) tears a body apart. */
const TEAR = 10;
const LOW = Math.log10(1.0005);
const HIGH = Math.log10(1000);

/** Seconds of the far clock per second of the near one, inverted: how fast it ticks seen from far. */
export const tickRate = (r: number): number => Math.sqrt(Math.max(0, 1 - 1 / r));

/** Difference in pull between head and feet, in g, at r Schwarzschild radii from a hole. */
export function stretch(mass: number, r: number): number {
  const rs = 2 * G_KM * 1000 * mass; // metres
  const gm = G_KM * 1000 * mass * 299792458 ** 2; // G M in m³/s²
  return (2 * gm * BODY) / (r * rs) ** 3 / G0;
}

/** Where (in Schwarzschild radii) the pull difference reaches the tearing point. */
export function tearAt(mass: number): number {
  const rs = 2 * G_KM * 1000 * mass;
  const gm = G_KM * 1000 * mass * 299792458 ** 2;
  return Math.cbrt((2 * gm * BODY) / (TEAR * G0)) / rs;
}

/** The longest time from the horizon to the middle, seconds of your own time. */
export const insideTime = (mass: number): number => Math.PI * G_S * mass;

/** The slider: 0..1000 on log10 of r, from just outside the horizon to 1000 radii. */
export const fallR = (s: number): number => 10 ** (LOW + ((HIGH - LOW) * s) / 1000);
export const fallSlider = (r: number): number =>
  Math.round((1000 * (Math.log10(r) - LOW)) / (HIGH - LOW));

/** A rough colour for a wavelength (nm): visible light, then deep red, then black. */
export function wavelengthColour(nm: number): string {
  if (nm > 1000) return "rgb(20,8,8)";
  if (nm > 700) {
    const k = (1000 - nm) / 300;
    return `rgb(${Math.round(40 + 160 * k)},${Math.round(10 * k)},${Math.round(10 * k)})`;
  }
  const stops: [number, number, number, number][] = [
    [500, 80, 220, 120],
    [580, 250, 220, 60],
    [620, 250, 140, 40],
    [700, 200, 20, 20],
  ];
  let [w0, r0, g0, b0] = stops[0];
  for (const [w, r, g, b] of stops) {
    if (nm <= w) {
      const k = w === w0 ? 0 : (nm - w0) / (w - w0);
      return `rgb(${Math.round(r0 + (r - r0) * k)},${Math.round(g0 + (g - g0) * k)},${Math.round(b0 + (b - b0) * k)})`;
    }
    [w0, r0, g0, b0] = [w, r, g, b];
  }
  return "rgb(200,20,20)";
}

const timeText = (s: number) =>
  s < 1e-3
    ? `${fmt2.format(s * 1e6)} ${tr("mikrosekunder", "microseconds")}`
    : s < 1
      ? `${fmt2.format(s * 1000)} ${tr("millisekunder", "milliseconds")}`
      : s < 120
        ? `${fmt.format(s)} ${tr("sekunder", "seconds")}`
        : s < 7200
          ? `${fmt.format(s / 60)} ${tr("minutter", "minutes")}`
          : s < 172800
            ? `${fmt.format(s / 3600)} ${tr("timer", "hours")}`
            : `${fmt.format(s / 86400)} ${tr("døgn", "days")}`;

const kmText = (km: number) =>
  km < 1e6
    ? `${fmt.format(km)} km`
    : `${fmt2.format(km / 1.496e8)} ${tr("ganger avstanden jorda–sola", "times the Earth–Sun distance")}`;

/** What happens at r (Schwarzschild radii) from a hole of `mass` suns. */
export function fallOut(mass: number, r: number): string {
  const rate = tickRate(r);
  const nm = 500 / Math.max(rate, 1e-6);
  const pull = stretch(mass, r);
  const tear = tearAt(mass);
  const rsKm = 2 * G_KM * mass;
  const body =
    pull > TEAR
      ? tr(
          `Du er revet i stykker: forskjellen i tyngde mellom hode og føtter er ${fmt2.format(pull)} g («spaghettifisering»).`,
          `You have been torn apart: the difference in pull between head and feet is ${fmt2.format(pull)} g («spaghettification»).`,
        )
      : pull > 0.1
        ? tr(
            `Du kjenner at du strekkes: ${fmt2.format(pull)} g mer i føttene enn i hodet.`,
            `You feel yourself stretched: ${fmt2.format(pull)} g more at your feet than at your head.`,
          )
        : tr("Du kjenner ingenting ennå.", "You feel nothing yet.");
  const where =
    tear > 1
      ? tr(
          `Ved dette hullet rives en person i stykker ${kmText((tear - 1) * rsKm)} utenfor horisonten.`,
          `At this hole a person is torn apart ${kmText((tear - 1) * rsKm)} outside the horizon.`,
        )
      : tr(
          "Ved dette hullet kommer du helt inn over horisonten i ett stykke, og merker ikke når du passerer den.",
          "At this hole you get across the horizon in one piece, and do not notice when you pass it.",
        );
  return `<table class="travel">
      <tr><td>${tr("Avstand fra midten", "From the middle")}</td><td><b>${fmt2.format(r)}</b> ${tr("ganger horisonten", "times the horizon")} (${kmText(r * rsKm)})</td></tr>
      <tr><td>${tr("Klokka tikker, sett utenfra", "The clock ticks, seen from afar")}</td><td><b>${rate < 0.01 ? fmt2.format(rate * 100) : fmt.format(rate * 100)} %</b> ${tr("så fort", "as fast")}</td></tr>
      <tr><td>${tr("Grønt lys kommer ut som", "Green light comes out as")}</td><td>${nm < 1e5 ? `${fmt.format(nm)} nm` : tr("radiobølger", "radio waves")}</td></tr>
      <tr><td>${tr("Fra horisonten til midten", "From the horizon to the middle")}</td><td>${tr("høyst", "at most")} ${timeText(insideTime(mass))}</td></tr>
    </table>
    <p class="${pull > TEAR ? "warn" : "muted"}">${body} ${where}</p>`;
}

/** The clock and the person, as an SVG whose look the panel updates. */
function fallSvg(): string {
  return `<svg class="fall" viewBox="0 0 260 120" role="img" aria-label="${tr("Klokka og personen ved hullet", "The clock and the person at the hole")}">
    <circle class="fall-hole" cx="232" cy="60" r="26"/>
    <g data-fall-clock><circle class="fall-face" cx="60" cy="60" r="34"/>
      <line class="fall-hand" x1="60" y1="60" x2="60" y2="32"/></g>
    <g data-fall-body transform="translate(150 60)"><g class="fall-person">
      <circle cx="0" cy="-22" r="5"/><line x1="0" y1="-17" x2="0" y2="6"/><line x1="0" y1="-10" x2="-8" y2="-2"/><line x1="0" y1="-10" x2="8" y2="-2"/><line x1="0" y1="6" x2="-6" y2="22"/><line x1="0" y1="6" x2="6" y2="22"/></g></g>
  </svg>`;
}

const PRESETS: readonly (readonly [string, number])[] = [
  [tr("Lite hull (10 solmasser)", "Small hole (10 suns)"), 10],
  ["Sgr A*", 4.3e6],
  ["M87*", 6.5e9],
];

/** The box. */
export function fallHtml(mass: number, r: number): string {
  return `<div class="kicker spaced">${tr("Kast noe inn", "Throw something in")}</div>
    <p class="muted">${tr(
      "Senk en klokke og en person mot hullet. Sett langt unna går klokka saktere og saktere og blir rødere, og ved horisonten stopper den og blir borte. Hvor tidlig personen rives i stykker, kommer an på hvor stort hullet er.",
      "Lower a clock and a person towards the hole. Seen from far away the clock runs slower and slower and turns redder, and at the horizon it stops and fades away. How early the person is torn apart depends on how big the hole is.",
    )}</p>
    ${fallSvg()}
    <label class="roche-slider">${tr("Avstand", "Distance")}
      <input type="range" data-fall min="0" max="1000" value="${fallSlider(r)}"/></label>
    <div class="row life-presets">${PRESETS.map(([name, m]) => `<button type="button" class="btn ghost" data-act="fall-mass" data-m="${m}" aria-pressed="${m === mass}">${name}</button>`).join("")}</div>
    <div data-fall-out>${fallOut(mass, r)}</div>
    <p class="note">${tr(
      "Klokka holdes i ro der den er (Schwarzschild, uten spinn). Selv merker den ingenting: det er bare sett utenfra at tida går saktere. Tidevannet er forskjellen i tyngde over 2 meter, og over 10 g rives en kropp i stykker.",
      "The clock is held still where it is (Schwarzschild, no spin). It notices nothing itself: only seen from outside does time run slower. The tide is the difference in pull over 2 metres, and above 10 g a body is torn apart.",
    )}</p>`;
}

/** How the clock and person look at r: hand period (s), colour, how stretched. */
export function fallLook(
  mass: number,
  r: number,
): { period: number; colour: string; scaleY: number; scaleX: number } {
  const rate = tickRate(r);
  const pull = stretch(mass, r);
  const s = Math.min(2.6, 1 + 0.25 * Math.log10(1 + pull));
  return {
    period: 2 / Math.max(rate, 1e-4),
    colour: wavelengthColour(500 / Math.max(rate, 1e-6)),
    scaleY: s,
    scaleX: 1 / Math.sqrt(s),
  };
}

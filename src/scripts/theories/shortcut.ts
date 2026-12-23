/* ORBIT, theme: theories. «Ormehull som snarvei»: buttons on the wormhole card pick a place,
   and the card sets the trip at the speed of light (and with the fastest probe we have) beside
   the trip through an imagined wormhole, with an honest list of what it would take. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** Parker Solar Probe at its fastest, as a share of light speed (192 km/s). */
const FASTEST = 192 / 299_792;

/** Places, with their distance in light years. */
const PLACES: readonly [string, string, number][] = [
  ["Proxima Centauri", "Proxima Centauri", 4.24],
  ["TRAPPIST-1", "TRAPPIST-1", 40.7],
  ["Melkeveiens sentrum", "The centre of the Milky Way", 26_000],
  ["Andromedagalaksen", "The Andromeda Galaxy", 2.5e6],
  ["Comahopen", "The Coma Cluster", 3.2e8],
];

let chosen = 0;

const years = (y: number) =>
  y >= 1e9
    ? tr(`${fmt1.format(y / 1e9)} milliarder år`, `${fmt1.format(y / 1e9)} billion years`)
    : y >= 1e6
      ? tr(`${fmt1.format(y / 1e6)} millioner år`, `${fmt1.format(y / 1e6)} million years`)
      : y < 100
        ? tr(`${fmt1.format(y)} år`, `${fmt1.format(y)} years`)
        : tr(`${fmt.format(y)} år`, `${fmt.format(y)} years`);

/** The trip to place k: by light, by the fastest probe, and the cost of a shortcut. */
export function shortcutOut(k: number): string {
  const [no, en, ly] = PLACES[k] ?? PLACES[0];
  return `<table class="travel">
    <tr><td>${tr("Med lysets fart", "At the speed of light")}</td><td>${years(ly)}</td></tr>
    <tr><td>${tr("Med Parker Solar Probe", "With Parker Solar Probe")}</td><td>${years(ly / FASTEST)}</td></tr>
    <tr><td>${tr("Gjennom et ormehull", "Through a wormhole")}</td><td>${tr("kanskje sekunder", "perhaps seconds")}</td></tr></table>
    <p class="note">${tr(
      `Til ${no}. Det ormehullet ville trenge: et sted å finne det eller lage det, negativ energi for å holde det åpent, og at det ikke klemmes igjen eller blir en tidsmaskin. Ingen av delene vet vi hvordan vi får til.`,
      `To ${en}. What the wormhole would need: somewhere to find it or make it, negative energy to hold it open, and that it neither pinches shut nor becomes a time machine. We know how to do none of it.`,
    )}</p>`;
}

export function shortcutControls(): string {
  return `<div class="th-drake">
    <div class="row life-presets">${PLACES.map(([no, en], k) => `<button type="button" class="btn ghost" data-shortcut="${k}" aria-pressed="${k === chosen}">${tr(no, en)}</button>`).join("")}</div>
    <div data-shortcut-out>${shortcutOut(chosen)}</div></div>`;
}

export function shortcutAct(el: HTMLElement, article: HTMLElement): void {
  if (el.dataset.shortcut === undefined) return;
  chosen = Number(el.dataset.shortcut);
  article.querySelectorAll<HTMLElement>("[data-shortcut]").forEach((b) => {
    b.setAttribute("aria-pressed", String(Number(b.dataset.shortcut) === chosen));
  });
  const out = article.querySelector("[data-shortcut-out]");
  if (out) out.innerHTML = shortcutOut(chosen);
}

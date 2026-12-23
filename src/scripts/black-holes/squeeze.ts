/* ORBIT, black holes: «Gjør det om til et svart hull». Squeeze anything until it becomes a black
   hole: its Schwarzschild radius 2GM/c², the temperature of its Hawking radiation
   ħc³/(8πGMk), and how long it takes to evaporate, 5120πG²M³/(ħc⁴) (photons only, so small
   holes, which also give off other particles, go a bit faster). Big holes are colder than the
   background radiation and grow instead; a hole of about 10¹¹ kg made in the Big Bang would be
   evaporating just now. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const G = 6.6743e-11;
const C = 299792458;
const HBAR = 1.054571817e-34;
const K = 1.380649e-23;
const YEAR = 3.15576e7;
const AGE = 13.8e9;
const CMB = 2.7255;
const LOW = 0; // 1 kg
const HIGH = 40; // 10⁴⁰ kg

export const radiusOf = (kg: number): number => (2 * G * kg) / C ** 2;
export const hawkingTemperature = (kg: number): number =>
  (HBAR * C ** 3) / (8 * Math.PI * G * kg * K);
/** Years to evaporate. */
export const evaporation = (kg: number): number =>
  (5120 * Math.PI * G ** 2 * kg ** 3) / (HBAR * C ** 4) / YEAR;

export const squeezeMass = (s: number): number => 10 ** (LOW + ((HIGH - LOW) * s) / 1000);
export const squeezeSlider = (kg: number): number =>
  Math.round((1000 * (Math.log10(kg) - LOW)) / (HIGH - LOW));

const PRESETS: readonly (readonly [string, number])[] = [
  [tr("Deg (70 kg)", "You (70 kg)"), 70],
  ["Mount Everest", 1.6e15],
  [tr("Månen", "The Moon"), 7.35e22],
  [tr("Jorda", "The Earth"), 5.97e24],
  [tr("Sola", "The Sun"), 1.989e30],
];

/** A power of ten as text. */
const power = (x: number) => {
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  return m >= 9.95 ? `10<sup>${e + 1}</sup>` : `${fmt2.format(m)}·10<sup>${e}</sup>`;
};
const plain = (x: number) => (x >= 1e4 || x < 1e-3 ? power(x) : fmt2.format(x));

/** Something of the same size, from protons to planets. */
function sizeLike(m: number): string {
  const things: [number, string, string][] = [
    [1e-15, "et proton", "a proton"],
    [1e-10, "et atom", "an atom"],
    [1e-6, "en bakterie", "a bacterium"],
    [1e-4, "et hårstrå tykt", "a hair's width"],
    [1e-2, "en klinkekule", "a marble"],
    [1, "en fotball", "a football"],
    [1e3, "en landsby", "a village"],
    [1e4, "en by", "a town"],
    [1e5, "et lite land", "a small country"],
    [1e7, "jorda", "the Earth"],
    [1e10, "solsystemets indre del", "the inner Solar System"],
  ];
  let best = things[0];
  for (const t of things)
    if (Math.abs(Math.log10(m / t[0])) < Math.abs(Math.log10(m / best[0]))) best = t;
  const ratio = m / best[0];
  return ratio > 0.3 && ratio < 3
    ? tr(`omtrent som ${best[1]}`, `about the size of ${best[2]}`)
    : ratio < 1
      ? tr(`mye mindre enn ${best[1]}`, `much smaller than ${best[2]}`)
      : tr(`større enn ${best[1]}`, `larger than ${best[2]}`);
}

const lengthText = (m: number) =>
  m >= 1000
    ? `${plain(m / 1000)} km`
    : m >= 0.01
      ? `${plain(m * 100)} cm`
      : m >= 1e-6
        ? `${plain(m * 1000)} mm`
        : `${power(m)} m`;

const yearsText = (y: number) =>
  y < 1 / YEAR
    ? `${power(y * YEAR)} ${tr("sekunder", "seconds")}`
    : y < 1
      ? `${fmt2.format(y * 365.25)} ${tr("døgn", "days")}`
      : `${plain(y)} ${tr("år", "years")}`;

/** What becomes of it. */
export function squeezeOut(kg: number): string {
  const r = radiusOf(kg);
  const t = hawkingTemperature(kg);
  const life = evaporation(kg);
  const fate =
    t < CMB
      ? tr(
          "Den er kaldere enn bakgrunnsstrålingen, så den tar inn mer enn den stråler ut og vokser i stedet for å fordampe, i hvert fall til universet har kjølnet mer.",
          "It is colder than the background radiation, so it takes in more than it gives off and grows instead of evaporating, at least until the universe has cooled further.",
        )
      : life < 1
        ? tr(
            "Den fordamper nesten med en gang, i et glimt av stråling sterkere enn en atombombe.",
            "It evaporates almost at once, in a flash of radiation stronger than a nuclear bomb.",
          )
        : life < AGE
          ? tr(
              "Den ville vært borte for lenge siden hvis den ble laget i Big Bang.",
              "It would be long gone if it had been made in the Big Bang.",
            )
          : tr(
              "Den lever lenger enn universet er gammelt, men stråler ut litt hele tida.",
              "It outlives the age of the universe, but gives off a little all the time.",
            );
  return `<table class="travel">
      <tr><td>${tr("Massen", "The mass")}</td><td><b>${plain(kg)}</b> kg</td></tr>
      <tr><td>${tr("Hullet blir", "The hole becomes")}</td><td><b>${lengthText(2 * r)}</b> ${tr("på tvers", "across")}, ${sizeLike(2 * r)}</td></tr>
      <tr><td>${tr("Hawking-temperatur", "Hawking temperature")}</td><td>${plain(t)} K</td></tr>
      <tr><td>${tr("Fordamper på", "Evaporates in")}</td><td>${yearsText(life)}</td></tr>
    </table>
    <p class="${life < 1 ? "warn" : "muted"}">${fate}</p>`;
}

/** The box. */
export function squeezeHtml(kg: number): string {
  return `<div class="kicker spaced">${tr("Gjør det om til et svart hull", "Turn it into a black hole")}</div>
    <p class="muted">${tr(
      "Alt kan bli et svart hull hvis det klemmes sammen nok. Velg hva, og se hvor lite det må bli, hvor varmt det stråler (Hawking-stråling), og hvor lenge det varer før det har strålt seg bort.",
      "Anything can become a black hole if it is squeezed enough. Choose what, and see how small it must get, how warm it glows (Hawking radiation), and how long it lasts before it has radiated itself away.",
    )}</p>
    <label class="roche-slider">${tr("Massen", "The mass")}
      <input type="range" data-squeeze min="0" max="1000" value="${squeezeSlider(kg)}"/></label>
    <div class="row life-presets">${PRESETS.map(([name, m]) => `<button type="button" class="btn ghost" data-act="squeeze" data-kg="${m}">${name}</button>`).join("")}</div>
    <div data-squeeze-out>${squeezeOut(kg)}</div>
    <p class="note">${tr(
      "Stephen Hawking viste i 1974 at svarte hull stråler svakt, kaldere jo større de er. Ingen har målt det ennå: for hull av stjerner er strålingen langt svakere enn bakgrunnsstrålingen. Et hull på rundt 10¹¹ kg fra Big Bang ville fordampet akkurat nå, men slike er aldri sett. Tidene her regner bare med lys, så de minste går litt fortere.",
      "Stephen Hawking showed in 1974 that black holes glow faintly, colder the bigger they are. Nobody has measured it yet: for holes made from stars the glow is far weaker than the background radiation. A hole of about 10¹¹ kg from the Big Bang would be evaporating just now, but none has been seen. The times here count light only, so the smallest go a little faster.",
    )}</p>`;
}

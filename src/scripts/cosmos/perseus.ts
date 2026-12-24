/* ORBIT level 5: «Perseus synger». In 2003 Chandra found ripples in the hot gas of the Perseus
   Cluster, pushed out by the black hole in the middle of NGC 1275 (Fabian et al. 2003). They are
   sound waves, pressure waves in a gas, about 36,000 light years apart. The note is a B flat 57
   octaves below the one just above middle C (466.16 Hz): one swing takes about ten million
   years. The slider raises it an octave at a time until it can be heard; the sound is made in
   the browser, two soft overtones over a sine. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
const OCTAVES = 57;
const B_FLAT_4 = 466.16;
/** The lowest a human ear hears, Hz. */
export const HEARING = 20;
const YEAR = 3.15576e7;

/** The pitch after raising Perseus's note this many octaves, Hz. */
export const hzAt = (octaves: number): number => B_FLAT_4 / 2 ** (OCTAVES - octaves);

/** How many octaves up a pitch lies. */
const octavesTo = (hz: number) => OCTAVES - Math.log2(B_FLAT_4 / hz);

/** How long one swing takes, in words. */
export function periodText(hz: number): string {
  const s = 1 / hz;
  const years = s / YEAR;
  if (years >= 1e6)
    return tr(
      `${fmt1.format(years / 1e6)} millioner år`,
      `${fmt1.format(years / 1e6)} million years`,
    );
  if (years >= 1000)
    return tr(`${fmt.format(years / 1000)} tusen år`, `${fmt.format(years / 1000)} thousand years`);
  if (years >= 2) return tr(`${fmt.format(years)} år`, `${fmt.format(years)} years`);
  if (s >= 2 * 86400) return tr(`${fmt.format(s / 86400)} døgn`, `${fmt.format(s / 86400)} days`);
  if (s >= 2 * 3600) return tr(`${fmt.format(s / 3600)} timer`, `${fmt.format(s / 3600)} hours`);
  if (s >= 120) return tr(`${fmt.format(s / 60)} minutter`, `${fmt.format(s / 60)} minutes`);
  if (s >= 2) return tr(`${fmt1.format(s)} sekunder`, `${fmt1.format(s)} seconds`);
  if (s >= 1) {
    const n = fmt1.format(s);
    return tr(`${n} sekund`, n === "1" ? "1 second" : `${n} seconds`);
  }
  return tr(`${fmt1.format(s * 1000)} millisekunder`, `${fmt1.format(s * 1000)} milliseconds`);
}

/** A frequency with a power of ten when it is small. */
function hzText(hz: number): string {
  if (hz >= 0.01) return `${fmt2.format(hz)} Hz`;
  const e = Math.floor(Math.log10(hz));
  return `${fmt2.format(hz / 10 ** e)}·10<sup>${e}</sup> Hz`;
}

/** Marks on the ruler: what a swing of that length is. */
const MARKS: readonly (readonly [number, string, string])[] = [
  [1 / (1e6 * YEAR), "1 mill. år", "1 million years"],
  [1 / YEAR, "ett år", "one year"],
  [1 / 86400, "ett døgn", "one day"],
  [1, "1 Hz", "1 Hz"],
  [HEARING, "øret", "the ear"],
];

function ruler(octaves: number): string {
  const x = (k: number) => 10 + (k / OCTAVES) * 280;
  const marks = MARKS.map(([hz, no, en], k) => {
    const at = x(octavesTo(hz)).toFixed(1);
    const y = k % 2 ? 44 : 14;
    return `<line class="ps-mark" x1="${at}" x2="${at}" y1="20" y2="38"/><text class="ps-label" x="${at}" y="${y}" text-anchor="middle">${tr(no, en)}</text>`;
  }).join("");
  const ear = x(octavesTo(HEARING)).toFixed(1);
  return `<svg class="ps-ruler" viewBox="0 0 300 64" role="img" aria-label="${tr("Oktavene fra Perseus til øret", "The octaves from Perseus to the ear")}">
    <rect class="ps-quiet" x="10" y="25" width="${(Number(ear) - 10).toFixed(1)}" height="8"/>
    <rect class="ps-loud" x="${ear}" y="25" width="${(290 - Number(ear)).toFixed(1)}" height="8"/>
    ${marks}
    <circle class="ps-now" data-perseus-dot cx="${x(octaves).toFixed(1)}" cy="29" r="6"/>
    <text class="ps-label" x="10" y="60">0</text><text class="ps-label" x="290" y="60" text-anchor="end">${OCTAVES} ${tr("oktaver", "octaves")}</text>
  </svg>`;
}

/** Where the dot on the ruler goes. */
export const rulerX = (octaves: number): number => 10 + (octaves / OCTAVES) * 280;

/** The live part: how high, how long a swing, and whether it can be heard. */
export function perseusOut(octaves: number): string {
  const hz = hzAt(octaves);
  const heard = hz >= HEARING;
  return `<table class="travel">
      <tr><td>${tr("Løftet", "Raised")}</td><td><b>${octaves}</b> ${tr("oktaver", "octaves")}</td></tr>
      <tr><td>${tr("Frekvens", "Frequency")}</td><td>${hzText(hz)}</td></tr>
      <tr><td>${tr("Én svingning tar", "One swing takes")}</td><td>${periodText(hz)}</td></tr>
    </table>
    <p class="${heard ? "muted" : "warn"}">${
      heard
        ? octaves === OCTAVES
          ? tr(
              "Nå er det tonen b, den over midterste C. Like dyp som Perseus, bare 57 oktaver høyere.",
              "Now it is the B flat above middle C. The same note as Perseus, only 57 octaves higher.",
            )
          : tr("Nå kan øret høre den.", "Now the ear can hear it.")
        : tr(
            `For dyp til å høres. Øret hører ned til ${HEARING} Hz, ${fmt.format(Math.ceil(octavesTo(HEARING)) - octaves)} oktaver høyere.`,
            `Too deep to hear. The ear hears down to ${HEARING} Hz, ${fmt.format(Math.ceil(octavesTo(HEARING)) - octaves)} octaves higher.`,
          )
    }</p>`;
}

/** The box, with a button that locks the Perseus Cluster when it is in the catalogue. */
export function perseusHtml(octaves: number, playing: boolean, lock: string): string {
  return `<div class="kicker spaced">${tr("Perseus synger", "Perseus sings")}</div>
    <p class="muted">${tr(
      "I 2003 fant Chandra-teleskopet krusninger i den varme gassen i Perseushopen, presset ut av det sorte hullet i midten. Det er lydbølger: trykkbølger i gass, som lyd i lufta, med 36 000 lysår mellom toppene. Tonen er en b, 57 oktaver under den b-en som ligger like over midterste C. Løft tonen oktav for oktav til du hører den.",
      "In 2003 the Chandra telescope found ripples in the hot gas of the Perseus Cluster, pushed out by the black hole in the middle. They are sound waves: pressure waves in gas, like sound in air, with 36,000 light years between the crests. The note is a B flat, 57 octaves below the B flat just above middle C. Raise it an octave at a time until you hear it.",
    )}</p>
    <svg class="ps-waves${playing ? " playing" : ""}" viewBox="0 0 200 120" role="img" aria-label="${tr("Lydbølger fra det sorte hullet", "Sound waves from the black hole")}">
      <circle class="ps-gas" cx="100" cy="60" r="58"/>
      ${[0, 1, 2, 3].map((k) => `<circle class="ps-ring" cx="100" cy="60" r="50" style="animation-delay:${-k}s"/>`).join("")}
      <circle class="ps-hole" cx="100" cy="60" r="4"/>
    </svg>
    ${ruler(octaves)}
    <label class="roche-slider">${tr("Løft tonen", "Raise the note")}
      <input type="range" data-perseus min="0" max="${OCTAVES}" step="1" value="${octaves}"/></label>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="perseus-play" aria-pressed="${playing}">${playing ? tr("Stopp", "Stop") : tr("▶ Spill tonen", "▶ Play the note")}</button>
      ${lock}
    </div>
    <div data-perseus-out>${perseusOut(octaves)}</div>
    <p class="note">${tr(
      "Fabian mfl. 2003. Bølgene bærer varme ut i gassen, så den ikke kjøles ned og lager stjerner. Små høyttalere gir lite under 80 Hz; bruk hodetelefoner for de dypeste oktavene. NASA har laget en egen versjon av lyden (2022), der krusningene er tatt rett fra bildet.",
      "Fabian et al. 2003. The waves carry heat out into the gas, so it does not cool and form stars. Small speakers give little below 80 Hz; use headphones for the deepest octaves. NASA made its own version of the sound (2022), with the ripples taken straight from the picture.",
    )}</p>`;
}

/** The note itself: a sine with two soft overtones, faded in and out. */
export class Hum {
  private ctx: AudioContext;
  private out: GainNode;
  private oscillators: OscillatorNode[] = [];

  constructor(hz: number) {
    this.ctx = new AudioContext();
    void this.ctx.resume();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(this.ctx.destination);
    for (const [n, level] of [
      [1, 0.5],
      [2, 0.18],
      [3, 0.08],
    ]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(this.out);
      osc.start();
      this.oscillators.push(osc);
      osc.frequency.value = Math.max(HEARING, hz) * n;
    }
    this.set(hz);
  }

  /** A new pitch; below hearing it falls silent rather than thump. */
  set(hz: number): void {
    const now = this.ctx.currentTime;
    this.oscillators.forEach((osc, k) =>
      osc.frequency.setTargetAtTime(Math.max(HEARING, hz) * (k + 1), now, 0.05),
    );
    this.out.gain.setTargetAtTime(hz >= HEARING ? 0.35 : 0, now, 0.15);
  }

  stop(): void {
    const now = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, now, 0.1);
    window.setTimeout(() => void this.ctx.close(), 600);
  }
}

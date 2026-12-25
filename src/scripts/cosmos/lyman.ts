/* ORBIT level 6: «Skogen foran kvasarene». The light of a far quasar passes through every cloud of
   hydrogen on its way here. Each cloud takes a bite at 121.6 nm (Lyman alpha) in its own frame,
   which we see at 121.6 (1 + z_cloud): a forest of dips on the blue side of the quasar's own
   Lyman alpha line. The further out, the denser the forest, and beyond z ≈ 6 it merges into a
   black trough (Gunn & Peterson 1965): there the hydrogen between the galaxies was not yet
   ionised. The spectrum is drawn, not measured: the mean absorption follows the measured
   effective optical depth τ = 0.0018 (1 + z)^3.92 (Faucher-Giguère et al. 2008), and the dips
   are random around it. Below 91.2 nm in the quasar's frame (the Lyman limit) little gets
   through. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const LYA = 121.567;
const LYMAN_LIMIT = 91.18;

/** The mean optical depth of the forest at a redshift; above z = 6 the trough is black. */
const tauOf = (z: number): number => (z > 6 ? 30 : 0.0018 * (1 + z) ** 3.92);

/** The share of the light that gets through the forest at a cloud redshift. */
export const throughAt = (z: number): number => Math.exp(-tauOf(z));

/** A random number in [0, 1) from a seed, the same each time (mulberry32). */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 300;
const H = 140;
const LEFT = 8;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 24;
const NM_LOW = 300;
const NM_HIGH = 1100;
const Y_TOP = 2.4;
const xOf = (nm: number) => LEFT + ((W - LEFT - RIGHT) * (nm - NM_LOW)) / (NM_HIGH - NM_LOW);
const yOf = (f: number) => TOP + (H - TOP - BOTTOM) * (1 - Math.min(Y_TOP, f) / Y_TOP);

/** The flux at each observed wavelength: continuum, the quasar's own line, and the forest. */
export function spectrumOf(zq: number, n = 700): { nm: number; flux: number }[] {
  const rnd = random(4242);
  const out: { nm: number; flux: number }[] = [];
  for (let k = 0; k <= n; k++) {
    const nm = NM_LOW + ((NM_HIGH - NM_LOW) * k) / n;
    const rest = nm / (1 + zq);
    // A gently falling continuum and a broad emission line at Lyman alpha.
    let flux = (rest / LYA) ** -0.5 + 1.4 * Math.exp(-(((rest - LYA) / 2.2) ** 2));
    if (rest < LYA) {
      const zc = nm / LYA - 1;
      // Random dips around the mean: exp(−τ g) with g spread around 1.
      const g = -Math.log(1 - rnd()) * (0.4 + 0.6 * rnd()) * 1.4;
      flux = zc > 6 ? 0 : flux * Math.exp(-tauOf(zc) * g);
    }
    if (rest < LYMAN_LIMIT) flux *= 0.02;
    out.push({ nm, flux });
  }
  return out;
}

function lymanSvg(zq: number): string {
  const points = spectrumOf(zq)
    .map((p) => `${xOf(p.nm).toFixed(1)},${yOf(p.flux).toFixed(1)}`)
    .join(" ");
  const line = LYA * (1 + zq);
  const ticks = [400, 600, 800, 1000]
    .map((t) => `<text class="ly-tick" x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 12}">${t}</text>`)
    .join("");
  const forestFrom = Math.max(NM_LOW, LYMAN_LIMIT * (1 + zq));
  const forestTo = Math.min(NM_HIGH, line);
  const forest =
    forestTo > forestFrom
      ? `<rect class="ly-forest" x="${xOf(forestFrom).toFixed(1)}" y="${TOP}" width="${(xOf(forestTo) - xOf(forestFrom)).toFixed(1)}" height="${H - TOP - BOTTOM}"/><text class="ly-tick" x="${((xOf(forestFrom) + xOf(forestTo)) / 2).toFixed(1)}" y="${H - BOTTOM - 6}">${tr("skogen", "the forest")}</text>`
      : "";
  return `<svg class="bh-lyman" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Spekteret til en kvasar med Lyman-alfa-skogen", "The spectrum of a quasar with the Lyman alpha forest")}">
    <rect class="ly-visible" x="${xOf(380).toFixed(1)}" y="${H - BOTTOM}" width="${(xOf(750) - xOf(380)).toFixed(1)}" height="3"/>
    ${forest}
    <line class="ly-axis" x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}"/>
    <polyline class="ly-flux" points="${points}"/>
    ${line < NM_HIGH ? `<text class="ly-tick" x="${xOf(line).toFixed(1)}" y="${TOP + 8}">Lyα</text>` : ""}
    ${ticks}
    <text class="ly-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${H - 2}">${tr("bølgelengde vi ser, nm", "wavelength we see, nm")}</text>
  </svg>`;
}

/** The spectrum and the words for a quasar at redshift zq. */
export function lymanOut(zq: number): string {
  const line = LYA * (1 + zq);
  // The mean light let through just in front of the quasar.
  const near = throughAt(zq * 0.97);
  const verdict =
    zq > 6
      ? tr(
          "Alt lys blåere enn kvasarens egen linje er borte: et svart trau. Hydrogenet mellom galaksene var ennå ikke ionisert, og ett nøytralt atom av hundre tusen er nok til å sluke lyset.",
          "All light bluer than the quasar's own line is gone: a black trough. The hydrogen between the galaxies was not yet ionised, and one neutral atom in a hundred thousand is enough to swallow the light.",
        )
      : zq > 4.5
        ? tr(
            "Skogen er så tett at det meste av lyset er slukt. Det nærmer seg tiden da de første stjernene og galaksene var ferdige med å ionisere gassen.",
            "The forest is so dense that most of the light is swallowed. It is close to the time when the first stars and galaxies had finished ionising the gas.",
          )
        : tr(
            "Hver dupp er en sky av hydrogen mellom oss og kvasaren, sett ved sin egen rødforskyvning.",
            "Each dip is a cloud of hydrogen between us and the quasar, seen at its own redshift.",
          );
  return `${lymanSvg(zq)}
    <table class="travel">
      <tr><td>${tr("Kvasaren", "The quasar")}</td><td><b>z = ${fmt2.format(zq)}</b></td></tr>
      <tr><td>${tr("Lyman-alfa sees ved", "Lyman alpha is seen at")}</td><td><b>${fmt.format(line)} nm</b> ${line < 750 ? tr("(synlig)", "(visible)") : tr("(infrarødt)", "(infrared)")}</td></tr>
      <tr><td>${tr("Slipper gjennom rett foran", "Gets through just in front")}</td><td><b>${near < 0.001 ? tr("nesten ingenting", "almost nothing") : `${fmt1.format(near * 100)} %`}</b></td></tr>
    </table>
    <p class="${zq > 6 ? "warn" : "muted"}">${verdict}</p>`;
}

/** The slider: 0..1000 for z from 2 to 7.7. */
export const lymanZOf = (s: number): number => 2 + (5.7 * s) / 1000;
export const sliderOfLymanZ = (z: number): number => Math.round(((z - 2) * 1000) / 5.7);

const PRESETS: readonly (readonly [number, string])[] = [
  [2.5, "z = 2,5"],
  [4, "z = 4"],
  [5.5, "z = 5,5"],
  [7.54, "ULAS J1342+0928"],
];

/** The box in the overview. */
export function lymanHtml(zq: number): string {
  return `<div class="kicker spaced">${tr("Skogen foran kvasarene", "The forest in front of the quasars")}</div>
    <p class="muted">${tr(
      "Lyset fra en fjern kvasar går gjennom alle skyene av hydrogen på veien hit. Hver sky tar en bit ved 121,6 nm i sin egen ramme, og vi ser biten strukket med sin rødforskyvning. Det gir en skog av dupper på den blå siden av kvasarens egen linje. Flytt kvasaren utover.",
      "The light of a far quasar passes through every cloud of hydrogen on its way here. Each cloud takes a bite at 121.6 nm in its own frame, and we see the bite stretched by its redshift. That makes a forest of dips on the blue side of the quasar's own line. Move the quasar outwards.",
    )}</p>
    <label class="roche-slider">${tr("Rødforskyvning", "Redshift")}
      <input type="range" data-lyman min="0" max="1000" value="${sliderOfLymanZ(zq)}"/></label>
    <div class="row life-presets">${PRESETS.map(([z, name]) => `<button type="button" class="btn ghost" data-act="lyman" data-z="${z}">${name.replace(",", tr(",", "."))}</button>`).join("")}</div>
    <div data-lyman-out>${lymanOut(zq)}</div>
    <p class="note">${tr(
      "Spekteret er tegnet, ikke målt: hvor mye lys som slipper gjennom i snitt, følger målingene (Faucher-Giguère mfl. 2008), og duppene er tilfeldige rundt snittet. Det svarte trauet ble spådd av Gunn og Peterson i 1965 og sett første gang i 2001, i kvasarer fra Sloan-kartleggingen ved z ≈ 6.",
      "The spectrum is drawn, not measured: how much light gets through on average follows the measurements (Faucher-Giguère et al. 2008), and the dips are random around the average. The black trough was predicted by Gunn and Peterson in 1965 and first seen in 2001, in quasars from the Sloan survey at z ≈ 6.",
    )}</p>`;
}

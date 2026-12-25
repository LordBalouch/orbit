/* ORBIT, black holes: «De største og de minste». Nine holes from the heaviest known to the
   lightest, on a log scale of mass, each with how big its horizon is (2 × 2.95 km per solar mass
   across, without spin) against the Earth, the Sun and the orbits of the planets. */

import { LOCALE, tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

interface Extreme {
  name: string;
  mass: number;
  no: string;
  en: string;
}

const EXTREMES: readonly Extreme[] = [
  {
    name: "TON 618",
    mass: 4e10,
    no: "En kvasar 10 milliarder lysår unna. Massen er anslått fra farten til gassen rundt, så den er usikker.",
    en: "A quasar 10 billion light years away. The mass is estimated from the speed of the gas round it, so it is uncertain.",
  },
  {
    name: "Holm 15A",
    mass: 4e10,
    no: "I midten av den største galaksen i hopen Abell 85. Det tyngste hullet som er veid ut fra stjernene rundt (Mehrgan mfl. 2019).",
    en: "In the middle of the biggest galaxy in the cluster Abell 85. The heaviest hole weighed from the stars round it (Mehrgan et al. 2019).",
  },
  {
    name: "NGC 4889",
    mass: 2.1e10,
    no: "Den lyseste galaksen i Comahopen (McConnell mfl. 2011).",
    en: "The brightest galaxy in the Coma Cluster (McConnell et al. 2011).",
  },
  {
    name: "M87*",
    mass: 6.5e9,
    no: "Det første svarte hullet som ble avbildet, av Event Horizon Telescope i 2019.",
    en: "The first black hole to be pictured, by the Event Horizon Telescope in 2019.",
  },
  {
    name: "Sagittarius A*",
    mass: 4.3e6,
    no: "Vårt eget, i midten av Melkeveien.",
    en: "Our own, in the middle of the Milky Way.",
  },
  {
    name: "GW231123",
    mass: 222,
    no: "Det tyngste hullet fra en kollisjon LIGO har hørt: to hull på 137 og 101 solmasser ble til ett.",
    en: "The heaviest hole from a merger LIGO has heard: two holes of 137 and 101 solar masses became one.",
  },
  {
    name: "Gaia BH3",
    mass: 33,
    no: "Det tyngste stjernehullet i Melkeveien, 1 900 lysår unna, funnet av Gaia i 2024.",
    en: "The heaviest stellar hole in the Milky Way, 1,900 light years away, found by Gaia in 2024.",
  },
  {
    name: "Cygnus X-1",
    mass: 21,
    no: "Det første svarte hullet de fleste trodde på (1972).",
    en: "The first black hole most people believed in (1972).",
  },
  {
    name: "GW230529",
    mass: 3.6,
    no: "Trolig det letteste svarte hullet som er funnet, midt i det nedre massegapet. Det slukte en nøytronstjerne.",
    en: "Probably the lightest black hole found, right in the lower mass gap. It swallowed a neutron star.",
  },
];

/** Across the horizon, km, without spin. */
export const acrossKm = (mass: number): number => 2 * 2.953 * mass;

/** What a horizon this wide is like. */
export function likeText(km: number): string {
  const AU = 1.496e8;
  if (km < 1e4) return tr(`${fmt0.format(km)} km på tvers`, `${fmt0.format(km)} km across`);
  if (km < 1.39e6)
    return tr(
      `${fmtS.format(km)} km på tvers, ${fmtS.format(km / 12_742)} ganger jorda`,
      `${fmtS.format(km)} km across, ${fmtS.format(km / 12_742)} times the Earth`,
    );
  if (km < 2 * AU)
    return tr(
      `${fmtS.format(km / 1.3927e6)} ganger sola på tvers, innenfor Merkurs bane`,
      `${fmtS.format(km / 1.3927e6)} times the Sun across, inside Mercury's orbit`,
    );
  return tr(
    `${fmt0.format(km / AU)} AU på tvers, ${fmtS.format(km / (60.1 * AU))} ganger Neptuns bane`,
    `${fmt0.format(km / AU)} AU across, ${fmtS.format(km / (60.1 * AU))} times Neptune's orbit`,
  );
}

const W = 320;
const LABEL = 92;
const ROW = 17;
const LOW = 1;
const HIGH = 1e11;
const xOf = (m: number) => LABEL + ((W - LABEL - 8) * Math.log10(m / LOW)) / Math.log10(HIGH / LOW);

function extremesSvg(k: number): string {
  const bars = EXTREMES.map(
    (e, n) =>
      `<g data-act="extreme" data-k="${n}" class="${n === k ? "ex-row on" : "ex-row"}"><text x="${LABEL - 6}" y="${n * ROW + 12}" class="ex-name">${escapeHtml(e.name)}</text><rect x="${LABEL}" y="${n * ROW + 3}" width="${(xOf(e.mass) - LABEL).toFixed(1)}" height="${ROW - 6}" class="ex-bar"/></g>`,
  ).join("");
  const ticks = [1, 1e3, 1e6, 1e9]
    .map(
      (t) =>
        `<text x="${xOf(t).toFixed(1)}" y="${EXTREMES.length * ROW + 12}" class="ex-tick">${t === 1 ? "1" : `10<tspan dy="-4" font-size="7">${Math.log10(t)}</tspan>`}</text>`,
    )
    .join("");
  return `<svg class="bh-extremes" viewBox="0 0 ${W} ${EXTREMES.length * ROW + 18}" role="img" aria-label="${tr("Massene til svarte hull", "The masses of black holes")}">
    ${bars}${ticks}<text x="${LABEL - 6}" y="${EXTREMES.length * ROW + 12}" class="ex-tick end">${tr("solmasser", "solar masses")}</text></svg>`;
}

/** The live part: the bars and the hole chosen. */
export function extremesOut(k: number): string {
  const e = EXTREMES[k];
  const mass =
    e.mass >= 1e6
      ? tr(
          `${fmtS.format(e.mass / (e.mass >= 1e9 ? 1e9 : 1e6))} ${e.mass >= 1e9 ? "milliarder" : "millioner"} solmasser`,
          `${fmtS.format(e.mass / (e.mass >= 1e9 ? 1e9 : 1e6))} ${e.mass >= 1e9 ? "billion" : "million"} solar masses`,
        )
      : tr(`${fmtS.format(e.mass)} solmasser`, `${fmtS.format(e.mass)} solar masses`);
  return `${extremesSvg(k)}
    <p><b>${escapeHtml(e.name)}</b> · ${mass} · ${likeText(acrossKm(e.mass))}</p>
    <p class="muted">${tr(e.no, e.en)}</p>`;
}

/** The box. */
export function extremesHtml(k: number): string {
  return `<div class="kicker spaced">${tr("De største og de minste", "The biggest and the smallest")}</div>
    <p class="muted">${tr(
      "Svarte hull spenner over ti tierpotenser i masse, fra noen få solmasser til titalls milliarder. Trykk på et hull.",
      "Black holes span ten powers of ten in mass, from a few solar masses to tens of billions. Tap a hole.",
    )}</p>
    <div data-extremes-out>${extremesOut(k)}</div>
    <p class="note">${tr(
      "Horisonten er regnet uten spinn: 5,9 km på tvers per solmasse. De tyngste massene er usikre med en faktor to eller mer.",
      "The horizon is worked out without spin: 5.9 km across per solar mass. The heaviest masses are uncertain by a factor of two or more.",
    )}</p>`;
}

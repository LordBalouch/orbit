/* ORBIT level 4: «Den store magellanske skyen drar i oss». The Large Magellanic Cloud is on its
   first fall towards us, about 50 kpc away at 321 km/s, and weighs perhaps 1.4·10¹¹ suns (Erkal
   et al. 2019, from how it bends the Orphan stream), a tenth or more of the Milky Way. Its pull
   moves the inner Milky Way, disc and all, while the far halo, with longer orbits, lags behind.
   Half an impulse, as the cloud is only just past its closest, gives the speed the inner part
   gets: Δv ≈ G·M / (b·v). For 1.4·10¹¹ suns that is about 37 km/s; Petersen and Peñarrubia
   (2021) measured about 32 km/s in the outer halo stars, which seem to stream the other way. */

import { LOCALE, tr } from "../shared/language.ts";

const G = 4.3e-6; // kpc (km/s)² per sun
const NEAREST_KPC = 50;
const SPEED = 321;
const MILKY_WAY = 1e12;
export const MEASURED_MASS = 1.4e11;
/** Which way the cloud pulls in the picture: down and to the left. */
const DIR_X = -0.6;
const DIR_Y = 0.8;

/** LMC mass from the slider (0–100), log scale from 10¹⁰ to 3·10¹¹ suns. */
export const lmcMassOf = (v: number): number => 1e10 * 30 ** (v / 100);

/** Slider value for a mass. */
export const lmcSliderOf = (m: number): number =>
  Math.round((Math.log(m / 1e10) / Math.log(30)) * 100);

/** How fast the inner Milky Way is pulled, km/s. */
export const reflexSpeed = (m: number): number => (G * m) / (NEAREST_KPC * SPEED);

function pullSvg(m: number): string {
  const v = reflexSpeed(m);
  const len = Math.min(70, v * 1.3);
  const halo = [0, 1, 2, 3, 4, 5, 6, 7]
    .map((i) => {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const x = 150 + Math.cos(a) * 110;
      const y = 88 + Math.sin(a) * 58;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" class="lmc-star"/><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - DIR_X * len * 0.45).toFixed(1)}" y2="${(y - DIR_Y * len * 0.45).toFixed(1)}" class="lmc-halo-arrow" marker-end="url(#lmc-head2)"/>`;
    })
    .join("");
  const size = 5 + Math.sqrt(m / 1e10) * 2;
  return `<svg class="lmc-view" viewBox="0 0 300 215" role="img" aria-label="${tr("Den store magellanske skyen drar i Melkeveien", "The Large Magellanic Cloud pulls on the Milky Way")}">
    <defs><marker id="lmc-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#fde047"/></marker>
    <marker id="lmc-head2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#94a3b8"/></marker></defs>
    ${halo}
    <ellipse cx="150" cy="88" rx="48" ry="5" class="lmc-disc"/><circle cx="150" cy="88" r="7" class="lmc-bulge"/>
    <line x1="150" y1="88" x2="${(150 + DIR_X * len).toFixed(1)}" y2="${(88 + DIR_Y * len).toFixed(1)}" class="lmc-arrow" marker-end="url(#lmc-head)"/>
    <path d="M 296 200 Q 170 215 50 172" class="lmc-path"/>
    <circle cx="50" cy="172" r="${size.toFixed(1)}" class="lmc-cloud"/>
    <text x="${(50 + size + 5).toFixed(1)}" y="176" class="rc-tick">${tr("Den store magellanske skyen", "The Large Magellanic Cloud")}</text>
    <text x="150" y="73" text-anchor="middle" class="rc-tick">${tr("Melkeveien", "The Milky Way")}</text>
    <text x="296" y="212" text-anchor="end" class="rc-tick">${tr("grå piler: ytre glorie, slik vi ser den", "grey arrows: outer halo, as we see it")}</text></svg>`;
}

/** The part that changes with the slider. */
export function lmcOut(m: number): string {
  const sci = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  return `${pullSvg(m)}<table class="travel">
    <tr><td>${tr("Massen til skyen", "The cloud's mass")}</td><td>${sci.format(m / 1e9)} ${tr("milliarder soler", "billion suns")}</td></tr>
    <tr><td>${tr("Mot Melkeveien", "Against the Milky Way")}</td><td>${sci.format((m / MILKY_WAY) * 100)} %</td></tr>
    <tr><td>${tr("Indre Melkeveien dras med", "Inner Milky Way pulled at")}</td><td>${whole.format(reflexSpeed(m))} km/s</td></tr></table>`;
}

/** The box. */
export function lmcHtml(v: number): string {
  return `<div class="kicker spaced">${tr("Den store magellanske skyen drar i oss", "The Large Magellanic Cloud pulls on us")}</div>
    <p class="muted">${tr(
      "Lenge trodde vi den store magellanske skyen var en liten følgesvenn. Nå ser den ut til å veie en tidel av Melkeveien, og draget er så sterkt at den indre delen av Melkeveien, med oss, flytter seg mens den ytre glorien henger igjen. Hvor tung er den?",
      "For a long time we thought the Large Magellanic Cloud was a small companion. Now it seems to weigh a tenth of the Milky Way, and its pull is so strong that the inner Milky Way, us included, moves while the outer halo lags behind. How heavy is it?",
    )}</p>
    <label class="roche-slider"><span>${tr("Massen til skyen", "The cloud's mass")}</span><input type="range" min="0" max="100" step="1" value="${v}" data-lmc/></label>
    <div data-lmc-out>${lmcOut(lmcMassOf(v))}</div>
    <p class="note">${tr(
      "Skyen er på sitt første fall inn mot oss, rundt 160 000 lysår unna og 321 km/s fort. Erkal m.fl. (2019) fant rundt 140 milliarder solmasser ut fra hvordan den bøyer Orphan-strømmen, og Petersen og Peñarrubia (2021) målte at de ytre stjernene ser ut til å strømme rundt 32 km/s den andre veien. Det må trekkes fra når Melkeveien veies.",
      "The cloud is on its first fall towards us, about 160,000 light-years away and moving at 321 km/s. Erkal et al. (2019) found about 140 billion solar masses from how it bends the Orphan stream, and Petersen and Peñarrubia (2021) measured the outer stars seeming to stream about 32 km/s the other way. That has to be taken out when the Milky Way is weighed.",
    )}</p>`;
}

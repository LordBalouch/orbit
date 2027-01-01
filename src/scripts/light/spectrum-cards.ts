/* ORBIT, theme: light, the tab «The spectrum»: all the kinds of light and how far each gets
   through the air, the colour of a hot body, the Sun in six wavelengths right now, and how many
   photons from a star land in your eye. */

import type { Card } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";
import { airHeightKm, airSteps, BANDS, bandAt, sizeLike } from "./bands.ts";
import { big, frequency, length, sig3 } from "./format.ts";
import {
  glowColour,
  peakMetres,
  photonsPerSecond,
  planck,
  powerVsSun,
  spectralColour,
} from "./physics.ts";

const C = 299_792_458;
const MIN_LOG = -14;
const MAX_LOG = 2;

/** Set the text of the output on a card. */
function output(article: HTMLElement, html: string): void {
  const out = article.querySelector<HTMLElement>("[data-out]");
  if (out) out.innerHTML = html;
}

/** Buttons that act as a set of choices, one pressed. */
function pressOne(article: HTMLElement, attribute: string, value: string): void {
  for (const b of article.querySelectorAll<HTMLButtonElement>(`[${attribute}]`))
    b.setAttribute("aria-pressed", String(b.getAttribute(attribute) === value));
}

function rainbow(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number) {
  for (let x = x0; x < x1; x += 1) {
    const nm = 380 + ((x - x0) / (x1 - x0)) * 370;
    ctx.fillStyle = spectralColour(nm);
    ctx.fillRect(x, y, 1.5, h);
  }
}

// ── The spectrum and the air ─────────────────────────────────────────────────────────────────

let wave = Math.log10(5.5e-7);

function spectrumText(): string {
  const metres = 10 ** wave;
  const band = bandAt(metres);
  const km = airHeightKm(metres);
  const air =
    km === 0
      ? tr("Den når helt ned til bakken.", "It reaches all the way to the ground.")
      : km > 150
        ? tr(
            "Den slipper ikke inn: lagene med ladd gass 100–300 km oppe (ionosfæren) kaster den tilbake.",
            "It does not get in: the layers of charged gas 100–300 km up (the ionosphere) throw it back.",
          )
        : tr(
            `Halvparten er tatt opp av lufta før den kommer ned til ${km} km.`,
            `Half of it has been taken by the air before it gets down to ${km} km.`,
          );
  return `<b>${band.name}: ${length(metres)}</b>, ${frequency(C / metres)}. ${tr(
    "Én bølge er omtrent like lang som",
    "One wave is about as long as",
  )} ${sizeLike(metres)}. ${air}<br>${tr("Lyser slik:", "Given off by:")} ${band.sources}.<br>${tr(
    "Sees av:",
    "Seen by:",
  )} ${band.telescopes}.`;
}

const spectrumCard: Card = {
  id: "spectrum",
  group: "spectrum",
  kind: "illustration",
  title: tr(
    "Spekteret, og hva lufta slipper gjennom",
    "The spectrum, and what the air lets through",
  ),
  status: tr(
    "Øynene ser bare en smal stripe av alt lyset",
    "Your eyes see only a narrow strip of all the light",
  ),
  text: tr(
    "Gammastråler, røntgen, lys og radiobølger er det samme: bølger i et elektromagnetisk felt, bare med ulik lengde. Fra en gammastråle på størrelse med en atomkjerne til en radiobølge like lang som en fotballbane. Lufta er et filter: synlig lys og radio slipper ned, det meste annet blir stoppet høyt oppe. Derfor må røntgen- og gammateleskopene ut i rommet, og derfor står de infrarøde teleskopene på høye, tørre fjell.",
    "Gamma rays, X-rays, light and radio waves are the same thing: waves in an electromagnetic field, only of different lengths. From a gamma ray the size of an atomic nucleus to a radio wave as long as a football pitch. The air is a filter: visible light and radio get down, most of the rest is stopped high up. That is why X-ray and gamma-ray telescopes have to go to space, and why infrared telescopes stand on high, dry mountains.",
  ),
  note: tr(
    "Høyden der halvparten er tatt opp, forenklet etter NASAs kjente figur. Vinduene i det infrarøde er ekte, men tegnet grovt.",
    "The height where half is taken, simplified after NASA's well-known figure. The windows in the infrared are real but drawn coarsely.",
  ),
  draw(ctx, w, h) {
    const left = 36;
    const right = w - 14;
    const top = 44;
    const bottom = h - 46;
    const x = (metres: number) =>
      left + ((Math.log10(metres) - MIN_LOG) / (MAX_LOG - MIN_LOG)) * (right - left);
    const y = (km: number) => bottom - (Math.min(km, 120) / 120) * (bottom - top);
    // The air: shaded from the top down to where half the light is gone.
    ctx.fillStyle = "rgba(125,211,252,0.08)";
    ctx.fillRect(left, top, right - left, bottom - top);
    for (const [from, to, km] of airSteps()) {
      const x0 = Math.max(left, x(from));
      const x1 = Math.min(right, x(to));
      if (x1 <= x0) continue;
      ctx.fillStyle = "rgba(148,163,184,0.35)";
      ctx.fillRect(x0, y(km), x1 - x0, bottom - y(km));
    }
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.lineWidth = 1;
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    ctx.textAlign = "right";
    for (const km of [0, 50, 100]) {
      ctx.beginPath();
      ctx.moveTo(left, y(km));
      ctx.lineTo(right, y(km));
      ctx.stroke();
      ctx.fillText(`${km}`, left - 4, y(km) + 3);
    }
    ctx.textAlign = "left";
    ctx.fillText(tr("km over bakken", "km up"), left, top - 6);
    // The bands along the bottom.
    for (const band of BANDS) {
      const x0 = Math.max(left, x(band.from));
      const x1 = Math.min(right, x(band.to));
      ctx.fillStyle = band.colour;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x0, bottom + 4, x1 - x0 - 1, 10);
      ctx.globalAlpha = 1;
    }
    rainbow(ctx, x(3.8e-7), x(7.5e-7), bottom + 4, 10);
    ctx.fillStyle = "#7f93a8";
    ctx.textAlign = "center";
    for (const [metres, label] of [
      [1e-12, "1 pm"],
      [1e-9, "1 nm"],
      [1e-6, "1 µm"],
      [1e-3, "1 mm"],
      [1, "1 m"],
    ] as const)
      ctx.fillText(label, x(metres), bottom + 28);
    // The chosen wavelength.
    const metres = 10 ** wave;
    const at = x(metres);
    const band = bandAt(metres);
    ctx.strokeStyle = band.colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(at, top);
    ctx.lineTo(at, bottom + 16);
    ctx.stroke();
    const km = airHeightKm(metres);
    if (km < 150) {
      ctx.fillStyle = band.colour;
      ctx.beginPath();
      ctx.arc(at, y(km), 5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLabel(ctx, Math.min(Math.max(at, 70), w - 70), bottom + 42, band.name, "#e2e8f0", "center");
  },
  controls: () => `<label class="roche-slider">${tr("Bølgelengde", "Wavelength")}
    <input type="range" min="${MIN_LOG}" max="${MAX_LOG}" step="0.01" value="${wave}" data-wave
      aria-valuetext="${length(10 ** wave)}"></label>
    <div class="seg" role="group" aria-label="${tr("Hopp til", "Jump to")}">${BANDS.map(
      (b) => `<button type="button" data-band="${b.key}">${b.name}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${spectrumText()}</p>`,
  act(el, article) {
    if (el.dataset.band) {
      const band = BANDS.find((b) => b.key === el.dataset.band);
      if (band) wave = (Math.log10(band.from) + Math.log10(band.to)) / 2;
      if (el.dataset.band === "visible") wave = Math.log10(5.5e-7);
      const slider = article.querySelector<HTMLInputElement>("[data-wave]");
      if (slider) slider.value = String(wave);
    } else if (el.matches("[data-wave]")) {
      wave = Number((el as HTMLInputElement).value);
    } else return;
    article.querySelector("[data-wave]")?.setAttribute("aria-valuetext", length(10 ** wave));
    output(article, spectrumText());
  },
};

// ── The colour of a hot body ─────────────────────────────────────────────────────────────────

const HOT: readonly (readonly [key: string, kelvin: number, no: string, en: string])[] = [
  ["cmb", 2.725, "Bakgrunnsstrålingen", "The background radiation"],
  ["you", 310, "Deg", "You"],
  ["iron", 1000, "Rødglødende jern", "Red-hot iron"],
  ["bulb", 2700, "En glødepære", "A light bulb"],
  ["betelgeuse", 3600, "Betelgeuse", "Betelgeuse"],
  ["sun", 5772, "Sola", "The Sun"],
  ["sirius", 9940, "Sirius", "Sirius"],
  ["rigel", 12100, "Rigel", "Rigel"],
];

let logKelvin = Math.log10(5772);

/** How much light in the visible a body gives, against the Sun, from 0 (none) to 1. */
function visibleShare(kelvin: number): number {
  let own = 0;
  let sun = 0;
  for (let nm = 400; nm <= 700; nm += 20) {
    own += planck(nm * 1e-9, kelvin);
    sun += planck(nm * 1e-9, 5772);
  }
  return Math.min(1, Math.max(0.03, (Math.log10(own / sun) + 11) / 11));
}

/** How much a square metre gives off, against a square metre of the Sun. */
function sunPower(kelvin: number): string {
  const ratio = powerVsSun(kelvin);
  if (ratio > 0.97 && ratio < 1.03)
    return tr("like mye som en kvadratmeter av sola.", "as much as a square metre of the Sun.");
  return ratio >= 1
    ? `${big(ratio)} ${tr("ganger så mye som en kvadratmeter av sola.", "times as much as a square metre of the Sun.")}`
    : `1/${big(1 / ratio)} ${tr("av det en kvadratmeter av sola gir.", "of what a square metre of the Sun gives.")}`;
}

function glowText(): string {
  const kelvin = 10 ** logKelvin;
  const peak = peakMetres(kelvin);
  const [r, g, b] = glowColour(kelvin);
  const swatch = `<span class="swatch" style="background:rgb(${r},${g},${b})" aria-hidden="true"></span>`;
  const seen =
    visibleShare(kelvin) < 0.1
      ? tr(
          "For svakt i synlig lys til at øyet ser det; et varmekamera ser det godt.",
          "Too faint in visible light for the eye; a thermal camera sees it well.",
        )
      : tr("Fargen øyet ser:", "The colour the eye sees:");
  return `<b>${sig3.format(kelvin)} K</b>: ${tr("lyser mest ved", "brightest at")} ${length(peak)} (${bandAt(peak).name.toLowerCase()}). ${seen} ${visibleShare(kelvin) < 0.1 ? "" : swatch}<br>${tr(
    "Hver kvadratmeter gir",
    "Each square metre gives off",
  )} ${sunPower(kelvin)}`;
}

const glowCard: Card = {
  id: "glow",
  group: "spectrum",
  kind: "computed",
  title: tr("Fargen er temperaturen", "The colour is the temperature"),
  status: tr(
    "Alt som er varmt, lyser, og fargen sier hvor varmt",
    "Everything warm glows, and the colour says how warm",
  ),
  text: tr(
    "Jo varmere noe er, jo kortere bølger lyser det mest med (Wiens lov), og jo mer lyser det (Stefan–Boltzmann: fire ganger så varmt gir 256 ganger så mye). Du lyser også, ved 9 µm i det infrarøde. Sola lyser mest i det grønne, men blandingen av alle fargene ser hvit ut; derfor finnes ingen grønne stjerner.",
    "The hotter something is, the shorter the waves it glows with most (Wien's law), and the more it glows (Stefan–Boltzmann: four times as hot gives 256 times as much). You glow too, at 9 µm in the infrared. The Sun is brightest in the green, but the mix of all the colours looks white; that is why there are no green stars.",
  ),
  note: tr(
    "Kurven er Plancks lov. Fargen er regnet ut med øyets tre fargekurver (CIE 1931, tilpasset av Wyman, Sloan og Shirley 2013) og gjort så lys som skjermen kan.",
    "The curve is Planck's law. The colour is worked out with the eye's three colour curves (CIE 1931, fitted by Wyman, Sloan and Shirley 2013) and made as bright as the screen allows.",
  ),
  draw(ctx, w, h) {
    const kelvin = 10 ** logKelvin;
    const left = 20;
    const right = w - 16;
    const top = 40;
    const bottom = h - 40;
    const minLog = -8;
    const maxLog = -2;
    const x = (metres: number) =>
      left + ((Math.log10(metres) - minLog) / (maxLog - minLog)) * (right - left);
    // λ·B_λ: the energy per step of log λ, so the curve looks the same shape at every T.
    const peak = peakMetres(kelvin);
    const top0 = peak * planck(peak, kelvin) || 1;
    rainbow(ctx, x(3.8e-7), x(7.5e-7), top, bottom - top);
    ctx.fillStyle = "rgba(2,4,10,0.55)";
    ctx.fillRect(x(3.8e-7), top, x(7.5e-7) - x(3.8e-7), bottom - top);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 300; k++) {
      const metres = 10 ** (minLog + (k / 300) * (maxLog - minLog));
      const v = (metres * planck(metres, kelvin)) / top0;
      const px = x(metres);
      const py = bottom - v * (bottom - top - 10);
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = "#7f93a8";
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.textAlign = "center";
    for (const [metres, label] of [
      [1e-7, "100 nm"],
      [1e-6, "1 µm"],
      [1e-5, "10 µm"],
      [1e-4, "100 µm"],
      [1e-3, "1 mm"],
    ] as const)
      ctx.fillText(label, x(metres), bottom + 14);
    // The glowing ball.
    const [r, g, b] = glowColour(kelvin);
    const alpha = visibleShare(kelvin);
    const cx = w - 60;
    const cy = top + 36;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 40);
    glow.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
    glow.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.9})`);
    glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(ctx, left, top - 14, `${sig3.format(kelvin)} K`, "#e2e8f0");
  },
  controls: () => `<label class="roche-slider">${tr("Temperatur", "Temperature")}
    <input type="range" min="0.43" max="4.7" step="0.005" value="${logKelvin}" data-kelvin
      aria-valuetext="${sig3.format(10 ** logKelvin)} K"></label>
    <div class="seg" role="group" aria-label="${tr("Eksempler", "Examples")}">${HOT.map(
      ([key, , no, en]) =>
        `<button type="button" data-hot="${key}" aria-pressed="${key === "sun"}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${glowText()}</p>`,
  act(el, article) {
    if (el.dataset.hot) {
      const hot = HOT.find(([key]) => key === el.dataset.hot);
      if (hot) logKelvin = Math.log10(hot[1]);
      const slider = article.querySelector<HTMLInputElement>("[data-kelvin]");
      if (slider) slider.value = String(logKelvin);
      pressOne(article, "data-hot", el.dataset.hot);
    } else if (el.matches("[data-kelvin]")) {
      logKelvin = Number((el as HTMLInputElement).value);
      pressOne(article, "data-hot", "");
    } else return;
    article
      .querySelector("[data-kelvin]")
      ?.setAttribute("aria-valuetext", `${sig3.format(10 ** logKelvin)} K`);
    output(article, glowText());
  },
};

// ── The Sun in six wavelengths, now ──────────────────────────────────────────────────────────

const SDO = "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_";

const CHANNELS: readonly (readonly [file: string, label: string, no: string, en: string])[] = [
  [
    "HMIIC",
    "617 nm",
    "Synlig lys, 5 800 K: overflaten, med solflekkene som mørke prikker.",
    "Visible light, 5,800 K: the surface, with the sunspots as dark dots.",
  ],
  [
    "1600",
    "160 nm",
    "Ultrafiolett, rundt 10 000 K: rett over overflaten. Det lyse rundt flekkene er magnetfelt.",
    "Ultraviolet, about 10,000 K: just above the surface. The bright patches round the spots are magnetic fields.",
  ],
  [
    "0304",
    "30,4 nm",
    "Helium som har mistet ett elektron, rundt 50 000 K: kromosfæren, med flammer (protuberanser) langs kanten.",
    "Helium missing one electron, about 50,000 K: the chromosphere, with prominences along the edge.",
  ],
  [
    "0171",
    "17,1 nm",
    "Jern som har mistet åtte elektroner, 600 000 K: buene der magnetfeltet holder på gassen.",
    "Iron missing eight electrons, 600,000 K: the loops where the magnetic field holds the gas.",
  ],
  [
    "0193",
    "19,3 nm",
    "Jern som har mistet elleve elektroner, 1,2 millioner K: koronaen. Mørke hull er der solvinden slipper ut.",
    "Iron missing eleven electrons, 1.2 million K: the corona. Dark holes are where the solar wind gets out.",
  ],
  [
    "0131",
    "13,1 nm",
    "Jern ved 10 millioner K: bare de heteste stedene, der det blusser opp (flares).",
    "Iron at 10 million K: only the hottest places, where flares go off.",
  ],
];

let channel = 0;
const pictures = new Map<string, HTMLImageElement>();

function sunPicture(file: string): HTMLImageElement {
  let img = pictures.get(file);
  if (!img) {
    img = new Image();
    img.src = `${SDO}${file}.jpg`;
    pictures.set(file, img);
  }
  return img;
}

const sunText = (): string =>
  `<b>${CHANNELS[channel][1]}</b>: ${tr(CHANNELS[channel][2], CHANNELS[channel][3])}`;

const sunCard: Card = {
  id: "sun",
  group: "spectrum",
  kind: "measured",
  title: tr("Sola i seks bølgelengder, nå", "The Sun in six wavelengths, now"),
  status: tr(
    "Hver bølgelengde viser et annet lag, og en annen temperatur",
    "Each wavelength shows another layer, and another temperature",
  ),
  text: tr(
    "Romteleskopet Solar Dynamics Observatory tar bilder av sola i ti bølgelengder hvert tolvte sekund. Bildene her er de siste. I synlig lys ser du overflaten på 5 800 K; i ekstremt ultrafiolett ser du koronaen over den, som er flere hundre ganger varmere. Ingen vet helt hvorfor koronaen er så varm.",
    "The Solar Dynamics Observatory photographs the Sun in ten wavelengths every twelve seconds. The pictures here are the latest. In visible light you see the surface at 5,800 K; in extreme ultraviolet you see the corona above it, hundreds of times hotter. Nobody quite knows why the corona is so hot.",
  ),
  note: tr(
    "Bildene vises rett fra NASA/SDO og AIA-, EVE- og HMI-teamene. Fargene er lagt på av NASA; alle unntatt det første er usynlige for øyet.",
    "The pictures are shown straight from NASA/SDO and the AIA, EVE and HMI science teams. The colours are added by NASA; all but the first are invisible to the eye.",
  ),
  draw(ctx, w, h) {
    const img = sunPicture(CHANNELS[channel][0]);
    const size = Math.min(w, h) - 16;
    if (img.complete && img.naturalWidth) {
      ctx.drawImage(img, (w - size) / 2, (h - size) / 2, size, size);
    } else {
      drawLabel(
        ctx,
        w / 2,
        h / 2,
        img.complete
          ? tr("Fikk ikke hentet bildet", "Could not fetch the picture")
          : tr("Henter bildet …", "Fetching the picture …"),
        "#94a3b8",
        "center",
      );
    }
    drawLabel(ctx, 14, 24, CHANNELS[channel][1], "#e2e8f0");
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Bølgelengde", "Wavelength")}">${CHANNELS.map(
      ([, label], k) =>
        `<button type="button" data-channel="${k}" aria-pressed="${k === channel}">${label}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${sunText()}</p>`,
  act(el, article) {
    if (!el.dataset.channel) return;
    channel = Number(el.dataset.channel);
    pressOne(article, "data-channel", el.dataset.channel);
    output(article, sunText());
  },
};

// ── The photons that reach your eye ──────────────────────────────────────────────────────────

const LIGHTS: readonly (readonly [
  key: string,
  magnitude: number,
  no: string,
  en: string,
  ageNo: string,
  ageEn: string,
])[] = [
  ["sun", -26.74, "Sola", "The Sun", "8 minutter og 20 sekunder", "8 minutes and 20 seconds"],
  ["moon", -12.7, "Fullmånen", "The full Moon", "1,3 sekunder", "1.3 seconds"],
  ["sirius", -1.46, "Sirius", "Sirius", "8,6 år", "8.6 years"],
  ["vega", 0.03, "Vega", "Vega", "25 år", "25 years"],
  ["polaris", 1.98, "Polarstjernen", "Polaris", "rundt 430 år", "about 430 years"],
  ["andromeda", 3.44, "Andromeda", "Andromeda", "2,5 millioner år", "2.5 million years"],
  ["faint", 6.5, "Den svakeste du ser", "The faintest you can see", "", ""],
];

let light = 3;
const dots: { x: number; y: number; v: number }[] = [];
let owed = 0;

function photonText(): string {
  const [, magnitude, no, en, ageNo, ageEn] = LIGHTS[light];
  const rate = photonsPerSecond(magnitude);
  const age = ageNo
    ? ` ${tr("Lyset dro hjemmefra for", "The light left home")} ${tr(ageNo, ageEn)} ${tr("siden.", "ago.")}`
    : "";
  const sun =
    LIGHTS[light][0] === "sun"
      ? ` ${tr("(I dagslys krymper pupillen til 2–3 mm, så det blir rundt ti ganger færre. Se aldri rett på sola.)", "(In daylight the pupil shrinks to 2–3 mm, so about ten times fewer. Never look straight at the Sun.)")}`
      : "";
  return `<b>${tr(no, en)}</b>: ${big(rate)} ${tr("fotoner i sekundet inn gjennom pupillen din.", "photons a second in through your pupil.")}${sun}${age}`;
}

const photonCard: Card = {
  id: "photons",
  group: "spectrum",
  kind: "computed",
  title: tr("Fotonene som treffer øyet ditt", "The photons that reach your eye"),
  status: tr(
    "Fra den svakeste stjernen du ser, kommer noen hundre fotoner i sekundet",
    "From the faintest star you can see come a few hundred photons a second",
  ),
  text: tr(
    "Lys kommer i små porsjoner, fotoner. En mørketilpasset pupill er 7 mm bred, og fra Vega treffer rundt 340 000 fotoner den hvert sekund. Fra de svakeste stjernene du ser, er det under tusen. Stavene i netthinnen kan reagere på ett enkelt foton, men hjernen legger først merke til et glimt av fem til ti.",
    "Light comes in small portions, photons. A dark-adapted pupil is 7 mm wide, and from Vega about 340,000 photons hit it every second. From the faintest stars you can see, it is under a thousand. The rods in the retina can react to a single photon, but the brain only notices a flash of five to ten.",
  ),
  note: tr(
    "Regnet fra lysstyrken (magnitude i V-båndet): en stjerne med magnitude 0 gir rundt 880 000 fotoner per cm² i sekundet. Prikkene går saktere enn fotonene; hver prikk er mange.",
    "Worked out from the brightness (magnitude in the V band): a star of magnitude 0 gives about 880,000 photons per cm² a second. The dots are slower than photons; each dot is many.",
  ),
  reset() {
    dots.length = 0;
  },
  draw(ctx, w, h, _t, dt) {
    const rate = photonsPerSecond(LIGHTS[light][1]);
    // Dots a second on screen: from 2 for the faintest star to 160 for the Sun.
    const shown = Math.max(2, Math.min(160, (Math.log10(rate) - 2) * 11));
    owed += shown * dt;
    const eyeX = w - 70;
    const eyeY = h / 2;
    while (owed >= 1) {
      owed -= 1;
      dots.push({ x: 0, y: eyeY + (Math.random() - 0.5) * (h - 60), v: 140 + Math.random() * 40 });
    }
    ctx.fillStyle = "#fde68a";
    for (let k = dots.length - 1; k >= 0; k--) {
      const d = dots[k];
      d.x += d.v * dt;
      // Aim at the pupil.
      d.y += ((eyeY - d.y) * d.v * dt) / Math.max(40, eyeX - d.x);
      if (d.x > eyeX - 6) {
        dots.splice(k, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // The eye.
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(eyeX + 20, eyeY, 34, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(eyeX + 8, eyeY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    ctx.arc(eyeX + 6, eyeY, 7, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(ctx, 14, 24, `${big(rate)} ${tr("fotoner/s", "photons/s")}`, "#fde68a");
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Lyskilde", "Light source")}">${LIGHTS.map(
      ([key, , no, en], k) =>
        `<button type="button" data-light="${key}" aria-pressed="${k === light}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${photonText()}</p>`,
  act(el, article) {
    if (!el.dataset.light) return;
    light = Math.max(
      0,
      LIGHTS.findIndex(([key]) => key === el.dataset.light),
    );
    pressOne(article, "data-light", el.dataset.light);
    output(article, photonText());
  },
};

export const SPECTRUM_CARDS: readonly Card[] = [spectrumCard, glowCard, sunCard, photonCard];

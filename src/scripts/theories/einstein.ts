/* ORBIT, theme: theories. «Einstein på prøve»: four tests of general relativity. Buttons pick
   one; the picture shows it (much enlarged), and a table sets what Einstein's equations give,
   worked out here from the masses of the Sun and the Earth, beside Newton and the measurement. */

import { LOCALE, tr } from "../shared/language.ts";
import { drawDot, drawLabel, type Point, polyline } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

const C = 299_792_458;
const GM_SUN = 1.327_124_400_18e20;
const SUN_RADIUS = 6.957e8;
const GM_EARTH = 3.986_004_418e14;
const EARTH_RADIUS = 6.371e6;
const GPS_ORBIT = 2.656e7;
const MERCURY_A = 5.7909e10;
const MERCURY_E = 0.2056;
const MERCURY_DAYS = 87.969;
const ARCSEC = (180 / Math.PI) * 3600;
const DAY = 86_400;
const TAU = Math.PI * 2;

/** How far Mercury's orbit turns in a century beyond Newton, in arcseconds. */
export function mercuryArcsec(): number {
  const perOrbit = (6 * Math.PI * GM_SUN) / (C * C * MERCURY_A * (1 - MERCURY_E * MERCURY_E));
  return perOrbit * (36_525 / MERCURY_DAYS) * ARCSEC;
}

/** How much starlight grazing the Sun is bent, in arcseconds. Newton's answer is half. */
export function bendArcsec(): number {
  return ((4 * GM_SUN) / (C * C * SUN_RADIUS)) * ARCSEC;
}

/** The share of its energy light loses climbing h metres at the Earth's surface. */
export function climbShift(h = 22.5): number {
  return (9.81 * h) / (C * C);
}

/** How many microseconds a day a GPS clock runs fast: from the weaker gravity, from the speed,
    and the two together. */
export function gpsMicroseconds(): { gravity: number; speed: number; net: number } {
  const gravity = ((GM_EARTH * (1 / EARTH_RADIUS - 1 / GPS_ORBIT)) / (C * C)) * DAY * 1e6;
  const speed = (GM_EARTH / GPS_ORBIT / (2 * C * C)) * DAY * 1e6;
  return { gravity, speed, net: gravity - speed };
}

/** How far off a GPS position drifts after some days if no one corrected for relativity. */
export function gpsDriftKm(days: number): number {
  return (gpsMicroseconds().net * 1e-6 * C * days) / 1000;
}

const fmt1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const TESTS = [
  tr("Merkurs bane", "Mercury's orbit"),
  tr("Lys rundt Sola", "Light round the Sun"),
  tr("Lys opp et tårn", "Light up a tower"),
  tr("GPS", "GPS"),
];

let chosen = 0;

/** The table for test k: Einstein, Newton, measured. */
function einsteinOut(k: number): string {
  const gps = gpsMicroseconds();
  const rows: [string, string, string][] = [
    [
      tr(
        `${fmt1.format(mercuryArcsec())}″ per hundre år`,
        `${fmt1.format(mercuryArcsec())}″ a century`,
      ),
      tr(
        "0″. De andre planetene drar banen 532″, men 43″ manglet.",
        "0″. The other planets pull the orbit round 532″, but 43″ was missing.",
      ),
      tr(
        "43,1 ± 0,5″. Le Verrier så avviket i 1859, Einstein forklarte det i 1915.",
        "43.1 ± 0.5″. Le Verrier saw the gap in 1859; Einstein explained it in 1915.",
      ),
    ],
    [
      `${fmt2.format(bendArcsec())}″`,
      tr(
        `${fmt2.format(bendArcsec() / 2)}″, om lyset faller som en stein`,
        `${fmt2.format(bendArcsec() / 2)}″, if light falls like a stone`,
      ),
      tr(
        "1919, under en solformørkelse: 1,98 ± 0,12″ (Sobral) og 1,61 ± 0,30″ (Príncipe). I dag, med radioteleskoper: Einstein stemmer bedre enn én promille.",
        "1919, during an eclipse: 1.98 ± 0.12″ (Sobral) and 1.61 ± 0.30″ (Príncipe). Today, with radio telescopes: Einstein holds to better than one part in a thousand.",
      ),
    ],
    [
      tr(
        `Lyset mister ${fmt2.format(climbShift() * 1e15)} × 10⁻¹⁵ av energien på 22,5 m`,
        `Light loses ${fmt2.format(climbShift() * 1e15)} × 10⁻¹⁵ of its energy over 22.5 m`,
      ),
      tr("Ingen endring", "No change"),
      tr(
        "Pound og Rebka, Harvard 1960: treff innenfor 10 %. Pound og Snider 1964: innenfor 1 %.",
        "Pound and Rebka, Harvard 1960: a hit within 10 %. Pound and Snider 1964: within 1 %.",
      ),
    ],
    [
      tr(
        `+${fmt1.format(gps.gravity)} µs fra svakere tyngde, −${fmt1.format(gps.speed)} µs fra farten: ${fmt1.format(gps.net)} µs foran per døgn`,
        `+${fmt1.format(gps.gravity)} µs from weaker gravity, −${fmt1.format(gps.speed)} µs from the speed: ${fmt1.format(gps.net)} µs ahead a day`,
      ),
      tr("Klokkene går likt", "The clocks keep the same time"),
      tr(
        `Klokkene stilles til å gå saktere før de skytes opp: 10,22999999543 MHz i stedet for 10,23. Uten det ville posisjonen drive rundt ${fmt1.format(gpsDriftKm(1))} km hvert døgn.`,
        `The clocks are set to run slow before launch: 10.22999999543 MHz instead of 10.23. Without that, the position would drift about ${fmt1.format(gpsDriftKm(1))} km every day.`,
      ),
    ],
  ];
  const [einstein, newton, measured] = rows[k] ?? rows[0];
  return `<table class="travel">
    <tr><td>Einstein</td><td>${einstein}</td></tr>
    <tr><td>Newton</td><td>${newton}</td></tr>
    <tr><td>${tr("Målt", "Measured")}</td><td>${measured}</td></tr></table>`;
}

function controls(): string {
  return `<div class="th-drake">
    <div class="row life-presets">${TESTS.map((name, k) => `<button type="button" class="btn ghost" data-einstein="${k}" aria-pressed="${k === chosen}">${name}</button>`).join("")}</div>
    <div data-einstein-out aria-live="polite">${einsteinOut(chosen)}</div></div>`;
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (el.dataset.einstein === undefined) return;
  chosen = Number(el.dataset.einstein);
  article.querySelectorAll<HTMLElement>("[data-einstein]").forEach((b) => {
    b.setAttribute("aria-pressed", String(Number(b.dataset.einstein) === chosen));
  });
  const out = article.querySelector("[data-einstein-out]");
  if (out) out.innerHTML = einsteinOut(chosen);
}

// ---------- the four pictures ----------

const SUN = "#fbbf24";
const CYAN = "#22d3ee";
const ORANGE = "#fb923c";
const MUTED = "#94a3b8";

/** Mercury's orbit, far too eccentric and turning far too fast, so the turn can be seen. */
function drawMercury(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const e = 0.45;
  const a = Math.min(w * 0.3, h * 0.33);
  const b = a * Math.sqrt(1 - e * e);
  const sun: Point = [w * 0.5, h * 0.44];
  const period = 3;
  const turnPerOrbit = 0.28;
  const orbits = t / period;
  const ellipse = (omega: number): Point[] => {
    const points: Point[] = [];
    for (let k = 0; k <= 96; k++) {
      const E = (k / 96) * TAU;
      const x = a * (Math.cos(E) - e);
      const y = b * Math.sin(E);
      points.push([
        sun[0] + x * Math.cos(omega) - y * Math.sin(omega),
        sun[1] + x * Math.sin(omega) + y * Math.cos(omega),
      ]);
    }
    return points;
  };
  const omega = orbits * turnPerOrbit;
  for (let k = 5; k >= 1; k--)
    polyline(
      ctx,
      ellipse(omega - k * turnPerOrbit),
      `rgba(34,211,238,${0.08 + 0.05 * (5 - k)})`,
      1,
    );
  polyline(ctx, ellipse(omega), CYAN, 1.6);
  const M = (orbits % 1) * TAU;
  let E = M;
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e);
  const y = b * Math.sin(E);
  drawDot(ctx, sun[0], sun[1], 9, SUN);
  drawDot(
    ctx,
    sun[0] + x * Math.cos(omega) - y * Math.sin(omega),
    sun[1] + x * Math.sin(omega) + y * Math.cos(omega),
    4.5,
    "#e2e8f0",
  );
  const near: Point = [
    sun[0] + a * (1 - e) * Math.cos(omega),
    sun[1] + a * (1 - e) * Math.sin(omega),
  ];
  drawDot(ctx, near[0], near[1], 3, ORANGE);
  drawLabel(
    ctx,
    14,
    h - 36,
    tr(
      "Nærmest Sola (oransje) flytter seg for hver runde",
      "Closest to the Sun (orange) moves on every lap",
    ),
    "#cbd5e1",
  );
  drawLabel(
    ctx,
    14,
    h - 14,
    tr(
      "Banen er strukket, og dreiningen forstørret over en halv million ganger",
      "The orbit is stretched, and the turn enlarged over half a million times",
    ),
    MUTED,
  );
}

/** Starlight passing the Sun bends, so the star seems further out than it is. */
function drawBend(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const sun: Point = [w * 0.46, h * 0.6];
  const r = Math.min(w, h) * 0.11;
  const near: Point = [sun[0], sun[1] - r * 1.25];
  const earth: Point = [w * 0.9, sun[1] - r * 0.35];
  const star: Point = [w * 0.07, near[1]];
  const slope = (near[1] - earth[1]) / (earth[0] - near[0]);
  const seen: Point = [star[0], near[1] + slope * (near[0] - star[0])];
  const glow = ctx.createRadialGradient(sun[0], sun[1], r * 0.5, sun[0], sun[1], r * 2);
  glow.addColorStop(0, "rgba(251,191,36,0.35)");
  glow.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  drawDot(ctx, sun[0], sun[1], r, SUN);
  polyline(ctx, [earth, seen], "rgba(148,163,184,0.7)", 1.2, [5, 5]);
  const path: Point[] = [star, near, earth];
  polyline(ctx, path, CYAN, 1.8);
  const f = (t * 0.25) % 1;
  const legA = near[0] - star[0];
  const legB = Math.hypot(earth[0] - near[0], earth[1] - near[1]);
  const along = f * (legA + legB);
  const photon: Point =
    along < legA
      ? [star[0] + along, star[1]]
      : [
          near[0] + ((along - legA) / legB) * (earth[0] - near[0]),
          near[1] + ((along - legA) / legB) * (earth[1] - near[1]),
        ];
  drawDot(ctx, photon[0], photon[1], 3, "#e0f2fe");
  drawDot(ctx, star[0], star[1], 5, "#e2e8f0");
  drawDot(ctx, seen[0], seen[1], 5, "rgba(226,232,240,0.35)");
  drawDot(ctx, earth[0], earth[1], 6, "#60a5fa");
  drawLabel(ctx, star[0] + 10, star[1] + 18, tr("Der stjernen er", "Where the star is"), "#cbd5e1");
  drawLabel(ctx, seen[0] + 10, seen[1] - 10, tr("Der vi ser den", "Where we see it"), MUTED);
  drawLabel(ctx, earth[0], earth[1] + 22, tr("Jorda", "Earth"), "#cbd5e1", "center");
  drawLabel(ctx, sun[0], sun[1] + r + 20, tr("Sola", "The Sun"), SUN, "center");
  drawLabel(
    ctx,
    14,
    h - 16,
    tr(
      "Bøyningen er forstørret titusenvis av ganger",
      "The bend is enlarged tens of thousands of times",
    ),
    MUTED,
  );
}

/** Light sent up a tower arrives with a longer wave: it lost energy climbing out of gravity. */
function drawTower(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const bottom = h * 0.8;
  const top = h * 0.14;
  const tx = w * 0.3;
  ctx.fillStyle = "rgba(148,163,184,0.18)";
  ctx.fillRect(tx - 18, top, 36, bottom - top);
  ctx.strokeStyle = "rgba(148,163,184,0.5)";
  ctx.strokeRect(tx - 18, top, 36, bottom - top);
  polyline(
    ctx,
    [
      [w * 0.08, bottom],
      [w * 0.92, bottom],
    ],
    "rgba(148,163,184,0.5)",
    1,
  );
  const wx = w * 0.58;
  const amp = Math.min(w, h) * 0.06;
  let phase = t * 6;
  let previous: Point | undefined;
  for (let y = bottom; y >= top; y -= 2) {
    const up = (bottom - y) / (bottom - top);
    const wavelength = 26 * (1 + 0.9 * up);
    phase += (2 * TAU) / wavelength;
    const point: Point = [wx + amp * Math.sin(phase), y];
    if (previous) {
      const red = Math.round(56 + 195 * up);
      const blue = Math.round(248 - 170 * up);
      polyline(ctx, [previous, point], `rgb(${red},${Math.round(189 - 60 * up)},${blue})`, 1.8);
    }
    previous = point;
  }
  drawLabel(ctx, tx, bottom + 18, tr("Kilde nede", "Source below"), "#cbd5e1", "center");
  drawLabel(ctx, tx, top - 10, tr("Måler oppe", "Detector above"), "#cbd5e1", "center");
  drawLabel(ctx, tx + 28, (top + bottom) / 2, tr("22,5 m", "22.5 m"), MUTED);
  drawLabel(ctx, wx + amp + 12, bottom - 10, tr("kortere bølge", "shorter wave"), "#7dd3fc");
  drawLabel(ctx, wx + amp + 12, top + 14, tr("lengre bølge", "longer wave"), ORANGE);
  drawLabel(
    ctx,
    14,
    h - 14,
    tr(
      "Forskjellen er forstørret rundt 400 billioner ganger",
      "The difference is enlarged about 400 trillion times",
    ),
    MUTED,
  );
}

/** A GPS satellite's clock runs ahead; uncorrected, the position drifts kilometres a day. */
function drawGps(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const size = Math.min(w * 0.55, h);
  const earth: Point = [w * 0.3, h * 0.5];
  const re = size * 0.1;
  const orbit = re * (GPS_ORBIT / EARTH_RADIUS);
  ctx.strokeStyle = "rgba(34,211,238,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(earth[0], earth[1], orbit, 0, TAU);
  ctx.stroke();
  drawDot(ctx, earth[0], earth[1], re, "#3b82f6");
  const angle = t * 0.5;
  drawDot(ctx, earth[0] + orbit * Math.cos(angle), earth[1] + orbit * Math.sin(angle), 5, CYAN);
  const days = (t / 1.5) % 8;
  const x = w * 0.62;
  const net = gpsMicroseconds().net * days;
  drawLabel(
    ctx,
    x,
    h * 0.26,
    tr(`Døgn: ${Math.floor(days)}`, `Days: ${Math.floor(days)}`),
    "#cbd5e1",
  );
  drawLabel(
    ctx,
    x,
    h * 0.38,
    tr(`Satellitten foran: ${Math.round(net)} µs`, `Satellite ahead: ${Math.round(net)} µs`),
    CYAN,
  );
  drawLabel(ctx, x, h * 0.5, tr("Feil uten Einstein:", "Error without Einstein:"), "#cbd5e1");
  drawLabel(ctx, x, h * 0.58, `${Math.round(gpsDriftKm(days))} km`, ORANGE);
  const barWidth = w * 0.32;
  ctx.fillStyle = "rgba(148,163,184,0.2)";
  ctx.fillRect(x, h * 0.63, barWidth, 8);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(x, h * 0.63, (barWidth * days) / 8, 8);
  drawLabel(
    ctx,
    14,
    h - 16,
    tr("Banen er i riktig skala, 20 200 km over bakken", "The orbit is to scale, 20,200 km up"),
    MUTED,
  );
}

const PICTURES = [drawMercury, drawBend, drawTower, drawGps];

export const einsteinCard: TheoryCard = {
  id: "einstein",
  group: "gravity",
  kind: "measured",
  support: "solid",
  title: tr("Einstein på prøve", "Einstein put to the test"),
  status: tr(
    "Målt igjen og igjen i over hundre år, og bestått hver gang.",
    "Measured again and again for over a hundred years, and passed every time.",
  ),
  text: tr(
    "Den generelle relativitetsteorien fra 1915 sier at masse krummer rommet og tiden. Det er lett å si og vanskelig å se, så teorien måtte forutsi ting Newton ikke gjorde, før noen målte dem. Her er fire av prøvene. Velg en, og se hva Einsteins likninger gir, hva Newton sier, og hva som ble målt. Teorien har siden klart tyngdebølger, bildene av svarte hull og doble pulsarer.",
    "General relativity, from 1915, says that mass curves space and time. That is easy to say and hard to see, so the theory had to predict things Newton did not, before anyone measured them. Here are four of the tests. Pick one, and see what Einstein's equations give, what Newton says, and what was measured. The theory has since passed gravitational waves, the pictures of black holes and double pulsars.",
  ),
  note: tr(
    "Tallene for Einstein og Newton er regnet ut her på siden fra massene til Sola og Jorda. De målte tallene er fra forsøkene i tabellen. Tegningene er forstørret mange ganger, bortsett fra GPS-banen.",
    "The numbers for Einstein and Newton are worked out here on the page from the masses of the Sun and the Earth. The measured numbers are from the experiments in the table. The drawings are enlarged many times, except the GPS orbit.",
  ),
  controls,
  act,
  draw(ctx, w, h, t) {
    PICTURES[chosen](ctx, w, h, t);
  },
};

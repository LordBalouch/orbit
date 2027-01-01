/* ORBIT, theme: theories. Fermi's paradox: the Drake equation with sliders. The first three
   numbers are measured (how many stars the Milky Way makes a year, how many have planets, how
   many of those have a planet where water can be liquid); the last four are guesses, and the
   answer swings from millions of neighbours to none. The picture is the Milky Way from above
   with one dot per civilisation and a ring round the Sun out to the nearest one. */

import { LOCALE, tr } from "../shared/language.ts";
import { drawDot, drawLabel, seededRandom } from "./plot.ts";
import type { TheoryCard } from "./cards.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const TAU = Math.PI * 2;

/** Measured: stars born a year (Licquia & Newman 2015), share with planets, habitable planets per
    star like the Sun (Bryson et al. 2021, about 0.4). */
const MEASURED = { stars: 1.65, planets: 1, habitable: 0.4 };
const DISK_R = 50_000; // ly
const DISK_H = 1_000; // ly
const DISK_AREA = Math.PI * DISK_R ** 2;
const DISK_VOLUME = DISK_AREA * DISK_H;
const SUN_FROM_CENTRE = 26_000; // ly
const RADIO = 90; // ly, our own radio bubble
const MOST_DOTS = 1500;

interface Drake {
  life: number;
  mind: number;
  talk: number;
  years: number;
}
type Key = keyof Drake;

/** The sliders: name, and the range on a log scale. */
const SLIDERS: readonly [Key, string, number, number][] = [
  ["life", tr("Liv oppstår", "Life starts"), 1e-12, 1],
  ["mind", tr("Liv blir intelligent", "Life gets clever"), 1e-12, 1],
  ["talk", tr("Sender signaler", "Sends signals"), 1e-3, 1],
  ["years", tr("År de sender", "Years they send"), 100, 1e9],
];

const PRESETS: readonly [string, Drake][] = [
  [
    tr("Optimist (Drake 1961)", "Optimist (Drake 1961)"),
    { life: 1, mind: 1, talk: 0.2, years: 1e4 },
  ],
  [tr("Forsiktig", "Cautious"), { life: 0.5, mind: 0.1, talk: 0.1, years: 1e4 }],
  [tr("Sjelden jord", "Rare Earth"), { life: 1e-3, mind: 1e-6, talk: 0.1, years: 1e3 }],
];

/** How many civilisations send signals in the Milky Way right now. */
export const drakeN = (d: Drake): number =>
  MEASURED.stars * MEASURED.planets * MEASURED.habitable * d.life * d.mind * d.talk * d.years;

/** The usual distance to the nearest one, in light years: in 3D while they are closer than the
    disk is thick, else across the flat disk. Null if there is likely no one. */
export function nearest(n: number): number | null {
  if (n < 1) return null;
  const space = 0.554 * (DISK_VOLUME / n) ** (1 / 3);
  if (space < DISK_H) return space;
  return Math.min(2 * DISK_R, 0.5 * Math.sqrt(DISK_AREA / n));
}

/** How many we would expect inside our own radio bubble. */
export const inRadioBubble = (n: number): number =>
  (n * ((4 / 3) * Math.PI * RADIO ** 3)) / DISK_VOLUME;

/** Slider position 0–1000 and back, on a log scale. */
export function valueOf(key: Key, s: number): number {
  const [, , low, high] = SLIDERS.find((q) => q[0] === key) as (typeof SLIDERS)[number];
  return 10 ** (Math.log10(low) + ((Math.log10(high) - Math.log10(low)) * s) / 1000);
}
export function sliderOf(key: Key, v: number): number {
  const [, , low, high] = SLIDERS.find((q) => q[0] === key) as (typeof SLIDERS)[number];
  return Math.round(
    (1000 * (Math.log10(v) - Math.log10(low))) / (Math.log10(high) - Math.log10(low)),
  );
}

/** A number that may be tiny or huge. */
function amount(x: number): string {
  if (x >= 1e6) return tr(`${fmt1.format(x / 1e6)} millioner`, `${fmt1.format(x / 1e6)} million`);
  if (x >= 10) return fmt.format(x);
  if (x >= 0.01) return fmt1.format(x).replace(/^0$/, "0,0");
  const e = Math.floor(Math.log10(x));
  return `${fmt1.format(x / 10 ** e)}·10<sup>${e}</sup>`;
}

const share = (x: number) =>
  x >= 0.01 ? `${fmt1.format(x * 100)} %` : `1 ${tr("av", "in")} ${amount(1 / x)}`;

/** A slider's value as text: a share, or a number of years. */
const valueText = (key: Key, v: number) =>
  key === "years" ? `${amount(v)} ${tr("år", "years")}` : share(v);

/** The answer under the sliders. */
export function fermiOut(d: Drake): string {
  const n = drakeN(d);
  const near = nearest(n);
  const head = `<p class="th-status">${tr("Sivilisasjoner som sender nå", "Civilisations sending now")}: ${amount(n)}</p>`;
  if (near === null) {
    const chance = 1 - Math.exp(-n);
    return `${head}<p>${tr(
      `Trolig er vi alene i Melkeveien akkurat nå. Sjansen for minst én til er ${share(chance)}.`,
      `We are probably alone in the Milky Way right now. The chance of at least one more is ${share(chance)}.`,
    )}</p>`;
  }
  const talks = d.years / (2 * near);
  const bubble = inRadioBubble(n);
  return `${head}<p>${tr(
    `Den nærmeste er omtrent ${fmt.format(near)} lysår unna. Et svar tar ${fmt.format(2 * near)} år fram og tilbake, så de rekker ${talks < 1 ? "ikke én eneste samtale" : talks < 2 ? "én samtale" : `${talks < 1e6 ? fmt.format(Math.floor(talks)) : amount(talks)} samtaler`} før de tier.`,
    `The nearest is about ${fmt.format(near)} light years away. A reply takes ${fmt.format(2 * near)} years there and back, so they manage ${talks < 1 ? "not one single conversation" : talks < 2 ? "one conversation" : `${talks < 1e6 ? fmt.format(Math.floor(talks)) : amount(talks)} conversations`} before they fall silent.`,
  )}</p><p>${tr(
    `Inni vår egen radioboble på ${RADIO} lysår ventes ${amount(bubble)}. ${bubble < 1 ? "Derfor er det ikke rart vi ikke har hørt noe." : "Da burde vi ha hørt noe. Det er Fermis paradoks: hvor er alle sammen?"}`,
    `Inside our own radio bubble of ${RADIO} light years we would expect ${amount(bubble)}. ${bubble < 1 ? "So it is no wonder we have heard nothing." : "Then we should have heard something. That is Fermi's paradox: where is everybody?"}`,
  )}</p>`;
}

let drake: Drake = { ...PRESETS[1][1] };
let dots: [number, number][] = [];
let dotsFor = -1;

function controls(): string {
  const slider = ([key, label]: (typeof SLIDERS)[number]) =>
    `<label class="roche-slider"><span>${label} <b data-drake-value="${key}">${valueText(key, drake[key])}</b></span><input type="range" min="0" max="1000" step="1" data-drake="${key}" value="${sliderOf(key, drake[key])}"/></label>`;
  return `<div class="th-drake">
    <p class="muted">${tr(
      `Målt: ${fmt1.format(MEASURED.stars)} nye stjerner i året, nesten alle har planeter, og ${fmt1.format(MEASURED.habitable)} av stjerner som sola har en planet der vann kan være flytende. Resten er gjetning:`,
      `Measured: ${fmt1.format(MEASURED.stars)} new stars a year, nearly all have planets, and ${fmt1.format(MEASURED.habitable)} of stars like the Sun have a planet where water can be liquid. The rest is guesswork:`,
    )}</p>
    ${SLIDERS.map(slider).join("")}
    <div class="row life-presets">${PRESETS.map(([name], k) => `<button type="button" class="btn ghost" data-drake-preset="${k}">${name}</button>`).join("")}</div>
    <div data-drake-out>${fermiOut(drake)}</div></div>`;
}

function act(el: HTMLElement, article: HTMLElement): void {
  if (el.dataset.drakePreset !== undefined) {
    drake = { ...PRESETS[Number(el.dataset.drakePreset)][1] };
    article.querySelectorAll<HTMLInputElement>("input[data-drake]").forEach((input) => {
      input.value = String(sliderOf(input.dataset.drake as Key, drake[input.dataset.drake as Key]));
    });
  } else if (el instanceof HTMLInputElement && el.dataset.drake) {
    const key = el.dataset.drake as Key;
    drake = { ...drake, [key]: valueOf(key, Number(el.value)) };
  } else return;
  article.querySelectorAll<HTMLElement>("[data-drake-value]").forEach((b) => {
    b.innerHTML = valueText(b.dataset.drakeValue as Key, drake[b.dataset.drakeValue as Key]);
  });
  const out = article.querySelector("[data-drake-out]");
  if (out) out.innerHTML = fermiOut(drake);
}

/** Dots spread like the disk's stars: denser towards the middle, in a few spiral arms. */
function spread(count: number): [number, number][] {
  const random = seededRandom(1961);
  return Array.from({ length: count }, () => {
    const r = DISK_R * Math.sqrt(-Math.log(1 - random() * 0.98)) * 0.45;
    const arm = Math.floor(random() * 4);
    const angle = arm * (TAU / 4) + r / 9000 + (random() - 0.5) * 0.9;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  });
}

export const fermiCard: TheoryCard = {
  id: "fermi",
  group: "life",
  kind: "computed",
  support: "open",
  title: tr("Fermis paradoks", "Fermi's paradox"),
  status: tr(
    "Ingen signaler funnet etter 65 år med lytting.",
    "No signals found after 65 years of listening.",
  ),
  text: tr(
    "I 1950 spurte Enrico Fermi: hvis det finnes så mange stjerner, hvor er alle sammen? Frank Drake satte opp en likning i 1961 for hvor mange sivilisasjoner som sender signaler i Melkeveien nå. De første leddene er målt i dag. De siste er rene gjetninger, og der ligger hele svaret.",
    "In 1950 Enrico Fermi asked: if there are so many stars, where is everybody? Frank Drake wrote an equation in 1961 for how many civilisations send signals in the Milky Way now. The first terms are measured today. The last ones are pure guesses, and the whole answer lies there.",
  ),
  note: tr(
    "Melkeveien sett ovenfra, med én prikk per sivilisasjon og en ring ut til den nærmeste. Avstanden er regnet som om de er jevnt spredt i en skive 100 000 lysår bred og 1 000 lysår tykk.",
    "The Milky Way from above, with one dot per civilisation and a ring out to the nearest. The distance assumes they are evenly spread in a disk 100,000 light years across and 1,000 light years thick.",
  ),
  controls,
  act,
  draw(ctx, w, h, t) {
    const n = drakeN(drake);
    const count = Math.min(MOST_DOTS, Math.round(n));
    if (count !== dotsFor) {
      dots = spread(count);
      dotsFor = count;
    }
    const scale = (Math.min(w, h) * 0.46) / DISK_R;
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, DISK_R * scale);
    glow.addColorStop(0, "rgba(253,230,170,0.35)");
    glow.addColorStop(0.25, "rgba(148,180,220,0.14)");
    glow.addColorStop(1, "rgba(148,180,220,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, DISK_R * scale, 0, TAU);
    ctx.fill();
    const blink = 0.55 + 0.45 * Math.sin(t * 2);
    for (const [k, [x, y]] of dots.entries()) {
      const on = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + k));
      drawDot(ctx, cx + x * scale, cy + y * scale, 1.6, `rgba(74,222,128,${on})`);
    }
    const sx = cx + SUN_FROM_CENTRE * scale * Math.cos(2.2);
    const sy = cy + SUN_FROM_CENTRE * scale * Math.sin(2.2);
    const near = nearest(n);
    if (near !== null) {
      ctx.strokeStyle = `rgba(251,191,36,${0.4 + 0.4 * blink})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(3, near * scale), 0, TAU);
      ctx.stroke();
    }
    drawDot(ctx, sx, sy, 3, "#fbbf24");
    drawLabel(ctx, sx + 7, sy + 4, tr("Sola", "The Sun"), "#fbbf24");
    drawLabel(
      ctx,
      12,
      h - 12,
      n < 1
        ? tr("Ingen prikker: trolig bare oss", "No dots: probably only us")
        : n > MOST_DOTS
          ? tr(
              `${MOST_DOTS} av ${amount(n).replace(/<[^>]+>/g, "")} prikker vist`,
              `${MOST_DOTS} of ${amount(n).replace(/<[^>]+>/g, "")} dots shown`,
            )
          : tr(`${fmt.format(count)} sivilisasjoner`, `${fmt.format(count)} civilisations`),
      "#cbd5e1",
    );
  },
};

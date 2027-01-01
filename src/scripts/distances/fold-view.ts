/* ORBIT, theme: the distance ladder, the exercise «Find the period». Two plots: the nights as
   measured, and the same nights folded with the period on the slider. When the period is right
   they line up into one curve, and the period gives the distance. */

import { tr } from "../shared/language.ts";
import { V1, leavitt } from "./ladder.ts";
import { distanceFromPeriod, nights, phaseOf, scatter } from "./fold.ts";
import { fmt, fmt1, fmt2, shortLightYears } from "./format.ts";

const W = 400;
const H = 182;
const PAD = { left: 38, right: 8, top: 10, bottom: 30 };
const BRIGHT = 18.35;
const FAINT = 19.85;

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const y = (magnitude: number) =>
  PAD.top + ((magnitude - BRIGHT) / (FAINT - BRIGHT)) * (H - PAD.top - PAD.bottom);

function frame(svg: Element, xLabel: string, ticks: [number, string][]): SVGGElement {
  const left = PAD.left;
  const bottom = H - PAD.bottom;
  const axes = [
    `<line class="fold-axis" x1="${left}" y1="${PAD.top}" x2="${left}" y2="${bottom}"/>`,
    `<line class="fold-axis" x1="${left}" y1="${bottom}" x2="${W - PAD.right}" y2="${bottom}"/>`,
    `<text class="fold-label" x="${left - 6}" y="${y(18.5) + 4}" text-anchor="end">${tr("18,5", "18.5")}</text>`,
    `<text class="fold-label" x="${left - 6}" y="${y(19.5) + 4}" text-anchor="end">${tr("19,5", "19.5")}</text>`,
    ...ticks.map(
      ([x, t]) =>
        `<text class="fold-label" x="${x}" y="${bottom + 15}" text-anchor="middle">${t}</text>`,
    ),
    `<text class="fold-label" x="${W - PAD.right}" y="${H - 1}" text-anchor="end">${xLabel}</text>`,
  ];
  svg.innerHTML = `${axes.join("")}<g></g>`;
  return svg.querySelector("g") as SVGGElement;
}

export function setupFold(): { show: () => void; hide: () => void } {
  const raw = element("#fold-raw");
  const folded = element("#fold-folded");
  const slider = element<HTMLInputElement>("#fold-period");
  const periodOut = element("#fold-period-out");
  const meter = element<HTMLElement>("#fold-meter");
  const use = element<HTMLButtonElement>("#fold-use");
  const out = element("#fold-out");
  const list = nights();
  const span = W - PAD.left - PAD.right;
  const lastDay = Math.max(...list.map((n) => n.day));
  const rawX = (day: number) => PAD.left + (day / (lastDay + 5)) * span;
  const foldX = (phase: number) => PAD.left + (phase / 2) * span;

  const rawDots = frame(
    raw,
    tr("dager", "days"),
    [0, 50, 100, 150].map((d) => [rawX(d), String(d)] as [number, string]),
  );
  rawDots.innerHTML = list
    .map((n) => `<circle class="fold-dot" r="3.5" cx="${rawX(n.day)}" cy="${y(n.magnitude)}"/>`)
    .join("");
  const foldDots = frame(
    folded,
    tr("fase (to runder)", "phase (two cycles)"),
    [0, 0.5, 1, 1.5, 2].map((p) => [foldX(p), fmt.format(p)] as [number, string]),
  );
  // the scatter when the fold is at its worst and its best, to scale the meter
  const worst = scatter(list, 27);
  const best = scatter(list, V1.days);

  function draw(): void {
    const period = Number(slider.value);
    periodOut.textContent = tr(`${fmt1.format(period)} dager`, `${fmt1.format(period)} days`);
    slider.setAttribute("aria-valuetext", periodOut.textContent);
    foldDots.innerHTML = list
      .map((n) => {
        const p = phaseOf(n.day, period);
        const cy = y(n.magnitude);
        return `<circle class="fold-dot" r="3.5" cx="${foldX(p)}" cy="${cy}"/><circle class="fold-dot" r="3.5" cx="${foldX(p + 1)}" cy="${cy}"/>`;
      })
      .join("");
    const s = scatter(list, period);
    const share = Math.max(0, Math.min(1, (worst - s) / (worst - best)));
    meter.style.width = `${Math.round(share * 100)}%`;
    meter.parentElement?.setAttribute("aria-valuenow", String(Math.round(share * 100)));
  }

  slider.addEventListener("input", draw);
  use.addEventListener("click", () => {
    const period = Number(slider.value);
    const ly = distanceFromPeriod(period);
    const truth = distanceFromPeriod(V1.days);
    const off = Math.round((100 * (ly - truth)) / truth);
    const near = Math.abs(period - V1.days) < 0.4;
    out.innerHTML = tr(
      `Perioden ${fmt1.format(period)} dager gir lysstyrke ${fmt2.format(leavitt(period))} (Leavitts lov). Sett herfra er den ${fmt1.format(V1.magnitude)}, så avstanden blir <b>${shortLightYears(ly)}</b>.${near ? " Treff!" : ` Det er ${off > 0 ? "+" : "−"}${Math.abs(off)} % fra svaret med riktig periode.`}<br><span class="muted">Hubble fant 31,4 dager i 1923 og sa 900 000 lysår. Han brukte en lov for feil slags cefeider, og støv vi ikke har regnet med her gjør stjernen svakere.</span>`,
      `The period of ${fmt1.format(period)} days gives a true brightness of ${fmt2.format(leavitt(period))} (Leavitt's law). Seen from here it is ${fmt1.format(V1.magnitude)}, so the distance is <b>${shortLightYears(ly)}</b>.${near ? " Spot on!" : ` That is ${off > 0 ? "+" : "−"}${Math.abs(off)} % from the answer with the right period.`}<br><span class="muted">Hubble found 31.4 days in 1923 and said 900,000 light years. He used a law for the wrong kind of Cepheid, and dust we have left out here makes the star fainter.</span>`,
    );
  });
  draw();
  return { show: draw, hide: () => undefined };
}

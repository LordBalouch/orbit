/* ORBIT, theme: the distance ladder, the exercise «Stretch the supernovae». Six light curves on
   one plot, and a slider that stretches them to the same width and moves their brightness by
   the same rule, until they lie on top of each other. */

import { EN, tr } from "../shared/language.ts";
import { SUPERNOVAE, distanceError, magnitude, spread } from "./phillips.ts";
import { fmt, fmt2 } from "./format.ts";

const W = 600;
const H = 250;
const LEFT = 46;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 214;
const FIRST_DAY = -15;
const LAST_DAY = 60;
const BRIGHT = -19.9;
const FAINT = -16.9;
/** Light for the broad, bright ones, dark for the narrow, faint ones. */
const COLORS = ["#c2410c", "#ea580c", "#f97316", "#fb923c", "#fdba74", "#fed7aa"];
const px = (day: number) =>
  LEFT + ((day - FIRST_DAY) / (LAST_DAY - FIRST_DAY)) * (W - LEFT - RIGHT);
const py = (m: number) => TOP + ((Math.min(m, FAINT) - BRIGHT) / (FAINT - BRIGHT)) * (BOTTOM - TOP);
const decimal = (n: number) => (EN ? String(n) : String(n).replace(".", ","));

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupPhillips(): { show: () => void; hide: () => void } {
  const svg = element("#sn-svg");
  const slider = element<HTMLInputElement>("#sn-share");
  const out = element("#sn-out");
  const axes = [
    `<line class="fold-axis" x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${BOTTOM}"/>`,
    `<line class="fold-axis" x1="${LEFT}" y1="${BOTTOM}" x2="${W - RIGHT}" y2="${BOTTOM}"/>`,
    ...[-10, 0, 10, 20, 30, 40, 50, 60].map(
      (d) =>
        `<text class="fold-label" x="${px(d)}" y="${BOTTOM + 14}" text-anchor="middle">${d}</text>`,
    ),
    `<text class="fold-label" x="${W - RIGHT}" y="${H - 4}" text-anchor="end">${tr("dager fra toppen", "days from the peak")}</text>`,
    ...[-19.5, -18.5, -17.5].map(
      (m) =>
        `<line class="stretch-grid" x1="${LEFT}" y1="${py(m)}" x2="${W - RIGHT}" y2="${py(m)}"/><text class="fold-label" x="${LEFT - 6}" y="${py(m) + 4}" text-anchor="end">${decimal(m).replace("-", "−")}</text>`,
    ),
    `<text class="fold-label" x="${LEFT + 6}" y="${TOP + 12}">${tr("ekte lysstyrke, lysere opp", "true brightness, brighter up")}</text>`,
  ].join("");

  function draw(): void {
    const share = Number(slider.value) / 100;
    const curves = SUPERNOVAE.map((sn, k) => {
      const points: string[] = [];
      for (let d = FIRST_DAY; d <= LAST_DAY; d += 1)
        points.push(
          `${points.length ? "L" : "M"}${px(d).toFixed(1)} ${py(magnitude(sn, d, share)).toFixed(1)}`,
        );
      return `<path class="sn-curve" stroke="${COLORS[k]}" d="${points.join("")}"/>`;
    }).join("");
    svg.innerHTML = `${axes}<clipPath id="sn-clip"><rect x="${LEFT}" y="${TOP}" width="${W - LEFT - RIGHT}" height="${BOTTOM - TOP}"/></clipPath><g clip-path="url(#sn-clip)">${curves}</g>`;
    const s = spread(share);
    const error = distanceError(s);
    const text = tr(
      `Rettet ${Math.round(share * 100)} %. Toppene spriker ${fmt2.format(s)} størrelsesklasser, som gir ± ${fmt.format(error * 100)} % i avstand.`,
      `Corrected ${Math.round(share * 100)} %. The peaks differ by ${fmt2.format(s)} magnitudes, which makes ± ${fmt.format(error * 100)} % in distance.`,
    );
    slider.setAttribute("aria-valuetext", text);
    out.innerHTML =
      share >= 0.99
        ? `${text}<br><span class="muted">${tr(
            "Slik ble supernovaene standardlys. Med dem fant to lag i 1998 at de fjerneste er svakere enn de skulle: utvidelsen går fortere og fortere. Det ga Nobelprisen i 2011.",
            "That is how the supernovae became standard candles. With them two teams found in 1998 that the furthest are fainter than they should be: the expansion is speeding up. That won the Nobel Prize in 2011.",
          )}</span>`
        : text;
  }
  slider.addEventListener("input", draw);
  draw();
  return { show: draw, hide: () => undefined };
}

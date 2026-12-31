/* ORBIT, theme: the distance ladder, the exercise «Which distance?»: a slider for the redshift,
   the four distances as bars, and how large a galaxy like ours looks, which turns around. */

import { tr } from "../shared/language.ts";
import { angleArcsec, fourDistances, smallestAt } from "./four.ts";
import { fmt, fmt1, fmt2, shortLightYears } from "./format.ts";

const GALAXY_LY = 100000;
const Z_LOW = 0.01;
const Z_HIGH = 20;
const LY_LOW = 1e7;
const LY_HIGH = 1e12;
const ANGLE_LOW = 1;
const ANGLE_HIGH = 300;
const logAt = (v: number, low: number, high: number) =>
  Math.log10(v / low) / Math.log10(high / low);
const zOf = (slider: number) => Z_LOW * (Z_HIGH / Z_LOW) ** (slider / 1000);

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

const NAMES = {
  now: ["Der den er nå", "Where it is now"],
  light: ["Hvor langt lyset reiste", "How far the light travelled"],
  brightness: ["Ut fra hvor svak den er", "From how faint it is"],
  size: ["Ut fra hvor stor den ser ut", "From how large it looks"],
} as const;

export function setupFour(): { show: () => void; hide: () => void } {
  const input = element<HTMLInputElement>("#four-z");
  const bars = element("#four-bars");
  const out = element("#four-out");
  const canvas = element<HTMLCanvasElement>("#four-plot");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const turn = smallestAt();
  // The curve, worked out once.
  const curve = Array.from({ length: 200 }, (_, k) => {
    const z = Z_LOW * (Z_HIGH / Z_LOW) ** (k / 199);
    return [z, angleArcsec(GALAXY_LY, z)] as const;
  });

  function plot(z: number): void {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const w = box.width;
    const h = box.height;
    const left = 46;
    const bottom = h - 30;
    const top = 26;
    const X = (zz: number) => left + (w - left - 12) * logAt(zz, Z_LOW, Z_HIGH);
    const Y = (a: number) => bottom - (bottom - top) * logAt(a, ANGLE_LOW, ANGLE_HIGH);
    ctx.clearRect(0, 0, w, h);
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "left";
    ctx.fillText(
      tr("hvor stor en galakse som vår ser ut (″)", "how large a galaxy like ours looks (″)"),
      left,
      14,
    );
    ctx.strokeStyle = "rgba(148,163,184,0.25)";
    ctx.textAlign = "right";
    for (const a of [1, 3, 10, 30, 100, 300]) {
      ctx.beginPath();
      ctx.moveTo(left, Y(a));
      ctx.lineTo(w - 12, Y(a));
      ctx.stroke();
      ctx.fillText(String(a), left - 6, Y(a) + 4);
    }
    ctx.textAlign = "center";
    for (const zz of [0.01, 0.1, 1, 10]) ctx.fillText(`z = ${fmt.format(zz)}`, X(zz), h - 10);
    ctx.strokeStyle = "#c4b5fd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    curve.forEach(([zz, a], k) => (k ? ctx.lineTo(X(zz), Y(a)) : ctx.moveTo(X(zz), Y(a))));
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "rgba(196,181,253,0.6)";
    ctx.beginPath();
    ctx.moveTo(X(turn), top);
    ctx.lineTo(X(turn), bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#c4b5fd";
    ctx.textAlign = "left";
    ctx.fillText(
      tr(`minst ved z ≈ ${fmt1.format(turn)}`, `smallest at z ≈ ${fmt1.format(turn)}`),
      X(turn) + 6,
      top + 12,
    );
    const a = angleArcsec(GALAXY_LY, z);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(X(z), Y(a), 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function update(): void {
    const z = zOf(Number(input.value));
    const d = fourDistances(z);
    bars.innerHTML = (Object.keys(NAMES) as (keyof typeof NAMES)[])
      .map((key) => {
        const share = Math.max(0, Math.min(1, logAt(d[key], LY_LOW, LY_HIGH))) * 100;
        return `<li class="four-${key}"><span>${tr(NAMES[key][0], NAMES[key][1])}</span><div class="four-track"><i style="width:${share}%"></i></div><b>${shortLightYears(d[key])}</b></li>`;
      })
      .join("");
    const angle = angleArcsec(GALAXY_LY, z);
    out.innerHTML =
      tr(
        `<b>z = ${z < 1 ? fmt2.format(z) : fmt1.format(z)}</b>: lyset er strukket ${fmt.format(z * 100)} %. En galakse på 100 000 lysår ser <b>${fmt.format(angle)}″</b> stor ut.`,
        `<b>z = ${z < 1 ? fmt2.format(z) : fmt1.format(z)}</b>: the light is stretched by ${fmt.format(z * 100)} %. A galaxy 100,000 light years across looks <b>${fmt.format(angle)}″</b> across.`,
      ) +
      (z > turn
        ? `<br><span class="muted">${tr(
            "Lenger ut enn dette ser galaksene større ut igjen: lyset dro da universet var lite, og de var nærmere oss.",
            "Further out than this the galaxies look larger again: the light left when the universe was small, and they were closer to us.",
          )}</span>`
        : "");
    plot(z);
  }

  input.addEventListener("input", update);
  addEventListener("resize", () => {
    if (!canvas.closest("[hidden]")) update();
  });
  return { show: update, hide() {} };
}

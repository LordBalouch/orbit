/* ORBIT, theme: sizes. The chart of size against mass, in a dialog: every thing with a mass as a
   dot, the black-hole line and the quantum line with the zones beyond them, and water's density
   for comparison. Hover a dot for its numbers, click it to go there; the same is in a table. */

import { tr } from "../shared/language.ts";
import { sizeLabel, sizeText, superscript, type Thing } from "./things.ts";
import { MASS, ballMass, blackHoleMass, horizonOf, massText, quantumMass } from "./mass.ts";

const X = [-36, 28] as const; // log10 of the size in metres
const Y = [-32, 56] as const; // log10 of the mass in kg
const HOLE = "#f43f5e";
const QUANTUM = "#8b5cf6";
const INK = "#cbd5e1";
const DIM = "#64748b";
const SURFACE = "#06121f";
/** Dots that always carry their name, when there is room. */
const NAMED = new Set([
  "electron",
  "proton",
  "person",
  "earth",
  "sun",
  "neutron-star",
  "milky-way",
  "universe",
  "planck",
]);
const LIMIT = new Set(["electron", "quark"]);

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;

/** What the card of the chart says about a thing. */
export function massSentence(thing: Thing): string {
  const kg = MASS[thing.key];
  if (kg === undefined)
    return tr(
      `${thing.name} har ingen egen masse i diagrammet.`,
      `${thing.name} has no mass of its own in the chart.`,
    );
  const horizon = horizonOf(kg);
  const head = `${thing.name}: ${sizeLabel(thing)}, ${massText(kg)}.`;
  if (thing.key === "universe")
    return `${head} ${tr(
      "Den ligger over linjen for svarte hull, men universet er ikke et svart hull: det utvider seg, og har ingen utside å falle inn fra.",
      "It lies above the black-hole line, but the universe is not a black hole: it is expanding, and has no outside to fall in from.",
    )}`;
  if (thing.kind === "bh")
    return `${head} ${tr("Et svart hull ligger på linjen: horisonten er så stor som massen gjør den.", "A black hole lies on the line: its horizon is as big as its mass makes it.")}`;
  if (LIMIT.has(thing.key))
    return `${head} ${tr(
      "Den ligger dypt under kvantelinjen: så lett at kvantefysikken gjør den uskarp, og «størrelsen» er bare en grense.",
      'It lies far below the quantum line: so light that quantum physics blurs it, and its "size" is only a limit.',
    )}`;
  if (thing.key === "planck")
    return `${head} ${tr("Her møtes linjene: Plancklengden og Planckmassen, der både tyngdekraft og kvantefysikk teller.", "Here the lines meet: the Planck length and the Planck mass, where both gravity and quantum physics count.")}`;
  return `${head} ${tr(
    `Klemt sammen til et svart hull ville den vært ${sizeText(horizon)} på tvers.`,
    `Squeezed into a black hole it would be ${sizeText(horizon)} across.`,
  )}`;
}

export function setupMassChart(
  things: readonly Thing[],
  pick: (i: number) => void,
): (focus: number) => void {
  const overlay = $<HTMLElement>("#mass");
  const canvas = $<HTMLCanvasElement>("#mass-chart");
  const tip = $<HTMLElement>("#mass-tip");
  const sentence = $<HTMLElement>("#mass-text");
  const table = $<HTMLElement>("#mass-table");
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  const dots = things
    .map((thing, i) => ({ thing, i, kg: MASS[thing.key] }))
    .filter((d): d is { thing: Thing; i: number; kg: number } => d.kg !== undefined);
  let focus = 0;
  let w = 0;
  let h = 0;
  const pad = { l: 64, r: 16, t: 14, b: 40 };
  const px = (size: number) =>
    pad.l + ((Math.log10(size) - X[0]) / (X[1] - X[0])) * (w - pad.l - pad.r);
  const py = (kg: number) =>
    h - pad.b - ((Math.log10(kg) - Y[0]) / (Y[1] - Y[0])) * (h - pad.t - pad.b);

  table.innerHTML = `<table class="sz-units"><thead><tr><th>${tr("Ting", "Thing")}</th><th>${tr("Størrelse", "Size")}</th><th>${tr("Masse", "Mass")}</th></tr></thead><tbody>${dots
    .map(
      (d) =>
        `<tr><td><button type="button" class="link" data-mass-go="${d.i}">${d.thing.name}</button></td><td class="mono">${sizeLabel(d.thing)}</td><td class="mono">${massText(d.kg)}</td></tr>`,
    )
    .join("")}</tbody></table>`;

  function line(f: (d: number) => number) {
    g.beginPath();
    for (let e = X[0]; e <= X[1]; e += 0.5) {
      const d = 10 ** e;
      const x = px(d);
      const y = py(f(d));
      if (e === X[0]) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  }

  function draw(): void {
    const width = Math.min(760, Math.round(innerWidth * 0.86));
    w = width;
    h = Math.round(Math.min(width * 0.62, innerHeight * 0.5));
    const ratio = devicePixelRatio || 1;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = SURFACE;
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(pad.l, pad.t, w - pad.l - pad.r, h - pad.t - pad.b);
    g.clip();

    // The zones beyond the two lines.
    line(blackHoleMass);
    g.lineTo(px(10 ** X[1]), 0);
    g.lineTo(px(10 ** X[0]), 0);
    g.closePath();
    g.fillStyle = "rgba(244, 63, 94, 0.1)";
    g.fill();
    line(quantumMass);
    g.lineTo(px(10 ** X[1]), h);
    g.lineTo(px(10 ** X[0]), h);
    g.closePath();
    g.fillStyle = "rgba(139, 92, 246, 0.12)";
    g.fill();

    // The grid: a line every eight powers of ten.
    g.strokeStyle = "rgba(148, 163, 184, 0.12)";
    g.lineWidth = 1;
    for (let e = X[0] + 4; e < X[1]; e += 8) {
      g.beginPath();
      g.moveTo(px(10 ** e), 0);
      g.lineTo(px(10 ** e), h);
      g.stroke();
    }
    for (let e = Y[0] + 4; e < Y[1]; e += 8) {
      g.beginPath();
      g.moveTo(0, py(10 ** e));
      g.lineTo(w, py(10 ** e));
      g.stroke();
    }

    g.lineWidth = 2;
    line(blackHoleMass);
    g.strokeStyle = HOLE;
    g.stroke();
    line(quantumMass);
    g.strokeStyle = QUANTUM;
    g.stroke();
    g.setLineDash([4, 4]);
    g.lineWidth = 1.5;
    line((d) => ballMass(d, 1000));
    g.strokeStyle = DIM;
    g.stroke();
    g.setLineDash([]);

    // The lines' names, in text ink with a stroke of their colour.
    g.font = "12px system-ui, sans-serif";
    const tag = (text: string, color: string, x: number, y: number) => {
      g.fillStyle = color;
      g.fillRect(x, y - 5, 12, 3);
      g.fillStyle = INK;
      g.fillText(text, x + 16, y);
    };
    tag(
      tr("Svarte hull: tyngre er umulig", "Black holes: heavier is impossible"),
      HOLE,
      px(1e-30),
      py(blackHoleMass(1e-30)) - 18,
    );
    tag(
      tr("Kvantegrensen: lettere blir uskarpt", "Quantum limit: lighter is blurred"),
      QUANTUM,
      px(1e-33),
      py(quantumMass(1e-33)) + 30,
    );
    g.fillStyle = DIM;
    // The dashed line's name in the empty corner up to the left, with a dashed sample.
    g.fillStyle = DIM;
    for (const dx of [0, 7]) g.fillRect(pad.l + 10 + dx, pad.t + 11, 4, 2);
    g.fillStyle = INK;
    g.fillText(tr("Tetthet som vann", "Density of water"), pad.l + 26, pad.t + 15);

    // The dots, with a ring of the surface so they part where they overlap.
    const named: [number, number][] = [];
    for (const d of dots) {
      const x = px(d.thing.size);
      const y = py(d.kg);
      const on = d.i === focus;
      g.beginPath();
      g.arc(x, y, on ? 6 : 4, 0, Math.PI * 2);
      g.lineWidth = 2;
      g.strokeStyle = SURFACE;
      g.stroke();
      if (LIMIT.has(d.thing.key)) {
        g.strokeStyle = on ? "#22d3ee" : INK;
        g.lineWidth = 1.5;
        g.stroke();
      } else {
        g.fillStyle = on ? "#22d3ee" : INK;
        g.fill();
      }
      if (!on && !NAMED.has(d.thing.key)) continue;
      const label = LIMIT.has(d.thing.key) ? `< ${d.thing.name}` : d.thing.name;
      if (named.some(([u, v]) => Math.abs(u - x) < 90 && Math.abs(v - y) < 14) && !on) continue;
      named.push([x, y]);
      g.fillStyle = on ? "#e0faff" : INK;
      g.font = on ? "600 12px system-ui, sans-serif" : "11px system-ui, sans-serif";
      // Near the right edge the name goes on the left of its dot.
      const left = x > w - pad.r - 130;
      g.textAlign = left ? "right" : "left";
      g.fillText(label, left ? x - 9 : x + 8, y + 4);
      g.textAlign = "left";
    }
    g.restore();

    // The axes.
    g.fillStyle = DIM;
    g.font = "11px system-ui, sans-serif";
    g.textAlign = "center";
    for (let e = X[0] + 4; e < X[1]; e += 8)
      g.fillText(`10${superscript(e)} m`, px(10 ** e), h - pad.b + 16);
    g.fillStyle = INK;
    g.fillText(tr("Størrelse →", "Size →"), (pad.l + w - pad.r) / 2, h - 6);
    g.textAlign = "right";
    g.fillStyle = DIM;
    for (let e = Y[0] + 4; e < Y[1]; e += 8)
      g.fillText(`10${superscript(e)} kg`, pad.l - 6, py(10 ** e) + 4);
    g.save();
    g.translate(14, (pad.t + h - pad.b) / 2);
    g.rotate(-Math.PI / 2);
    g.textAlign = "center";
    g.fillStyle = INK;
    g.fillText(tr("Masse →", "Mass →"), 0, 0);
    g.restore();
    g.textAlign = "left";
    sentence.textContent = massSentence(things[focus]);
  }

  /** The dot under the pointer, if any within reach. */
  function hit(e: MouseEvent) {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best: (typeof dots)[number] | null = null;
    let reach = 14;
    for (const d of dots) {
      const dist = Math.hypot(px(d.thing.size) - x, py(d.kg) - y);
      if (dist < reach) {
        reach = dist;
        best = d;
      }
    }
    return { best, x, y };
  }

  canvas.addEventListener("mousemove", (e) => {
    const { best, x, y } = hit(e);
    canvas.style.cursor = best ? "pointer" : "default";
    tip.hidden = !best;
    if (!best) return;
    tip.innerHTML = `<b>${best.thing.name}</b><br>${sizeLabel(best.thing)}<br>${massText(best.kg)}`;
    tip.style.left = `${canvas.offsetLeft + Math.min(x + 14, w - 180)}px`;
    tip.style.top = `${canvas.offsetTop + y + 12}px`;
  });
  canvas.addEventListener("mouseleave", () => {
    tip.hidden = true;
  });
  canvas.addEventListener("click", (e) => {
    const { best } = hit(e);
    if (!best) return;
    overlay.hidden = true;
    pick(best.i);
  });
  overlay.addEventListener("click", (e) => {
    const from = e.target as Element;
    const go = from.closest<HTMLElement>("[data-mass-go]");
    if (go) {
      overlay.hidden = true;
      pick(Number(go.dataset.massGo));
    } else if (from === overlay || from.closest("[data-close]")) overlay.hidden = true;
  });
  addEventListener("resize", () => {
    if (!overlay.hidden) draw();
  });

  return (next: number) => {
    focus = next;
    overlay.hidden = false;
    draw();
  };
}

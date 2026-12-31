/* ORBIT, theme: the distance ladder, the exercise «Radar to Venus». Send a pulse, watch it go
   out and come back, and stop the clock when the echo shows on the screen. The clock runs twenty
   times faster than real time, so the 4.6 minutes out and back take 14 seconds. */

import { tr } from "../shared/language.ts";
import { AU_KM, echoKm, echoSeconds } from "./ladder.ts";
import { RADAR_SPEEDUP, VENUS_NEAREST_KM, auFromVenus } from "./radar.ts";
import { fmt, fmt1 } from "./format.ts";

const SCREEN_SECONDS = 360;

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupRadar(): { show: () => void; hide: () => void } {
  const canvas = element<HTMLCanvasElement>("#radar");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const send = element<HTMLButtonElement>("#radar-send");
  const stop = element<HTMLButtonElement>("#radar-stop");
  const clock = element("#radar-clock");
  const out = element("#radar-out");
  const echo = echoSeconds(VENUS_NEAREST_KM);

  /** When the pulse left, in page time (ms), and the time stopped (s), or null. */
  let sentAt: number | null = null;
  let stoppedAt: number | null = null;
  let running = false;
  let width = 0;
  let height = 0;

  const elapsed = (now: number) =>
    sentAt === null ? 0 : Math.min(SCREEN_SECONDS, ((now - sentAt) / 1000) * RADAR_SPEEDUP);

  function resize(): void {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function text(
    s: string,
    x: number,
    y: number,
    color = "#94a3b8",
    align: CanvasTextAlign = "left",
  ): void {
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  }

  function draw(now: number): void {
    ctx.fillStyle = "#03060f";
    ctx.fillRect(0, 0, width, height);
    const t = stoppedAt ?? elapsed(now);
    // Top: the Earth, Venus, and the pulse between them (not to scale).
    const y = height * 0.3;
    const ex = 50;
    const vx = width - 50;
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.arc(ex, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(vx, y, 12, 0, Math.PI * 2);
    ctx.fill();
    text(tr("Jorda (Goldstone)", "Earth (Goldstone)"), ex - 22, y + 42);
    text("Venus", vx, y + 32, "#fde68a", "center");
    if (sentAt !== null && t < echo) {
      const along = t < echo / 2 ? t / (echo / 2) : 2 - t / (echo / 2);
      const px = ex + 22 + (vx - 12 - ex - 22) * along;
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, y, 10, -0.7, 0.7);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    // Bottom: the receiver's screen, time across, the echo as a blip.
    const x0 = 20;
    const x1 = width - 20;
    const base = height - 40;
    const X = (s: number) => x0 + ((x1 - x0) * s) / SCREEN_SECONDS;
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.strokeRect(x0, height * 0.55, x1 - x0, base - height * 0.55 + 10);
    for (let s = 0; s <= SCREEN_SECONDS; s += 60) {
      text(`${s} s`, X(s), base + 26, "#64748b", "center");
      ctx.fillStyle = "rgba(148,163,184,0.25)";
      ctx.fillRect(X(s), height * 0.55, 1, base - height * 0.55 + 10);
    }
    ctx.strokeStyle = "#4ade80";
    ctx.beginPath();
    for (let s = 0; s <= t; s += 0.5) {
      const blip = Math.exp(-(((s - echo) / 1.2) ** 2)) * 60 + Math.exp(-((s / 1.2) ** 2)) * 60;
      const noise = Math.sin(s * 12.9898) * 43758.5453;
      const jitter = (noise - Math.floor(noise) - 0.5) * 6;
      const py = base - blip - jitter;
      if (s === 0) ctx.moveTo(X(s), py);
      else ctx.lineTo(X(s), py);
    }
    ctx.stroke();
    if (sentAt !== null) {
      ctx.fillStyle = stoppedAt === null ? "#e2e8f0" : "#fde68a";
      ctx.fillRect(X(t), height * 0.55, 1.5, base - height * 0.55 + 10);
    }
    text(tr("mottakeren", "the receiver"), x0, height * 0.55 - 8);
  }

  function frame(now: number): void {
    if (!running) return;
    const t = stoppedAt ?? elapsed(now);
    clock.textContent = `${fmt1.format(t)} s`;
    if (sentAt !== null && stoppedAt === null && t >= SCREEN_SECONDS) finish(SCREEN_SECONDS);
    draw(now);
    requestAnimationFrame(frame);
  }

  function finish(t: number): void {
    stoppedAt = t;
    stop.disabled = true;
    send.disabled = false;
    const venus = echoKm(t);
    const au = auFromVenus(venus);
    const off = ((au - AU_KM) / AU_KM) * 100;
    out.innerHTML =
      tr(
        `Du stoppet på <b>${fmt1.format(t)} s</b>. Da er Venus <b>${fmt.format(venus / 1e6)} millioner km</b> unna, og sola <b>${fmt.format(au / 1e6)} millioner km</b>.`,
        `You stopped at <b>${fmt1.format(t)} s</b>. Then Venus is <b>${fmt.format(venus / 1e6)} million km</b> away, and the Sun <b>${fmt.format(au / 1e6)} million km</b>.`,
      ) +
      `<br><span class="muted">${tr(
        `Ekkoet kom etter ${fmt1.format(echo)} s, så du bommet med ${fmt1.format(Math.abs(off))} %. Hvert tidels sekund er 15 000 km i avstanden til Venus. Radarene i 1961 tok tiden på mikrosekundet og fikk avstanden til sola rundt 500 km nær.`,
        `The echo came after ${fmt1.format(echo)} s, so you were ${fmt1.format(Math.abs(off))} % off. Each tenth of a second is 15,000 km in the distance to Venus. The radars in 1961 timed it to the microsecond and got the distance to the Sun to within about 500 km.`,
      )}</span>`;
    stop.blur();
    send.focus();
  }

  send.addEventListener("click", () => {
    sentAt = performance.now();
    stoppedAt = null;
    send.disabled = true;
    stop.disabled = false;
    out.innerHTML = tr(
      "Pulsen er på vei. Stopp klokka når ekkoet dukker opp på skjermen.",
      "The pulse is on its way. Stop the clock when the echo shows on the screen.",
    );
    stop.focus();
  });
  stop.addEventListener("click", () => {
    if (sentAt !== null && stoppedAt === null) finish(elapsed(performance.now()));
  });
  addEventListener("resize", () => {
    if (running) resize();
  });

  return {
    show() {
      running = true;
      resize();
      requestAnimationFrame(frame);
    },
    hide() {
      running = false;
    },
  };
}

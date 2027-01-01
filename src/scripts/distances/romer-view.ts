/* ORBIT, theme: the distance ladder, the exercise «Rømer and Io». A slider moves the Earth along
   its orbit from opposition, a drawing shows the light from Jupiter to us, and each press times an
   eclipse of Io, with the half minute of slop a telescope in 1676 had. The mean of the
   measurements gives the speed of light. */

import { tr } from "../shared/language.ts";
import { AU_KM } from "./ladder.ts";
import {
  SYNODIC_DAYS,
  delaySeconds,
  distanceAu,
  huygensKms,
  positions,
  speedFrom,
  visible,
} from "./romer.ts";
import { fmt, fmt0, fmt2 } from "./format.ts";

/** How much a single timing of an eclipse can be off (seconds, one standard deviation). */
const TIMING_S = 30;
const SVG = "http://www.w3.org/2000/svg";

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function gauss(): number {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}
const minSec = (s: number) => {
  const sign = s < 0 ? "−" : "";
  const a = Math.abs(Math.round(s));
  return `${sign}${Math.floor(a / 60)} min ${a % 60} s`;
};

export function setupRomer(): { show: () => void; hide: () => void } {
  const picture = element("#romer-svg");
  const slider = element<HTMLInputElement>("#romer-day");
  const dayOut = element("#romer-day-out");
  const now = element("#romer-now");
  const time = element<HTMLButtonElement>("#romer-time");
  const clear = element<HTMLButtonElement>("#romer-clear");
  const list = element("#romer-list");
  const out = element("#romer-out");
  slider.max = String(Math.round(SYNODIC_DAYS));

  const node = (name: string, attrs: Record<string, string | number>) => {
    const el = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    picture.append(el);
    return el;
  };
  node("circle", { r: 1, class: "romer-orbit" });
  node("circle", { r: 5.2044, class: "romer-orbit" });
  const light = node("line", { class: "romer-light" });
  node("circle", { r: 0.38, class: "romer-sun" });
  const earth = node("circle", { r: 0.2, class: "romer-earth" });
  const jupiter = node("circle", { r: 0.36, class: "romer-jupiter" });
  const io = node("circle", { r: 0.1, class: "romer-io" });
  const earthName = node("text", { class: "romer-name" });
  earthName.textContent = tr("Jorda", "Earth");
  const jupiterName = node("text", { class: "romer-name" });
  jupiterName.textContent = "Jupiter";

  /** Each timing: the day, the extra distance (km) and the delay measured (s). */
  const timings: { day: number; km: number; s: number }[] = [];
  const day = () => Number(slider.value);

  function draw(): void {
    const d = day();
    const { earth: e, jupiter: j } = positions(d);
    const seen = visible(d);
    // y grows downward on screen, so flip it to keep the orbits anticlockwise
    earth.setAttribute("cx", String(e[0]));
    earth.setAttribute("cy", String(-e[1]));
    jupiter.setAttribute("cx", String(j[0]));
    jupiter.setAttribute("cy", String(-j[1]));
    const a = d / 1.769;
    io.setAttribute("cx", String(j[0] + 0.7 * Math.cos(a * 2 * Math.PI)));
    io.setAttribute("cy", String(-j[1] - 0.7 * Math.sin(a * 2 * Math.PI)));
    light.setAttribute("x1", String(j[0]));
    light.setAttribute("y1", String(-j[1]));
    light.setAttribute("x2", String(e[0]));
    light.setAttribute("y2", String(-e[1]));
    light.classList.toggle("hidden-by-sun", !seen);
    // the names sit outward from the Sun, so they never cover it
    earthName.setAttribute("x", String(e[0] * 1.7));
    earthName.setAttribute("y", String(-e[1] * 1.7 + 0.15));
    jupiterName.setAttribute("x", String(Math.max(-5.4, Math.min(5.4, j[0]))));
    jupiterName.setAttribute("y", String(-j[1] - 0.6));

    const au = distanceAu(d);
    const extra = (au - distanceAu(0)) * AU_KM;
    dayOut.textContent = tr(`${d} dager`, `${d} days`);
    slider.setAttribute(
      "aria-valuetext",
      tr(`${d} dager etter opposisjonen`, `${d} days after opposition`),
    );
    now.textContent = seen
      ? tr(
          `Jorda–Jupiter: ${fmt2.format(au)} AU, ${fmt.format(extra / 1e6)} mill. km lenger enn ved opposisjonen.`,
          `Earth–Jupiter: ${fmt2.format(au)} AU, ${fmt.format(extra / 1e6)} million km further than at opposition.`,
        )
      : tr(
          "Jupiter står for nær Sola på himmelen. Du ser ingen formørkelser nå.",
          "Jupiter is too close to the Sun in the sky. You can see no eclipses now.",
        );
    time.disabled = !seen || d < 1;
  }

  function report(): void {
    clear.disabled = timings.length === 0;
    list.innerHTML = timings
      .slice(-6)
      .map(
        (t) =>
          `<li class="mono">${tr(`dag ${t.day}`, `day ${t.day}`)}: ${fmt.format(t.km / 1e6)} ${tr("mill. km", "million km")}, ${minSec(t.s)} ${tr("for sent", "late")}</li>`,
      )
      .join("");
    if (timings.length === 0) {
      out.textContent = tr(
        "Flytt Jorda bort fra opposisjonen og ta tiden på noen formørkelser.",
        "Move the Earth away from opposition and time a few eclipses.",
      );
      return;
    }
    const km = timings.reduce((sum, t) => sum + t.km, 0);
    const s = timings.reduce((sum, t) => sum + t.s, 0);
    if (s <= 0) {
      out.textContent = tr(
        "Forsinkelsen drukner i målefeilen. Gå lenger fra opposisjonen.",
        "The delay drowns in the error. Go further from opposition.",
      );
      return;
    }
    const c = speedFrom(km, s);
    const across = ((2 * AU_KM) / c / 60).toFixed(1).replace(".", tr(",", "."));
    out.innerHTML = tr(
      `Lysfarten: ${fmt.format(km / 1e6)} mill. km delt på ${fmt0.format(s)} s = <b>${fmt0.format(c)} km/s</b>. Det gir ${across} minutter over hele jordbanen.<br><span class="muted">Rømer sa 22 minutter. Huygens brukte Cassinis avstand til sola og fikk rundt ${fmt.format(huygensKms())} km/s. I dag: 16,6 minutter og 299 792 km/s.</span>`,
      `The speed of light: ${fmt.format(km / 1e6)} million km over ${fmt0.format(s)} s = <b>${fmt0.format(c)} km/s</b>. That makes ${across} minutes across the Earth's orbit.<br><span class="muted">Rømer said 22 minutes. Huygens used Cassini's distance to the Sun and got about ${fmt.format(huygensKms())} km/s. Today: 16.6 minutes and 299,792 km/s.</span>`,
    );
  }

  slider.addEventListener("input", draw);
  time.addEventListener("click", () => {
    const d = day();
    timings.push({
      day: d,
      km: (distanceAu(d) - distanceAu(0)) * AU_KM,
      s: delaySeconds(d) + TIMING_S * gauss(),
    });
    report();
  });
  clear.addEventListener("click", () => {
    timings.length = 0;
    report();
    time.focus();
  });
  draw();
  report();
  return { show: draw, hide: () => undefined };
}

/* ORBIT level 5: «Kannibalen i midten». A galaxy that moves through the dark matter of a cluster
   pulls a wake behind it, and the wake pulls it back: dynamical friction. In a cluster with a
   flat rotation speed v_c the orbit shrinks as r² falls linearly, and the galaxy reaches the
   middle after t = 1.17 r² v_c / (G M ln Λ) (Binney and Tremaine, eq. 8.13), here with
   v_c = 1,400 km/s (a cluster like Coma) and ln Λ = 3. Only heavy galaxies near the middle sink
   within the age of the universe; they feed the giant galaxy in the middle, such as IC 1101 in
   Abell 2029, one of the largest galaxies known. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** kpc (km/s)² per solar mass. */
const G = 4.30091e-6;
const VC = 1400; // km/s
const LN_LAMBDA = 3;
/** Gyr per kpc/(km/s). */
const GYR = 0.9778;
const AGE = 13.8;
const KPC_PER_KMS_GYR = 1.0227; // kpc per Gyr for 1 km/s

/** Time to sink to the middle, Gyr, from r kpc for a galaxy of M solar masses. */
export const sinkTime = (r: number, mass: number): number =>
  ((1.17 * r * r * VC) / (G * mass * LN_LAMBDA)) * GYR;

/** The distance after t Gyr (r² falls linearly). */
export const radiusAt = (r0: number, t: number, tSink: number): number =>
  t >= tSink ? 0 : r0 * Math.sqrt(1 - t / tSink);

/** Sliders 0–100 on log scales: mass 10¹⁰–10¹³ suns, distance 30–1,000 kpc. */
export const cannibalMass = (s: number): number => 10 ** (10 + (3 * s) / 100);
export const cannibalRadius = (s: number): number => 30 * (1000 / 30) ** (s / 100);

export interface Meal {
  r0: number;
  mass: number;
  t: number;
  angle: number;
  /** the trail of the last positions, kpc */
  trail: number[];
}

export const createMeal = (r0: number, mass: number): Meal => ({
  r0,
  mass,
  t: 0,
  angle: 0,
  trail: [],
});

/** Moves the meal on by dt Gyr. */
export function stepMeal(m: Meal, dt: number): void {
  const tSink = sinkTime(m.r0, m.mass);
  const r = radiusAt(m.r0, m.t, tSink);
  if (r > 0) m.angle += ((VC * KPC_PER_KMS_GYR) / Math.max(r, 5)) * dt;
  m.t += dt;
  const r2 = radiusAt(m.r0, m.t, tSink);
  m.trail.push(r2 * Math.cos(m.angle), r2 * Math.sin(m.angle));
  if (m.trail.length > 400) m.trail.splice(0, 2);
}

/** Paints the cluster's middle, the giant, and the meal spiralling in. */
export function paintMeal(ctx: CanvasRenderingContext2D, m: Meal, size: number): void {
  const reach = Math.max(m.r0, 60) * 1.1;
  const px = (v: number) => size / 2 + (v / reach) * (size / 2);
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, size, size);
  const eaten = m.t >= sinkTime(m.r0, m.mass);
  const giant = (eaten ? 34 : 26) * Math.min(1.6, Math.max(0.6, 60 / reach + 0.5));
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, giant);
  glow.addColorStop(0, "rgba(254,243,199,1)");
  glow.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, giant, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = "rgba(147,197,253,0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let k = 0; k < m.trail.length; k += 2) {
    const x = px(m.trail[k]);
    const y = px(m.trail[k + 1]);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (!eaten && m.trail.length >= 2) {
    const n = m.trail.length;
    ctx.fillStyle = "#93c5fd";
    ctx.beginPath();
    ctx.arc(px(m.trail[n - 2]), px(m.trail[n - 1]), 6, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.85)";
  ctx.textAlign = "left";
  ctx.fillText(
    `${fmt1.format(m.t)} ${tr("milliarder år", "billion years")}${eaten ? tr(" · spist", " · eaten") : ""}`,
    14,
    28,
  );
}

/** The live numbers. */
export function cannibalOut(r0: number, mass: number): string {
  const t = sinkTime(r0, mass);
  const e = Math.floor(Math.log10(mass));
  return `<table class="travel">
      <tr><td>${tr("Galaksen veier", "The galaxy weighs")}</td><td>${fmt1.format(mass / 10 ** e)}·10<sup>${e}</sup> ${tr("solmasser", "solar masses")}</td></tr>
      <tr><td>${tr("Avstand fra midten", "Distance from the middle")}</td><td>${fmt.format(r0 * 3.26)} ${tr("tusen lysår", "thousand light years")}</td></tr>
      <tr><td>${tr("Tid til den er spist", "Time until it is eaten")}</td><td><b>${t >= 1000 ? tr("over tusen milliarder år", "over a trillion years") : `${fmt1.format(t)} ${tr("milliarder år", "billion years")}`}</b></td></tr>
    </table>
    <p class="${t <= AGE ? "warn" : "muted"}">${
      t <= AGE
        ? tr(
            "Den blir spist før universet er like gammelt som nå.",
            "It is eaten in less than the present age of the universe.",
          )
        : tr(
            `Det tar ${fmt.format(t / AGE)} ganger universets alder. Den slipper unna, for nå.`,
            `It takes ${fmt.format(t / AGE)} times the age of the universe. It gets away, for now.`,
          )
    }</p>`;
}

/** The box. */
export function cannibalHtml(massS: number, radiusS: number, playing: boolean): string {
  const mass = cannibalMass(massS);
  const r0 = cannibalRadius(radiusS);
  return `<div class="kicker spaced">${tr("Kannibalen i midten", "The cannibal in the middle")}</div>
    <p class="muted">${tr(
      "En galakse som farer gjennom den mørke materien i en hop, drar et kjølvann etter seg, og kjølvannet drar den tilbake. Den mister fart og spiralerer inn mot kjempegalaksen i midten, som spiser den. Velg hvor tung galaksen er og hvor langt ute den starter.",
      "A galaxy that rushes through the dark matter of a cluster pulls a wake behind it, and the wake pulls it back. It loses speed and spirals in towards the giant galaxy in the middle, which eats it. Choose how heavy the galaxy is and how far out it starts.",
    )}</p>
    <canvas class="cn-sim" width="440" height="440"></canvas>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="cannibal-play">${playing ? "❚❚" : tr("▶ Slipp galaksen", "▶ Let the galaxy go")}</button>
    </div>
    <label class="roche-slider">${tr("Masse", "Mass")}
      <input type="range" data-cannibal="mass" min="0" max="100" value="${massS}"/></label>
    <label class="roche-slider">${tr("Avstand fra midten", "Distance from the middle")}
      <input type="range" data-cannibal="radius" min="0" max="100" value="${radiusS}"/></label>
    <div data-cannibal-out>${cannibalOut(r0, mass)}</div>
    <p class="note">${tr(
      "Dynamisk friksjon, t = 1,17 r² v<sub>c</sub> / (G M ln Λ) (Binney og Tremaine), med v<sub>c</sub> = 1 400 km/s som i Comahopen og ln Λ = 3. Galakser i hoper mister mye av den mørke materien sin på veien, så de veier mindre enn de gjorde. Kjempegalaksene i midten av hopene er bygd slik; IC 1101 i Abell 2029 er en av de største galaksene vi kjenner.",
      "Dynamical friction, t = 1.17 r² v<sub>c</sub> / (G M ln Λ) (Binney and Tremaine), with v<sub>c</sub> = 1,400 km/s as in the Coma Cluster and ln Λ = 3. Galaxies in clusters lose much of their dark matter on the way, so they weigh less than they did. The giant galaxies in the middle of clusters are built like this; IC 1101 in Abell 2029 is one of the largest galaxies we know.",
    )}</p>`;
}

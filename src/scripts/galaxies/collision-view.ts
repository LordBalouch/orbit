/* ORBIT level 4: the collision with Andromeda on the page. The simulation is in collision.ts;
   this runs it, shows it in the scene and the side panel, and keeps both galaxies in view. */

import { tr } from "../shared/language.ts";
import { type Label, type Labeller, element, escapeHtml, facts, fmt1 } from "../shared/explorer.ts";
import {
  ANDROMEDA,
  MILKY_WAY,
  type Centres,
  type Stars,
  type Vector,
  centres,
  discs,
  stepStars,
} from "./collision.ts";
import type { GalaxyScene } from "./scene.ts";
import { distanceText, kpcShort } from "./words.ts";

const STEP = 0.002; // Gyr per step
const SPEED = 0.3; // Gyr per second
export const END = 10; // Gyr in all
/** Andromeda's sideways speed (km/s), and who measured it. */
export const SIDEWAYS: readonly (readonly [number, string])[] = [
  [76, "Gaia 2025"],
  [17, "Hubble 2012"],
];
const TOTAL_MASS = MILKY_WAY.m + ANDROMEDA.m;

const gyrText = (t: number) => `${fmt1.format(t)} ${tr("milliarder år", "billion years")}`;
const inGyr = (t: number) => tr(`om ${gyrText(t)}`, `in ${gyrText(t)}`);
const kpcText = (kpc: number) => distanceText(kpc / 1000);

/** kpc to Mpc. */
const mpc = (c: Vector) => [c[0] / 1000, c[1] / 1000, c[2] / 1000] as const;

export class CollisionView {
  on = false;
  running = false;
  /** Whether the camera zooms by itself. */
  auto = true;
  /** Andromeda's sideways speed, km/s. */
  sideways = SIDEWAYS[0][0];
  /** Gyr from now. */
  t = 0;
  private readonly scene: GalaxyScene;
  private readonly panel: HTMLElement;
  private readonly andromeda: Vector;
  private readonly simulations = new Map<number, Centres>();
  private simulation: Centres | null = null;
  private stars: Stars | null = null;
  private due = 0;
  private last = 0;
  private readonly labels: Label[];
  private readonly labeller: Labeller;
  // The two centres and their centre of mass (kpc), reused each frame.
  private readonly a: Vector = [0, 0, 0];
  private readonly b: Vector = [0, 0, 0];
  private readonly middle: Vector = [0, 0, 0];

  /** andromeda: its position, galactic kpc. */
  constructor(scene: GalaxyScene, labeller: Labeller, andromeda: Vector, names: readonly string[]) {
    this.scene = scene;
    this.labeller = labeller;
    this.panel = element("#side");
    this.andromeda = andromeda;
    this.labels = names.map((name, k) => ({ el: labeller.make(name, k < 2 ? "sun" : "planet") }));
  }

  /** Where the camera should look at the start: their centre of mass, Mpc. */
  centreOfMass(): Vector {
    const c = MILKY_WAY.centre;
    return [0, 1, 2].map(
      (k) => (c[k] * MILKY_WAY.m + this.andromeda[k] * ANDROMEDA.m) / TOTAL_MASS / 1000,
    ) as Vector;
  }

  /** Turn it on, at a sideways speed; returns whether it started again. */
  enter(sideways: number): boolean {
    const restart = !this.on || sideways !== this.sideways;
    this.on = true;
    this.sideways = sideways;
    if (restart) this.reset(true);
    this.scene.showCollision(true);
    return restart;
  }

  leave(): void {
    this.on = false;
    this.running = false;
    this.scene.showCollision(false);
  }

  reset(play = false): void {
    let simulation = this.simulations.get(this.sideways);
    if (!simulation) {
      simulation = centres(this.andromeda, this.sideways, END);
      this.simulations.set(this.sideways, simulation);
    }
    this.simulation = simulation;
    this.stars = discs(simulation, 6000, 8000);
    if (!this.scene.hasCollision) this.scene.setCollision(this.stars.n, this.stars.who);
    this.scene.updateCollision(this.stars.pos);
    this.t = 0;
    this.due = 0;
    this.auto = true;
    this.play(play || this.running);
  }

  play(on: boolean): void {
    if (on && this.t >= END - 1e-6) this.reset();
    this.running = on;
    this.last = performance.now();
    this.showPanel();
  }

  /** A centre (kpc) at time t, between the steps it was computed at. */
  private centreAt(track: Float64Array, t: number, out: Vector): Vector {
    const sim = this.simulation as Centres;
    const f = t / sim.dt;
    const i = Math.min(sim.n - 2, Math.floor(f));
    const u = f - i;
    for (let k = 0; k < 3; k++) out[k] = track[i * 3 + k] * (1 - u) + track[i * 3 + 3 + k] * u;
    return out;
  }

  private step(): void {
    const sim = this.simulation as Centres;
    this.centreAt(sim.milkyWay, this.t + STEP / 2, this.a);
    this.centreAt(sim.andromeda, this.t + STEP / 2, this.b);
    stepStars(this.stars as Stars, this.a, this.b, STEP);
    this.t += STEP;
  }

  /** How far apart they are, whether they have merged, and the Sun's distance from its
      galaxy's centre (kpc). */
  now(): { apart: number; merged: boolean; sun: number } {
    const sim = this.simulation as Centres;
    const { a, b, middle } = this;
    this.centreAt(sim.milkyWay, this.t, a);
    this.centreAt(sim.andromeda, this.t, b);
    const apart = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const merged = sim.merged !== null && this.t >= sim.merged;
    for (let k = 0; k < 3; k++) middle[k] = (a[k] * MILKY_WAY.m + b[k] * ANDROMEDA.m) / TOTAL_MASS;
    const home = merged ? middle : a;
    const p = (this.stars as Stars).pos;
    return { apart, merged, sun: Math.hypot(p[0] - home[0], p[1] - home[1], p[2] - home[2]) };
  }

  showPanel(): void {
    if (!this.on || !this.simulation) return;
    const sim = this.simulation;
    const { first } = sim;
    const meet =
      sim.touch !== null && sim.touch <= first.t
        ? tr(`Skivene møtes ${inGyr(sim.touch)}.`, `The discs meet ${inGyr(sim.touch)}.`)
        : tr(
            `De passerer hverandre første gang ${inGyr(first.t)}, ${kpcText(first.d)} fra hverandre.`,
            `They first pass each other ${inGyr(first.t)}, ${kpcText(first.d)} apart.`,
          );
    const end =
      sim.merged === null
        ? tr(
            "De smelter ikke sammen innen ti milliarder år i denne enkle modellen.",
            "They do not merge within ten billion years in this simple model.",
          )
        : tr(
            `De smelter sammen til én galakse ${inGyr(sim.merged)}.`,
            `They merge into one galaxy ${inGyr(sim.merged)}.`,
          );
    const playLabel = this.running
      ? tr("Pause", "Pause")
      : this.t > 0 && this.t < END
        ? tr("Fortsett", "Resume")
        : tr("Spill av", "Play");
    this.panel.hidden = false;
    this.panel.innerHTML = `<div class="kicker">${tr("Simulering · fremtiden", "Simulation · the future")}</div><h2>${tr("Melkeveien møter Andromeda", "The Milky Way meets Andromeda")}</h2>
      <div class="live" id="collision-live"></div>
      <div class="row"><button type="button" class="btn primary" data-act="play" aria-pressed="${this.running}">${playLabel}</button>
        <button type="button" class="btn" data-act="restart">${tr("Fra start", "Restart")}</button>
        <button type="button" class="btn ghost" data-act="exit">${tr("Avslutt", "Close")} <kbd>Esc</kbd></button></div>
      ${this.auto ? "" : `<div class="row"><button type="button" class="btn ghost" data-act="auto">${tr("La kameraet følge med", "Let the camera follow")}</button></div>`}
      <div class="kicker spaced">${tr("Andromedas fart sidelengs", "Andromeda&#39;s sideways speed")}</div>
      <div class="seg" role="group">${SIDEWAYS.map(([v, who]) => `<button type="button" data-act="sideways" data-speed="${v}" aria-pressed="${v === this.sideways}">${who}: ${v} km/s</button>`).join("")}</div>
      <p>${escapeHtml(meet)} ${escapeHtml(end)}</p>
      ${facts([
        [
          tr("Usikkert", "Uncertain"),
          tr(
            "Andromeda kommer mot oss med 109 km/s, men hvor fort den beveger seg sidelengs, er vanskelig å måle. Med de nyeste målingene finner Sawala mfl. (2025) omtrent 50 % sjanse for at galaksene smelter sammen innen ti milliarder år. Retningen sidelengs er heller ikke godt kjent; her ligger den i Melkeveiens plan.",
            "Andromeda is coming towards us at 109 km/s, but how fast it moves sideways is hard to measure. With the newest measurements, Sawala et al. (2025) find about a 50 % chance that the galaxies merge within ten billion years. The sideways direction is not well known either; here it lies in the plane of the Milky Way.",
          ),
        ],
        [
          tr("Modellen", "The model"),
          tr(
            "To galakser med haloer av mørk materie, og 14 000 stjerner som føler begge, men ikke hverandre. Når haloene overlapper, bremser de hverandre (dynamisk friksjon). Triangelgalaksen (M33) og Den store magellanske sky er ikke med; de endrer oddsene.",
            "Two galaxies with haloes of dark matter, and 14,000 stars that feel both but not each other. When the haloes overlap they slow each other down (dynamical friction). The Triangulum Galaxy (M33) and the Large Magellanic Cloud are left out; they change the odds.",
          ),
        ],
        [
          tr("Stjernene", "The stars"),
          tr(
            "Nesten ingen stjerner kolliderer: avstanden mellom dem er for stor. Men banene blir rotet om, og Sola (den gule prikken) kan havne langt fra sentrum.",
            "Almost no stars collide: they are too far apart. But their orbits are stirred up, and the Sun (the yellow dot) may end up far from the centre.",
          ),
        ],
        [
          tr("Jorda", "The Earth"),
          tr(
            "Om omtrent en milliard år lyser Sola så sterkt at jorda blir for varm for liv, lenge før Andromeda kommer.",
            "In about a billion years the Sun shines so brightly that the Earth becomes too hot for life, long before Andromeda arrives.",
          ),
        ],
        [
          tr("Kilder", "Sources"),
          tr(
            "Sawala mfl. 2025 (Nature Astronomy), van der Marel mfl. 2012, Toomre og Toomre 1972",
            "Sawala et al. 2025 (Nature Astronomy), van der Marel et al. 2012, Toomre and Toomre 1972",
          ),
        ],
      ])}`;
    this.showLive();
  }

  showLive(): void {
    const box = document.querySelector("#collision-live");
    if (!box) return;
    const { apart, merged, sun } = this.now();
    const rows = [
      [
        tr("Tid", "Time"),
        this.t < 0.005
          ? tr("i dag", "today")
          : tr(`om ${fmt1.format(this.t)} mrd. år`, `in ${fmt1.format(this.t)} bn yr`),
      ],
      [tr("Avstand", "Apart"), merged ? tr("én galakse", "one galaxy") : kpcShort(apart)],
      [tr("Sola–sentrum", "Sun–centre"), kpcShort(sun)],
    ];
    box.innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  }

  /** The clock above the timeline, and the status. */
  clockText(): string {
    return this.t < 0.005 ? tr("i dag", "today") : inGyr(this.t);
  }

  status(): readonly [text: string, state: string] {
    if (this.running) return [tr("SIMULERING", "SIMULATION"), "sim"];
    return [this.t >= END - 1e-6 ? tr("FERDIG", "DONE") : "PAUSE", "pause"];
  }

  frame(now: number, flying: boolean): void {
    const real = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.running && this.stars) {
      this.due += real * SPEED;
      let steps = 0;
      while (this.due >= STEP && steps < 6 && this.t < END) {
        this.step();
        this.due -= STEP;
        steps++;
      }
      // When the machine cannot keep up, the simulation runs slower rather than in jumps.
      if (steps === 6) this.due = 0;
      if (steps) this.scene.updateCollision(this.stars.pos);
      if (this.t >= END - 1e-6) this.play(false);
    }
    // The camera keeps both galaxies in view, closing in as they come together.
    if (this.auto && !flying) this.zoom(Math.min(1, real * 2));
  }

  /** Move the camera a part k of the way to the distance that keeps both in view. */
  zoom(k: number): void {
    const { apart } = this.now();
    const want = Math.max(0.16, (2 * apart + 60) / 1000);
    const camera = this.scene.camera.position;
    const target = this.scene.controls.target;
    const d = camera.distanceTo(target);
    const next = d * (want / d) ** k;
    camera
      .sub(target)
      .multiplyScalar(next / d)
      .add(target);
  }

  /** Stop zooming by itself, when the reader zooms. */
  manual(): void {
    if (!this.on || !this.auto) return;
    this.auto = false;
    this.showPanel();
  }

  putLabels(names: { milkyWay: string }): void {
    const { merged } = this.now();
    const p = (this.stars as Stars).pos;
    const [milkyWay, andromeda, sun] = this.labels;
    milkyWay.el.textContent = merged ? "Milkomeda" : names.milkyWay;
    this.labeller.put(milkyWay, mpc(merged ? this.middle : this.a), true);
    if (!merged) this.labeller.put(andromeda, mpc(this.b), true);
    this.labeller.put(sun, [p[0] / 1000, p[1] / 1000, p[2] / 1000]);
  }

  allLabels(): readonly Label[] {
    return this.labels;
  }

  /** For tests: run forward by `gyr` at once. */
  runFor(gyr: number): void {
    let left = gyr;
    while (this.on && left > 1e-9 && this.t < END) {
      this.step();
      left -= STEP;
    }
    if (!this.on || !this.stars) return;
    this.scene.updateCollision(this.stars.pos);
    if (this.auto) this.zoom(1);
  }
}

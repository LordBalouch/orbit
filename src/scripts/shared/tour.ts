/* ORBIT: the guided tour. One button, and the camera flies through all the levels with a short
   caption at each stop: the satellites round the Earth, the planets, the nearest stars, the
   black hole at the centre of the Milky Way and the galaxies. Between levels it warps, so the
   tour is one zoom outwards.

   Each page gives the tour its own actions (fly to the ISS, lock Saturn ...); this file holds
   the order, the words and the timing, and remembers where it is across pages. */

import { PREFERS_STILL } from "./environment.ts";
import { tr } from "./language.ts";
import { chime } from "./sound.ts";
import { readTour, writeTour } from "./tour-state.ts";
import { warpTo } from "./warp.ts";

/** A page's tour actions: move the camera, lock a target, and maybe return a caption. */
type TourActions = Record<string, () => string | void | unknown>;

interface Step {
  /** The level, by its number on the zoom. */
  level: number;
  action: string;
  caption: string;
  seconds: number;
}

const step = (level: number, action: string, caption: string, seconds: number): Step => ({
  level,
  action,
  caption,
  seconds,
});

const STEPS: readonly Step[] = [
  step(
    1,
    "home",
    tr(
      "Jorda akkurat nå, med alle de aktive satellittene i bane rundt den. Skyene er slik satellittene så dem i går.",
      "The Earth right now, with all the active satellites in orbit round it. The clouds are as the satellites saw them yesterday.",
    ),
    8,
  ),
  step(
    1,
    "iss",
    tr(
      "Den internasjonale romstasjonen. Den går rundt jorda på omtrent 92 minutter, rundt 420 km over bakken.",
      "The International Space Station. It goes round the Earth in about 92 minutes, some 420 km above the ground.",
    ),
    9,
  ),
  step(
    1,
    "history",
    tr(
      "Slik har det fylt seg opp siden Sputnik i 1957. Rødt er rusk.",
      "How it has filled up since Sputnik in 1957. Red is debris.",
    ),
    26,
  ),
  step(
    2,
    "home",
    tr(
      "Solsystemet: planetene og 39 700 asteroider og kometer, hver i sin ekte bane.",
      "The Solar System: the planets and 39,700 asteroids and comets, each in its real orbit.",
    ),
    8,
  ),
  step(
    2,
    "saturn",
    tr(
      "Saturn, med ringene i riktig størrelse. Månene går rundt i sine målte baner.",
      "Saturn, with its rings at their true size. The moons go round in their measured orbits.",
    ),
    9,
  ),
  step(
    2,
    "apophis",
    tr(
      "Asteroiden Apophis. 13. april 2029 passerer den jorda nærmere enn de geostasjonære satellittene.",
      "The asteroid Apophis. On 13 April 2029 it passes the Earth closer than the geostationary satellites.",
    ),
    9,
  ),
  step(
    2,
    "voyager",
    tr(
      "Voyager 1, skutt opp i 1977. Ingenting menneskene har laget, er lenger unna.",
      "Voyager 1, launched in 1977. Nothing people have made is further away.",
    ),
    8,
  ),
  step(
    3,
    "home",
    tr(
      "Stjernene innenfor 326 lysår, målt av romteleskopet Gaia. Hver prikk er en ekte stjerne.",
      "The stars within 326 light years, measured by the Gaia space telescope. Every dot is a real star.",
    ),
    8,
  ),
  step(
    3,
    "proxima",
    tr(
      "Proxima Centauri, den nærmeste stjernen etter sola, drøyt fire lysår unna.",
      "Proxima Centauri, the nearest star after the Sun, just over four light years away.",
    ),
    8,
  ),
  step(
    3,
    "trappist",
    tr(
      "TRAPPIST-1: sju planeter på størrelse med jorda rundt en liten rød dverg, 41 lysår unna.",
      "TRAPPIST-1: seven Earth-sized planets round a small red dwarf, 41 light years away.",
    ),
    9,
  ),
  step(
    5,
    "home",
    tr(
      "Sentrum av Melkeveien, 27 000 lysår unna. Stjernene går rundt et svart hull på fire millioner solmasser.",
      "The centre of the Milky Way, 27,000 light years away. The stars orbit a black hole of four million solar masses.",
    ),
    9,
  ),
  step(
    5,
    "hole",
    tr(
      "Helt inne ved hullet bøyes lyset fra stjernene bak. I skyggen kommer ingenting ut igjen.",
      "Right by the hole, the light from the stars behind is bent. From the shadow, nothing comes out again.",
    ),
    9,
  ),
  step(
    5,
    "merger",
    tr(
      "To svarte hull som smeltet sammen for 1,3 milliarder år siden. Bølgene i rommet nådde jorda 14. september 2015.",
      "Two black holes that merged 1.3 billion years ago. The waves in space reached the Earth on 14 September 2015.",
    ),
    11,
  ),
  step(
    4,
    "home",
    tr(
      "Ut av Melkeveien. Nabogalaksene, hver med sin målte avstand.",
      "Out of the Milky Way. The neighbouring galaxies, each at its measured distance.",
    ),
    8,
  ),
  step(
    4,
    "andromeda",
    tr(
      "Andromedagalaksen, 2,5 millioner lysår unna. Lyset vi ser, dro omtrent da slekten Homo oppsto.",
      "The Andromeda Galaxy, 2.5 million light years away. The light we see left about when the genus Homo appeared.",
    ),
    9,
  ),
  step(
    4,
    "survey",
    tr(
      "43 507 galakser ut til 2 milliarder lysår: hoper, vegger og tomrom.",
      "43,507 galaxies out to 2 billion light years: clusters, walls and voids.",
    ),
    10,
  ),
  step(
    6,
    "home",
    tr(
      "Galaksehopene: tusenvis av galakser holdt sammen av tyngdekraften, i en sky av glovarm gass. Prikkene er større jo tyngre hopen er.",
      "The galaxy clusters: thousands of galaxies held together by gravity, in a cloud of searing hot gas. The heavier the cluster, the bigger the dot.",
    ),
    9,
  ),
  step(
    6,
    "coma",
    tr(
      "Comahopen, 330 millioner lysår unna. Her fant Fritz Zwicky i 1933 de første sporene av mørk materie.",
      "The Coma Cluster, 330 million light years away. Here, in 1933, Fritz Zwicky found the first traces of dark matter.",
    ),
    9,
  ),
  step(
    6,
    "shapley",
    tr(
      "Shapley-superhopen: 24 hoper som trekker på hele nabolaget vårt, også på Melkeveien.",
      "The Shapley Supercluster: 24 clusters pulling on our whole neighbourhood, the Milky Way too.",
    ),
    10,
  ),
  step(
    7,
    "home",
    tr(
      "Hele det observerbare universet, 46 milliarder lysår i alle retninger. Hver rosa prikk er en kvasar.",
      "The whole observable universe, 46 billion light years in every direction. Every pink dot is a quasar.",
    ),
    10,
  ),
  step(
    7,
    "quasar",
    tr(
      "En av de fjerneste kjente kvasarene. Lyset dro 680 millioner år etter Big Bang.",
      "One of the most distant quasars known. The light left 680 million years after the Big Bang.",
    ),
    9,
  ),
  step(
    7,
    "cmb",
    tr(
      "Ytterst: bakgrunnsstrålingen, lyset fra da universet var 372 000 år gammelt. Lenger kan vi ikke se. Her slutter turen. Utforsk selv.",
      "At the edge: the background radiation, the light from when the universe was 372,000 years old. We cannot see further. The tour ends here. Explore on your own.",
    ),
    13,
  ),
];

/** The order of the levels on the tour: outwards, so every jump is a zoom out. */
const ORDER = [1, 2, 3, 5, 4, 6, 7];

interface Running {
  step: number;
  ms: number;
  left: number;
  from: number;
  paused: boolean;
}

let card: HTMLElement | null = null;
let timer = 0;
let running: Running | null = null;
let level = 0;
let actions: TourActions = {};

/** The pill at the bottom left: a moon going round its planet, the label, and a line under it. */
function paintButton(on: boolean): void {
  const button = document.querySelector<HTMLElement>(".tour-btn");
  if (!button) return;
  button.classList.toggle("running", on);
  button.querySelector("b")!.textContent = on
    ? tr("Stopp turen", "Stop the tour")
    : tr("Ta turen", "Take the tour");
  button.querySelector("small")!.textContent = on
    ? tr("eller Esc", "or Esc")
    : tr("fra ISS til universets kant", "from the ISS to the edge of the universe");
}

function tourCard(): HTMLElement {
  if (card) return card;
  const el = document.createElement("div");
  el.className = "tour";
  el.innerHTML = `<div class="kicker"><span class="t-n"></span></div><p></p><i class="t-bar"><s></s></i>
    <div class="row"><button type="button" class="btn" data-t="pause">❚❚</button><button type="button" class="btn" data-t="next">${tr("Neste", "Next")} ›</button><button type="button" class="btn ghost" data-t="stop">${tr("Avslutt", "Stop")} <kbd>Esc</kbd></button></div>`;
  document.body.append(el);
  el.addEventListener("click", (event) => {
    const what = (event.target as Element).closest<HTMLElement>("[data-t]")?.dataset.t;
    if (what === "stop") stop();
    else if (what === "next") next();
    else if (what === "pause") togglePause();
  });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && running) stop();
  });
  card = el;
  return el;
}

/** Called by each page once it is ready, with the actions the tour can ask of it. */
export function setupTour(at: number, pageActions: TourActions): void {
  level = at;
  actions = pageActions;
  const corner = document.querySelector(".hud-bl");
  if (corner && !corner.querySelector(".tour-btn")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tour-btn";
    button.innerHTML = `<span class="tour-orb" aria-hidden="true"><i></i></span><span><b></b><small></small></span>`;
    button.title = tr("En guidet tur gjennom alle nivåene", "A guided tour through all the levels");
    button.addEventListener("click", () => (running ? stop() : start()));
    corner.prepend(button);
    paintButton(false);
  }
  const saved = readTour();
  if (saved && STEPS[saved.step]?.level === level) run(saved.step);
}

function start(): void {
  writeTour({ step: 0 });
  const first = STEPS[0]!.level;
  if (first !== level) warpTo(first, level, "", "in");
  else run(0);
}

function stop(): void {
  clearTimeout(timer);
  running = null;
  writeTour(null);
  card?.classList.remove("on");
  document.body.classList.remove("touring");
  paintButton(false);
}

function run(index: number): void {
  const current = STEPS[index];
  if (!current || current.level !== level) return;
  writeTour({ step: index });
  const el = tourCard();
  let said: unknown = null;
  try {
    said = actions[current.action]?.();
  } catch (error) {
    console.error(error);
  }
  el.querySelector(".t-n")!.textContent = tr(
    `Turen · ${index + 1} av ${STEPS.length}`,
    `The tour · ${index + 1} of ${STEPS.length}`,
  );
  el.querySelector("p")!.textContent = typeof said === "string" ? said : current.caption;
  el.classList.add("on");
  // For the CSS: the edge prompt and the hints keep out of the way (no :has() in Chrome 90).
  document.body.classList.add("touring");
  chime();
  paintButton(true);
  const ms = (PREFERS_STILL ? 1 : current.seconds) * 1000;
  running = { step: index, ms, left: ms, from: performance.now(), paused: false };
  drawBar();
  clearTimeout(timer);
  timer = window.setTimeout(next, ms);
}

function drawBar(): void {
  const bar = card?.querySelector<HTMLElement>(".t-bar s");
  const r = running;
  if (!bar || !r) return;
  const done = r.paused ? 1 - r.left / r.ms : 1 - (r.left - (performance.now() - r.from)) / r.ms;
  bar.style.width = `${Math.min(100, done * 100)}%`;
  if (!r.paused) requestAnimationFrame(drawBar);
}

function togglePause(): void {
  const r = running;
  if (!r) return;
  if (r.paused) {
    r.paused = false;
    r.from = performance.now();
    timer = window.setTimeout(next, r.left);
    drawBar();
  } else {
    r.paused = true;
    r.left -= performance.now() - r.from;
    clearTimeout(timer);
  }
  const pause = card?.querySelector('[data-t="pause"]');
  if (pause) pause.textContent = r.paused ? "▶" : "❚❚";
}

function next(): void {
  if (!running) return;
  clearTimeout(timer);
  const index = running.step + 1;
  const upcoming = STEPS[index];
  if (!upcoming) {
    stop();
    return;
  }
  if (upcoming.level === level) {
    run(index);
    return;
  }
  writeTour({ step: index });
  running = null;
  // Always a zoom outwards, in the order of the tour.
  const outwards = ORDER.indexOf(upcoming.level) > ORDER.indexOf(level);
  warpTo(upcoming.level, level, "", outwards ? "out" : "in");
}

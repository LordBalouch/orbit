/* ORBIT: the guided tour. One button, and the camera flies through all the levels with a short
   caption at each stop: the satellites round the Earth, the planets, the nearest stars, the
   black hole at the centre of the Milky Way and the galaxies. Between levels it warps, so the
   tour is one zoom outwards.

   Each page gives the tour its own actions (fly to the ISS, lock Saturn ...); this file holds
   the order, the words and the timing, and remembers where it is across pages. */

import * as W from "./warp.js";
import * as L from "./lyd.js";

const KEY = "orbit-tur";
const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;

// level, action on that page, caption, seconds. A caption the action returns replaces this one.
export const STEPS = [
  [1, "home", "Jorda akkurat nå, med alle de aktive satellittene i bane rundt den. Skyene er slik satellittene så dem i går.", 8],
  [1, "iss", "Den internasjonale romstasjonen. Den går rundt jorda på omtrent 92 minutter, rundt 420 km over bakken.", 9],
  [1, "history", "Slik har det fylt seg opp siden Sputnik i 1957. Rødt er rusk.", 26],
  [2, "home", "Solsystemet: planetene og 39 700 asteroider og kometer, hver i sin ekte bane.", 8],
  [2, "saturn", "Saturn, med ringene i riktig størrelse. Månene går rundt i sine målte baner.", 9],
  [2, "apophis", "Asteroiden Apophis. 13. april 2029 passerer den jorda nærmere enn de geostasjonære satellittene.", 9],
  [2, "voyager", "Voyager 1, skutt opp i 1977. Ingenting menneskene har laget, er lenger unna.", 8],
  [3, "home", "Stjernene innenfor 326 lysår, målt av romteleskopet Gaia. Hver prikk er en ekte stjerne.", 8],
  [3, "proxima", "Proxima Centauri, den nærmeste stjernen etter sola, drøyt fire lysår unna.", 8],
  [3, "trappist", "TRAPPIST-1: sju planeter på størrelse med jorda rundt en liten rød dverg, 41 lysår unna.", 9],
  [5, "home", "Sentrum av Melkeveien, 27 000 lysår unna. Stjernene går rundt et svart hull på fire millioner solmasser.", 9],
  [5, "hole", "Helt inne ved hullet bøyes lyset fra stjernene bak. I skyggen kommer ingenting ut igjen.", 9],
  [5, "merger", "To svarte hull som smeltet sammen for 1,3 milliarder år siden. Bølgene i rommet nådde jorda 14. september 2015.", 11],
  [4, "home", "Ut av Melkeveien. Nabogalaksene, hver med sin målte avstand.", 8],
  [4, "andromeda", "Andromedagalaksen, 2,5 millioner lysår unna. Lyset vi ser, dro omtrent da slekten Homo oppsto.", 9],
  [4, "store", "43 507 galakser ut til 2 milliarder lysår: hoper, vegger og tomrom.", 10],
  [6, "home", "Galaksehopene: tusenvis av galakser holdt sammen av tyngdekraften, i en sky av glovarm gass. Prikkene er større jo tyngre hopen er.", 9],
  [6, "coma", "Comahopen, 330 millioner lysår unna. Her fant Fritz Zwicky i 1933 de første sporene av mørk materie.", 9],
  [6, "shapley", "Shapley-superhopen: 24 hoper som trekker på hele nabolaget vårt, også på Melkeveien.", 10],
  [7, "home", "Hele det observerbare universet, 46 milliarder lysår i alle retninger. Hver rosa prikk er en kvasar.", 10],
  [7, "quasar", "En av de fjerneste kjente kvasarene. Lyset dro 680 millioner år etter Big Bang.", 9],
  [7, "cmb", "Ytterst: bakgrunnsstrålingen, lyset fra da universet var 372 000 år gammelt. Lenger kan vi ikke se. Her slutter turen. Utforsk selv.", 13],
];
// The order of the levels on the tour: outwards, so every jump is a zoom out.
const ORDER = [1, 2, 3, 5, 4, 6, 7];

const read = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
};
const write = (v) => {
  try {
    v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY);
  } catch {
    // no storage: the tour stops at the edge of the page
  }
};

let card = null, timer = 0, running = null;
function ui() {
  if (card) return card;
  card = document.createElement("div");
  card.className = "tour";
  card.innerHTML = `<div class="kicker"><span class="t-n"></span></div><p></p><i class="t-bar"><s></s></i>
    <div class="row"><button type="button" class="btn" data-t="pause">❚❚</button><button type="button" class="btn" data-t="next">Neste ›</button><button type="button" class="btn ghost" data-t="stop">Avslutt <kbd>Esc</kbd></button></div>`;
  document.body.appendChild(card);
  card.addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    if (b.dataset.t === "stop") stop();
    else if (b.dataset.t === "next") next();
    else togglePause();
  });
  window.addEventListener("keydown", (e) => e.key === "Escape" && running && stop());
  return card;
}

let level = 0, actions = {};
/* Called by each page once it is ready. acts: { home, iss, ... } -> functions that move the
   camera and lock a target, and may return a caption. */
export function setup(lvl, acts) {
  level = lvl;
  actions = acts;
  const tools = document.querySelector(".hud-tr .tools");
  if (tools && !tools.querySelector(".tour-btn")) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn tour-btn";
    b.textContent = "▶ Ta turen";
    b.title = "En guidet tur gjennom alle nivåene";
    b.addEventListener("click", () => (running ? stop() : start()));
    tools.prepend(b);
  }
  const t = read();
  if (t && STEPS[t.step]?.[0] === level) run(t.step);
}

export function start() {
  write({ step: 0 });
  if (STEPS[0][0] !== level) W.go(STEPS[0][0], level, "", "in");
  else run(0);
}
function stop() {
  clearTimeout(timer);
  running = null;
  write(null);
  card?.classList.remove("on");
  document.querySelector(".tour-btn")?.replaceChildren("▶ Ta turen");
}
function run(k) {
  const [lvl, act, text, secs] = STEPS[k];
  if (lvl !== level) return;
  write({ step: k });
  const c = ui();
  let said = null;
  try {
    said = actions[act]?.();
  } catch (err) {
    console.error(err);
  }
  c.querySelector(".t-n").textContent = `Turen · ${k + 1} av ${STEPS.length}`;
  c.querySelector("p").textContent = typeof said === "string" ? said : text;
  c.classList.add("on");
  L.chime();
  document.querySelector(".tour-btn")?.replaceChildren("■ Stopp turen");
  const ms = (STILL ? 1 : secs) * 1000;
  running = { k, ms, left: ms, from: performance.now(), paused: false };
  bar();
  clearTimeout(timer);
  timer = setTimeout(next, ms);
}
function bar() {
  const s = card?.querySelector(".t-bar s");
  if (!s || !running) return;
  const r = running;
  const done = r.paused ? 1 - r.left / r.ms : 1 - (r.left - (performance.now() - r.from)) / r.ms;
  s.style.width = `${Math.min(100, done * 100)}%`;
  if (!r.paused) requestAnimationFrame(bar);
}
function togglePause() {
  const r = running;
  if (!r) return;
  if (r.paused) {
    r.paused = false;
    r.from = performance.now();
    timer = setTimeout(next, r.left);
    bar();
  } else {
    r.paused = true;
    r.left -= performance.now() - r.from;
    clearTimeout(timer);
  }
  card.querySelector('[data-t="pause"]').textContent = r.paused ? "▶" : "❚❚";
}
function next() {
  if (!running) return;
  clearTimeout(timer);
  const k = running.k + 1;
  if (k >= STEPS.length) return stop();
  const to = STEPS[k][0];
  if (to === level) return run(k);
  write({ step: k });
  running = null;
  // Always a zoom outwards, in the order of the tour.
  W.go(to, level, "", ORDER.indexOf(to) > ORDER.indexOf(level) ? "out" : "in");
}

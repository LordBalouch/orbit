/* ORBIT: the introduction. The first time someone opens ORBIT, on whichever level, four short
   cards say what it is, how the levels hang together, how to steer, and where to begin. It can
   be skipped, is shown once, and comes back under the ? button.

   After that, the first visit to each level shows one short hint in the corner instead of a
   manual: what to click there, and where the edges lead. */

import { IS_BOT } from "./environment.ts";
import { EN, tr } from "./language.ts";
import { pageAtZoom } from "./pages.ts";
import { local, session } from "./storage.ts";
import { TOUR_STORAGE_KEY } from "./tour-state.ts";

const SEEN_KEY = "orbit-intro";
const HINTS_KEY = "orbit-hint";

/** The levels in the order of the zoom: what is there, and how wide the view is. */
const LADDER: readonly (readonly [zoom: number, what: string, width: string])[] = [
  [
    1,
    tr(
      "Rundt 18 000 satellitter og ruskbiter, live",
      "Some 18,000 satellites and pieces of debris, live",
    ),
    tr("40 000 km", "40,000 km"),
  ],
  [
    2,
    tr(
      "Planetene, 39 700 asteroider og kometer, 16 romsonder",
      "The planets, 39,700 asteroids and comets, 16 spacecraft",
    ),
    tr("1 lysdøgn", "1 light day"),
  ],
  [
    3,
    tr(
      "262 000 stjerner målt av Gaia, og 6 477 eksoplaneter",
      "262,000 stars measured by Gaia, and 6,477 exoplanets",
    ),
    tr("326 lysår", "326 light years"),
  ],
  [
    4,
    tr(
      "Nabogalaksene og 43 507 galakser i det store bildet",
      "The neighbouring galaxies and 43,507 galaxies in the big picture",
    ),
    tr("2 mrd. lysår", "2 bn light years"),
  ],
  [
    6,
    tr("6 689 galaksehoper og 601 superhoper", "6,689 galaxy clusters and 601 superclusters"),
    tr("13 mrd. lysår", "13 bn light years"),
  ],
  [
    7,
    tr(
      "Kvasarene og lyset fra Big Bang, helt ytterst",
      "The quasars, and the light from the Big Bang at the very edge",
    ),
    tr("46 mrd. lysår", "46 bn light years"),
  ],
  [
    5,
    tr(
      "Sagittarius A* og 282 kollisjoner målt med gravitasjonsbølger",
      "Sagittarius A* and 282 mergers measured in gravitational waves",
    ),
    tr("tema", "theme"),
  ],
];

const CONTROLS: readonly (readonly [key: string, what: string])[] = [
  [tr("Dra", "Drag"), tr("snu og roter", "turn and rotate")],
  [
    tr("Rull", "Scroll"),
    tr("zoom inn og ut, og videre til neste nivå", "zoom in and out, and on to the next level"),
  ],
  [
    tr("Klikk", "Click"),
    tr("lås et mål, fly dit og les om det", "lock a target, fly there and read about it"),
  ],
  ["Esc", tr("slipp målet, to ganger: oversikt", "let go of the target, twice: overview")],
  ["⌘K", tr("søk etter et navn", "search for a name")],
  [tr("Mellomrom", "Space"), tr("pause og start tiden", "pause and start time")],
  ["M", tr("lyd av og på", "sound on and off")],
];

/** One hint per level, by its number on the zoom. */
const HINTS: Readonly<Record<number, string>> = {
  1: tr(
    "Klikk en prikk for å se hva den er, hvem som eier den og når den passerer over deg. Rull langt ut for å reise til solsystemet.",
    "Click a dot to see what it is, who owns it and when it passes over you. Scroll far out to travel to the Solar System.",
  ),
  2: tr(
    "Klikk en planet eller en romsonde for å fly dit. Tidslinja spoler årene. Rull ut til stjernene, eller inn mot jorda.",
    "Click a planet or a spacecraft to fly there. The timeline moves through the years. Scroll out to the stars, or in towards the Earth.",
  ),
  3: tr(
    "Hver prikk er en stjerne målt av Gaia. Klikk en for å se planetene rundt den. Tidslinja flytter stjernene hundretusener av år.",
    "Every dot is a star measured by Gaia. Click one to see the planets round it. The timeline moves the stars hundreds of thousands of years.",
  ),
  4: tr(
    "Tidslinja viser hvor langt lyset har reist. «Det store bildet» øverst til høyre viser 43 507 galakser.",
    "The timeline shows how far the light has travelled. «The big picture» at the top right shows 43,507 galaxies.",
  ),
  5: tr(
    "Klikk en stjerne for å følge banen rundt hullet, eller velg «Kollisjoner» og hør signalet fra to svarte hull som smelter sammen.",
    "Click a star to follow its orbit round the hole, or pick «Mergers» and hear the signal from two black holes merging.",
  ),
  6: tr(
    "Hver prikk er en hop med hundrevis av galakser. «Superhoper» øverst til høyre viser de største strukturene vi kjenner.",
    "Every dot is a cluster of hundreds of galaxies. «Superclusters» at the top right shows the largest structures we know.",
  ),
  7: tr(
    "Avstandene er der tingene er nå. Spol lysets reise for å se hva som hadde nådd oss til hver tid.",
    "The distances are where things are now. Play the journey of the light to see what had reached us at each time.",
  ),
  8: tr(
    "Rull eller bruk piltastene for å gå fra et menneske til hele universet. Klikk en ting for å gå dit.",
    "Scroll or use the arrow keys to go from a person to the whole universe. Click a thing to go there.",
  ),
  9: tr(
    "Rull for å zoome inn mot i dag. Hele universets historie er ett år, og i dag er midnatt nyttårsaften.",
    "Scroll to zoom in towards today. The whole history of the universe is one year, and today is midnight on New Year's Eve.",
  ),
  10: tr(
    "Gå opp stigen med pilene: seks måter å måle avstander på, fra Månen til kanten av universet. Hvert trinn står på det under.",
    "Climb the ladder with the arrows: six ways to measure distances, from the Moon to the edge of the universe. Each rung stands on the one below.",
  ),
};

// ?intro in the address opens the introduction every time (for testing); read before the page
// rewrites its address.
const forced = new URLSearchParams(location.search).has("intro");
let dialog: HTMLElement | null = null;
let page = 0;
let level = 1;

function cards(): string[] {
  const ladder = LADDER.map(([zoom, what, width]) => {
    const target = pageAtZoom(zoom);
    const here = zoom === level;
    return `
    <li${here ? ' class="here"' : ""}><a href="${target?.href ?? "./"}"><b>${target ? tr(...target.nav) : ""}</b><span>${what}</span><em>${width}</em></a>${here ? `<i>${tr("du er her", "you are here")}</i>` : ""}</li>`;
  }).join("");
  const keys = CONTROLS.map(
    ([key, what]) => `<div><kbd>${key}</kbd><span>${what}</span></div>`,
  ).join("");
  return [
    `<div class="kicker">${tr("Velkommen til ORBIT", "Welcome to ORBIT")}</div>
     <h2>${tr("Hele rommet, i nettleseren din.", "All of space, in your browser.")}</h2>
     <p class="lead">${tr(
       "Fra satellittene over hodet ditt til kanten av det observerbare universet. Alt du ser, er ekte målinger fra NASA, ESA og observatorier over hele verden, og posisjonene regnes ut på din egen maskin, mange ganger i sekundet.",
       "From the satellites over your head to the edge of the observable universe. Everything you see is real measurements from NASA, ESA and observatories round the world, and the positions are worked out on your own computer, many times a second.",
     )}</p>
     <p>${tr("Det tar under ett minutt å lære.", "It takes less than a minute to learn.")}</p>`,
    `<div class="kicker">${tr("Seks nivåer, én zoom", "Six levels, one zoom")}</div>
     <h2>${tr("Rull ut, så reiser du videre.", "Scroll out, and you travel on.")}</h2>
     <p>${tr(
       "Hvert nivå er hundrevis til millioner av ganger større enn det forrige. Rull ut forbi kanten, så hopper du til neste. Rull inn for å komme tilbake, eller velg i menyen øverst.",
       "Each level is hundreds to millions of times bigger than the last. Scroll out past the edge and you jump to the next. Scroll in to come back, or pick one in the menu at the top.",
     )}</p>
     <ol class="ladder">${ladder}</ol>`,
    `<div class="kicker">${tr("Slik styrer du", "How to steer")}</div>
     <h2>${tr("Mus, tastatur, og tiden.", "Mouse, keyboard, and time.")}</h2>
     <div class="keys">${keys}</div>
     <p>${tr(
       "Tidslinja øverst til venstre spoler i tid: minutter rundt jorda, år i solsystemet, hundretusener av år for stjernene, og lysets reise lenger ut. Grafene til høyre henger sammen med bildet: dra i en graf for å velge.",
       "The timeline at the top left moves through time: minutes round the Earth, years in the Solar System, hundreds of thousands of years for the stars, and the journey of the light further out. The charts on the right are linked to the view: drag in a chart to select.",
     )}</p>`,
    `<div class="kicker">${tr("Klar", "Ready")}</div>
     <h2>${tr("Hvor vil du begynne?", "Where would you like to start?")}</h2>
     <div class="choices">
       <button type="button" class="choice primary" data-i="tour"><b>▶ ${tr("Ta turen", "Take the tour")}</b><span>${tr("Kameraet flyr deg gjennom alle nivåene, fra ISS til lyset fra Big Bang. 22 stopp, omtrent fire minutter.", "The camera flies you through every level, from the ISS to the light from the Big Bang. 22 stops, about four minutes.")}</span></button>
       <button type="button" class="choice" data-i="close"><b>${tr("Utforsk selv", "Explore on your own")}</b><span>${tr("Start her, og rull deg videre når du vil.", "Start here, and scroll on when you like.")}</span></button>
     </div>
     <p class="small muted">${tr(
       'Vil du vite hvor dataene kommer fra og hvordan alt regnes ut? Les <a href="about.html">Slik virker ORBIT</a>. Introduksjonen finner du igjen under <kbd>?</kbd> ved siden av ORBIT øverst til venstre.',
       'Want to know where the data comes from and how it is all worked out? Read <a href="about.html">How ORBIT works</a>. You can find this introduction again under <kbd>?</kbd> next to ORBIT at the top left.',
     )}</p>`,
  ];
}

function build(): HTMLElement {
  const box = document.createElement("div");
  box.className = "intro";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", tr("Introduksjon til ORBIT", "Introduction to ORBIT"));
  const all = cards();
  const last = all.length - 1;
  box.innerHTML = `<div class="intro-card">
      <button type="button" class="skip" data-i="close">${tr("Hopp over", "Skip")} <kbd>Esc</kbd></button>
      <div class="intro-pages">${all.map((card, i) => `<section data-p="${i}">${card}</section>`).join("")}</div>
      <div class="intro-foot">
        <div class="dots">${all.map((_, i) => `<button type="button" data-dot="${i}" aria-label="${tr("Side", "Page")} ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="btn ghost" data-i="back">‹ ${tr("Tilbake", "Back")}</button>
        <button type="button" class="btn primary" data-i="next">${tr("Neste", "Next")} ›</button>
      </div>
    </div>`;
  document.body.append(box);
  box.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (target === box) return close();
    if (target.closest("a")) return local.set(SEEN_KEY, "1");
    const dot = target.closest<HTMLElement>("[data-dot]");
    if (dot) return show(Number(dot.dataset.dot));
    const what = target.closest<HTMLElement>("[data-i]")?.dataset.i;
    if (what === "close") close();
    else if (what === "next") {
      if (page < last) show(page + 1);
      else close();
    } else if (what === "back") show(page - 1);
    else if (what === "tour") {
      close(false);
      document.querySelector<HTMLElement>(".tour-btn")?.click();
    }
  });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
    else if (event.key === "ArrowRight" && page < last) show(page + 1);
    else if (event.key === "ArrowLeft" && page > 0) show(page - 1);
    event.stopPropagation();
  });
  return box;
}

function show(next: number): void {
  if (!dialog) return;
  const sections = dialog.querySelectorAll("section");
  page = Math.max(0, Math.min(sections.length - 1, next));
  sections.forEach((s, i) => s.classList.toggle("on", i === page));
  dialog.querySelectorAll("[data-dot]").forEach((dot, i) => {
    dot.setAttribute("aria-current", i === page ? "step" : "false");
  });
  const back = dialog.querySelector<HTMLElement>('[data-i="back"]');
  if (back) back.style.visibility = page ? "visible" : "hidden";
  const nextButton = dialog.querySelector<HTMLElement>('[data-i="next"]');
  if (nextButton) {
    const atEnd = page === sections.length - 1;
    nextButton.textContent = atEnd ? tr("Lukk", "Close") : `${tr("Neste", "Next")} ›`;
    nextButton.style.display = atEnd ? "none" : "";
  }
}

function openIntro(startAt = 0): void {
  dialog ??= build();
  show(startAt);
  dialog.classList.add("on");
  document.body.classList.add("intro-on");
  (dialog.querySelector<HTMLElement>('[data-i="next"]') ?? dialog.querySelector("button"))?.focus();
}

function close(withHint = true): void {
  local.set(SEEN_KEY, "1");
  dialog?.classList.remove("on");
  document.body.classList.remove("intro-on");
  if (withHint) setTimeout(() => showHint(level), 900);
}

function showHint(at: number): void {
  const seen = (local.get(HINTS_KEY) ?? "").split(",").filter(Boolean);
  const text = HINTS[at];
  if (!text || seen.includes(String(at)) || document.querySelector(".tour.on")) return;
  if (IS_BOT && !forced) return;
  local.set(HINTS_KEY, [...seen, at].join(","));
  const el = document.createElement("div");
  el.className = "hint";
  el.setAttribute("role", "status");
  el.innerHTML = `<span class="kicker">${tr("Tips", "Tip")}</span><p>${text}</p><button type="button" class="close" aria-label="${tr("Lukk", "Close")}">×</button>`;
  document.body.append(el);
  const dismiss = () => {
    el.classList.remove("on");
    setTimeout(() => el.remove(), 600);
  };
  el.querySelector("button")?.addEventListener("click", dismiss);
  requestAnimationFrame(() => el.classList.add("on"));
  setTimeout(dismiss, 16000);
}

/* The ? in the corner at the bottom right opens a small menu upwards: the keys for this page
   (moved here from the footer), the introduction and the page about how ORBIT works. Pages
   without the corner (the about page) keep the ? next to the logo, which opens the intro. */
function addHelpButton(): void {
  if (document.querySelector(".help-btn")) return;
  const corner = document.querySelector(".corner");
  const brand = document.querySelector(".topbar .brand");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn help-btn";
  button.textContent = "?";
  button.title = tr("Hjelp, taster og introduksjon", "Help, keys and introduction");
  button.setAttribute("aria-label", button.title);
  if (!corner) {
    if (!brand) return;
    button.addEventListener("click", () => openIntro(0));
    brand.after(button);
    return;
  }
  const wrap = document.createElement("div");
  wrap.className = "help";
  const menu = document.createElement("div");
  menu.className = "help-menu";
  menu.hidden = true;
  const keys = [...document.querySelectorAll(".hud-bl > span")].find((span) =>
    span.querySelector("kbd"),
  );
  if (keys) {
    keys.classList.add("help-keys");
    menu.append(keys);
  }
  const intro = document.createElement("button");
  intro.type = "button";
  intro.textContent = tr("Introduksjon", "Introduction");
  const how = document.createElement("a");
  how.href = "about.html";
  how.textContent = tr("Slik virker ORBIT", "How ORBIT works");
  menu.append(intro, how);
  wrap.append(button, menu);
  corner.append(wrap);
  const setOpen = (open: boolean) => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.setAttribute("aria-haspopup", "true");
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(Boolean(menu.hidden));
  });
  intro.addEventListener("click", () => {
    setOpen(false);
    openIntro(0);
  });
  document.addEventListener("click", (event) => {
    if (!wrap.contains(event.target as Node)) setOpen(false);
  });
}

function addAboutLink(): void {
  const about = document.querySelector("#open-about");
  if (!about || document.querySelector(".corner") || document.querySelector(".how-link")) return;
  const link = document.createElement("a");
  link.href = "about.html";
  link.className = "how-link";
  link.textContent = tr("Slik virker ORBIT", "How ORBIT works");
  about.after(" · ", link);
}

/* Called once by each page (from warp's setupNav). Adds the ? button and the link to the page
   about ORBIT, then opens the introduction on the very first visit, or shows the hint for this
   level. ?intro in the address opens it every time (for testing). */
export function setupIntro(at: number, { warped = false } = {}): void {
  level = at;
  addHelpButton();
  addAboutLink();
  const touring = session.get(TOUR_STORAGE_KEY) !== null;
  if (forced || (!local.get(SEEN_KEY) && !IS_BOT && !touring && !warped)) openIntro(0);
  else if (!touring) setTimeout(() => showHint(at), warped ? 2600 : 1800);
  addEventListener("keydown", (event) => {
    const target = event.target as Element | null;
    if (event.metaKey || event.ctrlKey || event.altKey || target?.closest?.("input, textarea"))
      return;
    if (event.key === "?" && !dialog?.classList.contains("on")) openIntro(0);
  });
  if (EN) document.documentElement.lang = "en";
}

/* ORBIT levels 5 and 6: what the two pages share, the same as the other levels do it: the side
   panel's pieces, the story from Wikipedia, the search box, the light's journey and the keys. */

import { tr, EN, LOCALE } from "../shared/language.ts";

export const STILL = navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const nf = new Intl.NumberFormat(LOCALE);
export const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const nfs = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const same = (a, b) => a && b && a.kind === b.kind && a.k === b.k;

export const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>`;
const short = (v) => String(v).replace(" millioner", " mill.").replace(" milliarder", " mrd.");
export const cells = (rows) => `<div class="live">${rows.map(([k, v]) => `<div><span>${k}</span><b>${short(v)}</b></div>`).join("")}</div>`;
export const buttons = (following, extra = "") => `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${following}" title="${tr("Kameraet følger målet (F)", "The camera follows the target (F)")}">${following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera")}</button>${extra}<button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Release")} <kbd>Esc</kbd></button></div>`;

const wikiCache = new Map();
function wiki(lang, title) {
  const key = `${lang}:${title}`;
  if (!wikiCache.has(key)) {
    wikiCache.set(key, fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return wikiCache.get(key);
}
/* The story from Wikipedia into #wiki: the first of tries ([lang, title, note]) that has an
   article about the right kind of thing. still() says whether the same target is still locked. */
export async function story(tries, none, still, about = /galakse|galaxy|cluster|hop|supercluster|quasar|kvasar|universe|univers|radiation|stråling/i) {
  const box = $("#wiki");
  if (EN) tries = tries.filter((t) => t[0] === "en").map(([l, t]) => [l, t]);
  for (const [lang, title, note] of tries) {
    if (!title) continue;
    const s = await wiki(lang, title);
    if (!still()) return;
    if (s && s.extract && s.type !== "disambiguation" && about.test(`${s.description || ""} ${s.extract}`)) {
      const img = s.thumbnail?.source;
      box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
        <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
        <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the full article ↗")}</a>
        <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
      return;
    }
  }
  if (still()) box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${esc(none)}</p>`;
}

/* The search box. entries: [{ sel, text (lowercase), label, sub }]; suggest: the labels to show
   before anything is typed; goTo(sel). */
export function setupSearch(entries, suggest, goTo) {
  const search = $("#search"), input = $("#search input"), results = $("#search ul");
  let hits = [], cursor = 0;
  function find(q) {
    q = q.trim().toLowerCase();
    if (q) {
      const starts = (e) => e.text.split(/\s+/).some((w) => w.startsWith(q));
      hits = entries.filter((e) => e.text.includes(q)).sort((a, b) => starts(b) - starts(a) || a.label.length - b.label.length).slice(0, 10);
    } else hits = suggest.map((nm) => entries.find((e) => e.label === nm)).filter(Boolean);
    cursor = 0;
    results.innerHTML = hits.length
      ? hits.map((e, k) => `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${esc(e.label)}</span><small>${esc(e.sub)}</small></button></li>`).join("")
      : `<li class="muted empty">${tr("Ingen treff.", "No match.")}</li>`;
  }
  const open = () => {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  };
  const close = () => (search.hidden = true);
  const pick = (e) => {
    close();
    goTo(e.sel);
  };
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) => b.setAttribute("aria-selected", String(k === cursor)));
    } else if (e.key === "Enter" && hits[cursor]) pick(hits[cursor]);
    else if (e.key === "Escape") close();
  });
  results.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) pick(hits[Number(b.dataset.k)]);
  });
  search.addEventListener("click", (e) => e.target === search && close());
  $("#open-search").addEventListener("click", open);
  return { open, close, isOpen: () => !search.hidden };
}

// About and the analysis panel.
export function setupPanels(charts) {
  $("#open-about").addEventListener("click", () => ($("#about").hidden = false));
  $("#about").addEventListener("click", (e) => (e.target.id === "about" || e.target.closest("[data-close]")) && ($("#about").hidden = true));
  $("#toggle-analysis").addEventListener("click", () => {
    const open = document.body.classList.toggle("no-analysis");
    $("#toggle-analysis").setAttribute("aria-pressed", String(!open));
    setTimeout(() => charts()?.resize(), 50);
  });
}

/* The light's journey: a clock in log10 of Gyr, from uMin to uMax (all light that has reached
   us). Buttons in #warp, the slider #year. */
export function lightClock(uMin, uMax) {
  const WARPS = EN ? [[0, "❚❚", "Pause (space)"], [0.25, "▶ The light&#39;s journey", "Play the light&#39;s journey (2)"], [0.7, "▶▶", "Faster (3)"]]
    : [[0, "❚❚", "Pause (mellomrom)"], [0.25, "▶ Lysets reise", "Spill av lysets reise (2)"], [0.7, "▶▶", "Raskere (3)"]];
  const c = { u: uMax, warp: 0, before: 0.25, perf: performance.now(), dragging: false };
  c.now = () => Math.min(uMax, c.u + ((performance.now() - c.perf) / 1000) * c.warp);
  c.set = (u) => {
    c.u = Math.min(uMax, Math.max(uMin, u));
    c.perf = performance.now();
  };
  c.setWarp = (w) => {
    c.set(c.now());
    if (w === 0 && c.warp !== 0) c.before = c.warp;
    if (w > 0 && c.now() >= uMax - 0.01) c.set(uMin);
    c.warp = w;
    $$("#warp button[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.w) === w)));
  };
  c.all = () => c.now() >= uMax - 1e-3;
  c.toggle = () => c.setWarp(c.warp === 0 ? c.before || 0.25 : 0);
  c.key = (k) => c.setWarp(WARPS[k - 1][0]);
  $("#warp").innerHTML = WARPS.map(([w, label, title]) => `<button type="button" data-w="${w}" title="${title}">${label}</button>`).join("") +
    `<button type="button" data-all title="${tr("Vis alt lys som har nådd oss (A)", "Show all the light that has reached us (A)")}">${tr("ALT", "ALL")}</button>`;
  $("#warp").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.all != null) {
      c.setWarp(0);
      c.set(uMax);
    } else c.setWarp(Number(b.dataset.w));
  });
  const year = $("#year");
  year.min = uMin;
  year.max = uMax;
  year.step = 0.001;
  year.addEventListener("input", () => {
    c.dragging = true;
    c.set(Number(year.value));
  });
  year.addEventListener("change", () => (c.dragging = false));
  return c;
}

/* Keys shared by both pages. h: { search, clock, follow(), escape(), extra(key) }. */
export function setupKeys(h) {
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      h.search.isOpen() ? h.search.close() : h.search.open();
      return;
    }
    if (e.target.closest("input[type=search], textarea")) return;
    const k = e.key.toLowerCase();
    if (e.key === "/") {
      e.preventDefault();
      h.search.open();
    } else if (e.key === " ") {
      e.preventDefault();
      h.clock.toggle();
    } else if (["1", "2", "3"].includes(e.key)) h.clock.key(Number(e.key));
    else if (k === "a") {
      h.clock.setWarp(0);
      h.clock.set(Infinity);
    } else if (k === "f") h.follow();
    else if (e.key === "Escape") {
      if (!$("#about").hidden) $("#about").hidden = true;
      else h.escape();
    } else h.extra?.(k);
  });
}

/* Hovering and clicking in the scene. pick(x, y, radius) -> sel or null; tipOf(sel) -> [title,
   line]; select(sel, fly). */
export function setupPointer({ pick, tipOf, select, state }) {
  const canvas = $("#gl"), tip = $("#tip");
  let down = null, hoverXY = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (hoverXY = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    hoverXY = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect();
    const sel = pick(e.clientX - r.left, e.clientY - r.top, 8);
    if (sel && !same(sel, state.sel)) select(sel, true);
    else if (!sel && state.sel && !state.following) select(null);
  });
  return function hover() {
    if (!hoverXY) return;
    const r = canvas.getBoundingClientRect();
    const sel = pick(hoverXY.x - r.left, hoverXY.y - r.top, 6);
    canvas.style.cursor = sel ? "pointer" : "grab";
    if (!sel) {
      tip.hidden = true;
      return;
    }
    const [a, b] = tipOf(sel);
    tip.hidden = false;
    tip.style.transform = `translate(${hoverXY.x + 14}px, ${hoverXY.y + 12}px)`;
    tip.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`;
  };
}

/* Labels placed in order, none on top of another; a label whose point sits almost on a point
   already named is left out. */
export function labeller(scene) {
  const box = $("#labels");
  const mk = (text, cls) => {
    const el = document.createElement("span");
    el.className = `label ${cls}`;
    el.textContent = text;
    box.appendChild(el);
    return el;
  };
  let placed = [], points = [];
  return {
    mk,
    begin(all) {
      for (const l of all) l.el.hidden = true;
      placed = [];
      points = [];
    },
    put(l, p, important = false) {
      const s = p && scene.screen(p);
      if (!s || s.x < -50 || s.x > scene.width + 50 || s.y < -20 || s.y > scene.height + 20) return false;
      if (!important && points.some((q) => (q.x - s.x) ** 2 + (q.y - s.y) ** 2 < 20 * 20)) return false;
      const w = l.el.textContent.length * 6.6 + 6;
      const free = (b) => !placed.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
      const b = [[9, -8], [9, 8], [-w - 9, -8]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 })).find((b) => important || free(b));
      if (!b) return false;
      placed.push(b);
      points.push(s);
      l.el.hidden = false;
      l.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
      return true;
    },
  };
}

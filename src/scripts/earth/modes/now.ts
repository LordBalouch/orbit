/* The Earth now: earthquakes (USGS) and events (NASA EONET). */

import * as THREE from "three";
import { lonLat } from "../scene.ts";
import {
  Quakes,
  Events,
  EVENT_KINDS as EV_KINDS,
  DEPTHS,
  depthColor,
  type EarthEvent,
  type EventKind as NowKind,
} from "../now.ts";
import { tr, EN, LOCALE } from "../../shared/language.ts";
import { find, closest, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

const ago = (t: number) => {
  const m = Math.max(0, (Date.now() - t) / 60e3);
  return m < 60
    ? tr(`for ${Math.round(m)} min siden`, `${Math.round(m)} min ago`)
    : m < 48 * 60
      ? tr(`for ${Math.round(m / 60)} t siden`, `${Math.round(m / 60)} h ago`)
      : tr(`for ${Math.round(m / 1440)} døgn siden`, `${Math.round(m / 1440)} days ago`);
};
const mag = (m: number) => `M ${nf1.format(m)}`;
const evKind = (e: EarthEvent) => (EN ? e.kind.en : e.kind.no);
const evMag = (e: EarthEvent) =>
  e.mag == null
    ? ""
    : e.unit === "kts"
      ? `${nf.format(Math.round(e.mag * 1.852))} km/t ${tr("vind", "wind")}`
      : e.unit === "acres"
        ? `${nf.format(Math.round(e.mag * 0.004047))} km² ${tr("brent", "burnt")}`
        : e.unit === "NM^2"
          ? `${nf.format(Math.round(e.mag * 3.43))} km²`
          : `${nf.format(e.mag)} ${esc(e.unit)}`;
const evIcon = (e: EarthEvent) => `<i class="evi k${e.kind.k}" style="color:${e.kind.color}"></i>`;
const shortDay = (t: number) =>
  new Date(t).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });

export function createNow(app: App) {
  const { scene, state, panel } = app;
  const quakes = new Quakes(scene);
  const events = new Events(scene);
  const quakeSt: {
    sel: number;
    ev: number;
    err: string | null;
    loading: Promise<void> | null;
    evErr: string | null;
    show: string;
  } = { sel: -1, ev: -1, err: null, loading: null, evErr: null, show: "all" };
  {
    const v = hashGet("show");
    if (v && (v === "quakes" || EV_KINDS[v])) quakeSt.show = v;
  }
  function enterNow() {
    if (!quakes.when || Date.now() - quakes.when > 5 * 60e3) nowLoad();
    nowPanel();
  }
  function nowLoad() {
    if (!events.when || Date.now() - events.when > 30 * 60e3) {
      events
        .load()
        .then(
          () => (quakeSt.evErr = null),
          (e) => (quakeSt.evErr = e.message),
        )
        .finally(() => state.mode === "now" && state.selected < 0 && nowPanel());
    }
    quakeSt.loading ??= quakes
      .load()
      .then(
        () => (quakeSt.err = null),
        (e) => (quakeSt.err = e.message),
      )
      .finally(() => {
        quakeSt.loading = null;
        quakeSt.sel = -1;
        quakeSt.ev = -1;
        if (state.mode === "now" && state.selected < 0) nowPanel();
      });
  }
  window.setInterval(() => state.mode === "now" && !document.hidden && nowLoad(), 5 * 60e3);
  function quakeRow(k: number) {
    const q = quakes.list[k];
    return `<li><button type="button" data-quake="${k}" aria-pressed="${k === quakeSt.sel}"><span><i class="qdot" style="background:${depthColor(q.depth)}"></i><b>${mag(q.m)}</b> ${esc(q.place)}</span><small>${ago(q.t)}</small></button></li>`;
  }
  function quakeCard(k: number) {
    const q = quakes.list[k];
    const when = new Date(q.t).toLocaleString(LOCALE, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `<div class="site-card"><div class="kicker">${tr("Jordskjelv", "Earthquake")} · ${ago(q.t)}</div><h3>${mag(q.m)} · ${esc(q.place)}</h3>
      <dl class="facts"><dt>${tr("Tid", "Time")}</dt><dd>${esc(when)}</dd><dt>${tr("Dybde", "Depth")}</dt><dd>${nf.format(Math.round(q.depth))} km</dd>
      <dt>${tr("Sted", "Location")}</dt><dd>${nf1.format(Math.abs(q.lat))}° ${q.lat >= 0 ? "N" : "S"}, ${nf1.format(Math.abs(q.lon))}° ${q.lon >= 0 ? tr("Ø", "E") : tr("V", "W")}</dd>
      ${q.felt ? `<dt>${tr("Kjent av", "Felt by")}</dt><dd>${nf.format(q.felt)} ${tr("som har meldt fra", "who reported it")}</dd>` : ""}
      ${q.tsunami ? `<dt>${tr("Tsunami", "Tsunami")}</dt><dd>${tr("Skjelvet var i havet. USGS viser om det ble sendt tsunamivarsel.", "The quake was at sea. The USGS shows whether a tsunami warning was issued.")}</dd>` : ""}</dl>
      <div class="row"><a class="btn ghost" href="${esc(q.url)}" target="_blank" rel="noopener">USGS ↗</a></div></div>`;
  }
  function eventRow(k: number) {
    const e = events.list[k];
    return `<li><button type="button" data-event="${k}" aria-pressed="${k === quakeSt.ev}"><span>${evIcon(e)}${esc(e.title)}</span><small>${ago(e.t)}</small></button></li>`;
  }
  function eventCard(k: number) {
    const e = events.list[k];
    return `<div class="site-card"><div class="kicker">${evIcon(e)}${evKind(e)} · NASA EONET</div><h3>${esc(e.title)}</h3>
      <dl class="facts"><dt>${tr("Sist meldt", "Last reported")}</dt><dd>${esc(shortDay(e.t))} (${ago(e.t)})</dd>
      ${e.track.length > 1 ? `<dt>${tr("Fulgt siden", "Tracked since")}</dt><dd>${esc(shortDay(e.start))}, ${nf.format(e.track.length)} ${tr("posisjoner", "positions")}</dd>` : ""}
      ${evMag(e) ? `<dt>${tr("Størrelse", "Size")}</dt><dd>${evMag(e)}</dd>` : ""}
      <dt>${tr("Sted", "Location")}</dt><dd>${nf1.format(Math.abs(e.lat))}° ${e.lat >= 0 ? "N" : "S"}, ${nf1.format(Math.abs(e.lon))}° ${e.lon >= 0 ? tr("Ø", "E") : tr("V", "W")}</dd></dl>
      ${e.src ? `<div class="row"><a class="btn ghost" href="${esc(e.src)}" target="_blank" rel="noopener">${tr("Kilden", "Source")} ↗</a></div>` : ""}</div>`;
  }
  /* The tabs: everything, the earthquakes, or one kind of event. They choose what the globe
     shows as well as the panel. */
  const showsQuakes = () => quakeSt.show === "all" || quakeSt.show === "quakes";
  function nowFilter() {
    const on = state.mode === "now";
    quakes.setVisible(on && showsQuakes());
    events.setVisible(on && quakeSt.show !== "quakes");
    events.setKinds(quakeSt.show === "all" ? null : EV_KINDS[quakeSt.show] || null);
  }
  const tab = (id: string, icon: string, label: string, count?: number) =>
    `<button type="button" class="nowtab" data-show="${id}" aria-pressed="${quakeSt.show === id}">${icon}${label}${count != null ? ` <small>${nf.format(count)}</small>` : ""}</button>`;
  function nowTabs() {
    const E2 = events.list;
    return `<div class="nowtabs">${tab("all", "", tr("Alle", "All"))}${tab("quakes", `<i class="qdot" style="background:#fb7185"></i>`, tr("Jordskjelv", "Earthquakes"), quakes.list.length)}${Object.entries(
      EV_KINDS,
    )
      .map(([id, K]): [string, NowKind, number] => [id, K, E2.filter((e) => e.kind === K).length])
      .filter(([, , c]) => c)
      .map(([id, K, c]) =>
        tab(
          id,
          `<i class="evi k${K.k}" style="color:${K.color}"></i>`,
          EN ? K.tab[1] : K.tab[0],
          c,
        ),
      )
      .join("")}</div>`;
  }
  function quakesSection(withHead: boolean) {
    const L = quakes.list;
    if (!L.length)
      return `<p class="muted">${quakeSt.err ? tr(`Fikk ikke hentet jordskjelvene fra USGS (${esc(quakeSt.err)}). Prøver igjen om fem minutter.`, `Could not fetch the earthquakes from the USGS (${esc(quakeSt.err)}). Trying again in five minutes.`) : tr("Henter jordskjelvene fra USGS …", "Fetching the earthquakes from the USGS …")}</p>`;
    const order = L.map((q, k) => k);
    const biggest = [...order].sort((a, b) => L[b].m - L[a].m).slice(0, withHead ? 5 : 8);
    const newest = [...order].sort((a, b) => L[b].t - L[a].t).slice(0, withHead ? 4 : 6);
    return `${withHead ? `<h3 class="nowhead"><i class="qdot" style="background:#fb7185"></i>${tr("Jordskjelv", "Earthquakes")} <span class="muted">· USGS · ${tr("siste sju døgn", "last seven days")}</span></h3>` : ""}
      <div class="qlegend">${DEPTHS.map((d) => `<span><i class="qdot" style="background:${d.color}"></i>${EN ? d.en : d.no}</span>`).join("")}<span class="muted">${tr("Større prikk er sterkere skjelv. Ringene: siste døgn og M 6 eller mer.", "A bigger dot is a stronger quake. Rings: the last day and M 6 or more.")}</span></div>
      <div class="kicker" style="margin-top:10px">${tr("De største", "The largest")}</div><ul class="list quakes">${biggest.map(quakeRow).join("")}</ul>
      <div class="kicker" style="margin-top:10px">${tr("De nyeste", "The newest")}</div><ul class="list quakes">${newest.map(quakeRow).join("")}</ul>`;
  }
  function eventsSection(K: NowKind | null, withHead: boolean) {
    const E2 = events.list;
    if (!E2.length)
      return quakeSt.evErr
        ? `<p class="muted small">${tr("Fikk ikke hentet hendelsene fra NASA EONET.", "Could not fetch the events from NASA EONET.")}</p>`
        : "";
    const kinds = K ? [K] : Object.values(EV_KINDS);
    return kinds
      .map((K2) => {
        const rows = E2.map((e, k) => k)
          .filter((k) => E2[k].kind === K2)
          .sort((a, b) => E2[b].t - E2[a].t);
        if (!rows.length) return "";
        return `${withHead ? `<h3 class="nowhead"><i class="evi k${K2.k}" style="color:${K2.color}"></i>${EN ? K2.tab[1] : K2.tab[0]} <span class="muted">· NASA EONET · ${nf.format(rows.length)}</span></h3>` : ""}
        <ul class="list quakes">${rows.map(eventRow).join("")}</ul>`;
      })
      .join("");
  }
  const NOW_TITLE: Record<string, [string, string]> = {
    all: ["Jorda akkurat nå", "The Earth right now"],
    quakes: ["Jordskjelv siste sju døgn", "Earthquakes in the last seven days"],
    wildfires: ["Skogbranner som brenner nå", "Wildfires burning now"],
    volcanoes: ["Vulkaner i utbrudd", "Volcanoes erupting"],
    severeStorms: ["Tropiske stormer nå", "Tropical storms now"],
    seaLakeIce: ["Store isfjell som driver", "Large icebergs adrift"],
  };
  function nowPanel() {
    panel.hidden = false;
    const L = quakes.list,
      E2 = events.list,
      show = quakeSt.show,
      K = EV_KINDS[show];
    const title = NOW_TITLE[show] ?? NOW_TITLE.all;
    const src = show === "quakes" ? "USGS" : K ? "NASA EONET" : "USGS · NASA EONET";
    let live;
    if (show === "quakes" && L.length) {
      const day = L.filter((q) => Date.now() - q.t < 864e5).length,
        top = Math.max(...L.map((q) => q.m));
      live = [
        [tr("Siste 7 døgn", "Last 7 days"), nf.format(L.length)],
        [tr("Siste døgn", "Last day"), nf.format(day)],
        [tr("Størst", "Largest"), mag(top)],
      ];
    } else if (K) {
      const mine = E2.filter((e) => e.kind === K),
        newest = Math.max(...mine.map((e) => e.t));
      live = [
        [tr("Åpne nå", "Open now"), nf.format(mine.length)],
        [tr("Sist meldt", "Last report"), mine.length ? ago(newest) : "–"],
      ];
    } else
      live = [
        [tr("Jordskjelv", "Earthquakes"), nf.format(L.length)],
        [
          tr("Branner, vulkaner, stormer, is", "Fires, volcanoes, storms, ice"),
          nf.format(E2.length),
        ],
      ];
    const body =
      show === "quakes"
        ? quakesSection(false)
        : K
          ? eventsSection(K, false)
          : quakesSection(true) + eventsSection(null, true);
    const note =
      show === "quakes" || show === "all"
        ? tr(
            "Jordskjelvene er fra U.S. Geological Survey: alle fra M 2,5 over hele verden, oppdatert hvert femte minutt her. Hvert trinn opp på skalaen er omtrent 32 ganger mer energi. Stedsnavnene er USGS sine, på engelsk. ",
            "The earthquakes are from the U.S. Geological Survey: every one from M 2.5 worldwide, refreshed here every five minutes. Each step up the scale is about 32 times more energy. ",
          )
        : "";
    const note2 =
      show !== "quakes"
        ? tr(
            "Hendelsene er dem NASA følger i EONET og som fortsatt er åpne fra de siste 30 dagene.",
            "The events are the ones NASA tracks in EONET that are still open from the last 30 days.",
          ) +
          (show === "wildfires" || show === "all"
            ? tr(
                " «Prescribed fire» er planlagt brenning for å hindre større branner.",
                " A prescribed fire is a planned burn to prevent bigger fires.",
              )
            : "")
        : "";
    panel.innerHTML = `<div class="kicker">${tr("Jorda nå", "The Earth now")} · ${src}</div><h2>${tr(...title)}</h2>
      ${nowTabs()}
      <div class="live">${live.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
      <div id="quake">${quakeSt.sel >= 0 ? quakeCard(quakeSt.sel) : quakeSt.ev >= 0 ? eventCard(quakeSt.ev) : ""}</div>
      ${body}
      <p class="note">${note}${note2}</p>`;
  }
  function setShow(id: string) {
    quakeSt.show = id;
    if (quakeSt.sel >= 0 && !showsQuakes()) {
      quakeSt.sel = -1;
      quakes.select(-1);
    }
    if (
      quakeSt.ev >= 0 &&
      (id === "quakes" || (EV_KINDS[id] && events.list[quakeSt.ev].kind !== EV_KINDS[id]))
    ) {
      quakeSt.ev = -1;
      events.select(-1);
    }
    hashSet("show", id === "all" ? null : id);
    nowFilter();
    nowPanel();
    // Turn the globe towards the events of that kind (the middle of them).
    const K = EV_KINDS[id],
      mine = K ? events.list.filter((e) => e.kind === K) : [];
    if (mine.length) {
      const c = new THREE.Vector3();
      for (const e of mine) c.add(lonLat(e.lon, e.lat));
      if (c.length() > 0.2 * mine.length)
        scene.flyTo(scene.earth.localToWorld(c.normalize()), mine.length === 1 ? 2.2 : 3.4, 1600);
    }
  }
  function showEvent(k: number) {
    const e = events.list[k];
    if (!e) return;
    quakeSt.ev = k;
    quakeSt.sel = -1;
    quakes.select(-1);
    events.select(k);
    nowPanel();
    find("#quake")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    scene.flyTo(scene.earth.localToWorld(lonLat(e.lon, e.lat)), 2.2, 1800);
  }
  function showQuake(k: number, fly = true) {
    const q = quakes.list[k];
    if (!q) return;
    quakeSt.sel = k;
    quakeSt.ev = -1;
    events.select(-1);
    quakes.select(k);
    nowPanel();
    if (fly) scene.flyTo(scene.earth.localToWorld(lonLat(q.lon, q.lat)), 2.2, 1800);
  }
  panel.addEventListener("click", (e) => {
    const b = closest(e, "[data-quake]");
    if (b && state.mode === "now") showQuake(Number(b.dataset.quake));
    const ev = closest(e, "[data-event]");
    if (ev && state.mode === "now") showEvent(Number(ev.dataset.event));
    const t = closest(e, "[data-show]");
    if (t && state.mode === "now") setShow(t.dataset.show ?? "all");
  });
  // A click on the globe: an event or an earthquake under the pointer. True if there was one.
  function click(x: number, y: number) {
    const ev = events.pick(x, y);
    if (ev >= 0) {
      showEvent(ev);
      return true;
    }
    const k = quakes.pick(x, y);
    if (k >= 0) showQuake(k);
    return k >= 0;
  }
  // The tip for what is under the pointer, or null.
  function tip(x: number, y: number): string | null {
    const ev = events.pick(x, y);
    if (ev >= 0) {
      const e = events.list[ev];
      return `<b>${esc(e.title)}</b><span>${evKind(e)} · ${ago(e.t)}${evMag(e) ? ` · ${evMag(e)}` : ""}</span>`;
    }
    const k = quakes.pick(x, y);
    if (k < 0) return null;
    const q = quakes.list[k];
    return `<b>${mag(q.m)} · ${esc(q.place)}</b><span>${ago(q.t)} · ${tr("dybde", "depth")} ${nf.format(Math.round(q.depth))} km</span>`;
  }
  return {
    frame(now: number) {
      quakes.frame(now);
      events.frame(now);
    },
    enter: enterNow,
    filter: nowFilter,
    panel: nowPanel,
    click,
    tip,
  };
}

/* The Earth now: earthquakes (USGS), events (NASA EONET) and the fireballs since 1988 (CNEOS). */

import * as THREE from "three";
import { lonLat } from "../scene.ts";
import {
  Quakes,
  Events,
  Fireballs,
  FIREBALL_NEW,
  FIREBALL_OLD,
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
const longDay = (t: number) =>
  new Date(t).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });
/** Energy in kilotons of TNT, as tons below one kiloton. */
const ktText = (kt: number) =>
  kt >= 10
    ? `${nf.format(Math.round(kt))} kt`
    : kt >= 1
      ? `${nf1.format(kt)} kt`
      : `${nf.format(Math.round(kt * 1000))} ${tr("tonn", "tons")}`;
const where = (lat: number, lon: number) =>
  `${nf1.format(Math.abs(lat))}° ${lat >= 0 ? "N" : "S"}, ${nf1.format(Math.abs(lon))}° ${lon >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const fbDot = (t: number) =>
  `<i class="qdot" style="background:${Date.now() - t < 365 * 864e5 ? FIREBALL_NEW : FIREBALL_OLD}"></i>`;

export function createNow(app: App) {
  const { scene, state, panel } = app;
  const quakes = new Quakes(scene);
  const events = new Events(scene);
  const fireballs = new Fireballs(scene);
  const quakeSt: {
    sel: number;
    ev: number;
    fb: number;
    err: string | null;
    loading: Promise<void> | null;
    evErr: string | null;
    fbErr: string | null;
    show: string;
  } = { sel: -1, ev: -1, fb: -1, err: null, loading: null, evErr: null, fbErr: null, show: "all" };
  {
    const v = hashGet("show");
    if (v && (v === "quakes" || v === "fireballs" || EV_KINDS[v])) quakeSt.show = v;
  }
  let fbLoading: Promise<unknown> | null = null;
  function fireballsLoad() {
    fbLoading ??= fireballs.load().then(
      () => {
        quakeSt.fbErr = null;
        nowFilter();
        if (state.mode === "now" && state.selected < 0) nowPanel();
      },
      (e: Error) => {
        quakeSt.fbErr = e.message;
        fbLoading = null;
        if (state.mode === "now" && state.selected < 0) nowPanel();
      },
    );
  }
  function enterNow() {
    fireballsLoad();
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
  function fireballRow(k: number) {
    const f = fireballs.list[k];
    return `<li><button type="button" data-fireball="${k}" aria-pressed="${k === quakeSt.fb}"><span>${fbDot(f.t)}<b>${ktText(f.kt)}</b> ${where(f.lat, f.lon)}</span><small>${esc(longDay(f.t))}</small></button></li>`;
  }
  function fireballCard(k: number) {
    const f = fireballs.list[k];
    const when = new Date(f.t).toLocaleString(LOCALE, {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
    const hiroshima = f.kt / 15;
    return `<div class="site-card"><div class="kicker">${fbDot(f.t)}${tr("Ildkule", "Fireball")} · CNEOS</div><h3>${ktText(f.kt)} · ${esc(longDay(f.t))}</h3>
      <dl class="facts"><dt>${tr("Tid", "Time")}</dt><dd>${esc(when)} UTC</dd>
      <dt>${tr("Energi", "Energy")}</dt><dd>${ktText(f.kt)} TNT${hiroshima >= 0.5 ? ` (${tr("som", "like")} ${nf1.format(hiroshima)} ${tr("Hiroshima-bomber", "Hiroshima bombs")})` : ""}</dd>
      ${f.alt != null ? `<dt>${tr("Høyde", "Height")}</dt><dd>${nf1.format(f.alt)} km ${tr("der den lyste sterkest", "at its brightest")}</dd>` : ""}
      ${f.vel != null ? `<dt>${tr("Fart", "Speed")}</dt><dd>${nf1.format(f.vel)} km/s</dd>` : ""}
      <dt>${tr("Sted", "Location")}</dt><dd>${where(f.lat, f.lon)}</dd></dl>
      <div class="row"><a class="btn ghost" href="https://cneos.jpl.nasa.gov/fireballs/" target="_blank" rel="noopener">CNEOS ↗</a></div></div>`;
  }
  function fireballsSection() {
    const L = fireballs.list;
    if (!L.length)
      return `<p class="muted">${quakeSt.fbErr ? tr("Fikk ikke lastet ildkulene.", "Could not load the fireballs.") : tr("Henter ildkulene …", "Fetching the fireballs …")}</p>`;
    const order = L.map((f, k) => k);
    const biggest = [...order].sort((a, b) => L[b].kt - L[a].kt).slice(0, 6);
    return `<div class="qlegend"><span><i class="qdot" style="background:${FIREBALL_NEW}"></i>${tr("siste år", "last year")}</span><span><i class="qdot" style="background:${FIREBALL_OLD}"></i>${tr("eldre", "older")}</span><span class="muted">${tr("Større prikk er mer energi. Ringene: 1 kilotonn eller mer.", "A bigger dot is more energy. Rings: a kiloton or more.")}</span></div>
      <div class="kicker" style="margin-top:10px">${tr("De største", "The largest")}</div><ul class="list quakes">${biggest.map(fireballRow).join("")}</ul>
      <div class="kicker" style="margin-top:10px">${tr("De nyeste", "The newest")}</div><ul class="list quakes">${order.slice(0, 6).map(fireballRow).join("")}</ul>
      <p>${tr(
        "En ildkule er en stein fra rommet, fra noen centimeter til noen meter stor, som treffer lufta med 11–70 km/s og eksploderer i et lysglimt 20–60 km oppe. Amerikanske satellitter som skal se etter rakettoppskytinger, fanger glimtet. Det skjer noen ganger i måneden, mest over havet, så nesten ingen ser dem. Den største var over Tsjeljabinsk i Russland 15. februar 2013: trykkbølgen knuste vinduer i hele byen og skadet rundt 1 500 mennesker.",
        "A fireball is a rock from space, from a few centimetres to a few metres across, that hits the air at 11–70 km/s and bursts in a flash 20–60 km up. US satellites that watch for rocket launches catch the flash. It happens a few times a month, mostly over the sea, so hardly anyone sees them. The largest was over Chelyabinsk in Russia on 15 February 2013: the blast broke windows across the city and injured about 1,500 people.",
      )}</p>
      <div class="row"><button type="button" class="btn small" data-now-go="eclipses">${tr("Meteorsvermene (Formørkelser)", "The meteor showers (Eclipses)")}</button></div>`;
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
    // The tab belongs to this view; it is not kept in the address after leaving it.
    if (!on && hashGet("show")) hashSet("show", null);
    const fb = quakeSt.show === "fireballs";
    quakes.setVisible(on && showsQuakes());
    events.setVisible(on && quakeSt.show !== "quakes" && !fb);
    fireballs.setVisible(on && fb);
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
      .join(
        "",
      )}${fireballs.list.length ? tab("fireballs", `<i class="qdot" style="background:${FIREBALL_NEW}"></i>`, tr("Ildkuler", "Fireballs"), fireballs.list.length) : ""}</div>`;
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
    fireballs: ["Ildkuler siden 1988", "Fireballs since 1988"],
  };
  function nowPanel() {
    panel.hidden = false;
    const L = quakes.list,
      E2 = events.list,
      show = quakeSt.show,
      K = EV_KINDS[show];
    const title = NOW_TITLE[show] ?? NOW_TITLE.all;
    const src =
      show === "quakes"
        ? "USGS"
        : show === "fireballs"
          ? "NASA/JPL CNEOS"
          : K
            ? "NASA EONET"
            : "USGS · NASA EONET";
    const F = fireballs.list;
    let live;
    if (show === "fireballs") {
      live = [
        [tr("Siden 1988", "Since 1988"), nf.format(F.length)],
        [
          tr("Siste år", "Last year"),
          nf.format(F.filter((f) => Date.now() - f.t < 365 * 864e5).length),
        ],
        [tr("Størst", "Largest"), F.length ? ktText(Math.max(...F.map((f) => f.kt))) : "–"],
      ];
    } else if (show === "quakes" && L.length) {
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
      show === "fireballs"
        ? fireballsSection()
        : show === "quakes"
          ? quakesSection(false)
          : K
            ? eventsSection(K, false)
            : quakesSection(true) + eventsSection(null, true);
    const note =
      show === "fireballs"
        ? tr(
            `Fra NASA/JPL Center for Near Earth Object Studies (CNEOS), som får målingene fra amerikanske myndigheters sensorer. Bare ildkuler med kjent sted er med. Energien er anslått fra lysglimtet, i kilotonn TNT (Hiroshima-bomben var rundt 15 kt). Hentet ${shortDay(fireballs.fetched)}.`,
            `From NASA/JPL's Center for Near Earth Object Studies (CNEOS), which gets the measurements from US government sensors. Only fireballs with a known place are here. The energy is estimated from the flash, in kilotons of TNT (the Hiroshima bomb was about 15 kt). Fetched ${shortDay(fireballs.fetched)}.`,
          )
        : show === "quakes" || show === "all"
          ? tr(
              "Jordskjelvene er fra U.S. Geological Survey: alle fra M 2,5 over hele verden, oppdatert hvert femte minutt her. Hvert trinn opp på skalaen er omtrent 32 ganger mer energi. Stedsnavnene er USGS sine, på engelsk. ",
              "The earthquakes are from the U.S. Geological Survey: every one from M 2.5 worldwide, refreshed here every five minutes. Each step up the scale is about 32 times more energy. ",
            )
          : "";
    const note2 =
      show !== "quakes" && show !== "fireballs"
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
      <div id="quake">${quakeSt.sel >= 0 ? quakeCard(quakeSt.sel) : quakeSt.ev >= 0 ? eventCard(quakeSt.ev) : quakeSt.fb >= 0 && show === "fireballs" ? fireballCard(quakeSt.fb) : ""}</div>
      ${body}
      <p class="note">${note}${note2}</p>`;
  }
  function setShow(id: string) {
    quakeSt.show = id;
    if (id !== "fireballs" && quakeSt.fb >= 0) {
      quakeSt.fb = -1;
      fireballs.select(-1);
    }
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
  function showFireball(k: number, fly = true) {
    const f = fireballs.list[k];
    if (!f) return;
    quakeSt.fb = k;
    fireballs.select(k);
    nowPanel();
    find("#quake")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (fly) scene.flyTo(scene.earth.localToWorld(lonLat(f.lon, f.lat)), 2.4, 1800);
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
    const fb = closest(e, "[data-fireball]");
    if (fb && state.mode === "now") showFireball(Number(fb.dataset.fireball));
    const go = closest(e, "[data-now-go]");
    if (go && state.mode === "now") app.setMode("eclipses");
  });
  // A click on the globe: an event or an earthquake under the pointer. True if there was one.
  function click(x: number, y: number) {
    const f = fireballs.pick(x, y);
    if (f >= 0) {
      showFireball(f, false);
      return true;
    }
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
    const f = fireballs.pick(x, y);
    if (f >= 0) {
      const b = fireballs.list[f];
      return `<b>${tr("Ildkule", "Fireball")} · ${ktText(b.kt)}</b><span>${esc(longDay(b.t))}${b.alt != null ? ` · ${nf1.format(b.alt)} km ${tr("oppe", "up")}` : ""}</span>`;
    }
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
      fireballs.frame(now);
    },
    enter: enterNow,
    filter: nowFilter,
    panel: nowPanel,
    click,
    tip,
  };
}

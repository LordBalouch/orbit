/* Norway: the sky tonight, Norway's satellites, what is overhead, trains and ferries. */

import { Tonight, candidates, compass, planetName, type Planet, type Sky } from "../tonight.ts";
import { Traffic, KINDS, delayText, vehicleName, type Kind } from "../traffic.ts";
import { lonLat } from "../scene.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { esc, nf, clockTime, closest } from "../format.ts";
import type { VisiblePass } from "../worker.ts";
import { TYPE_NAMES, NOR_COLOR } from "../words.ts";
import type { App } from "../app.ts";

const way = (a: number, b: number) =>
  compass(a) === compass(b)
    ? `${tr("i", "in the")} ${compass(a)}`
    : `${tr("fra", "from")} ${compass(a)} ${tr("mot", "to")} ${compass(b)}`;

export function createNorway(app: App) {
  const { scene, state, D, panel, active, worker, pending } = app;
  const traffic = new Traffic(scene);
  traffic.onUpdate(() => {
    if (state.mode !== "norway") return;
    app.filters.legend();
    if (state.selected < 0) app.norway.panel();
  });
  const night: {
    sky: Sky | null;
    passes: VisiblePass[] | null;
    key: string;
    when: number;
    tonight: Tonight | null;
    cand: ReturnType<typeof candidates> | null;
  } = { sky: null, passes: null, key: "", when: 0, tonight: null, cand: null };
  async function tonightLoad(force = false) {
    if (state.mode !== "norway" || !app.ticks.ready) return;
    const o = state.observer,
      t = app.simNow(),
      key = `${o.lat},${o.lon}`;
    if (!force && key === night.key && Math.abs(t - night.when) < 10 * 60e3) return;
    night.key = key;
    night.when = t;
    try {
      night.tonight ??= new Tonight(
        await fetch("data/solar-system/planets.json").then((r) => r.json() as Promise<Planet[]>),
      );
      night.sky = night.tonight.sky(t, o.lat, o.lon);
    } catch {
      night.sky = null;
    }
    const c = (night.cand ??= candidates(D, active));
    pending.visible = (m) => {
      night.passes = m.list as VisiblePass[];
      if (state.mode === "norway" && state.selected < 0) norwayPanel();
    };
    worker.postMessage({ type: "visible", ids: c.ids, t, lat: o.lat, lon: o.lon, hours: 24 });
  }
  window.setInterval(() => tonightLoad(), 60e3);
  function tonightSection() {
    const o = state.observer,
      s = night.sky;
    const where =
      o.name === tr("deg", "you")
        ? tr("der du er", "where you are")
        : tr(`i ${esc(o.name)}`, `in ${esc(o.name)}`);
    const head = `<div class="kicker">${tr(`På himmelen i kveld, ${where}`, `In the sky tonight, ${where}`)}</div>`;
    if (!s) return `${head}<p class="muted">${tr("Regner ut …", "Working it out …")}</p>`;
    if (!s.night)
      return `${head}<p class="muted">${tr("Det blir ikke mørkt det neste døgnet (midnattssol eller lyse netter).", "It does not get dark in the next day (midnight sun or light nights).")}</p>`;
    const night0 = s.night;
    const today = new Date(app.simNow()).toDateString();
    const at = (ms: number) =>
      new Date(ms).toDateString() === today
        ? clockTime(ms)
        : `${new Date(ms).toLocaleDateString(LOCALE, { weekday: "short" })} ${clockTime(ms)}`;
    // "now–08:23" when it is up already, "until 22:30" when it is about to go.
    const span = (a: number, b: number) =>
      a - app.simNow() < 11 * 60e3
        ? b - a < 11 * 60e3
          ? `${tr("til", "until")} ${at(b + 10 * 60e3)}`
          : `${tr("nå", "now")}–${at(b)}`
        : `${at(a)}–${at(b)}`;
    const rows = [];
    for (const p of s.planets)
      rows.push(
        `<li><div class="li"><span>${esc(planetName(p.name))}</span><small>${span(p.from, p.to)} · ${tr("høyest", "highest")} ${Math.round(p.alt)}° ${tr("i", "in the")} ${compass(p.az)}</small></div></li>`,
      );
    if (s.moon)
      rows.push(
        `<li><div class="li"><span>${tr("Månen", "The Moon")}</span><small>${tr(`${Math.round((s.moon.lit ?? 0) * 100)} % opplyst`, `${Math.round((s.moon.lit ?? 0) * 100)}% lit`)} · ${span(s.moon.from, s.moon.to)}</small></div></li>`,
      );
    const passes = (night.passes || [])
      .filter((p) => p.from < night0[1] + 3600e3 && p.max >= 20 && p.to - p.from >= 60e3)
      .slice(0, 10);
    const sat = passes.map((p) => {
      const tr0 = night.cand?.trains.get(p.i);
      const name = tr0
        ? tr(`Starlink-tog (${tr0.n} satellitter)`, `Starlink train (${tr0.n} satellites)`)
        : app.nice(p.i);
      return `<li><button type="button" data-pick="${p.i}"><span>${esc(name)}</span><small>${at(p.from)}–${clockTime(p.to)} · ${way(p.fromAz, p.toAz)}, ${tr("høyest", "highest")} ${Math.round(p.max)}°</small></button></li>`;
    });
    const darkNow = s.night[0] - app.simNow() < 11 * 60e3;
    return `${head}<h3>${darkNow ? tr(`Mørkt nå, til ${at(s.night[1])}`, `Dark now, until ${at(s.night[1])}`) : tr(`Mørkt fra ${at(s.night[0])} til ${at(s.night[1])}`, `Dark from ${at(s.night[0])} to ${at(s.night[1])}`)}</h3>
      <ul class="list">${rows.join("")}</ul>
      <div class="muted small" style="margin-top:10px">${tr("Satellitter du kan se med øynene", "Satellites you can see with your eyes")}</div>
      <ul class="list stack">${night.passes == null ? `<li><div class="li"><span class="muted">${tr("Regner ut …", "Working it out …")}</span></div></li>` : sat.join("") || `<li><div class="li"><span class="muted">${tr("Ingen synlige passeringer i natt.", "No visible passes tonight.")}</span></div></li>`}</ul>
      <p class="note">${tr("Planetene og månen er med når de er mer enn 10° over horisonten mens det er mørkt (sola mer enn 6° under). En satellitt er synlig når den er over 10°, i sollys, og himmelen din er mørk: den lyser fordi sola treffer den høyt der oppe. Romstasjonene, Hubble, de største satellittene og ferske Starlink-tog er med. Lysstyrken er ikke regnet ut.", "The planets and the Moon are listed when they are more than 10° above the horizon while it is dark (the Sun more than 6° below). A satellite is visible when it is above 10°, in sunlight, and your sky is dark: it shines because the Sun reaches it high up there. The space stations, Hubble, the largest satellites and fresh Starlink trains are included. The brightness is not worked out.")}</p>`;
  }

  let overheadList: [number, number][] = [];
  function norwayPanel() {
    panel.hidden = false;
    const nor = active
      .filter((i) => D.owner[i] === "NOR")
      .sort((a, b) => D.name[a].localeCompare(D.name[b]));
    const over = overheadList.slice(0, 10);
    tonightLoad();
    panel.innerHTML = `${tonightSection()}<div class="kicker" style="margin-top:18px">${tr("Norge i rommet", "Norway in space")}</div><h2>${tr(`${nf.format(nor.length)} aktive satellitter eid fra Norge`, `${nf.format(nor.length)} active satellites owned from Norway`)}</h2>
      <ul class="list">${nor.map((i) => `<li><button type="button" data-pick="${i}"><span>${esc(app.nice(i))}</span><small>${esc(TYPE_NAMES[D.type[i]] || "")} · ${nf.format(D.height[i])} km</small></button></li>`).join("")}</ul>
      <div class="kicker" style="margin-top:18px">${tr(`Over ${esc(state.observer.name)} nå`, `Over ${esc(state.observer.name)} now`)}</div>
      <h3>${overheadList.length ? tr(`${nf.format(overheadList.length)} aktive objekter er mer enn 10° over horisonten`, `${nf.format(overheadList.length)} active objects are more than 10° above the horizon`) : tr("Regner ut …", "Working it out …")}</h3>
      <ul class="list">${over.map(([i, el]) => `<li><button type="button" data-pick="${i}"><span>${esc(app.nice(i))}</span><small>${el}° ${tr("over horisonten", "above the horizon")}</small></button></li>`).join("")}</ul>
      <div class="row"><button type="button" class="btn" data-act="locate">${tr("Bruk min posisjon", "Use my location")}</button></div>
      <p class="note">${tr("Posisjonen brukes bare i nettleseren din og sendes ingen steder.", "Your location is used only in your browser and is sent nowhere.")}</p>
      ${trafficSection()}`;
  }
  function trafficSection() {
    const head = `<div class="kicker" style="margin-top:18px">${tr("Tog og ferjer i Norge nå", "Trains and ferries in Norway now")}</div>`;
    if (!traffic.when)
      return `${head}<h3>${traffic.error ? tr("Fikk ikke kontakt med Entur", "Could not reach Entur") : tr("Henter …", "Fetching …")}</h3>`;
    const late = traffic.list
      .filter((x) => x.kind === "rail" && (x.delay ?? 0) > 60)
      .sort((a, b) => (b.delay ?? 0) - (a.delay ?? 0))
      .slice(0, 6);
    const secs = Math.round((Date.now() - traffic.when) / 1000);
    return `${head}<h3>${tr(`${nf.format(traffic.count("rail"))} tog og ${nf.format(traffic.count("ferry"))} ferjer`, `${nf.format(traffic.count("rail"))} trains and ${nf.format(traffic.count("ferry"))} ferries`)}</h3>
      ${late.length ? `<div class="muted small">${tr("Mest forsinket", "Most delayed")}</div><ul class="list">${late.map((x) => `<li><button type="button" data-veh="${esc(x.id)}"><span>${esc(vehicleName(x))}</span><small>${esc(delayText(x.delay))}</small></button></li>`).join("")}</ul>` : `<p class="muted">${tr("Ingen tog er mer enn ett minutt forsinket.", "No train is more than a minute late.")}</p>`}
      <p class="note">${tr(`Fra Entur (NLOD), hentet for ${secs} s siden og på nytt hvert 20. sekund. Prikkene glir mellom posisjonene og ligger rundt et halvt minutt etter. Tog og ferjer vises bare i sanntid, ikke når du spoler.`, `From Entur (NLOD), fetched ${secs} s ago and again every 20 seconds. The dots glide between positions and are about half a minute behind. Trains and ferries show only in real time, not when you run the clock.`)}${traffic.error ? ` ${tr("Siste henting feilet.", "The last fetch failed.")}` : ""}</p>`;
  }
  let overheadTimer = 0;
  function overheadLoop() {
    window.clearTimeout(overheadTimer);
    if (state.mode !== "norway" || !app.ticks.ready) return;
    pending.overhead = (m) => {
      overheadList = m.list as [number, number][];
      if (state.mode === "norway" && state.selected < 0) norwayPanel();
      overheadTimer = window.setTimeout(overheadLoop, 4000);
    };
    worker.postMessage({
      type: "overhead",
      t: app.simNow(),
      lat: state.observer.lat,
      lon: state.observer.lon,
      only: active,
    });
  }
  // The legend in this mode: Norway's satellites, and the trains and ferries to turn on and off.
  function legend() {
    const nor = active.filter((i) => D.owner[i] === "NOR").length;
    return (
      `<div class="lg"><i style="background:${NOR_COLOR}"></i>${tr("Norskeide satellitter", "Norwegian-owned satellites")}<span>${nf.format(nor)}</span></div>` +
      (Object.keys(KINDS) as Kind[])
        .map(
          (k) =>
            `<button type="button" class="lg" data-traffic="${k}" aria-pressed="${traffic.show[k]}"><i style="background:${KINDS[k].color}"></i>${k === "rail" ? tr("Tog nå", "Trains now") : tr("Ferjer nå", "Ferries now")}<span>${traffic.when ? nf.format(traffic.count(k)) : "…"}</span></button>`,
        )
        .join("")
    );
  }
  // A click in the legend: true if it was one of the traffic buttons.
  function legendClick(b: HTMLElement) {
    if (!b.dataset.traffic) return false;
    traffic.toggle(b.dataset.traffic as Kind);
    return true;
  }
  // The tip for a train or ferry under the pointer, or null.
  function tip(x: number, y: number): string | null {
    const veh = state.mode === "norway" ? traffic.pick(x, y) : null;
    if (!veh) return null;
    const what = veh.kind === "rail" ? tr("Tog", "Train") : tr("Ferje", "Ferry");
    return `<b>${esc(vehicleName(veh))}</b><span>${what}${veh.to ? ` ${tr("mot", "to")} ${esc(veh.to)}` : ""}${veh.delay != null ? ` · ${esc(delayText(veh.delay))}` : ""}${veh.op ? ` · ${esc(veh.op)}` : ""}</span>`;
  }
  // A late train clicked in the panel: fly to it.
  panel.addEventListener("click", (e) => {
    const veh = closest(e, "[data-veh]");
    const vehicle = veh ? traffic.byId.get(veh.dataset.veh ?? "") : undefined;
    if (!vehicle) return;
    const [lon, lat] = traffic.where(vehicle);
    scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.25);
  });
  return {
    traffic,
    legend,
    legendClick,
    tip,
    setVisible: (on: boolean) => traffic.setVisible(on),
    // Trains and ferries show only in real time.
    frame: (t: number) => traffic.frame(Math.abs(t - Date.now()) < 60000),
    panel: norwayPanel,
    tonightLoad,
    overheadLoop,
  };
}

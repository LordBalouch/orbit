/* The plates: the boundaries between them today, the earthquakes along them, and the Earth back
   to Pangea, with where you were then. */

import { lonLat } from "../scene.ts";
import { Quakes, DEPTHS } from "../now.ts";
import { lonLatAt } from "../places.ts";
import {
  Plates,
  Pangea,
  KINDS,
  CLASS_NAMES,
  kindOf,
  plateName,
  type PlateStep,
} from "../plates.ts";
import { tr, EN } from "../../shared/language.ts";
import { $, closest, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

const MONTH = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson";
const GPLATES = "https://gws.gplates.org/reconstruct/reconstruct_points/";
const MAX_MA = 250;

// What the Earth was like, at the times the slider stops at most.
const ERAS: [number, string, string][] = [
  [
    250,
    "Perm–trias: nesten alt land er samlet i superkontinentet Pangea, med ett verdenshav rundt, Panthalassa. Det er like etter den største masseutryddelsen jorda har hatt.",
    "Permian–Triassic: almost all land is gathered in the supercontinent Pangaea, with one world ocean round it, Panthalassa. It is just after the largest mass extinction the Earth has had.",
  ],
  [
    200,
    "Tidlig jura: Pangea revner. Det midtre Atlanterhavet åpner seg mellom Nord-Amerika og Afrika, og dinosaurene tar over.",
    "Early Jurassic: Pangaea is splitting. The central Atlantic opens between North America and Africa, and the dinosaurs take over.",
  ],
  [
    150,
    "Sen jura: Laurasia i nord og Gondwana i sør har skilt lag. Gondwana begynner å dele seg i Afrika, Sør-Amerika, India, Australia og Antarktis.",
    "Late Jurassic: Laurasia in the north and Gondwana in the south have parted. Gondwana starts to break into Africa, South America, India, Australia and Antarctica.",
  ],
  [
    100,
    "Kritt: Sør-Atlanteren åpner seg mellom Sør-Amerika og Afrika, og India har løsnet og driver nordover. Havet står høyt og dekker mye av kontinentene.",
    "Cretaceous: the South Atlantic opens between South America and Africa, and India has broken free and drifts north. The sea is high and covers much of the continents.",
  ],
  [
    70,
    "Sen kritt: noen millioner år før asteroiden som utryddet dinosaurene for 66 millioner år siden.",
    "Late Cretaceous: a few million years before the asteroid that wiped out the dinosaurs 66 million years ago.",
  ],
  [
    50,
    "Eocen: India støter mot Asia, og Himalaya begynner å reise seg. Australia river seg løs fra Antarktis.",
    "Eocene: India runs into Asia, and the Himalayas begin to rise. Australia tears loose from Antarctica.",
  ],
  [
    20,
    "Miocen: kontinentene er nesten der de er i dag. Afrika presser mot Europa, og Middelhavet er nesten stengt.",
    "Miocene: the continents are almost where they are today. Africa pushes against Europe, and the Mediterranean is almost closed.",
  ],
];

// Places where the plates show, to fly to.
const SIGHTS: [number, number, string, string, string, string][] = [
  [
    -19,
    64.9,
    "Island",
    "Iceland",
    "Midtatlanterhavsryggen kommer opp på land. Landet vokser et par cm i året.",
    "The Mid-Atlantic Ridge comes up on land. The country grows a couple of cm a year.",
  ],
  [
    37,
    2,
    "Den østafrikanske riftdalen",
    "The East African Rift",
    "Afrika revner. Om noen millioner år kan det bli et nytt hav her.",
    "Africa is splitting. In a few million years there may be a new ocean here.",
  ],
  [
    -120.5,
    35.5,
    "San Andreas-forkastningen",
    "The San Andreas Fault",
    "Stillehavsplaten glir nordover forbi Nord-Amerika, rundt 5 cm i året.",
    "The Pacific plate slides north past North America, about 5 cm a year.",
  ],
  [
    86,
    28,
    "Himalaya",
    "The Himalayas",
    "India presser inn i Asia. Fjellene vokser fortsatt.",
    "India pushes into Asia. The mountains are still growing.",
  ],
  [
    142.2,
    11.35,
    "Marianergrøfta",
    "The Mariana Trench",
    "Det dypeste havet, 11 km, der Stillehavsplaten dykker ned i mantelen.",
    "The deepest sea, 11 km, where the Pacific plate dives into the mantle.",
  ],
  [
    -70,
    -24,
    "Andesfjellene",
    "The Andes",
    "Nazcaplaten dykker under Sør-Amerika og løfter fjellene og vulkanene.",
    "The Nazca plate dives under South America and lifts the mountains and volcanoes.",
  ],
];

const lat = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? "N" : "S"}`;
const lon = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const cm = (mm: number) => `${nf1.format(mm / 10)} cm/${tr("år", "yr")}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const climate = (v: number) =>
  Math.abs(v) < 23.5
    ? tr("i tropene", "in the tropics")
    : Math.abs(v) < 35
      ? tr("i det varme beltet der ørkenene ligger", "in the warm belt where the deserts are")
      : Math.abs(v) < 60
        ? tr("i det tempererte beltet", "in the temperate belt")
        : tr("nær polen", "near the pole");

export function createPlates(app: App) {
  const { scene, state, panel } = app;
  const plates = new Plates(scene);
  const pangea = new Pangea(scene);
  const quakes = new Quakes(scene, MONTH);
  const st: {
    quakes: boolean;
    err: string | null;
    near: number | null;
    playing: boolean;
    playFrom: number;
    past: Map<string, [number, number] | null>;
  } = { quakes: true, err: null, near: null, playing: false, playFrom: 0, past: new Map() };
  {
    const ma = Number(hashGet("ma"));
    if (ma > 0 && ma <= MAX_MA && ma % 10 === 0) pangea.ma = ma;
  }
  let quakesLoad: Promise<void> | null = null;

  function loadQuakes() {
    quakesLoad ??= quakes.load().then(
      (list) => {
        // How many of them are within about 200 km of a boundary.
        const near = list.filter((q) => plates.distance(q.lon, q.lat) < 1.8).length;
        st.near = list.length ? near / list.length : null;
        if (state.mode !== "plates") return;
        app.filters.legend();
        if (state.selected < 0) platesPanel();
      },
      () => {
        quakesLoad = null;
      },
    );
    return quakesLoad;
  }

  function enter() {
    plates.load().then(
      () => {
        loadQuakes();
        if (state.mode !== "plates") return;
        app.filters.legend();
        if (state.selected < 0) platesPanel();
      },
      (err: Error) => {
        st.err = err.message;
        if (state.mode === "plates" && state.selected < 0) platesPanel();
      },
    );
    setTime(pangea.ma);
    scene.flyTo(scene.earth.localToWorld(lonLat(-25, 15)), 2.6);
  }

  // The time shown: 0 is today, with the boundaries and the quakes; further back the map then.
  function setTime(ma: number) {
    ma = Math.max(0, Math.min(MAX_MA, Math.round(ma / 10) * 10));
    hashSet("ma", ma || null);
    const today = ma === 0;
    pangea.show(ma).catch(() => {});
    if (state.mode !== "plates") return;
    scene.setToday(today);
    plates.setVisible(today);
    quakes.setVisible(today && st.quakes);
    marker();
    app.filters.legend();
    if (state.selected < 0) platesPanel();
  }

  // Where you are, then: asked of the GPlates Web Service, and marked on the old map.
  function marker() {
    const o = state.observer,
      ma = pangea.ma;
    if (!ma) return scene.setMarker(o.lon, o.lat);
    const key = `${ma} ${o.lon.toFixed(2)} ${o.lat.toFixed(2)}`;
    if (st.past.has(key)) {
      const p = st.past.get(key);
      if (p) scene.setMarker(p[0], p[1]);
      else scene.setMarker(null);
      return;
    }
    scene.setMarker(null);
    fetch(`${GPLATES}?points=${o.lon.toFixed(3)},${o.lat.toFixed(3)}&time=${ma}&model=MULLER2019`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { coordinates?: number[][] }) => {
        const p = j.coordinates?.[0];
        st.past.set(key, p && p.length === 2 ? [p[0], p[1]] : null);
      })
      .catch(() => st.past.set(key, null))
      .finally(() => {
        if (state.mode !== "plates" || pangea.ma !== ma) return;
        marker();
        if (state.selected < 0) platesPanel();
      });
  }

  function legend() {
    if (pangea.ma)
      return `<button type="button" class="lg" aria-pressed="true" disabled><i style="background:#b3a274"></i>${tr(`Land for ${pangea.ma} mill. år siden`, `Land ${pangea.ma} million years ago`)}</button>
        <button type="button" class="lg" aria-pressed="true" disabled><i style="background:#fbbf24"></i>${tr("Der du var", "Where you were")}</button>`;
    const km = plates.data?.km ?? [];
    const kmOf = (kind: number) =>
      km.reduce((sum, v, c) => (kindOf(c) === kind ? sum + v : sum), 0);
    return `${KINDS.map(
      (k, i) =>
        `<button type="button" class="lg" data-pkind="${i}" aria-pressed="${!plates.hidden.has(i)}"><i style="background:${k.color}"></i>${EN ? k.en : k.no}${km.length ? `<span>${nf.format(Math.round(kmOf(i) / 1000))}k km</span>` : ""}</button>`,
    ).join("")}
      <button type="button" class="lg" data-pquakes aria-pressed="${st.quakes}"><i style="background:${DEPTHS[0].color}"></i>${tr("Jordskjelv", "Earthquakes")}${quakes.list.length ? `<span>${nf.format(quakes.list.length)}</span>` : ""}</button>`;
  }
  function legendClick(b: HTMLElement) {
    if (b.dataset.pkind != null) plates.toggle(Number(b.dataset.pkind));
    else if (b.dataset.pquakes != null) {
      st.quakes = !st.quakes;
      quakes.setVisible(st.quakes && !pangea.ma);
    } else return false;
    return true;
  }

  function fastest(): PlateStep | null {
    let best: PlateStep | null = null;
    for (const line of plates.data?.lines ?? [])
      for (let k = 0; k < line.v.length; k++)
        if (!best || line.v[k] > best.line.v[best.k])
          best = { line, k, lon: line.xy[k * 2], lat: line.xy[k * 2 + 1] };
    return best;
  }

  function platesPanel() {
    panel.hidden = false;
    const ma = pangea.ma;
    const era = ERAS.reduce((a, b) => (Math.abs(b[0] - ma) < Math.abs(a[0] - ma) ? b : a));
    const head = `<div class="tm"><div class="kicker">${tr("Platene · jordskorpa flytter seg", "The plates · the Earth's crust on the move")}</div>
      <div class="tm-year">${ma ? `${ma} ${tr("mill. år", "Myr")}` : tr("I dag", "Today")}</div>
      <div class="tm-sub">${ma ? tr(`Jorda for ${ma} millioner år siden`, `The Earth ${ma} million years ago`) : tr("Plategrensene og jordskjelvene den siste måneden", "The plate boundaries and the earthquakes of the last month")}</div>
      <input type="range" id="pl-ma" min="0" max="${MAX_MA}" step="10" value="${MAX_MA - ma}" aria-label="${tr("Millioner år siden", "Million years ago")}">
      <div class="ticks"><span>250</span><span>200</span><span>150</span><span>100</span><span>50</span><span>${tr("i dag", "today")}</span></div>
      <div class="row">
        <button type="button" class="btn primary" data-pl="play" data-dock>${st.playing ? "❚❚ Pause" : tr("▶ Fra Pangea til i dag", "▶ From Pangaea to today")}</button>
        <button type="button" class="btn" data-pl="250">${tr("Pangea", "Pangaea")}</button>
        <button type="button" class="btn" data-pl="0">${tr("I dag", "Today")}</button>
      </div>`;
    if (ma) {
      const o = state.observer,
        key = `${ma} ${o.lon.toFixed(2)} ${o.lat.toFixed(2)}`,
        then = st.past.get(key);
      const who = o.name === tr("deg", "you") ? tr("Der du er", "Where you are") : esc(o.name);
      const where = !st.past.has(key)
        ? `<p class="muted">${tr("Regner ut hvor du var …", "Working out where you were …")}</p>`
        : then
          ? `<p>${tr(`<b>${who}</b> lå da ved <b>${lat(then[1])}</b>, ${lon(then[0])}, ${climate(then[1])}. Det gule merket viser stedet.`, `<b>${who}</b> was then at <b>${lat(then[1])}</b>, ${lon(then[0])}, ${climate(then[1])}. The yellow mark shows the place.`)}</p>`
          : `<p class="muted">${tr("Fikk ikke regnet ut hvor du var da.", "Could not work out where you were then.")}</p>`;
      panel.innerHTML = `${head}<div class="then"><time>${era[0]}</time>${esc(EN ? era[2] : era[1])}</div>
        ${where}
        <p class="note">${tr("Kystlinjene er plate­modellen til Müller og andre (2019), regnet ut av GPlates (EarthByte, Universitetet i Sydney). Havet stod høyere i mange perioder, så mer av kontinentene var dekket av grunt hav enn kartet viser. Hvor du var, spør siden GPlates om når du velger tid.", "The coastlines are the plate model of Müller and others (2019), worked out by GPlates (EarthByte, University of Sydney). The sea stood higher in many periods, so more of the continents were under shallow sea than the map shows. Where you were, the page asks GPlates when you pick a time.")}</p></div>`;
      return;
    }
    if (!plates.data) {
      panel.innerHTML = `${head}<h2>${st.err ? tr("Fikk ikke lastet platene", "Could not load the plates") : tr("Laster platene …", "Loading the plates …")}</h2></div>`;
      return;
    }
    const f = fastest();
    const sights = SIGHTS.map(
      ([, , no, en, dno, den], i) =>
        `<li><button type="button" data-plfly="${i}"><span><b>${EN ? en : no}</b></span><small>${EN ? den : dno}</small></button></li>`,
    ).join("");
    const quakeLine = quakes.list.length
      ? `<p>${tr(`<b>${nf.format(quakes.list.length)}</b> jordskjelv over 4,5 den siste måneden`, `<b>${nf.format(quakes.list.length)}</b> earthquakes over 4.5 in the last month`)}${st.near != null ? tr(`, og <b>${Math.round(st.near * 100)} %</b> av dem var nærmere en plategrense enn 200 km.`, `, and <b>${Math.round(st.near * 100)} %</b> of them were closer than 200 km to a plate boundary.`) : "."} ${tr("Fargen er dybden:", "The colour is the depth:")} ${DEPTHS.map((d) => `<i class="lkey" style="background:${d.color}"></i>${EN ? d.en : d.no}`).join(" ")}.</p>`
      : "";
    panel.innerHTML = `${head}
      <p>${tr("Jordskorpa er delt i plater som flytter seg noen centimeter i året, omtrent like fort som neglene vokser. Der de møtes, kommer jordskjelvene, vulkanene og fjellene.", "The Earth's crust is broken into plates that move a few centimetres a year, about as fast as fingernails grow. Where they meet, the earthquakes, volcanoes and mountains come.")}</p>
      <ul class="list">${KINDS.map((k, i) => `<li><span><i class="lkey" style="background:${k.color}"></i> <b>${EN ? k.en : k.no}</b>: ${[tr("platene glir fra hverandre, og ny havbunn blir laget", "the plates move apart, and new sea floor is made"), tr("den ene platen dykker under den andre, ned i mantelen", "one plate dives under the other, down into the mantle"), tr("platene presser mot hverandre og bretter opp fjell", "the plates push against each other and fold up mountains"), tr("platene glir forbi hverandre sidelengs", "the plates slide past each other sideways")][i]}</span></li>`).join("")}</ul>
      ${quakeLine}
      ${f ? `<p>${tr("Raskest:", "Fastest:")} <b>${cm(f.line.v[f.k])}</b> ${tr("mellom", "between")} ${plateName(f.line.a)} ${tr("og", "and")} ${plateName(f.line.b)} (${tr(CLASS_NAMES[f.line.c][0], CLASS_NAMES[f.line.c][1])}). <button type="button" class="btn small" data-plfly="fast">${tr("Fly dit", "Fly there")}</button></p>` : ""}
      <div class="kicker" style="margin-top:14px">${tr("Steder å se", "Places to look")}</div>
      <ul class="list">${sights}</ul>
      <p class="note">${tr("Plategrensene er modellen PB2002 av Peter Bird (2003): 52 plater og 5 819 biter av grensene, hver med farten de to platene har mot hverandre der. Jordskjelvene er fra USGS, oppdatert hvert minutt. Hold pekeren over en grense for å se hvilke plater det er.", "The plate boundaries are Peter Bird's model PB2002 (2003): 52 plates and 5,819 pieces of boundary, each with how fast the two plates move against each other there. The earthquakes are from the USGS, updated every minute. Hold the pointer over a boundary to see which plates meet there.")}</p></div>`;
  }

  // Clicks and the slider in the panel.
  $("#side").addEventListener("click", (e) => {
    if (state.mode !== "plates") return;
    const fly = closest(e, "[data-plfly]");
    if (fly) {
      const f = fastest();
      const s =
        fly.dataset.plfly === "fast" ? f && [f.lon, f.lat] : SIGHTS[Number(fly.dataset.plfly)];
      if (s) scene.flyTo(scene.earth.localToWorld(lonLat(s[0], s[1])), 1.9);
      return;
    }
    const b = closest(e, "[data-pl]");
    if (!b) return;
    // Pangaea lay round the zero meridian, from pole to pole.
    if (b.dataset.pl !== "0") scene.flyTo(scene.earth.localToWorld(lonLat(15, 5)), 2.6);
    if (b.dataset.pl === "play") {
      st.playing = !st.playing;
      if (st.playing && pangea.ma === 0) setTime(MAX_MA);
      st.playFrom = performance.now();
      platesPanel();
    } else {
      st.playing = false;
      setTime(Number(b.dataset.pl));
    }
  });
  $("#side").addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id !== "pl-ma") return;
    st.playing = false;
    const ma = MAX_MA - Number(el.value);
    pangea.show(ma).catch(() => {});
    const year = panel.querySelector(".tm-year");
    if (year) year.textContent = ma ? `${ma} ${tr("mill. år", "Myr")}` : tr("I dag", "Today");
  });
  $("#side").addEventListener("change", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === "pl-ma") setTime(MAX_MA - Number(el.value));
  });

  // The tip for a boundary or a quake under the pointer, or null.
  function tip(x: number, y: number): string | null {
    if (pangea.ma) return null;
    const k = quakes.pick(x, y);
    if (k >= 0) {
      const q = quakes.list[k];
      return `<b>M ${nf1.format(q.m)} · ${esc(q.place)}</b><span>${tr("dybde", "depth")} ${nf.format(Math.round(q.depth))} km</span>`;
    }
    const ll = lonLatAt(scene, x, y);
    const s = ll && plates.nearest(ll[0], ll[1], 1.2);
    if (!s) return null;
    return `<b>${cap(plateName(s.line.a))} ${tr("og", "and")} ${plateName(s.line.b)}</b><span>${cap(tr(CLASS_NAMES[s.line.c][0], CLASS_NAMES[s.line.c][1]))} · ${cm(s.line.v[s.k])}</span>`;
  }

  return {
    enter,
    legend,
    legendClick,
    tip,
    panel: platesPanel,
    setVisible(on: boolean) {
      plates.setVisible(on && !pangea.ma);
      pangea.setVisible(on);
      quakes.setVisible(on && st.quakes && !pangea.ma);
      scene.setToday(!on || !pangea.ma);
      if (on) return;
      st.playing = false;
      // The time back belongs to this view; the others are today.
      if (state.mode !== "plates") hashSet("ma", null);
    },
    // Every frame: playing goes back from Pangea, ten million years every 0.7 seconds.
    frame(now: number) {
      plates.frame();
      quakes.frame(now);
      if (!st.playing || state.mode !== "plates") return;
      const ma = MAX_MA - Math.floor((now - st.playFrom) / 700) * 10;
      if (ma === pangea.ma) return;
      if (ma <= 0) st.playing = false;
      setTime(Math.max(0, ma));
    },
  };
}

/* «Potetjorda»: the geoid, blown up until the Earth looks like a potato. A slider for how many
   times, «From ball to potato» to grow it, the highest and lowest places and the height where
   you are. */

import { lonLat } from "../scene.ts";
import { Potato, GEOID_STOPS, type GeoidGrid } from "../geoid.ts";
import { load } from "../app.ts";
import { tr } from "../../shared/language.ts";
import { $, closest, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

const MAX_SCALE = 15_000;
const START_SCALE = 8_000;
const GROW_MS = 3_000;
const lat = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? "N" : "S"}`;
const lon = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const metres = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf1.format(Math.abs(v))} m`;
const scaleBar = `<div class="wx-scale"><i style="background:linear-gradient(90deg,${GEOID_STOPS.map((s) => s[1]).join(",")})"></i><span>${GEOID_STOPS[0][0]} m</span><span>+${GEOID_STOPS[GEOID_STOPS.length - 1][0]} m</span></div>`;

export function createGeoid(app: App) {
  const { scene, state, panel } = app;
  const potato = new Potato(scene);
  const st = { err: null as string | null, growFrom: -1 };
  {
    const x = Number(hashGet("geoidx"));
    potato.scale = x >= 0 && x <= MAX_SCALE && hashGet("geoidx") ? x : START_SCALE;
  }
  let loading: Promise<void> | null = null;
  function loadGrid() {
    loading ??= Promise.all([
      load<GeoidGrid>("geoid"),
      fetch("data/earth/geoid.bin").then((r) =>
        r.ok ? r.arrayBuffer() : Promise.reject(new Error(`geoid.bin: ${r.status}`)),
      ),
    ]).then(([grid, buf]) => {
      const values = new Int16Array(buf);
      if (values.length !== grid.rows * grid.columns) throw new Error("geoid.bin har feil lengde");
      potato.setGrid(grid, values);
    });
    loading.catch((err: Error) => {
      st.err = err.message;
      loading = null;
    });
    return loading;
  }

  function setScale(x: number) {
    potato.setScale(x);
    hashSet("geoidx", x === START_SCALE ? null : Math.round(x));
    const label = panel.querySelector(".tm-year");
    if (label) label.textContent = `×${nf.format(Math.round(x))}`;
    const slider = panel.querySelector<HTMLInputElement>("#geoid-x");
    if (slider && document.activeElement !== slider) slider.value = String(Math.round(x));
  }

  function enter() {
    loadGrid().then(
      () => state.mode === "geoid" && state.selected < 0 && geoidPanel(),
      () => state.mode === "geoid" && state.selected < 0 && geoidPanel(),
    );
    // Over the Indian Ocean, where the deepest hollow and the highest bump are both in sight.
    scene.flyTo(scene.earth.localToWorld(lonLat(105, 5)), 3.4);
  }

  function geoidPanel() {
    panel.hidden = false;
    const x = Math.round(potato.scale);
    const head = `<div class="tm"><div class="kicker">${tr("Potetjorda · EGM2008", "Potato Earth · EGM2008")}</div>
      <div class="tm-year">×${nf.format(x)}</div>
      <div class="tm-sub">${tr("Jordas form etter tyngdekraften, overdrevet", "The Earth's shape by gravity, exaggerated")}</div>
      <input type="range" id="geoid-x" min="0" max="${MAX_SCALE}" step="250" value="${x}" aria-label="${tr("Overdrivelse", "Exaggeration")}">
      <div class="ticks"><span>${tr("kule", "ball")}</span><span>×5 000</span><span>×10 000</span><span>×15 000</span></div>
      <div class="row">
        <button type="button" class="btn primary" data-geoid="grow" data-dock>${tr("▶ Fra kule til potet", "▶ From ball to potato")}</button>
      </div>`;
    const g = potato.grid;
    if (!g) {
      panel.innerHTML = `${head}<h2>${st.err ? tr("Fikk ikke lastet geoiden", "Could not load the geoid") : tr("Henter geoiden …", "Fetching the geoid …")}</h2></div>`;
      return;
    }
    const o = state.observer,
      here = potato.at(o.lon, o.lat) ?? 0;
    const you = o.name === tr("deg", "you"),
      who = you ? tr("der du er", "where you are") : esc(o.name),
      where = you ? who : `${tr("i", "in")} ${esc(o.name)}`;
    panel.innerHTML = `${head}
      <div class="kicker" style="margin-top:12px">${tr("Geoiden", "The geoid")} · ${who}</div>
      <div class="live"><div><span>${tr("Høyde", "Height")}</span><b>${metres(here)}</b></div>
        <div><span>${tr("Høyest", "Highest")}</span><b>${metres(g.high[2])}</b></div>
        <div><span>${tr("Lavest", "Lowest")}</span><b>${metres(g.low[2])}</b></div></div>
      <p>${tr(
        `Hvis havet lå helt stille og bare fulgte tyngdekraften, ville det stått ${nf1.format(Math.abs(here))} m ${here >= 0 ? "over" : "under"} den glatte ellipsen ${where}. Den flaten kalles geoiden, og det er den «høyde over havet» måles fra.`,
        `If the sea lay quite still and followed gravity alone, it would stand ${nf1.format(Math.abs(here))} m ${here >= 0 ? "above" : "below"} the smooth ellipsoid ${where}. That surface is called the geoid, and «height above sea level» is measured from it.`,
      )}</p>
      <div class="kicker" style="margin-top:14px">${tr("Toppen og bunnen", "The top and the bottom")}</div>
      <p>${tr(
        `Høyest står den ved ${lat(g.high[1])}, ${lon(g.high[0])}, over Ny-Guinea: <b>${metres(g.high[2])}</b>. Lavest er Indiahavet sør for Sri Lanka, ved ${lat(g.low[1])}, ${lon(g.low[0])}: <b>${metres(g.low[2])}</b>. Det er under 200 m fra topp til bunn på en klode som er 12 742 km tvers gjennom, så her er høydene blåst opp mange tusen ganger.`,
        `It stands highest at ${lat(g.high[1])}, ${lon(g.high[0])}, over New Guinea: <b>${metres(g.high[2])}</b>. Lowest is the Indian Ocean south of Sri Lanka, at ${lat(g.low[1])}, ${lon(g.low[0])}: <b>${metres(g.low[2])}</b>. That is less than 200 m from top to bottom on a globe 12,742 km across, so the heights here are blown up many thousand times.`,
      )}</p>
      <div class="row"><button type="button" class="btn small" data-geoid="high">${tr("Fly til toppen", "Fly to the top")}</button>
        <button type="button" class="btn small" data-geoid="low">${tr("Fly til bunnen", "Fly to the bottom")}</button></div>
      <div class="kicker" style="margin-top:14px">${tr("Hvorfor er den skjev?", "Why is it lumpy?")}</div>
      <p>${tr(
        "Massen inni jorda er ikke jevnt fordelt. Der det er tyngre stein under, i fjellkjeder og der gamle havplater har sunket ned i mantelen, trekker tyngdekraften havet til seg og det hoper seg opp. Under Indiahavet mangler det masse, så havet synker. Forskjellen i tyngdekraft er bare noen titusendels prosent.",
        "The mass inside the Earth is not spread evenly. Where heavier rock lies below, in mountain ranges and where old ocean plates have sunk into the mantle, gravity pulls the sea towards it and it piles up. Under the Indian Ocean mass is missing, so the sea sinks. The difference in gravity is only a few ten-thousandths of a per cent.",
      )}</p>
      <p>${tr(
        `GPS-en i telefonen regner høyden over den glatte ellipsen, så den må trekke fra geoiden for å vise høyden over havet: ${metres(here)} ${where}.`,
        `The GPS in your phone works out the height above the smooth ellipsoid, so it must take away the geoid to show the height above sea level: ${metres(here)} ${where}.`,
      )}</p>
      <p class="note">${tr(
        "Fra Earth Gravitational Model 2008 (EGM2008, National Geospatial-Intelligence Agency), målt med satellittene GRACE og fra bakken og havet, her ett punkt per grad. Fargen er geoidehøyden; kontinentene er litt lysere enn havet.",
        "From the Earth Gravitational Model 2008 (EGM2008, National Geospatial-Intelligence Agency), measured by the GRACE satellites and on land and sea, here one point per degree. The colour is the geoid height; the continents are a little brighter than the sea.",
      )}</p></div>`;
  }

  $("#side").addEventListener("click", (e) => {
    if (state.mode !== "geoid") return;
    const b = closest(e, "[data-geoid]");
    if (!b) return;
    const w = b.dataset.geoid,
      g = potato.grid;
    if (w === "grow") {
      st.growFrom = performance.now();
      setScale(0);
    } else if ((w === "high" || w === "low") && g) {
      const [lo, la] = w === "high" ? g.high : g.low;
      scene.flyTo(scene.earth.localToWorld(lonLat(lo, la)), 2.8);
    }
  });
  $("#side").addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id !== "geoid-x" || state.mode !== "geoid") return;
    st.growFrom = -1;
    setScale(Number(el.value));
  });

  // The height under the pointer, or null.
  function tip(x: number, y: number): string | null {
    const ll = potato.pick(x, y);
    const h = ll && potato.at(ll[0], ll[1]);
    if (!ll || h == null) return null;
    return `<b>${metres(h)}</b><span>${tr("Geoiden ved", "The geoid at")} ${lat(ll[1])}, ${lon(ll[0])}</span>`;
  }

  return {
    enter,
    tip,
    panel: geoidPanel,
    legend: () => scaleBar,
    setVisible(on: boolean) {
      potato.setVisible(on);
      if (on) return;
      st.growFrom = -1;
      hashSet("geoidx", null);
    },
    // «From ball to potato»: from the sphere to the largest exaggeration, eased.
    frame(now: number) {
      if (st.growFrom < 0 || state.mode !== "geoid") return;
      const f = Math.min(1, (now - st.growFrom) / GROW_MS);
      setScale(Math.round((MAX_SCALE * (1 - Math.cos(f * Math.PI))) / 2));
      if (f >= 1) st.growFrom = -1;
    },
  };
}

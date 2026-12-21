/* «Kart», «Lag» and «Utsikt»: what is drawn, and where to look from. */

import * as THREE from "three";
import { lonLat, sunDirection, moonDirection, type EarthLayer } from "../scene.ts";
import { tr } from "../../shared/language.ts";
import { $, $$, closest } from "../format.ts";
import type { App } from "../app.ts";

export function createLayers(app: App) {
  const { scene, state } = app;
  // «Kart»: the globe without clouds, evenly lit. The choice is remembered.
  const mapBtn = $("#toggle-map");
  const setMap = (on: boolean) => {
    scene.setMapMode(on);
    mapBtn.setAttribute("aria-pressed", String(on));
    try {
      localStorage.setItem("orbit-map", on ? "1" : "0");
    } catch {}
  };
  try {
    if ((localStorage.getItem("orbit-map") ?? localStorage.getItem("orbit-kart")) === "1")
      setMap(true);
  } catch {}
  mapBtn.addEventListener("click", () => {
    setMap(!scene.mapMode);
    layersMenu();
  });
  /* «Lag»: one menu for what is drawn: the satellites, the lines, the clouds, the lights at night,
     the air, the stars, the countries under the pointer, and the map look. Remembered. */
  const LAYERS = [
    ["sat", "Satellitter", "Satellites"],
    ["borders", "Landegrenser", "Borders"],
    ["coast", "Kystlinjer", "Coastlines"],
    ["countries", "Landnavn under musa", "Country under the pointer"],
    ["clouds", "Gårsdagens skyer", "Yesterday's clouds"],
    ["lights", "Bylys om natten", "City lights at night"],
    ["atmosphere", "Atmosfæren", "The atmosphere"],
    ["stars", "Stjernene", "The stars"],
    ["cities", "Bynavn når du er nær", "City names up close"],
  ];
  // The names the layers had before (kept in visitors' browsers as "orbit-lag").
  const OLD_LAYERS: Record<string, string> = {
    grenser: "borders",
    kyst: "coast",
    land: "countries",
    skyer: "clouds",
    lys: "lights",
    atmosfaere: "atmosphere",
    stjerner: "stars",
    byer: "cities",
  };
  const layers: Record<string, boolean> = Object.fromEntries(LAYERS.map(([k]) => [k, true]));
  try {
    const old = JSON.parse(localStorage.getItem("orbit-lag") || "{}");
    for (const [k, on] of Object.entries(old)) layers[OLD_LAYERS[k] || k] = Boolean(on);
    Object.assign(layers, JSON.parse(localStorage.getItem("orbit-layers") || "{}"));
  } catch {}
  const layersEl = $("#layers"),
    layersBtn = $("#toggle-layers");
  function setLayer(k: string, on: boolean) {
    layers[k] = on;
    if (k === "sat")
      scene.points.visible =
        on &&
        !["eclipses", "now", "history", "light", "plates", "magnetic", "geoid", "climate"].includes(
          state.mode,
        );
    else if (k === "countries") app.place.outline.show(on ? app.place.spot.c : null);
    else if (k === "cities") {
      app.place.showCities(on);
    } else scene.setLayer(k as EarthLayer, on);
    try {
      localStorage.setItem("orbit-layers", JSON.stringify(layers));
    } catch {}
  }
  for (const [k] of LAYERS) if (!layers[k]) setLayer(k, false);
  function layersMenu() {
    layersEl.innerHTML = `<div class="kicker">${tr("Lag", "Layers")}</div>${LAYERS.map(([k, no, en]) => `<label class="switch"><input type="checkbox" data-layer="${k}"${layers[k] ? " checked" : ""}><span>${tr(no, en)}</span></label>`).join("")}
      <label class="switch"><input type="checkbox" data-layer="map"${scene.mapMode ? " checked" : ""}><span>${tr("Kart: uten skyer, jevnt lys", "Map: no clouds, even light")}</span></label>
      <button type="button" class="btn ghost small" data-layer-reset>${tr("Vis alt", "Show all")}</button>
      <div class="kicker" style="margin-top:12px">${tr("Utsikt", "View")}</div>
      <div class="views">${VIEWS.map(([k, no, en]) => `<button type="button" class="btn small" data-view="${k}">${tr(no, en)}</button>`).join("")}</div>`;
  }
  /* Where to look from: the whole globe, over Norway, over the North Pole, from the Sun (the
     day side, full) or from the Moon (the side the Moon sees now). */
  const VIEWS = [
    ["hele", "Hele kloden", "Whole globe"],
    ["norway", "Over Norge", "Over Norway"],
    ["nordpol", "Over Nordpolen", "Over the North Pole"],
    ["sola", "Fra sola", "From the Sun"],
    ["maanen", "Fra Månen", "From the Moon"],
  ];
  function view(k: string) {
    if (app.ride.riding()) app.ride.stop();
    if (state.following) {
      state.following = false;
      scene.follow(-1);
      $$('[data-act="follow"]').forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
    const t = app.simNow();
    if (k === "norway") scene.flyTo(scene.earth.localToWorld(lonLat(13, 64)), 1.3, 1600);
    else if (k === "nordpol") scene.flyTo(new THREE.Vector3(0, 1, 0), 2.2, 1600);
    else if (k === "sola") scene.flyTo(sunDirection(t), 3.3, 1600);
    else if (k === "maanen") scene.flyTo(moonDirection(t), 3.3, 1600);
    else scene.flyTo(new THREE.Vector3(), 4.3, 1600);
  }
  layersBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    layersEl.hidden = !layersEl.hidden;
    layersBtn.setAttribute("aria-expanded", String(!layersEl.hidden));
    if (layersEl.hidden) return;
    layersMenu();
    const r = layersBtn.getBoundingClientRect();
    Object.assign(layersEl.style, {
      top: `${r.bottom + 8}px`,
      right: `${Math.max(8, window.innerWidth - r.right)}px`,
    });
  });
  layersEl.addEventListener("change", (e) => {
    const k = (e.target as HTMLInputElement).dataset.layer;
    if (k === "map") setMap((e.target as HTMLInputElement).checked);
    else if (k) setLayer(k, (e.target as HTMLInputElement).checked);
  });
  layersEl.addEventListener("click", (e) => {
    const v = closest(e, "[data-view]");
    if (v) return view(v.dataset.view ?? "");
    if (!closest(e, "[data-layer-reset]")) return;
    for (const [k] of LAYERS) setLayer(k, true);
    setMap(false);
    layersMenu();
  });
  document.addEventListener("click", (e) => {
    if (!layersEl.hidden && !layersEl.contains(e.target as Node) && e.target !== layersBtn) {
      layersEl.hidden = true;
      layersBtn.setAttribute("aria-expanded", "false");
    }
  });
  return { on: layers, setMap, menu: layersMenu };
}

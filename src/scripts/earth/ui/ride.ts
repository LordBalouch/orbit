/* «Sitt på»: riding along on the locked object. */

import { loadPlaces, countryAt, countryName, flag } from "../places.ts";
import { tr } from "../../shared/language.ts";
import { $, $$, closest, esc, nf } from "../format.ts";
import type { App } from "../app.ts";

export function createRide(app: App) {
  const { scene, state } = app;
  /* «Sitt på»: the camera rides on the locked object, looking ahead along the way it goes or
     straight down, with a bar that says where it is. Esc or «Gå av» gets off. */
  const rideEl = $("#ride");
  const riding = () => scene.rideIndex >= 0;
  function rideStart(look: "ahead" | "down") {
    const i = state.selected;
    if (i < 0) return;
    if (state.following) {
      state.following = false;
      scene.follow(-1);
      $$('[data-act="follow"]').forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
    scene.fly = null;
    scene.ride(i, look);
    loadPlaces().then(rideHud, () => {});
    document.body.classList.add("riding");
    rideEl.hidden = false;
    rideHud();
  }
  function rideStop() {
    if (!riding()) return;
    scene.ride(-1);
    document.body.classList.remove("riding");
    rideEl.hidden = true;
    if (state.selected >= 0) {
      const p = scene.point(state.selected);
      if (isFinite(p.x)) scene.flyTo(p.clone().normalize().multiplyScalar(2.6), 2.6, 900);
    }
  }
  function rideHud() {
    if (!riding()) return;
    const i = scene.rideIndex,
      info = app.dossier.live();
    let over = "–";
    if (info) {
      const c = countryAt(info.lon, info.lat);
      over = c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("havet", "the sea");
    }
    const look = scene.rideLook;
    rideEl.innerHTML = `<div class="kicker">${tr("Du sitter på", "You are riding")}</div>
      <b class="ride-name">${esc(app.nice(i))}</b>
      <div class="ride-live"><div><span>${tr("Høyde", "Height")}</span><b>${info ? `${nf.format(Math.round(info.height))} km` : "–"}</b></div>
        <div><span>${tr("Fart", "Speed")}</span><b>${info ? `${nf.format(Math.round(info.speed * 3600))} ${tr("km/t", "km/h")}` : "–"}</b></div>
        <div><span>${tr("Over", "Over")}</span><b>${over}</b></div></div>
      <div class="row"><button type="button" class="btn" data-look="ahead" aria-pressed="${look === "ahead"}">${tr("Fremover", "Ahead")}</button><button type="button" class="btn" data-look="down" aria-pressed="${look === "down"}">${tr("Rett ned", "Straight down")}</button><button type="button" class="btn ghost" data-look="off">${tr("Gå av", "Get off")} <kbd>Esc</kbd></button></div>`;
  }
  rideEl.addEventListener("click", (e) => {
    const b = closest(e, "[data-look]");
    if (!b) return;
    if (b.dataset.look === "off") rideStop();
    else rideStart(b.dataset.look === "down" ? "down" : "ahead");
  });
  return { riding, start: rideStart, stop: rideStop, hud: rideHud };
}

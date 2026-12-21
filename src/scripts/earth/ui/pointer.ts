/* The pointer on the globe: hover and click. */

import { lonLatAt } from "../places.ts";
import { $, esc, nf } from "../format.ts";
import { TYPE_NAMES } from "../words.ts";
import type { App } from "../app.ts";

export function createPointer(app: App) {
  const { scene, state, D, owners } = app;
  const canvas = $("#gl"),
    tip = $("#tip");
  let down: { x: number; y: number } | null = null,
    at: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointermove", (e) => (at = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerleave", () => {
    at = null;
    tip.hidden = true;
    app.place.outline.show(app.place.spot.c);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
    const r = canvas.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    if (state.mode === "now") {
      if (app.now.click(x, y)) return;
      const ll = lonLatAt(scene, x, y);
      if (ll) app.place.open(ll[0], ll[1]);
      return;
    }
    // Hidden satellites (in «Lys», or turned off under «Lag») cannot be clicked.
    const i = scene.points.visible ? scene.pick(x, y, 12) : -1;
    if (i >= 0) return app.select(i, false);
    if (state.selected >= 0 && !state.following) app.select(-1);
    const ll = app.place.MODES.has(state.mode) && state.selected < 0 && lonLatAt(scene, x, y);
    if (ll) app.place.open(ll[0], ll[1]);
  });

  /** Shows the tip by the pointer, or hides it (html null). */
  function show(html: string | null) {
    tip.hidden = html == null;
    if (html == null || !at) return;
    tip.style.transform = `translate(${at.x + 14}px, ${at.y + 12}px)`;
    tip.innerHTML = html;
  }
  // What is under the pointer, called every few frames.
  function hover() {
    if (!at || !app.ticks.last) return;
    const r = canvas.getBoundingClientRect(),
      x = at.x - r.left,
      y = at.y - r.top;
    const vehicle = app.norway.tip(x, y);
    if (vehicle) {
      canvas.style.cursor = "default";
      show(vehicle);
      return;
    }
    // The views that say what is under the pointer themselves.
    const own: Partial<Record<string, () => string | null>> = {
      now: () => app.now.tip(x, y),
      plates: () => app.plates.tip(x, y),
      magnetic: () => app.magnetic.tip(x, y),
      geoid: () => app.geoid.tip(x, y),
      climate: () => app.climate.tip(x, y),
    };
    const tipHere = own[state.mode];
    if (tipHere) {
      const html = tipHere();
      canvas.style.cursor = html ? "pointer" : "grab";
      show(html);
      if (html) return;
    } else {
      const i = scene.points.visible ? scene.pick(x, y, 10) : -1;
      canvas.style.cursor = i >= 0 ? "pointer" : "grab";
      if (i >= 0) {
        show(
          `<b>${esc(app.nice(i))}</b><span>${esc(TYPE_NAMES[D.type[i]] || "")} · ${esc(owners[D.owner[i]] || D.owner[i])} · ${nf.format(D.height[i])} km</span>`,
        );
        return;
      }
    }
    const country = app.place.hover(x, y);
    show(country);
    if (country) canvas.style.cursor = "pointer";
  }
  return { hover };
}

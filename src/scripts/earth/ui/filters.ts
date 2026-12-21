/* The filters: what passes, the colours, the legend and the chips. */

import { tr } from "../../shared/language.ts";
import { $, closest, esc, nf, hex } from "../format.ts";
import type { FilterKey, FilterValue } from "../charts.ts";
import {
  GROUPS,
  EVENTS,
  EVENT_WORDS,
  GROUP_COLORS,
  FAMS,
  GEO_COLOR,
  MEET_A,
  MEET_B,
  EVENT_COLORS,
  DIM,
  NOR_COLOR,
  type EventKey,
} from "../words.ts";
import type { App } from "../app.ts";

export function createFilters(app: App) {
  const { scene, state, D, n, meta, active, owners } = app;
  const colors = new Float32Array(n * 3),
    sizes = new Float32Array(n);
  scene.setObjects(n, colors, sizes);
  const inMeet = (i: number) => i >= 0 && (i === app.meet.mt.ia || i === app.meet.mt.ib);
  const inMode = (i: number) =>
    state.mode === "debris"
      ? !!D.event[i]
      : state.mode === "encounters"
        ? !D.event[i] || inMeet(i)
        : !D.event[i];
  function pass(i: number, except?: string) {
    if (!inMode(i)) return false;
    if (state.mode === "norway" && D.owner[i] !== "NOR") return false;
    if (state.mode === "active" && except !== "group" && state.hidden.has(D.group[i])) return false;
    if (state.mode === "constellations" && except !== "group" && app.fam.hidden.has(app.fam.of[i]))
      return false;
    if (state.mode === "debris" && except !== "group" && state.event && D.event[i] !== state.event)
      return false;
    if (except !== "owner" && state.owner && D.owner[i] !== state.owner) return false;
    const h = D.height[i];
    if (except !== "alt" && state.alt && (h < state.alt[0] || h >= state.alt[1])) return false;
    if (except !== "box" && state.box) {
      const b = state.box;
      if (
        D.inclination[i] < b.incl[0] ||
        D.inclination[i] > b.incl[1] ||
        h < b.alt[0] ||
        h > b.alt[1]
      )
        return false;
    }
    if (
      except !== "years" &&
      state.years &&
      (D.year[i] < state.years[0] || D.year[i] > state.years[1])
    )
      return false;
    return true;
  }
  function seriesSpec() {
    if (state.mode === "debris") {
      return {
        series: EVENTS.map((k) => ({ name: EVENT_WORDS[k].name, color: EVENT_COLORS[k] })),
        seriesOf: (i: number) => (D.event[i] ? EVENTS.indexOf(D.event[i] as EventKey) : -1),
      };
    }
    if (state.mode === "constellations") {
      return {
        series: [
          ...FAMS.map(([name, color]) => ({ name, color })),
          { name: tr("Geostasjonære", "Geostationary"), color: GEO_COLOR },
        ],
        seriesOf: (i: number) => (D.event[i] ? -1 : app.fam.of[i]),
      };
    }
    return {
      series: GROUPS.map((g, k) => ({
        name: g,
        color: state.mode === "norway" ? NOR_COLOR : GROUP_COLORS[k],
      })),
      seriesOf: (i: number) =>
        D.event[i]
          ? -1
          : state.mode === "norway"
            ? D.owner[i] === "NOR"
              ? D.group[i]
              : -1
            : D.group[i],
    };
  }

  function paint() {
    for (let i = 0; i < n; i++) {
      let c, s;
      if (state.mode === "debris") {
        c = D.event[i] ? EVENT_COLORS[D.event[i] as EventKey] : DIM;
        s = D.event[i] ? 3.4 : 1.8;
      } else if (state.mode === "norway") {
        c = D.event[i] ? DIM : D.owner[i] === "NOR" ? NOR_COLOR : GROUP_COLORS[D.group[i]];
        s = D.event[i] ? 0 : D.owner[i] === "NOR" ? 8 : 2.2;
      } else if (state.mode === "constellations") {
        const k = app.fam.of[i];
        c = D.event[i] ? DIM : k < 0 ? "#334155" : k === FAMS.length ? GEO_COLOR : FAMS[k][1];
        s = D.event[i] ? 0 : k < 0 ? 1.4 : k === 0 ? 2.2 : 4.4;
      } else if (state.mode === "encounters") {
        c = i === app.meet.mt.ia ? MEET_A : i === app.meet.mt.ib ? MEET_B : "#64748b";
        s = inMeet(i) ? 9 : D.event[i] ? 0 : 1.3;
      } else if (state.mode === "weather" || state.mode === "whatif") {
        c = state.mode === "whatif" ? "#64748b" : "#94a3b8";
        s = D.event[i] ? 0 : 1.3;
      } else {
        c = D.event[i] ? DIM : GROUP_COLORS[D.group[i]];
        s = D.event[i] ? 0 : D.group[i] === 0 ? 2.6 : 3.4;
      }
      const [r, g, b] = hex(c);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      sizes[i] = s;
    }
    scene.setColors(colors);
    scene.setSizes(sizes);
    scene.showNorway(state.mode === "norway");
  }

  const vis = new Float32Array(n);
  function apply() {
    let shown = 0;
    for (let i = 0; i < n; i++) {
      vis[i] = pass(i) ? 1 : 0;
      shown += vis[i];
    }
    scene.setVisible(vis);
    const total =
      state.mode === "debris"
        ? n - active.length
        : state.mode === "norway"
          ? active.filter((i) => D.owner[i] === "NOR").length
          : active.length;
    $("#shown").innerHTML = `<b>${nf.format(shown)}</b> ${tr("av", "of")} ${nf.format(total)}`;
    legend();
    chips();
    app.charts?.update({ ...seriesSpec(), pass, owner: state.owner, ownerNames: owners });
  }
  let applyTimer = 0;
  const applySoon = () => {
    window.clearTimeout(applyTimer);
    applyTimer = window.setTimeout(apply, 30);
  };

  function setFilter(key: FilterKey, value: FilterValue) {
    const now = state[key];
    (state as unknown as Record<FilterKey, FilterValue>)[key] =
      now && value && key === "owner" && state.owner === value ? null : value;
    applySoon();
  }

  function legend() {
    const box = $("#legend");
    if (state.mode === "debris") {
      box.innerHTML = EVENTS.map((k) => {
        const e = meta.events[k];
        return `<button type="button" class="lg" data-event="${k}" aria-pressed="${!state.event || state.event === k}"><i style="background:${EVENT_COLORS[k]}"></i>${esc(EVENT_WORDS[k].name)}<span>${nf.format(e.shown)}</span></button>`;
      }).join("");
    } else if (state.mode === "constellations") {
      box.innerHTML = [
        ...FAMS.map(([name, color], k): [number, string, string] => [k, name, color]),
        [FAMS.length, tr("Geostasjonære", "Geostationary"), GEO_COLOR] as [number, string, string],
      ]
        .map(
          ([k, name, color]) =>
            `<button type="button" class="lg" data-fam="${k}" aria-pressed="${!app.fam.hidden.has(k)}"><i style="background:${color}"></i>${esc(name)}<span>${nf.format(app.fam.count[k])}</span></button>`,
        )
        .join("");
    } else if (state.mode === "weather") {
      box.innerHTML = app.wx.legend();
    } else if (state.mode === "whatif") {
      box.innerHTML = app.crash.legend();
    } else if (state.mode === "norway") {
      box.innerHTML = app.norway.legend();
    } else if (state.mode === "plates") {
      box.innerHTML = app.plates.legend();
    } else if (state.mode === "magnetic") {
      box.innerHTML = app.magnetic.legend();
    } else if (state.mode === "geoid") {
      box.innerHTML = app.geoid.legend();
    } else if (state.mode === "climate") {
      box.innerHTML = app.climate.legend();
    } else {
      const count = [0, 0, 0, 0];
      for (const i of active) count[D.group[i]]++;
      box.innerHTML = GROUPS.map(
        (g, k) =>
          `<button type="button" class="lg" data-group="${k}" aria-pressed="${!state.hidden.has(k)}"><i style="background:${GROUP_COLORS[k]}"></i>${esc(g)}<span>${nf.format(count[k])}</span></button>`,
      ).join("");
    }
  }
  $("#legend").addEventListener("click", (e) => {
    const b = closest(e, "button");
    if (!b) return;
    // The weather's and the traffic's buttons belong to those modes.
    if (
      app.wx.legendClick(b) ||
      app.norway.legendClick(b) ||
      app.plates.legendClick(b) ||
      app.magnetic.legendClick(b)
    ) {
      // handled there
    } else if (b.dataset.group) {
      const k = Number(b.dataset.group);
      if (state.hidden.has(k)) state.hidden.delete(k);
      else state.hidden.add(k);
    } else if (b.dataset.fam != null) {
      const k = Number(b.dataset.fam);
      if (app.fam.hidden.has(k)) app.fam.hidden.delete(k);
      else app.fam.hidden.add(k);
      if (state.mode === "constellations" && state.selected < 0) app.fam.panel();
    } else if (b.dataset.event) {
      state.event = state.event === b.dataset.event ? null : (b.dataset.event as EventKey);
      app.side();
    }
    apply();
  });

  function chips() {
    const c = [];
    if (state.alt)
      c.push([
        "alt",
        `${tr("Høyde", "Height")} ${nf.format(Math.round(state.alt[0]))}–${nf.format(Math.round(state.alt[1]))} km`,
      ]);
    if (state.box)
      c.push([
        "box",
        `${tr("Helning", "Inclination")} ${Math.round(state.box.incl[0])}–${Math.round(state.box.incl[1])}°, ${tr("høyde", "height")} ${nf.format(Math.round(state.box.alt[0]))}–${nf.format(Math.round(state.box.alt[1]))} km`,
      ]);
    if (state.owner)
      c.push(["owner", `${tr("Eier", "Owner")}: ${owners[state.owner] || state.owner}`]);
    if (state.years)
      c.push(["years", `${tr("Skutt opp", "Launched")} ${state.years[0]}–${state.years[1]}`]);
    $("#chips").innerHTML =
      c
        .map(
          ([k, t]) =>
            `<button type="button" class="chip" data-clear="${k}" title="${tr("Fjern filteret", "Remove the filter")}">${esc(t)} <span aria-hidden="true">×</span></button>`,
        )
        .join("") +
      (c.length > 1
        ? `<button type="button" class="chip ghost" data-clear="all">${tr("Nullstill", "Clear all")}</button>`
        : "");
    $("#years-note").hidden = !state.years;
  }
  $("#chips").addEventListener("click", (e) => {
    const b = closest(e, "[data-clear]");
    if (!b) return;
    const keys = (
      b.dataset.clear === "all" ? ["alt", "box", "owner", "years"] : [b.dataset.clear]
    ) as FilterKey[];
    for (const k of keys) {
      (state as unknown as Record<FilterKey, null>)[k] = null;
      app.charts?.clearBrush(k);
    }
    apply();
  });
  return { inMode, pass, seriesSpec, paint, apply, applySoon, setFilter, legend };
}

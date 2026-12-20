/* Locking a target: the dossier, its orbit and ground track, and following it. */

import * as THREE from "three";
import { tr, LOCALE, WIKI } from "../../shared/language.ts";
import { $, find, $$, esc, nf, nf1, longDate, clockTime, dayTime, period } from "../format.ts";
import { hashSet } from "../links.ts";
import type { WikiRow } from "../data.ts";
import type { NowInfo, Pass } from "../worker.ts";
import {
  EVENT_WORDS,
  familyName,
  TYPE_NAMES,
  ORBIT_NAMES,
  FAMILY_WIKI,
  EVENT_WIKI,
  type EventKey,
} from "../words.ts";
import { GroundTrack } from "../places.ts";
import type { App } from "../app.ts";

export function createDossier(app: App) {
  const { scene, state, D, meta, panel, owners, worker, pending, clock } = app;
  // The ground track: where it passes over, and the ground it can see.
  const track = new GroundTrack(scene);
  let liveInfo: NowInfo | null = null,
    passList: Pass[] | null = null;
  function select(i: number, fly = false) {
    state.selected = i;
    hashSet("select", i >= 0 ? D.norad[i] : null);
    scene.setSelected(i);
    if (state.following && i < 0) toggleFollow(false);
    if (app.ride.riding() && scene.rideIndex !== i) app.ride.stop();
    liveInfo = null;
    passList = null;
    $("#reticle").hidden = i < 0;
    if (i < 0) {
      scene.setOrbit(null);
      track.hide();
      app.side();
      return;
    }
    track.hide();
    requestOrbit();
    requestGround();
    requestNow();
    pending.passes = (m) => {
      if (m.i === state.selected) {
        passList = m.list as Pass[];
        dossierLive();
      }
    };
    worker.postMessage({
      type: "passes",
      i,
      t: app.simNow(),
      lat: state.observer.lat,
      lon: state.observer.lon,
    });
    dossier(i);
    if (fly && !state.following) {
      const p = scene.point(i);
      if (isFinite(p.x)) scene.flyTo(p, Math.max(1.3, p.length() * 0.45));
    }
  }
  function requestOrbit() {
    const i = state.selected;
    if (i < 0) return;
    pending.orbit = (m) => {
      if (m.i === state.selected) scene.setOrbit(m.pts ?? null);
    };
    worker.postMessage({ type: "orbit", i, t: app.simNow() });
  }
  // The ground track: where it passes over, a quarter turn back and three turns ahead.
  function requestGround() {
    const i = state.selected;
    if (i < 0) return;
    pending.ground = (m) => {
      if (m.i === state.selected) track.setTrack(m.pts ?? null, m.now ?? 0);
    };
    worker.postMessage({ type: "ground", i, t: app.simNow() });
  }
  function requestNow() {
    const i = state.selected;
    if (i < 0) return;
    pending.now = (m) => {
      if (m.i === state.selected) {
        liveInfo = m.info ?? null;
        dossierLive();
        app.ride.hud();
      }
    };
    worker.postMessage({ type: "now", i, t: app.simNow() });
  }
  window.setInterval(requestNow, 500);
  window.setInterval(() => (clock.warp > 1 ? (requestOrbit(), requestGround()) : null), 1500);
  window.setInterval(() => (requestOrbit(), requestGround()), 20000);

  function toggleFollow(on = !state.following) {
    if (on && app.ride.riding()) app.ride.stop();
    state.following = on && state.selected >= 0;
    scene.follow(state.following ? state.selected : -1);
    if (!state.following) scene.flyTo(new THREE.Vector3(), 4.3, 1200);
    $$('[data-act="follow"]').forEach((b) =>
      b.setAttribute("aria-pressed", String(state.following)),
    );
  }

  const wikiCache = new Map();
  async function wiki(lang: string, title: string) {
    const key = `${lang}:${title}`;
    if (!wikiCache.has(key)) {
      wikiCache.set(
        key,
        fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${title}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      );
    }
    return wikiCache.get(key);
  }

  function dossier(i: number) {
    panel.hidden = false;
    const w = D.wiki[i] >= 0 ? meta.wiki[D.wiki[i]] : null;
    const owner = owners[D.owner[i]] || D.owner[i] || tr("Ukjent", "Unknown");
    const site = meta.sites[D.site[i]] || D.site[i];
    const years = D.launch[i] ? (Date.now() - Date.parse(D.launch[i])) / (365.25 * 864e5) : null;
    const evKey = D.event[i] as EventKey | "";
    const ev = evKey ? EVENT_WORDS[evKey] : null;
    const rows = (
      [
        ["Type", TYPE_NAMES[D.type[i]] || D.type[i]],
        [
          tr("Eier", "Owner"),
          `${owner}${D.owner[i] ? ` <span class="code">${esc(D.owner[i])}</span>` : ""}`,
          true,
        ],
        w?.operator ? [tr("Operatør", "Operator"), w.operator] : null,
        D.family[i] ? [tr("Familie", "Family"), familyName(D.family[i])] : null,
        [
          tr("Skutt opp", "Launched"),
          D.launch[i]
            ? `${longDate(D.launch[i])}${site ? `<br><span class="muted">${esc(site)}</span>` : ""}`
            : tr("Ukjent", "Unknown"),
          true,
        ],
        years != null
          ? [tr("I bane i", "In orbit for"), `${nf.format(Math.floor(years))} ${tr("år", "years")}`]
          : null,
        [tr("Bane", "Orbit"), ORBIT_NAMES[D.class[i]]],
        [tr("Høyde", "Height"), `${nf.format(D.perigee[i])}–${nf.format(D.apogee[i])} km`],
        [tr("Helning", "Inclination"), `${nf1.format(D.inclination[i])}°`],
        [tr("Omløpstid", "Period"), period(D.period[i])],
        D.rcs[i] != null
          ? [tr("Radartverrsnitt", "Radar cross-section"), `${nf1.format(D.rcs[i])} m²`]
          : null,
        [
          tr("Banedata fra", "Orbital data from"),
          new Date(D.epoch[i] * 1000).toLocaleString(LOCALE, {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "UTC",
          }) + " UTC",
        ],
      ] as ([string, string, boolean?] | null)[]
    ).filter((r): r is [string, string, boolean?] => r != null);
    panel.innerHTML = `<div class="kicker">${tr("Mål låst", "Target locked")} · <span class="mono">NORAD ${D.norad[i]}</span>${D.cospar[i] ? ` · <span class="mono">${esc(D.cospar[i])}</span>` : ""}</div>
      <h2>${esc(app.nice(i))}</h2>
      ${app.nice(i) !== D.name[i] ? `<div class="muted mono small">${esc(D.name[i])}</div>` : ""}
      <div class="live" id="live"><div><span>${tr("Høyde nå", "Height now")}</span><b>–</b></div><div><span>${tr("Fart", "Speed")}</span><b>–</b></div><div><span>${tr("Over", "Over")}</span><b>–</b></div></div>
      <div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${state.following}">${tr("Følg", "Follow")} <kbd>F</kbd></button><button type="button" class="btn" data-act="flyhere">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn" data-act="ride">${tr("Sitt på", "Ride along")}</button><button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Let go")} <kbd>Esc</kbd></button></div>
      <dl class="facts">${rows.map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join("")}</dl>
      <div class="kicker" style="margin-top:14px">${tr("Neste passeringer over", "Next passes over")} ${esc(state.observer.name)}</div>
      <div id="passes" class="passes muted">${tr("Regner ut …", "Working it out …")}</div>
      ${ev ? `<div class="kicker" style="margin-top:14px">${tr("Hendelsen", "The event")}</div><p class="ev-text">${esc(ev.text)}</p>` : ""}
      <div id="wiki" class="wiki"></div>`;
    story(i, w, evKey);
  }

  async function story(i: number, w: WikiRow | null, ev: EventKey | "") {
    const box = $("#wiki");
    const tries: [string, string, string][] = [];
    if (w?.wikiNo && WIKI === "no") tries.push(["no", w.wikiNo, ""]);
    if (w?.wikiEn) tries.push(["en", w.wikiEn, tr("fra engelsk Wikipedia", "")]);
    if (D.family[i] && FAMILY_WIKI[D.family[i]])
      tries.push([
        "en",
        FAMILY_WIKI[D.family[i]],
        tr(`om ${D.family[i]}-familien, fra engelsk Wikipedia`, `about the ${D.family[i]} family`),
      ]);
    if (ev)
      tries.push([
        "en",
        EVENT_WIKI[ev],
        tr("om hendelsen, fra engelsk Wikipedia", "about the event"),
      ]);
    for (const [lang, title, note] of tries) {
      // One at a time on purpose: the first that has a story wins.
      // oxlint-disable-next-line no-await-in-loop
      const s = await wiki(lang, title);
      if (state.selected !== i) return;
      if (s && s.extract) {
        const img = s.thumbnail?.source;
        box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${esc(note)}</span>` : ""}</div>
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}
          <p>${esc(s.extract.length > 700 ? s.extract.slice(0, 700).replace(/\s+\S*$/, "") + " …" : s.extract)}</p>
          <a href="${esc(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the whole article ↗")}</a>
          <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
        return;
      }
    }
    box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${tr("Ingen Wikipedia-artikkel om dette objektet. Det gjelder de fleste: katalogen har tusenvis av satellitter, rakettrinn og biter uten egen artikkel.", "No Wikipedia article about this object. That goes for most: the catalogue has thousands of satellites, rocket bodies and pieces without an article of their own.")}</p>`;
  }

  function dossierLive() {
    const live = find("#live");
    // The ground it can see: out to its horizon, the angle acos(R / (R + h)) from the Earth's centre.
    if (liveInfo)
      track.setSeen(
        liveInfo.lon,
        liveInfo.lat,
        Math.acos(6371 / (6371 + Math.max(0, liveInfo.height))) / (Math.PI / 180),
      );
    if (live && liveInfo) {
      const ns = liveInfo.lat >= 0 ? "N" : "S",
        ew = liveInfo.lon >= 0 ? tr("Ø", "E") : tr("V", "W");
      live.innerHTML = `<div><span>${tr("Høyde nå", "Height now")}</span><b>${nf.format(Math.round(liveInfo.height))} km</b></div>
        <div><span>${tr("Fart", "Speed")}</span><b>${nf1.format(liveInfo.speed)} km/s</b></div>
        <div><span>Over</span><b>${nf1.format(Math.abs(liveInfo.lat))}° ${ns} ${nf1.format(Math.abs(liveInfo.lon))}° ${ew}</b></div>`;
    }
    const box = find("#passes");
    if (box && passList) {
      box.innerHTML = passList.length
        ? `<ul>${passList.map((p) => `<li><b>${dayTime(p.rise ?? 0)}</b>–${clockTime(p.set ?? 0)} · ${tr("høyest", "highest")} ${Math.round(p.max)}°</li>`).join("")}</ul><div class="note">${tr("Over 10° over horisonten, beregnet fra banedataene. Klokkeslett i din tidssone, og de følger simulert tid.", "More than 10° above the horizon, worked out from the orbital data. Times are in your time zone and follow the simulated time.")}</div>`
        : tr(
            "Ingen passering over 10° de neste to døgnene.",
            "No pass above 10° in the next two days.",
          );
    }
  }
  return {
    select,
    toggleFollow,
    /** Where the locked object is now, from the worker. */
    live: () => liveInfo,
  };
}

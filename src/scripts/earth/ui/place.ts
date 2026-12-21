/* What is where: the country under the pointer, the place card and the ground track. */

import * as THREE from "three";
import { lonLat } from "../scene.ts";
import * as E from "../eclipses.ts";
import {
  loadPlaces,
  countryAt,
  countryName,
  flag,
  nearestCity,
  zoneFor,
  sunTimes,
  CountryOutline,
  lonLatAt,
  CityLabels,
  type Country,
} from "../places.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { $, closest, esc, nf, nf1 } from "../format.ts";
import { type Mode } from "../links.ts";
import { crewPhotos, photosNote } from "../pictures.ts";
import { OverheadSky } from "../overhead.ts";
import { GROUPS, GROUP_COLORS } from "../words.ts";
import type { App } from "../app.ts";

const deg = (v: number, pos: string, neg: string) =>
  `${nf1.format(Math.abs(v))}° ${v >= 0 ? pos : neg}`;

function skyHtml() {
  return `<canvas width="180" height="180" aria-label="${tr("Himmelen over stedet", "The sky above the place")}"></canvas>
    <div><div id="sky-facts"></div><p class="note" id="sky-name">${tr("Ligg på ryggen med hodet mot nord: rett opp er midt i sirkelen, horisonten er kanten, øst er til venstre. Pek på en prikk.", "Lie on your back with your head to the north: straight up is the middle, the horizon is the rim, east is to the left. Point at a dot.")}</p></div>`;
}

export function createPlace(app: App) {
  const { scene, state } = app;
  const PLACE_MODES = new Set<Mode>([
    "active",
    "debris",
    "norway",
    "weather",
    "now",
    "light",
    "constellations",
  ]);
  const outline = new CountryOutline(scene);
  const cities = new CityLabels(scene, $("#cities"));
  const placeEl = $("#place"),
    pinEl = $("#place-pin");
  const place: { at: E.LonLat | null; c: Country | null } = { at: null, c: null };
  // «Over meg nå»: the dome of the sky above the place, redrawn twice a second while open.
  const overhead = new OverheadSky(scene);
  const sky = { on: false, drawn: 0, hover: -1 };
  const ISS = 25544;
  /* Hovering over the Earth (nothing else under the pointer): the country lights up. Gives the
     tip with its name, or null. */
  function placeHover(x: number, y: number): string | null {
    if (!PLACE_MODES.has(state.mode) || !app.layers.on.countries) return null;
    const ll = lonLatAt(scene, x, y);
    if (!ll) {
      outline.show(place.c);
      return null;
    }
    loadPlaces().catch(() => {});
    const c = countryAt(ll[0], ll[1]);
    outline.mat.resolution.set(scene.width, scene.height);
    outline.show(c || place.c);
    if (!c) return null;
    return `<b>${flag(c.iso)} ${esc(countryName(c))}</b><span>${tr("Klikk for mer om stedet", "Click for more about the place")}</span>`;
  }
  async function openPlace(lon: number, lat: number) {
    place.at = [lon, lat];
    placeEl.hidden = false;
    placeEl.innerHTML = `<p class="muted">${tr("Slår opp stedet …", "Looking up the place …")}</p>`;
    try {
      await loadPlaces();
    } catch {
      placeEl.innerHTML = `<p class="muted">${tr("Fikk ikke hentet land og byer.", "Could not fetch the countries and cities.")}</p>`;
      return;
    }
    if (place.at?.[0] !== lon || place.at?.[1] !== lat) return;
    const c = countryAt(lon, lat),
      city = nearestCity(lon, lat),
      tz = zoneFor(city, c);
    place.c = c;
    outline.show(c);
    const t = Date.now();
    const localClock = (ms: number) =>
      new Date(ms).toLocaleTimeString(LOCALE, {
        hour: "2-digit",
        minute: "2-digit",
        ...(tz ? { timeZone: tz } : { timeZone: "UTC" }),
      });
    // Without a time zone: solar time, the UTC offset the longitude gives (15° an hour).
    const solar = tz ? 0 : Math.round(lon / 15) * 3600e3;
    const day = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: tz || "UTC" });
    const sun = sunTimes(lon, lat, t);
    const sunLine =
      sun.rise == null && sun.set == null
        ? sun.now > 0
          ? tr(
              "Midnattssol: sola går ikke ned de neste to døgnene",
              "Midnight sun: the Sun does not set in the next two days",
            )
          : tr(
              "Mørketid: sola står ikke opp de neste to døgnene",
              "Polar night: the Sun does not rise in the next two days",
            )
        : [
            [sun.rise, tr("opp", "rises")],
            [sun.set, tr("ned", "sets")],
          ]
            .filter((row): row is [number, string] => row[0] != null)
            .sort((a, b) => a[0] - b[0])
            .map(
              ([ms, what]) =>
                `${what} ${localClock(ms + solar)}${day(ms + solar) !== day(t + solar) ? ` ${tr("i morgen", "tomorrow")}` : ""}`,
            )
            .join(" · ");
    const nearCity =
      city && city.km < 3000
        ? `${tr("Nærmeste by", "Nearest city")}: <b>${esc(city.name)}</b>${city.capital ? ` <span class="muted">(${tr("hovedstad", "capital")})</span>` : ""}, ${nf.format(Math.round(city.km))} km${city.big && city.big.km < 1500 ? ` · ${tr("nærmeste storby", "nearest big city")} ${esc(city.big.name)}, ${nf.format(Math.round(city.big.km))} km` : ""}`
        : "";
    const { wx, sea: seaLine } = await app.wx.at(lon, lat);
    if (place.at?.[0] !== lon || place.at?.[1] !== lat) return;
    placeEl.innerHTML = `<button type="button" class="close" data-place="close" aria-label="${tr("Lukk", "Close")}">×</button>
      <div class="kicker">${tr("Stedet", "The place")} · ${deg(lat, "N", "S")}, ${deg(lon, tr("Ø", "E"), tr("V", "W"))}</div>
      <h3>${c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("Havet", "The sea")}</h3>
      ${nearCity ? `<p>${nearCity}</p>` : ""}
      <dl class="facts">
        <dt>${tr("Klokka der", "Local time")}</dt><dd>${localClock(t + solar)}${tz ? ` <span class="muted">${esc(tz.replace(/_/g, " "))}</span>` : ` <span class="muted">${tr("omtrent, etter sola", "roughly, by the Sun")}</span>`}</dd>
        <dt>${tr("Sola nå", "The Sun now")}</dt><dd>${sun.now > -0.833 ? tr(`oppe, ${nf.format(Math.round(sun.now))}° over horisonten`, `up, ${nf.format(Math.round(sun.now))}° above the horizon`) : tr(`nede, ${nf.format(Math.round(-sun.now))}° under horisonten`, `down, ${nf.format(Math.round(-sun.now))}° below the horizon`)}</dd>
        <dt>${tr("Sola neste døgn", "The Sun next")}</dt><dd>${sunLine}</dd>
        ${wx ? `<dt>${tr("Været nå", "Weather now")}</dt><dd>${wx} <span class="muted">GFS</span></dd>` : ""}
        ${seaLine ? `<dt>${tr("Havet", "The sea")}</dt><dd>${seaLine} <span class="muted">NOAA</span></dd>` : ""}
      </dl>
      <div class="row"><button type="button" class="btn" data-place="observer">${tr("Bruk som min posisjon", "Use as my location")}</button><button type="button" class="btn ghost" data-place="fly">${tr("Fly hit", "Fly here")}</button><button type="button" class="btn ghost radio" data-place="sky" aria-pressed="${sky.on}">${tr("Over meg nå", "Overhead now")}</button></div>
      <div id="place-sky" class="place-sky"${sky.on ? "" : " hidden"}>${skyHtml()}</div>
      ${c?.name ? `<div id="place-photos" class="photos"></div>` : ""}`;
    if (c?.name) placePhotos(c.name, lon, lat);
  }
  function drawSky() {
    const box = document.getElementById("place-sky"),
      canvas = box?.querySelector("canvas");
    if (!place.at || !box || !canvas || box.hidden) return;
    const D = app.D;
    overhead.update(place.at[0], place.at[1], D.n, (i) => !D.event[i], D.group);
    const mark = new Map<number, string>();
    const iss = D.norad.indexOf(ISS);
    if (iss >= 0) mark.set(iss, "ISS");
    if (state.selected >= 0) mark.set(state.selected, mark.get(state.selected) ?? "");
    if (sky.hover >= 0) mark.set(sky.hover, mark.get(sky.hover) ?? "");
    overhead.draw(canvas, (i) => GROUP_COLORS[D.group[i]], mark, [
      tr("N", "N"),
      tr("Ø", "E"),
      tr("S", "S"),
      tr("V", "W"),
    ]);
    const n = overhead.count,
      dark = overhead.sunAlt < -6;
    $("#sky-facts").innerHTML =
      `<div class="live"><div><span>${tr("Over horisonten", "Above the horizon")}</span><b>${nf.format(n.up)}</b></div><div><span>${tr("Over 10°", "Above 10°")}</span><b>${nf.format(n.high)}</b></div></div>
      <ul class="sky-groups">${GROUPS.map((g, k) => `<li><i style="background:${GROUP_COLORS[k]}"></i>${esc(g)} <b>${nf.format(overhead.per[k] ?? 0)}</b></li>`).join("")}</ul>
      <p class="note">${
        dark
          ? tr(
              `${nf.format(n.lit)} av dem er i sollys mens det er mørkt her (sterke prikker). De store og lave, som ISS og Starlink, kan du se med øynene som stjerner som glir, best den første timen etter skumringen.`,
              `${nf.format(n.lit)} of them are in sunlight while it is dark here (bright dots). The big and low ones, such as the ISS and Starlink, you can see with the eye as gliding stars, best in the first hour after dusk.`,
            )
          : tr(
              "Det er for lyst til å se satellitter med øynene nå; de synes i skumringen når sola er over 6° under horisonten.",
              "It is too light to see satellites with the eye now; they show in the dusk, once the Sun is more than 6° below the horizon.",
            )
      }</p>`;
  }
  function skyPoint(e: MouseEvent) {
    const canvas = e.target as HTMLCanvasElement,
      b = canvas.getBoundingClientRect();
    return overhead.nearest(canvas, e.clientX - b.left, e.clientY - b.top);
  }
  placeEl.addEventListener("mousemove", (e) => {
    if (!(e.target instanceof HTMLCanvasElement)) return;
    const i = skyPoint(e);
    if (i === sky.hover) return;
    sky.hover = i;
    e.target.style.cursor = i >= 0 ? "pointer" : "";
    const name = document.getElementById("sky-name");
    if (name && i >= 0) {
      const at = overhead.dots.find((d) => d.i === i);
      name.innerHTML = `<b>${esc(app.D.name[i])}</b> · ${esc(GROUPS[app.D.group[i]])} · ${nf.format(Math.round(app.D.height[i]))} km${at?.lit ? ` · ${tr("i sollys", "in sunlight")}` : ""} · ${tr("klikk for å velge", "click to select")}`;
    }
    drawSky();
  });
  // Astronauts' photos of the country, under the place card (see bilder.js).
  async function placePhotos(name: string, lon: number, lat: number) {
    const box = $("#place-photos");
    box.innerHTML = `<p class="muted small">${tr("Ser etter bilder fra astronautene …", "Looking for photos from astronauts …")}</p>`;
    const list = await crewPhotos(name);
    if (place.at?.[0] !== lon || place.at?.[1] !== lat || !box.isConnected) return;
    if (!list.length) return box.remove();
    box.innerHTML = `<div class="kicker">${tr("Sett fra rommet", "Seen from space")}</div>
      <div class="thumbs">${list.map((p) => `<a href="${esc(p.page)}" target="_blank" rel="noopener" title="${esc(p.title)}"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy"><span>${esc(p.year)}</span></a>`).join("")}</div>
      <p class="note">${photosNote()}</p>`;
  }
  function closePlace() {
    place.at = place.c = null;
    placeEl.hidden = pinEl.hidden = true;
    outline.show(null);
  }
  placeEl.addEventListener("click", (e) => {
    if (e.target instanceof HTMLCanvasElement) {
      const i = skyPoint(e);
      if (i >= 0) app.select(i, true);
      return;
    }
    const b = closest(e, "[data-place]");
    if (!b || !place.at) return;
    const [lon, lat] = place.at;
    if (b.dataset.place === "close") return closePlace();
    if (b.dataset.place === "sky") {
      sky.on = !sky.on;
      b.setAttribute("aria-pressed", String(sky.on));
      const box = $("#place-sky");
      box.hidden = !sky.on;
      if (sky.on) drawSky();
      return;
    }
    if (b.dataset.place === "fly")
      return scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.9, 1800);
    if (b.dataset.place === "observer") {
      const city = nearestCity(lon, lat);
      app.setObserver({
        lat,
        lon,
        name:
          city && city.km < 60
            ? city.name
            : `${deg(lat, "N", "S")}, ${deg(lon, tr("Ø", "E"), tr("V", "W"))}`,
      });
      b.textContent = tr("Er nå din posisjon", "Now your location");
      (b as HTMLButtonElement).disabled = true;
    }
  });
  // The pin on the place, placed each frame; hidden behind the Earth.
  const pinV = new THREE.Vector3(),
    pinC = new THREE.Vector3();
  function drawPin() {
    if (!place.at || placeEl.hidden) return;
    pinV.copy(lonLat(place.at[0], place.at[1], 1.006));
    scene.earth.localToWorld(pinV);
    pinC.copy(scene.camera.position).sub(pinV);
    const front = pinC.dot(pinV) > 0;
    pinV.project(scene.camera);
    pinEl.hidden = !front;
    if (front)
      pinEl.style.transform = `translate(${((pinV.x + 1) / 2) * scene.width}px, ${((1 - pinV.y) / 2) * scene.height}px)`;
  }
  return {
    /** The modes where you can click the globe for the place card. */
    MODES: PLACE_MODES,
    outline,
    /** The city names up close: on or off (under «Lag»). */
    showCities(on: boolean) {
      cities.on = on;
      if (!on) cities.hide();
    },
    /** The place shown in the card, and its country. */
    spot: place,
    hover: placeHover,
    open: openPlace,
    close: closePlace,
    /** Each frame: the pin on the place, and the city names. */
    frame() {
      drawPin();
      if (sky.on && !placeEl.hidden && performance.now() - sky.drawn > 500) {
        sky.drawn = performance.now();
        drawSky();
      }
      cities.frame();
    },
  };
}

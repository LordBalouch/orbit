/* The magnetic field: the strength at the ground, field lines, the wandering poles from 1900 to
   2030, and the compass where you are. */

import { lonLat } from "../scene.ts";
import { lonLatAt } from "../places.ts";
import {
  MagneticField,
  MagneticView,
  coefficients,
  declination,
  dipPole,
  dipoleAxis,
  inclination,
  strength,
  FIRST_YEAR,
  LAST_YEAR,
  STRENGTH_STOPS,
  type Igrf,
} from "../magnetic.ts";
import { load } from "../app.ts";
import { tr } from "../../shared/language.ts";
import { $, closest, esc, nf, nf1 } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

const DEG = Math.PI / 180;
const lat = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? "N" : "S"}`;
const lon = (v: number) => `${nf1.format(Math.abs(v))}° ${v >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const nT = (v: number) => `${nf.format(Math.round(v / 100) * 100)} nT`;
/** Great-circle distance in km. */
function km([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]) {
  const s =
    Math.sin(lat1 * DEG) * Math.sin(lat2 * DEG) +
    Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.cos((lon2 - lon1) * DEG);
  return Math.acos(Math.max(-1, Math.min(1, s))) * 6371;
}
const thisYear = () => new Date().getUTCFullYear() + new Date().getUTCMonth() / 12;
const scaleBar = `<div class="wx-scale"><i style="background:linear-gradient(90deg,${STRENGTH_STOPS.map((s) => s[1]).join(",")})"></i><span>${nf.format(STRENGTH_STOPS[0][0] / 1000)}k nT</span><span>${nf.format(STRENGTH_STOPS[STRENGTH_STOPS.length - 1][0] / 1000)}k nT</span></div>`;

export function createMagnetic(app: App) {
  const { scene, state, panel } = app;
  const view = new MagneticView(scene);
  const st: {
    igrf: Igrf | null;
    err: string | null;
    year: number;
    field: MagneticField | null;
    weak: [number, number, number] | null;
    north: [number, number][];
    south: [number, number][];
    years: number[];
    pole: { n: [number, number]; s: [number, number] } | null;
    lines: boolean;
    tracks: boolean;
    playing: boolean;
    playFrom: number;
  } = {
    igrf: null,
    err: null,
    year: thisYear(),
    field: null,
    weak: null,
    north: [],
    south: [],
    years: [],
    pole: null,
    lines: true,
    tracks: true,
    playing: false,
    playFrom: 0,
  };
  {
    const y = Number(hashGet("magyear"));
    if (y >= FIRST_YEAR && y <= LAST_YEAR) st.year = y;
  }
  let loading: Promise<void> | null = null;

  function loadIgrf() {
    loading ??= load<Igrf>("igrf").then((igrf) => {
      st.igrf = igrf;
      // The paths of the dip poles, every five years, each search starting where the last ended.
      let n: [number, number] = [-96, 70],
        s: [number, number] = [148, -71];
      for (let y = FIRST_YEAR; y <= LAST_YEAR; y += 5) {
        const f = new MagneticField(coefficients(igrf, y), igrf.n);
        n = dipPole(f, n);
        s = dipPole(f, s);
        st.north.push(n);
        st.south.push(s);
        st.years.push(y);
      }
    });
    loading.catch((err: Error) => {
      st.err = err.message;
      loading = null;
    });
    return loading;
  }

  // Everything for one year: the colour, the lines, the poles and the axis.
  function setYear(year: number) {
    const igrf = st.igrf;
    st.year = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, year));
    if (!igrf) return;
    hashSet("magyear", Math.abs(st.year - thisYear()) < 0.5 ? null : Math.round(st.year));
    const c = coefficients(igrf, st.year);
    const field = new MagneticField(c, igrf.n);
    st.field = field;
    st.weak = view.paint(field);
    // The poles this year: from the nearest point on the paths.
    const k = Math.max(0, Math.min(st.years.length - 1, Math.round((st.year - FIRST_YEAR) / 5)));
    st.pole = { n: dipPole(field, st.north[k]), s: dipPole(field, st.south[k]) };
    view.setPoles(st.tracks ? st.north : [], st.tracks ? st.south : [], [st.pole.n, st.pole.s]);
    view.setAxis(dipoleAxis(c));
    if (st.lines) view.trace(field);
    view.setLines(st.lines);
    if (state.mode === "magnetic" && state.selected < 0) magneticPanel();
  }

  function enter() {
    loadIgrf().then(
      () => state.mode === "magnetic" && setYear(st.year),
      () => state.mode === "magnetic" && state.selected < 0 && magneticPanel(),
    );
    scene.setMarker(state.observer.lon, state.observer.lat);
    // Far enough out to see the field lines, a little from the north.
    scene.flyTo(scene.earth.localToWorld(lonLat(-40, 35)), 8.5);
  }

  function legend() {
    return `<button type="button" class="lg" data-mag="lines" aria-pressed="${st.lines}"><i style="background:#22d3ee"></i>${tr("Feltlinjer", "Field lines")}</button>
      <button type="button" class="lg" data-mag="tracks" aria-pressed="${st.tracks}"><i style="background:#fbbf24"></i>${tr("Polenes vandring", "The poles' path")}</button>
      ${scaleBar}`;
  }
  function legendClick(b: HTMLElement) {
    const k = b.dataset.mag;
    if (k === "lines") st.lines = !st.lines;
    else if (k === "tracks") st.tracks = !st.tracks;
    else return false;
    setYear(st.year);
    return true;
  }

  function magneticPanel() {
    panel.hidden = false;
    const y = Math.floor(st.year);
    const head = `<div class="tm"><div class="kicker">${tr("Magnetfeltet · IGRF-14", "The magnetic field · IGRF-14")}</div>
      <div class="tm-year">${y}</div>
      <div class="tm-sub">${tr("Jordas magnetfelt ved bakken og ut i rommet", "The Earth's magnetic field at the ground and out into space")}</div>
      <input type="range" id="mag-year" min="${FIRST_YEAR}" max="${LAST_YEAR}" step="1" value="${y}" aria-label="${tr("År", "Year")}">
      <div class="ticks"><span>1900</span><span>1950</span><span>2000</span><span>2030</span></div>
      <div class="row">
        <button type="button" class="btn primary" data-magt="play" data-dock>${st.playing ? "❚❚ Pause" : tr("▶ Spill av fra 1900", "▶ Play from 1900")}</button>
        <button type="button" class="btn" data-magt="now">${tr("I dag", "Today")}</button>
      </div>`;
    const f = st.field;
    if (!f || !st.pole || !st.weak) {
      panel.innerHTML = `${head}<h2>${st.err ? tr("Fikk ikke lastet magnetfeltet", "Could not load the magnetic field") : tr("Regner ut feltet …", "Working out the field …")}</h2></div>`;
      return;
    }
    const o = state.observer,
      here = f.at(o.lat, o.lon);
    const d = declination(here),
      inc = inclination(here);
    const who = o.name === tr("deg", "you") ? tr("der du er", "where you are") : esc(o.name);
    const k = st.years.length - 1;
    const moved = km(st.north[0], st.pole.n),
      speed = km(st.north[k - 2], st.north[k - 1]) / 5;
    const [wlon, wlat, wf] = st.weak;
    panel.innerHTML = `${head}
      <div class="kicker" style="margin-top:12px">${tr("Kompasset", "The compass")} · ${who}</div>
      <div class="live"><div><span>${tr("Peker", "Points")}</span><b>${nf1.format(Math.abs(d))}° ${d >= 0 ? tr("øst", "east") : tr("vest", "west")}</b></div>
        <div><span>${tr("Helning", "Dip")}</span><b>${nf1.format(inc)}°</b></div>
        <div><span>${tr("Styrke", "Strength")}</span><b>${nT(strength(here))}</b></div></div>
      <p>${tr(`Kompassnåla peker ${nf1.format(Math.abs(d))}° ${d >= 0 ? "øst" : "vest"} for sann nord, og den vil helle ${nf1.format(Math.abs(inc))}° ${inc >= 0 ? "ned" : "opp"} hvis den får lov.`, `The compass needle points ${nf1.format(Math.abs(d))}° ${d >= 0 ? "east" : "west"} of true north, and it would dip ${nf1.format(Math.abs(inc))}° ${inc >= 0 ? "down" : "up"} if it could.`)}</p>
      <div class="kicker" style="margin-top:14px">${tr("Den magnetiske nordpolen", "The north magnetic pole")}</div>
      <p>${tr(`I ${y} er den ved <b>${lat(st.pole.n[1])}</b>, ${lon(st.pole.n[0])}, ${nf.format(Math.round(moved / 10) * 10)} km fra der den var i 1900. Den har vandret fra Canada mot Sibir, og de siste årene med rundt ${nf.format(Math.round(speed))} km i året. Det gule sporet viser veien; den sørlige går langsommere langs kysten av Antarktis.`, `In ${y} it is at <b>${lat(st.pole.n[1])}</b>, ${lon(st.pole.n[0])}, ${nf.format(Math.round(moved / 10) * 10)} km from where it was in 1900. It has wandered from Canada towards Siberia, in recent years by about ${nf.format(Math.round(speed))} km a year. The yellow track shows the way; the southern one moves more slowly along the coast of Antarctica.`)}</p>
      <div class="kicker" style="margin-top:14px">${tr("Den sør-atlantiske anomalien", "The South Atlantic Anomaly")}</div>
      <p>${tr(`Feltet er svakest ved <b>${lat(wlat)}</b>, ${lon(wlon)}: ${nT(wf)}, mindre enn halvparten av det ved polene. Der kommer strålingsbeltet nærmest jorda, så satellittene får flere feil når de flyr gjennom, og Hubble tar ikke bilder der.`, `The field is weakest at <b>${lat(wlat)}</b>, ${lon(wlon)}: ${nT(wf)}, less than half of what it is at the poles. There the radiation belt comes closest to the Earth, so satellites get more errors when they fly through, and Hubble takes no pictures there.`)} <button type="button" class="btn small" data-magt="weak">${tr("Fly dit", "Fly there")}</button></p>
      <p class="note">${tr("Feltlinjene går fra bakken ut i rommet og ned igjen på den andre halvkula; de blå er nær jorda, de lilla langt ute. Her er bare feltet fra jordas indre: ute i rommet presser solvinden det sammen på dagsiden og strekker det ut til en lang hale på nattsiden. Den stiplede linjen er aksen til magneten som passer best, og nordlyset ligger i en ring rundt den.", "The field lines go from the ground out into space and down again in the other hemisphere; the blue ones are close to the Earth, the purple far out. Only the field from inside the Earth is here: out in space the solar wind squeezes it on the day side and stretches it into a long tail on the night side. The dashed line is the axis of the magnet that fits best, and the aurora lies in a ring round it.")}</p>
      <p class="note">${tr("Fra IGRF-14, modellen til International Association of Geomagnetism and Aeronomy, med målinger fra 1900 til 2025 og et varsel til 2030. Jorda er regnet som en kule, så tallene kan avvike omtrent en grad fra et ekte kompass.", "From IGRF-14, the model of the International Association of Geomagnetism and Aeronomy, with measurements from 1900 to 2025 and a forecast to 2030. The Earth is taken as a sphere, so the numbers can be about a degree off from a real compass.")}</p></div>`;
  }

  $("#side").addEventListener("click", (e) => {
    if (state.mode !== "magnetic") return;
    const b = closest(e, "[data-magt]");
    if (!b) return;
    const w = b.dataset.magt;
    if (w === "play") {
      st.playing = !st.playing;
      if (st.playing && st.year >= thisYear() - 1) setYear(FIRST_YEAR);
      st.playFrom = performance.now() - ((st.year - FIRST_YEAR) / 8) * 1000;
      magneticPanel();
    } else if (w === "now") {
      st.playing = false;
      setYear(thisYear());
    } else if (w === "weak" && st.weak) {
      scene.flyTo(scene.earth.localToWorld(lonLat(st.weak[0], st.weak[1])), 2.6);
    }
  });
  $("#side").addEventListener("input", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id !== "mag-year") return;
    st.playing = false;
    const year = panel.querySelector(".tm-year");
    if (year) year.textContent = el.value;
  });
  $("#side").addEventListener("change", (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === "mag-year") setYear(Number(el.value));
  });

  // The field under the pointer, or null.
  function tip(x: number, y: number): string | null {
    const ll = st.field && lonLatAt(scene, x, y);
    if (!ll || !st.field) return null;
    const f = st.field.at(ll[1], ll[0]),
      d = declination(f);
    return `<b>${nT(strength(f))}</b><span>${tr("Kompasset peker", "The compass points")} ${nf1.format(Math.abs(d))}° ${d >= 0 ? tr("øst", "east") : tr("vest", "west")} · ${tr("helning", "dip")} ${nf1.format(inclination(f))}°</span>`;
  }

  return {
    enter,
    legend,
    legendClick,
    tip,
    panel: magneticPanel,
    setVisible(on: boolean) {
      view.setVisible(on);
      if (on) return;
      st.playing = false;
      if (state.mode !== "magnetic") hashSet("magyear", null);
    },
    // Playing: eight years a second.
    frame(now: number) {
      if (!st.playing || state.mode !== "magnetic" || !st.igrf) return;
      const y = Math.min(LAST_YEAR, FIRST_YEAR + Math.floor(((now - st.playFrom) / 1000) * 8));
      if (y === Math.floor(st.year)) return;
      if (y >= LAST_YEAR) st.playing = false;
      setYear(y);
    },
  };
}

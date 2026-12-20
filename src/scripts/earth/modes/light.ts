/* Light and seasons, with the whole Earth from DSCOVR under the panel. */

import { sunDirection, moonDirection } from "../scene.ts";
import * as E from "../eclipses.ts";
import { countryAt, countryName, flag, sunTimes } from "../places.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { closest, esc, nf, nf1 } from "../format.ts";
import { epicDay, type EpicPicture } from "../pictures.ts";
import {
  Twilight,
  RINGS,
  SEASON_NAMES,
  under,
  moonPhase,
  phaseName,
  nextSeason,
  dayLength,
} from "../light.ts";
import type { App } from "../app.ts";

const latText = (lat: number) => `${nf1.format(Math.abs(lat))}° ${lat >= 0 ? "N" : "S"}`;
const lonText = (lon: number) =>
  `${nf1.format(Math.abs(lon))}° ${lon >= 0 ? tr("Ø", "E") : tr("V", "W")}`;
const hm = (h: number) =>
  `${Math.floor(h)} ${tr("t", "h")} ${String(Math.round((h % 1) * 60)).padStart(2, "0")} min`;
const overWhat = ([lon, lat]: E.LonLat) => {
  const c = countryAt(lon, lat);
  return c ? `${flag(c.iso)} ${esc(countryName(c))}` : tr("havet", "the sea");
};
const hhmm = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });

export function createLight(app: App) {
  const { scene, state, panel } = app;
  const twilight = new Twilight(scene);
  function lightPanel() {
    panel.hidden = false;
    const t = app.simNow(),
      sunPt = under(sunDirection(t), t),
      moonPt = under(moonDirection(t), t),
      dec = sunPt[1];
    const ph = moonPhase(t),
      next = nextSeason(t),
      days = Math.ceil((next.t - t) / 864e5);
    const o = state.observer,
      len = dayLength(o.lat, dec),
      tomorrow = dayLength(o.lat, under(sunDirection(t + 864e5), t + 864e5)[1]);
    const diff = Math.round((tomorrow - len) * 60);
    const st = sunTimes(o.lon, o.lat, t);
    const north = dec < 0;
    const polar =
      Math.abs(dec) > 0.9
        ? `<p>${tr("<b>Mørketid</b> (sola står ikke opp i dag)", "<b>Polar night</b> (the Sun does not rise today)")}: ${north ? tr("nord", "north") : tr("sør", "south")} ${tr("for", "of")} ${latText((north ? 1 : -1) * (90 - Math.abs(dec) + 0.833))} <i class="lkey" style="background:#60a5fa"></i><br>
        ${tr("<b>Midnattssol</b> (sola går ikke ned)", "<b>Midnight sun</b> (the Sun does not set)")}: ${north ? tr("sør", "south") : tr("nord", "north")} ${tr("for", "of")} ${latText((north ? -1 : 1) * (90 - Math.abs(dec) - 0.833))} <i class="lkey" style="background:#fde68a"></i></p>`
        : `<p>${tr("Nær jevndøgn: dag og natt er omtrent like lange over hele jorda, og ingen steder har midnattssol eller mørketid.", "Close to the equinox: day and night are about as long everywhere, and nowhere has midnight sun or polar night.")}</p>`;
    const here =
      len >= 24
        ? tr("Sola går ikke ned i dag.", "The Sun does not set today.")
        : len <= 0
          ? tr("Sola står ikke opp i dag.", "The Sun does not rise today.")
          : `${tr("Dagen er", "The day is")} <b>${hm(len)}</b> ${tr("lang", "long")} (${diff === 0 ? tr("like lang i morgen", "the same tomorrow") : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} min ${tr("i morgen", "tomorrow")}`}).${st.rise && st.set ? ` ${tr("Sola står opp", "Sunrise")} ${hhmm(st.rise)}, ${tr("går ned", "sunset")} ${hhmm(st.set)}.` : ""}`;
    panel.innerHTML = `<div class="kicker">${tr("Lys og årstider", "Light and seasons")}</div><h2>${tr("Dag, natt og skumring", "Day, night and twilight")}</h2>
      <div class="live"><div><span>${tr("Sola står rett over", "Sun overhead")}</span><b>${latText(sunPt[1])}, ${lonText(sunPt[0])}</b></div>
        <div><span>${tr("Månen står rett over", "Moon overhead")}</span><b>${latText(moonPt[1])}, ${lonText(moonPt[0])}</b></div>
        </div>
      <p>${tr("Sola står rett over", "The Sun is straight above")} ${overWhat(sunPt)}, ${tr("Månen over", "the Moon above")} ${overWhat(moonPt)}. ${tr("Månefase", "Moon phase")}: ${phaseName(ph)}, ${Math.round(ph.lit * 100)} % ${tr("opplyst", "lit")}.</p>
      <div class="kicker" style="margin-top:12px">${tr("Ringene på kloden", "The rings on the globe")}</div>
      <ul class="lrings">${RINGS.map(([, c, name, what]) => `<li><i class="lkey" style="background:${c}"></i><b>${tr(...name)}</b> <span class="muted">${tr(...what)}</span></li>`).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Midnattssol og mørketid", "Midnight sun and polar night")}</div>
      ${polar}
      <div class="kicker" style="margin-top:12px">${tr("Der du er", "Where you are")} · ${esc(o.name)}</div>
      <p>${here}</p>
      <div class="kicker" style="margin-top:12px">${tr("Neste", "Next")}: ${tr(...SEASON_NAMES[next.k])}</div>
      <p>${new Date(next.t).toLocaleString(LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}, ${tr("om", "in")} ${nf.format(days)} ${days === 1 ? tr("dag", "day") : tr("dager", "days")}. ${tr("Sola står da rett over", "The Sun is then straight above")} ${[tr("ekvator", "the equator"), tr("Krepsens vendekrets (23,4° N)", "the Tropic of Cancer (23.4° N)"), tr("ekvator", "the equator"), tr("Steinbukkens vendekrets (23,4° S)", "the Tropic of Capricorn (23.4° S)")][next.k]}.</p>
      <p class="note" id="light-note">${tr("Alt her er regnet ut i nettleseren fra klokka: sola med en formel som er riktig til en brøkdel av en grad, Månen til omtrent en halv grad. Spol tiden (×1000) for å se skumringen gli over kloden.", "Everything here is worked out in the browser from the clock: the Sun to a fraction of a degree, the Moon to about half a degree. Speed up time (×1000) to watch the twilight sweep across the globe.")}</p>`;
    panel.appendChild(epicBox);
    epicLoad();
  }

  window.setInterval(
    () => state.mode === "light" && state.selected < 0 && !document.hidden && lightPanel(),
    2000,
  );
  /* The whole Earth from DSCOVR (NASA EPIC), under the light panel. The box is kept between the
     panel's redraws so the picture does not load again every two seconds. */
  const epicBox = document.createElement("div");
  epicBox.className = "epic";
  const ep: { list: EpicPicture[] | null; i: number; loading: boolean } = {
    list: null,
    i: -1,
    loading: false,
  };
  // How far round the Earth from you a picture looks down, in degrees of longitude.
  const awayFromYou = (e: EpicPicture) =>
    Math.abs(((e.lon - state.observer.lon + 540) % 360) - 180);
  function epicLoad() {
    if (ep.loading || ep.list) return;
    ep.loading = true;
    epicBox.innerHTML = `<p class="muted small">${tr("Henter bildet av hele jorda …", "Fetching the picture of the whole Earth …")}</p>`;
    epicDay()
      .then(
        (list) => {
          ep.list = list;
          // The picture that looks down nearest where you are.
          ep.i = list.reduce((b, e, k) => (awayFromYou(e) < awayFromYou(list[b]) ? k : b), 0);
          epicShow();
        },
        () =>
          (epicBox.innerHTML = `<p class="muted small">${tr("Fikk ikke hentet bildet fra NASA EPIC nå.", "Could not fetch the picture from NASA EPIC just now.")}</p>`),
      )
      .finally(() => (ep.loading = false));
  }
  function epicShow() {
    const list = ep.list ?? [],
      e = list[ep.i];
    if (!e) return;
    const when = new Date(e.t).toLocaleString(LOCALE, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    epicBox.innerHTML = `<div class="kicker" style="margin-top:12px">${tr("Hele jorda fra DSCOVR", "The whole Earth from DSCOVR")}</div>
      <a href="${esc(e.url)}" target="_blank" rel="noopener"><img src="${esc(e.url)}" alt="${tr("Jorda fra DSCOVR", "The Earth from DSCOVR")}"></a>
      <div class="row epic-nav"><button type="button" class="btn small" data-epic="-1" ${ep.i ? "" : "disabled"} aria-label="${tr("Forrige", "Previous")}">◀</button><span>${when} · ${ep.i + 1}/${list.length}</span><button type="button" class="btn small" data-epic="1" ${ep.i < list.length - 1 ? "" : "disabled"} aria-label="${tr("Neste", "Next")}">▶</button></div>
      <p class="note">${tr(`NASAs EPIC-kamera på DSCOVR, ${e.km ? `${nf.format(Math.round(e.km / 1e4) * 1e4)} km` : "1,5 millioner km"} unna mot sola, ser alltid hele dagsiden. Bildet ser ned på ${latText(e.lat)}, ${lonText(e.lon)}. Bla gjennom dagen for å se jorda snurre; de nyeste bildene kommer noen dager etter.`, `NASA's EPIC camera on DSCOVR, ${e.km ? `${nf.format(Math.round(e.km / 1e4) * 1e4)} km` : "1.5 million km"} away towards the Sun, always sees the whole day side. This one looks down on ${latText(e.lat)}, ${lonText(e.lon)}. Step through the day to watch the Earth turn; the newest pictures arrive a few days later.`)}</p>`;
  }
  epicBox.addEventListener("click", (e) => {
    const b = closest(e, "[data-epic]");
    if (!b || !ep.list) return;
    ep.i = Math.max(0, Math.min(ep.list.length - 1, ep.i + Number(b.dataset.epic)));
    epicShow();
  });

  return {
    setVisible: (on: boolean) => twilight.setVisible(on),
    frame: (t: number) => twilight.frame(t),
    panel: lightPanel,
  };
}

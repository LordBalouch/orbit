/* The countdown to the next launch, and its card. */

import { lonLat } from "../scene.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { $, esc } from "../format.ts";
import type { Launch } from "../data.ts";
import type { LaunchRow } from "../../../../pipeline/earth.ts";
import type { App } from "../app.ts";

async function liveLaunches(): Promise<Launch[] | null> {
  try {
    const cached = JSON.parse(localStorage.getItem("orbit-launches") || "null");
    if (cached && Date.now() - cached.t < 3600e3) return cached.data;
    const r = await fetch("https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=12");
    if (!r.ok) return null;
    const rows: LaunchRow[] = (await r.json()).results;
    const data: Launch[] = rows.map((x) => ({
      name: x.name ?? null,
      time: x.net ?? null,
      status: x.status?.abbrev ?? null,
      rocket: x.rocket?.configuration?.full_name ?? null,
      provider: x.launch_service_provider?.name ?? null,
      pad: x.pad?.name ?? null,
      area: x.pad?.location?.name ?? null,
      lat: Number(x.pad?.latitude),
      lon: Number(x.pad?.longitude),
      mission: x.mission?.name ?? null,
      orbit: x.mission?.orbit?.name ?? null,
      about: (x.mission?.description || "").slice(0, 400),
      image: x.image ?? null,
      url: x.url ?? null,
    }));
    localStorage.setItem("orbit-launches", JSON.stringify({ t: Date.now(), data }));
    return data;
  } catch {
    return null;
  }
}
const pad = (x: number) => String(x).padStart(2, "0");

export function createLaunch(app: App) {
  const { scene, panel } = app;
  let launches = app.launches;
  const nextLaunch = () =>
    launches
      .filter((l) => Date.parse(l.time ?? "") > Date.now() - 600e3)
      .sort((a, b) => Date.parse(a.time ?? "") - Date.parse(b.time ?? ""))[0];
  function countdown() {
    const l = nextLaunch();
    const box = $("#launch");
    if (!l) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    let s = Math.round((Date.parse(l.time ?? "") - Date.now()) / 1000);
    const sign = s < 0 ? "+" : "–";
    s = Math.abs(s);
    const d = Math.floor(s / 86400),
      h = Math.floor((s % 86400) / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    $("#t-minus").textContent = `T${sign} ${d ? `${d}d ` : ""}${pad(h)}:${pad(m)}:${pad(ss)}`;
    $("#launch-what").textContent = `${l.rocket || ""} · ${l.mission || l.name} · ${l.area || ""}`;
  }
  $("#launch").addEventListener("click", () => {
    const l = nextLaunch();
    if (!l) return;
    app.select(-1);
    panel.hidden = false;
    const when = new Date(l.time ?? "").toLocaleString(LOCALE, {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });
    panel.innerHTML = `<div class="kicker">${tr("Neste oppskyting", "Next launch")}</div><h2>${esc(l.mission || l.name)}</h2>
      ${l.image ? `<img class="hero" src="${esc(l.image)}" alt="" loading="lazy">` : ""}
      <dl class="facts"><dt>${tr("Når", "When")}</dt><dd>${esc(when)}</dd><dt>${tr("Rakett", "Rocket")}</dt><dd>${esc(l.rocket || "–")}</dd><dt>${tr("Hvem", "Who")}</dt><dd>${esc(l.provider || "–")}</dd>
      <dt>${tr("Fra", "From")}</dt><dd>${esc(l.pad || "")}<br><span class="muted">${esc(l.area || "")}</span></dd>${l.orbit ? `<dt>${tr("Til", "To")}</dt><dd>${esc(l.orbit)}</dd>` : ""}<dt>Status</dt><dd>${esc(l.status || "–")}</dd></dl>
      ${l.about ? `<p>${esc(l.about)}</p>` : ""}
      <div class="note">${tr("Fra Launch Library 2 (The Space Devs). Tidspunktet kan flytte seg.", "From Launch Library 2 (The Space Devs). The time may change.")}</div>`;
    const { lat, lon } = l;
    if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
      scene.setMarker(lon, lat, 0xfb7185);
      scene.flyTo(scene.earth.localToWorld(lonLat(lon, lat)), 1.8);
    }
  });
  liveLaunches().then((d) => {
    if (d && d.length) launches = d;
    countdown();
  });
  window.setInterval(countdown, 1000);
  countdown();
  return {};
}

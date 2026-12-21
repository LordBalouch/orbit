/* ORBIT, level 1: the Sun now, under the space weather in the weather view. The Sun as NASA's
   Solar Dynamics Observatory sees it (the dark sunspots in visible light, or the hot corona),
   the sunspot number and the eleven-year cycle with NOAA's forecast, the X-ray flares of the
   last week from the GOES satellites and NOAA's latest warnings. All fetched by the browser
   from NOAA SWPC (open to it); the pictures stay at NASA. */

import { tr, LOCALE } from "../shared/language.ts";
import { esc, nf } from "./format.ts";

const SWPC = "https://services.swpc.noaa.gov";
const SDO = "https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_";
const REFRESH_MS = 10 * 60e3;
const CYCLE_FROM = 1950;

interface CycleRow {
  "time-tag": string;
  ssn: number;
  smoothed_ssn: number;
}
interface ForecastRow {
  "time-tag": string;
  predicted_ssn: number;
}
interface FlareRow {
  max_time: string;
  max_class: string | null;
  max_xrlong: number | null;
}
interface AlertRow {
  issue_datetime: string;
  message: string;
}

/** The letter of a flare class (A, B, C, M or X) and its strength from the peak X-ray flux. */
export function flareClass(flux: number): string {
  const letters = ["A", "B", "C", "M", "X"];
  const k = Math.max(0, Math.min(4, Math.floor(Math.log10(flux)) + 8));
  return `${letters[k]}${(flux / 10 ** (k - 8)).toFixed(1)}`;
}

/** The headline of a NOAA alert (its ALERT, WARNING, WATCH or SUMMARY line), or null. */
export function alertHeadline(message: string): string | null {
  const line = message
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => /^(ALERT|WARNING|EXTENDED WARNING|WATCH|SUMMARY):/.test(l));
  return line ?? null;
}

/** The newest alerts from the last `days`, one of each headline, newest first. */
export function latestAlerts(rows: readonly AlertRow[], now: number, days = 3, max = 5) {
  const seen = new Set<string>(),
    out: { t: number; text: string }[] = [];
  const sorted = rows
    .map((r) => ({ t: Date.parse(`${r.issue_datetime.replace(" ", "T")}Z`), msg: r.message }))
    .filter((r) => now - r.t < days * 864e5)
    .sort((a, b) => b.t - a.t);
  for (const r of sorted) {
    const text = alertHeadline(r.msg);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push({ t: r.t, text });
    if (out.length >= max) break;
  }
  return out;
}

const get = <T>(p: string) =>
  fetch(`${SWPC}/${p}`).then((r) =>
    r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(`SWPC ${r.status}`)),
  );
const month = (t: string) =>
  new Date(`${t}-15T00:00:00Z`).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
const day = (t: number) =>
  new Date(t).toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export class SunNow {
  cycle: { t: string; ssn: number; smooth: number }[] = [];
  forecast: { t: string; ssn: number }[] = [];
  flares: { t: number; flux: number }[] = [];
  alerts: { t: number; text: string }[] = [];
  /** Which picture: the sunspots (visible light) or the corona. */
  picture: "spots" | "corona" = "spots";
  when = 0;
  error = false;
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (this.when && Date.now() - this.when < REFRESH_MS) return Promise.resolve();
    this.loading ??= (async () => {
      const [cycle, forecast, flares, alerts] = await Promise.allSettled([
        get<CycleRow[]>("json/solar-cycle/observed-solar-cycle-indices.json"),
        get<ForecastRow[]>("json/solar-cycle/predicted-solar-cycle.json"),
        get<FlareRow[]>("json/goes/primary/xray-flares-7-day.json"),
        get<AlertRow[]>("products/alerts.json"),
      ]);
      if (cycle.status === "fulfilled")
        this.cycle = cycle.value
          .filter((r) => Number(r["time-tag"].slice(0, 4)) >= CYCLE_FROM && r.ssn >= 0)
          .map((r) => ({ t: r["time-tag"], ssn: r.ssn, smooth: r.smoothed_ssn }));
      if (forecast.status === "fulfilled")
        this.forecast = forecast.value.map((r) => ({ t: r["time-tag"], ssn: r.predicted_ssn }));
      if (flares.status === "fulfilled")
        this.flares = flares.value
          .filter((r) => r.max_xrlong != null && r.max_xrlong > 0)
          .map((r) => ({ t: Date.parse(r.max_time), flux: r.max_xrlong ?? 0 }));
      if (alerts.status === "fulfilled") this.alerts = latestAlerts(alerts.value, Date.now());
      this.error = [cycle, flares].every((p) => p.status === "rejected");
      this.when = Date.now();
    })().finally(() => (this.loading = null));
    return this.loading;
  }

  /** The section's HTML. */
  section(): string {
    const head = `<div class="kicker" style="margin-top:16px">${tr("Sola nå", "The Sun now")}</div>`;
    const img = `${SDO}${this.picture === "spots" ? "HMIIC" : "0193"}.jpg`;
    const pictureBtn = (k: "spots" | "corona", no: string, en: string) =>
      `<button type="button" class="btn small radio" data-sunimg="${k}" aria-pressed="${this.picture === k}">${tr(no, en)}</button>`;
    const picture = `<div class="sun-now"><a href="${img.replace("_512_", "_2048_")}" target="_blank" rel="noopener"><img src="${img}" alt="${tr("Sola fra SDO", "The Sun from SDO")}" loading="lazy"></a>
      <div class="row">${pictureBtn("spots", "Flekkene", "The spots")}${pictureBtn("corona", "Koronaen", "The corona")}<small class="muted">${tr("Trykk på bildet for å se det stort.", "Tap the picture to see it large.")}</small></div></div>`;
    if (!this.when)
      return `${head}${picture}<p class="muted">${tr("Henter fra NOAA …", "Fetching from NOAA …")}</p>`;
    const last = this.cycle[this.cycle.length - 1];
    const peak = this.cycle
      .filter((r) => r.t >= "2019-12" && r.smooth > 0)
      .reduce<(typeof this.cycle)[number] | null>(
        (b, r) => (!b || r.smooth > b.smooth ? r : b),
        null,
      );
    const big = this.flares.reduce<(typeof this.flares)[number] | null>(
      (b, f) => (!b || f.flux > b.flux ? f : b),
      null,
    );
    const strong = this.flares.filter((f) => f.flux >= 1e-5).length;
    // The sunspot number since 1950 and NOAA's forecast, as a small chart.
    const series = [...this.cycle.map((r) => r.ssn), ...this.forecast.map((r) => r.ssn)];
    const W = 300,
      H = 60,
      top = Math.max(1, ...series);
    const x = (k: number) => (k / Math.max(1, series.length - 1)) * (W - 4) + 2,
      y = (v: number) => H - 3 - (v / top) * (H - 8);
    const line = (from: number, to: number) =>
      series
        .slice(from, to)
        .map((v, k) => `${x(from + k).toFixed(1)},${y(v).toFixed(1)}`)
        .join(" ");
    const n = this.cycle.length;
    const chart = n
      ? `<svg class="clim-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line(0, n)}" fill="none" stroke="#fbbf24" stroke-width="1.2"/><polyline points="${line(n - 1, series.length)}" fill="none" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/></svg>`
      : "";
    return `${head}${picture}
      <div class="live"><div><span>${tr("Solflekktall", "Sunspot number")}</span><b>${last ? nf.format(Math.round(last.ssn)) : "–"}</b></div>
        <div><span>${tr("Største utbrudd, 7 døgn", "Largest flare, 7 days")}</span><b>${big ? flareClass(big.flux) : "–"}</b></div>
        <div><span>${tr("M- og X-utbrudd", "M and X flares")}</span><b>${nf.format(strong)}</b></div></div>
      ${chart}
      <p class="muted small">${tr(
        `Solflekktallet hver måned siden ${CYCLE_FROM}${last ? `, sist ${esc(month(last.t))}` : ""}, og NOAAs varsel (stiplet). Hver topp er en solsyklus på rundt elleve år${peak ? `; denne, syklus 25, toppet seg rundt ${esc(month(peak.t))}` : ""}.`,
        `The sunspot number every month since ${CYCLE_FROM}${last ? `, latest ${esc(month(last.t))}` : ""}, and NOAA's forecast (dashed). Each peak is a solar cycle of about eleven years${peak ? `; this one, cycle 25, peaked around ${esc(month(peak.t))}` : ""}.`,
      )}</p>
      ${
        this.alerts.length
          ? `<div class="kicker" style="margin-top:10px">${tr("NOAAs siste varsler", "NOAA's latest notices")}</div>
      <ul class="sun-alerts">${this.alerts.map((a) => `<li><small>${esc(day(a.t))}</small> ${esc(a.text)}</li>`).join("")}</ul>`
          : ""
      }
      <p class="note">${tr(
        "Solflekkene er svarte fordi de er rundt 1 500 grader kaldere enn resten av overflaten; der stenger sterke magnetfelt varmen inne. Rundt dem kan magnetfeltet smelle: et utbrudd (flare) er et lysglimt av røntgenstråling som når jorda på åtte minutter og kan forstyrre radio. Klassene A, B, C, M og X er hver ti ganger sterkere enn den før. Ofte slynger sola samtidig ut en sky av plasma (CME), som bruker ett til tre døgn hit. Treffer den jordas magnetfelt, blir det geomagnetisk storm og nordlys langt sør, slik i mai 2024. Bildene er fra NASAs Solar Dynamics Observatory, de siste minuttene.",
        "Sunspots are dark because they are some 1,500 degrees cooler than the rest of the surface; there strong magnetic fields hold the heat in. Around them the field can snap: a flare is a flash of X-rays that reaches the Earth in eight minutes and can disturb radio. The classes A, B, C, M and X are each ten times stronger than the one before. Often the Sun at the same time throws out a cloud of plasma (a CME), which takes one to three days to get here. If it hits the Earth's magnetic field, there is a geomagnetic storm and aurora far south, as in May 2024. The pictures are from NASA's Solar Dynamics Observatory, from the last few minutes.",
      )}</p>`;
  }
}

/* ORBIT, theme: the distance ladder, the exercise «The photons that come back»: where the
   photons of one laser pulse go on the way to the Moon and back, step by step, and a button that
   fires for one second and counts what comes back. */

import { EN, tr } from "../shared/language.ts";
import {
  PULSES_PER_SECOND,
  REFLECTORS,
  ROUND_TRIP_S,
  THROUGH,
  funnel,
  poisson,
  returnSpotKm,
  spotKm,
} from "./photons.ts";

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const one = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumFractionDigits: 1 });
const two = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 2 });

/** 3.1 · 10¹⁷ for big and small numbers, plain digits in between. */
function count(n: number): string {
  if (n >= 0.01 && n < 1e4) return two.format(n);
  const power = Math.floor(Math.log10(n));
  const digits = [...String(Math.abs(power))].map((d) => SUPER[Number(d)]).join("");
  return `${one.format(n / 10 ** power)} · 10${power < 0 ? "⁻" : ""}${digits}`;
}

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupPhotons(): { show: () => void; hide: () => void } {
  const seeing = element<HTMLInputElement>("#photon-seeing");
  const mirror = element<HTMLInputElement>("#photon-mirror");
  const reflector = element<HTMLSelectElement>("#photon-reflector");
  const seeingOut = element("#photon-seeing-out");
  const mirrorOut = element("#photon-mirror-out");
  const steps = element("#photon-steps");
  const fire = element<HTMLButtonElement>("#photon-fire");
  const out = element("#photon-out");
  let total = 0;
  let pulses = 0;
  let timer = 0;

  const chosen = () =>
    REFLECTORS[reflector.value as keyof typeof REFLECTORS] ?? REFLECTORS.apollo15;

  function render(): void {
    const s = Number(seeing.value);
    const d = Number(mirror.value);
    seeingOut.textContent = tr(
      `${one.format(s)}″: flekken på månen er ${one.format(spotKm(s))} km`,
      `${one.format(s)}″: the spot on the Moon is ${one.format(spotKm(s))} km`,
    );
    mirrorOut.textContent = `${one.format(d)} m`;
    const n = funnel(s, chosen().cubes, d);
    const labels = [
      tr("Sendt i én puls, 115 mJ grønt lys", "Sent in one pulse, 115 mJ of green light"),
      tr(
        `Treffer reflektoren i en flekk ${one.format(spotKm(s))} km bred`,
        `Hit the reflector in a spot ${one.format(spotKm(s))} km wide`,
      ),
      tr(
        `Treffer teleskopet: ekkoet er ${Math.round(returnSpotKm())} km bredt hjemme`,
        `Hit the telescope: the echo is ${Math.round(returnSpotKm())} km wide back home`,
      ),
      tr(
        `Kommer gjennom luft, speil og detektor (1 av ${Math.round(1 / THROUGH)})`,
        `Get through air, mirrors and detector (1 in ${Math.round(1 / THROUGH)})`,
      ),
    ];
    steps.innerHTML = n
      .map((v, k) => {
        const width = Math.max(1, Math.min(100, ((Math.log10(v) + 2) / 20) * 100));
        return `<li><span>${labels[k]}</span><div class="photon-track" aria-hidden="true"><i style="width:${width}%"></i></div><em class="mono">${count(v)}</em></li>`;
      })
      .join("");
    out.textContent = tr(
      `Omtrent 1 av ${count(n[0] / n[3])} fotoner kommer tilbake og blir talt.`,
      `About 1 in ${count(n[0] / n[3])} photons comes back and is counted.`,
    );
  }

  fire.addEventListener("click", () => {
    const mean = funnel(Number(seeing.value), chosen().cubes, Number(mirror.value))[3];
    const got = poisson(mean * PULSES_PER_SECOND);
    fire.disabled = true;
    out.textContent = tr(
      `${PULSES_PER_SECOND} pulser er på vei. Ekkoet kommer om ${one.format(ROUND_TRIP_S)} sekunder …`,
      `${PULSES_PER_SECOND} pulses are on their way. The echo comes in ${one.format(ROUND_TRIP_S)} seconds …`,
    );
    timer = window.setTimeout(() => {
      total += got;
      pulses += PULSES_PER_SECOND;
      fire.disabled = false;
      out.textContent = tr(
        `${got} fotoner kom tilbake fra ${PULSES_PER_SECOND} pulser. Til sammen ${total} fra ${pulses} pulser. Hvert foton gir avstanden på noen centimeter, og mange sammen gir millimeteren.`,
        `${got} photons came back from ${PULSES_PER_SECOND} pulses. In all ${total} from ${pulses} pulses. Each photon gives the distance to a few centimetres, and many together give the millimetre.`,
      );
    }, ROUND_TRIP_S * 1000);
  });
  for (const input of [seeing, mirror, reflector]) input.addEventListener("input", render);
  render();
  return {
    show() {},
    hide() {
      window.clearTimeout(timer);
      fire.disabled = false;
    },
  };
}

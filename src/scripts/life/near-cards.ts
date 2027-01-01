/* ORBIT, theme: life in space, the tab «In the solar system»: how hot, cold and sour life on
   Earth can have it, set against the places in the solar system where we look, and the missions
   on their way there. */

import { type Card, pressOne, setOutput } from "../shared/card-page.ts";
import { tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";

interface Place {
  key: string;
  name: string;
  colour: string;
  /** Temperature, °C, lowest and highest (where the water or the air is). */
  celsius: readonly [number, number];
  /** pH, lowest and highest; null where nobody knows. */
  ph: readonly [number, number] | null;
  verdict: string;
  story: string;
}

const PLACES: readonly Place[] = [
  {
    key: "earth",
    name: tr("Jorda, havet", "The Earth, the sea"),
    colour: "#60a5fa",
    celsius: [-2, 30],
    ph: [7.9, 8.2],
    verdict: tr("Midt i det livet tåler, selvsagt.", "Right inside what life can take, of course."),
    story: tr(
      "Liv finnes nesten overalt der det er flytende vann: i kokende kilder, i isen på Antarktis, 3 km ned i fjellet og i skyene.",
      "Life is found almost everywhere there is liquid water: in boiling springs, in the ice of Antarctica, 3 km down in the rock and in the clouds.",
    ),
  },
  {
    key: "mars",
    name: tr("Mars, overflaten", "Mars, the surface"),
    colour: "#f97316",
    celsius: [-125, 20],
    ph: [7.7, 7.7],
    verdict: tr(
      "For kaldt det meste av tiden, og uten flytende vann. Under bakken kan det være bedre.",
      "Too cold most of the time, and without liquid water. Below ground it may be better.",
    ),
    story: tr(
      "Elveleier og innsjøbunner viser at vann rant på Mars for milliarder av år siden. I 2024 fant Perseverance «leopardflekker» i steinen Cheyava Falls, som på jorda ofte lages av mikrober. I 2025 ble funnet kalt det beste mulige sporet av liv så langt, men flekkene kan også lages uten liv. Prøvene venter på å bli hentet hjem.",
      "River beds and lake floors show that water flowed on Mars billions of years ago. In 2024 Perseverance found “leopard spots” in the rock Cheyava Falls, which on Earth are often made by microbes. In 2025 the find was called the best possible sign of life so far, but the spots can also form without life. The samples are waiting to be brought home.",
    ),
  },
  {
    key: "europa",
    name: tr("Europa, havet under isen", "Europa, the sea under the ice"),
    colour: "#e0f2fe",
    celsius: [-3, 1],
    ph: null,
    verdict: tr(
      "Temperaturen er innenfor. Hvor surt havet er, vet ingen ennå.",
      "The temperature is within. How sour the sea is, nobody knows yet.",
    ),
    story: tr(
      "Under 10–30 km is ligger et hav med rundt dobbelt så mye vann som alle jordas hav til sammen. Europa Clipper ble skutt opp i oktober 2024 og kommer fram i april 2030, og ESAs JUICE kommer til Jupiter i 2031.",
      "Under 10–30 km of ice lies a sea with about twice as much water as all the Earth's seas together. Europa Clipper was launched in October 2024 and arrives in April 2030, and ESA's JUICE reaches Jupiter in 2031.",
    ),
  },
  {
    key: "enceladus",
    name: tr("Enceladus, havet", "Enceladus, the sea"),
    colour: "#f1f5f9",
    celsius: [-1, 1],
    ph: [8.5, 11],
    verdict: tr(
      "Innenfor på begge, så langt vi vet: kaldt og basisk, som noen innsjøer på jorda.",
      "Within on both, as far as we know: cold and alkaline, like some lakes on Earth.",
    ),
    story: tr(
      "Cassini fløy gjennom sprutene fra sørpolen og fant vann, salt, hydrogen, organiske molekyler og fosfat, et av de sjeldneste byggesteinene livet trenger (Postberg mfl. 2023). Hydrogenet kan være mat for mikrober. Ingen ferd dit er vedtatt ennå.",
      "Cassini flew through the plumes from the south pole and found water, salt, hydrogen, organic molecules and phosphate, one of the rarest building blocks life needs (Postberg et al. 2023). The hydrogen could be food for microbes. No mission there has been decided yet.",
    ),
  },
  {
    key: "venus",
    name: tr("Venus, skyene 50–60 km oppe", "Venus, the clouds 50–60 km up"),
    colour: "#fde68a",
    celsius: [0, 70],
    ph: [-1, 0],
    verdict: tr(
      "Temperaturen passer, men dråpene er konsentrert svovelsyre, langt surere enn noe liv vi kjenner tåler.",
      "The temperature fits, but the droplets are concentrated sulphuric acid, far more sour than any life we know can take.",
    ),
    story: tr(
      "Bakken er 465 °C, men høyt oppe er trykket og temperaturen som på jorda. I 2020 ble det meldt om gassen fosfin i skyene, som på jorda lages av liv. Senere målinger har ikke bekreftet det.",
      "The ground is 465 °C, but high up the pressure and temperature are like on Earth. In 2020 the gas phosphine was reported in the clouds, which on Earth is made by life. Later measurements have not confirmed it.",
    ),
  },
  {
    key: "titan",
    name: tr("Titan, overflaten", "Titan, the surface"),
    colour: "#fbbf24",
    celsius: [-180, -178],
    ph: null,
    verdict: tr(
      "Altfor kaldt for liv som vårt. Kanskje finnes en annen kjemi i sjøene av metan.",
      "Far too cold for life like ours. Perhaps another chemistry exists in the lakes of methane.",
    ),
    story: tr(
      "Den eneste andre verdenen med regn, elver og sjøer, men av metan ved −179 °C. Under isen er det trolig et hav av vann. Dragonfly, et helikopter på størrelse med en bil, skytes opp i 2028 og lander i 2034.",
      "The only other world with rain, rivers and lakes, but of methane at −179 °C. Under the ice there is probably a sea of water. Dragonfly, a helicopter the size of a car, launches in 2028 and lands in 2034.",
    ),
  },
];

let place = PLACES[1];

const limitsText = (): string => `<b>${place.name}</b>: ${place.verdict}`;

/** One row of the limits picture: an axis, life's range in green, and the place's range. */
function limitRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  left: number,
  right: number,
  from: number,
  to: number,
  life: readonly [number, number],
  mine: readonly [number, number] | null,
  ticks: readonly number[],
  label: string,
): void {
  const x = (v: number) => left + ((v - from) / (to - from)) * (right - left);
  ctx.fillStyle = "rgba(74,222,128,0.18)";
  ctx.fillRect(x(life[0]), y - 16, x(life[1]) - x(life[0]), 32);
  ctx.strokeStyle = "rgba(74,222,128,0.6)";
  ctx.strokeRect(x(life[0]), y - 16, x(life[1]) - x(life[0]), 32);
  ctx.strokeStyle = "rgba(148,180,220,0.4)";
  ctx.beginPath();
  ctx.moveTo(left, y + 22);
  ctx.lineTo(right, y + 22);
  ctx.stroke();
  ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
  ctx.fillStyle = "#7f93a8";
  ctx.textAlign = "center";
  for (const t of ticks) ctx.fillText(String(t).replace("-", "−"), x(t), y + 36);
  drawLabel(ctx, left, y - 24, label, "#cbd5e1");
  if (!mine) {
    drawLabel(ctx, right, y + 4, tr("ukjent", "unknown"), "#94a3b8", "right");
    return;
  }
  const a = Math.max(from, Math.min(to, mine[0]));
  const b = Math.max(from, Math.min(to, mine[1]));
  ctx.fillStyle = place.colour;
  ctx.fillRect(x(a) - 2, y - 6, Math.max(4, x(b) - x(a) + 4), 12);
  if (mine[0] < from) drawLabel(ctx, x(from) + 6, y - 9, "◀", place.colour);
}

const limitsCard: Card = {
  id: "limits",
  group: "near",
  kind: "measured",
  title: tr("Hvor mye tåler livet?", "How much can life take?"),
  status: tr(
    "Fra −20 til 122 °C, og fra surt som batterisyre til basisk som såpe",
    "From −20 to 122 °C, and from as sour as battery acid to as alkaline as soap",
  ),
  text: tr(
    "Mikrober lever der ingen trodde det gikk. Methanopyrus kandleri formerer seg ved 122 °C ved skorsteiner på havbunnen, og en bakterie fra permafrosten i Canada vokser ved −15 °C. Picrophilus trives i syre nær pH 0, og bakterien Deinococcus tåler tusen ganger den strålingen som dreper et menneske. Bjørnedyr overlevde ti dager ute i rommet i 2007. Det grønne båndet er det livet vi kjenner tåler; velg et sted og se om det passer.",
    "Microbes live where nobody thought they could. Methanopyrus kandleri multiplies at 122 °C at vents on the sea floor, and a bacterium from the permafrost in Canada grows at −15 °C. Picrophilus thrives in acid near pH 0, and the bacterium Deinococcus survives a thousand times the radiation that kills a human. Tardigrades survived ten days out in space in 2007. The green band is what life we know can take; pick a place and see whether it fits.",
  ),
  note: tr(
    "Grensene er de mest ekstreme målt i laben. Tallene for havene på Europa og Enceladus er anslag fra modeller og målinger fra romsonder.",
    "The limits are the most extreme measured in the lab. The numbers for the seas of Europa and Enceladus are estimates from models and spacecraft measurements.",
  ),
  draw(ctx, w, h) {
    const left = 24;
    const right = w - 24;
    limitRow(
      ctx,
      h * 0.38,
      left,
      right,
      -60,
      140,
      [-20, 122],
      place.celsius,
      [-50, 0, 50, 100],
      tr("Temperatur, °C", "Temperature, °C"),
    );
    limitRow(
      ctx,
      h * 0.76,
      left,
      right,
      0,
      14,
      [0, 12.5],
      place.ph,
      [0, 7, 14],
      tr("Surhet, pH", "Acidity, pH"),
    );
    drawLabel(ctx, left, 24, place.name, place.colour);
  },
  controls: () => `<div class="seg" role="group" aria-label="${tr("Sted", "Place")}">${PLACES.map(
    (p) =>
      `<button type="button" data-place="${p.key}" aria-pressed="${p === place}">${p.name}</button>`,
  ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${limitsText()}</p>`,
  act(el, article) {
    if (!el.dataset.place) return;
    place = PLACES.find((p) => p.key === el.dataset.place) ?? PLACES[1];
    pressOne(article, "data-place", place.key);
    setOutput(article, limitsText());
  },
};

// ── Where we look, and the missions ──────────────────────────────────────────────────────────

const MISSIONS: readonly (readonly [year: number, target: string, no: string, en: string])[] = [
  [2030.3, "europa", "Europa Clipper fram", "Europa Clipper arrives"],
  [2031.5, "europa", "JUICE ved Jupiter", "JUICE at Jupiter"],
  [2034, "titan", "Dragonfly lander på Titan", "Dragonfly lands on Titan"],
  [2028.9, "mars", "Rosalind Franklin skytes opp mot Mars", "Rosalind Franklin launches for Mars"],
];

let target = PLACES[3];

const placesText = (): string => `<b>${target.name}</b>: ${target.story}`;

const placesCard: Card = {
  id: "places",
  group: "near",
  kind: "illustration",
  title: tr("Der vi leter i solsystemet", "Where we look in the solar system"),
  status: tr(
    "Havene under isen kan være de beste stedene, ikke planetene",
    "The seas under the ice may be the best places, not the planets",
  ),
  text: tr(
    "Lenge lette vi etter liv på planetene. Nå ser mange mot månene: Europa og Enceladus har hav av flytende vann under isen, varmet av tidevannet fra kjempeplanetene, med steinbunn der vann og stein kan lage kjemisk energi, som ved skorsteinene på jordas havbunn. Tidslinjen viser ferdene som er på vei.",
    "For a long time we looked for life on the planets. Now many look to the moons: Europa and Enceladus have seas of liquid water under the ice, warmed by the tides of the giant planets, with a rocky floor where water and rock can make chemical energy, as at the vents on the Earth's sea floor. The timeline shows the missions on their way.",
  ),
  note: tr(
    "Klodene er tegnet, ikke fotografert, og ikke i riktig størrelse. Årstallene for ferdene er planene i dag.",
    "The worlds are drawn, not photographed, and not to scale. The years of the missions are today's plans.",
  ),
  draw(ctx, w, h, t) {
    const worlds = PLACES.filter((p) => p.key !== "earth");
    const y = h * 0.36;
    worlds.forEach((p, k) => {
      const x = ((k + 0.5) / worlds.length) * w;
      const r = p === target ? 24 : 16;
      const grad = ctx.createRadialGradient(x - r / 3, y - r / 3, 2, x, y, r);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, p.colour);
      grad.addColorStop(1, "rgba(15,23,42,1)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (p === target) {
        ctx.strokeStyle = `rgba(253,230,138,${0.5 + 0.3 * Math.sin(t * 3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = "11px Inter, system-ui, sans-serif";
      ctx.fillStyle = p === target ? "#fde68a" : "#94a3b8";
      ctx.textAlign = "center";
      ctx.fillText(p.name.split(",")[0], x, y + 42);
    });
    // The timeline of missions.
    const left = 30;
    const right = w - 30;
    const ty = h * 0.8;
    const x = (year: number) => left + ((year - 2025) / 11) * (right - left);
    ctx.strokeStyle = "rgba(148,180,220,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, ty);
    ctx.lineTo(right, ty);
    ctx.stroke();
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    for (let year = 2026; year <= 2036; year += 2) ctx.fillText(String(year), x(year), ty + 16);
    MISSIONS.forEach(([year, key, no, en], k) => {
      const on = key === target.key;
      ctx.fillStyle = on ? "#fde68a" : "#7dd3fc";
      ctx.beginPath();
      ctx.arc(x(year), ty, on ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "11px Inter, system-ui, sans-serif";
      ctx.fillStyle = on ? "#fde68a" : "#94a3b8";
      ctx.textAlign = year > 2033 ? "right" : "left";
      const ly = ty - 14 - k * 15;
      ctx.fillRect(x(year) - 0.5, ly + 3, 1, ty - ly - 6);
      ctx.fillText(tr(no, en), x(year) + (year > 2033 ? -6 : 6), ly);
    });
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Sted", "Place")}">${PLACES.filter(
      (p) => p.key !== "earth",
    )
      .map(
        (p) =>
          `<button type="button" data-target="${p.key}" aria-pressed="${p === target}">${p.name.split(",")[0]}</button>`,
      )
      .join("")}</div>
    <p class="note" aria-live="polite" data-out>${placesText()}</p>`,
  act(el, article) {
    if (!el.dataset.target) return;
    target = PLACES.find((p) => p.key === el.dataset.target) ?? PLACES[3];
    pressOne(article, "data-target", target.key);
    setOutput(article, placesText());
  },
};

export const NEAR_CARDS: readonly Card[] = [limitsCard, placesCard];

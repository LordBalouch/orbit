/* ORBIT, level 2: the stories of the spacecraft. Each is a few chapters: the clock jumps to the
   date, the camera locks on the spacecraft where JPL's trajectory has it, and the time runs on
   so the flyby can be seen. The dates and numbers are NASA's and ESA's.

   Each chapter: [date (UTC), view distance (AU), time speed (seconds a second), Norwegian, English]. */

import { element, writeHash } from "../shared/explorer.ts";
import { EN, tr } from "../shared/language.ts";

/** Date (UTC, null for today), view distance (AU), time speed (seconds a second), the text. */
type Chapter = readonly [
  date: string | null,
  distance: number,
  warp: number,
  no: string,
  en: string,
];

export interface Story {
  id: string;
  /** The spacecraft's Horizons id. */
  craft: number;
  no: string;
  en: string;
  chapters: readonly Chapter[];
}

/** What the page does for the stories. */
export interface StoryPage {
  show(craft: number, ms: number | null, distance: number, warp: number): void;
  stop(): void;
}

const DAY = 86400;
export const STORIES: readonly Story[] = [
  {
    id: "voyager1",
    craft: -31,
    no: "Voyager 1",
    en: "Voyager 1",
    chapters: [
      [
        "1977-09-05T12:56Z",
        0.2,
        DAY,
        "Voyager 1 skytes opp fra Cape Canaveral 5. september 1977, to uker etter tvillingen Voyager 2, men på en raskere bane. Planetene står slik bare hvert 175. år: én sonde kan nå flere av dem.",
        "Voyager 1 launches from Cape Canaveral on 5 September 1977, two weeks after its twin Voyager 2, but on a faster path. The planets line up like this only every 175 years: one spacecraft can reach several of them.",
      ],
      [
        "1979-03-03T00:00Z",
        0.06,
        3 * 3600,
        "5. mars 1979 går den forbi Jupiter, rundt 350 000 km fra sentrum. Den finner aktive vulkaner på månen Io, de første utenfor jorda, og en tynn ring rundt Jupiter. Tyngdekraften kaster den videre mot Saturn.",
        "On 5 March 1979 it passes Jupiter, some 350,000 km from the centre. It finds active volcanoes on the moon Io, the first beyond the Earth, and a faint ring round Jupiter. Gravity throws it on towards Saturn.",
      ],
      [
        "1980-11-10T00:00Z",
        0.05,
        3 * 3600,
        "12. november 1980 går den tett forbi Titan for å se den tykke lufta, og så Saturn. Titan bøyer banen ut av planetenes plan. Voyager 1 kommer aldri til flere planeter.",
        "On 12 November 1980 it flies close by Titan to see its thick air, then Saturn. Titan bends the path out of the plane of the planets. Voyager 1 will never reach another planet.",
      ],
      [
        "1990-02-14T00:00Z",
        12,
        20 * DAY,
        "14. februar 1990, 40 AU unna, snur den kameraet og tar familieportrettet av solsystemet. Jorda er en blekblå prikk, mindre enn en piksel. Så slås kameraene av for godt.",
        "On 14 February 1990, 40 AU out, it turns its camera round and takes the family portrait of the Solar System. The Earth is a pale blue dot, smaller than a pixel. Then the cameras are switched off for good.",
      ],
      [
        "1998-02-17T00:00Z",
        20,
        60 * DAY,
        "17. februar 1998 går den forbi Pioneer 10 og blir det fjerneste mennesker har laget.",
        "On 17 February 1998 it overtakes Pioneer 10 and becomes the most distant thing people have made.",
      ],
      [
        "2012-08-25T00:00Z",
        45,
        60 * DAY,
        "25. august 2012, 121 AU unna, faller partiklene fra sola brått og partiklene fra galaksen øker. Voyager 1 har krysset heliopausen, som det første fra jorda i rommet mellom stjernene.",
        "On 25 August 2012, 121 AU out, the particles from the Sun drop suddenly and those from the galaxy rise. Voyager 1 has crossed the heliopause, the first thing from Earth in the space between the stars.",
      ],
      [
        null,
        60,
        0,
        "I dag. Rundt slutten av 2026 er den ett lysdøgn unna: et signal bruker 24 timer hver vei. Strømmen fra plutoniumet minker, og instrumentene slås av ett for ett.",
        "Today. Around the end of 2026 it is one light day away: a signal takes 24 hours each way. The power from its plutonium is fading, and the instruments are switched off one by one.",
      ],
    ],
  },
  {
    id: "voyager2",
    craft: -32,
    no: "Voyager 2",
    en: "Voyager 2",
    chapters: [
      [
        "1977-08-20T14:29Z",
        0.2,
        DAY,
        "Voyager 2 skytes opp 20. august 1977, på en tregere bane enn Voyager 1, men en som kan nå alle de fire kjempeplanetene.",
        "Voyager 2 launches on 20 August 1977, on a slower path than Voyager 1, but one that can reach all four giant planets.",
      ],
      [
        "1979-07-07T00:00Z",
        0.07,
        3 * 3600,
        "9. juli 1979: Jupiter. Den ser at vulkanene på Io har forandret seg på fire måneder, og tar bilder av isen på Europa.",
        "9 July 1979: Jupiter. It sees that the volcanoes on Io have changed in four months, and images the ice on Europa.",
      ],
      [
        "1981-08-24T00:00Z",
        0.05,
        3 * 3600,
        "26. august 1981: Saturn. Ringene viser seg å være tusenvis av smale ringer.",
        "26 August 1981: Saturn. The rings turn out to be thousands of narrow ringlets.",
      ],
      [
        "1986-01-23T00:00Z",
        0.04,
        3 * 3600,
        "24. januar 1986: Uranus, den eneste gangen noen har vært der. Den finner ti nye måner og to nye ringer, og ser at planeten ligger på siden.",
        "24 January 1986: Uranus, the only visit ever. It finds ten new moons and two new rings, and sees that the planet lies on its side.",
      ],
      [
        "1989-08-24T00:00Z",
        0.04,
        3 * 3600,
        "25. august 1989: Neptun, også det det eneste besøket. Den ser en mørk storm på størrelse med jorda og geysirer på månen Triton.",
        "25 August 1989: Neptune, also the only visit. It sees a dark storm the size of the Earth and geysers on the moon Triton.",
      ],
      [
        "2018-11-05T00:00Z",
        45,
        60 * DAY,
        "5. november 2018, 119 AU unna, krysser den heliopausen, seks år etter Voyager 1.",
        "On 5 November 2018, 119 AU out, it crosses the heliopause, six years after Voyager 1.",
      ],
    ],
  },
  {
    id: "newhorizons",
    craft: -98,
    no: "New Horizons",
    en: "New Horizons",
    chapters: [
      [
        "2006-01-19T19:00Z",
        0.2,
        DAY,
        "New Horizons skytes opp 19. januar 2006, med den høyeste farten noe har forlatt jorda med, over 16 km/s. Den passerer månens bane på ni timer.",
        "New Horizons launches on 19 January 2006, faster than anything has ever left the Earth, over 16 km/s. It passes the Moon's orbit in nine hours.",
      ],
      [
        "2007-02-26T00:00Z",
        0.06,
        3 * 3600,
        "28. februar 2007 får den et dytt av Jupiter som kutter tre år av reisen.",
        "On 28 February 2007 Jupiter gives it a push that cuts three years off the journey.",
      ],
      [
        "2015-07-13T00:00Z",
        0.01,
        3600,
        "14. juli 2015 suser den forbi Pluto, 12 500 km over bakken, uten å kunne stoppe. Bildene viser fjell av is og en stor, lys slette formet som et hjerte.",
        "On 14 July 2015 it rushes past Pluto, 12,500 km above the ground, unable to stop. The pictures show mountains of ice and a large, bright plain shaped like a heart.",
      ],
      [
        "2019-01-01T00:00Z",
        2,
        5 * DAY,
        "1. januar 2019 går den forbi Arrokoth, to klumper som har smeltet sammen, 44 AU fra sola. Det fjerneste noen sonde har besøkt.",
        "On 1 January 2019 it passes Arrokoth, two lumps stuck together, 44 AU from the Sun. The most distant thing any spacecraft has visited.",
      ],
    ],
  },
  {
    id: "cassini",
    craft: -82,
    no: "Cassini",
    en: "Cassini",
    chapters: [
      [
        "1997-10-15T08:43Z",
        0.3,
        DAY,
        "Cassini, med landeren Huygens, skytes opp 15. oktober 1997. Den er for tung til å fly rett til Saturn, så den svinger forbi Venus to ganger, jorda og Jupiter.",
        "Cassini, carrying the lander Huygens, launches on 15 October 1997. It is too heavy to fly straight to Saturn, so it swings past Venus twice, the Earth and Jupiter.",
      ],
      [
        "2000-12-28T00:00Z",
        0.15,
        6 * 3600,
        "30. desember 2000 går den forbi Jupiter og tar 26 000 bilder.",
        "On 30 December 2000 it passes Jupiter and takes 26,000 pictures.",
      ],
      [
        "2004-06-30T00:00Z",
        0.03,
        3 * 3600,
        "1. juli 2004 brenner motoren i 96 minutter, og Cassini går i bane rundt Saturn.",
        "On 1 July 2004 the engine fires for 96 minutes, and Cassini goes into orbit round Saturn.",
      ],
      [
        "2005-01-14T00:00Z",
        0.03,
        6 * 3600,
        "14. januar 2005 lander Huygens på Titan: den fjerneste landingen noensinne. Den ser elver og innsjøer av metan.",
        "On 14 January 2005 Huygens lands on Titan: the most distant landing ever. It sees rivers and lakes of methane.",
      ],
      [
        "2017-09-14T00:00Z",
        0.03,
        3600,
        "15. september 2017, nesten tom for drivstoff, styres Cassini inn i Saturn og brenner opp. Slik kan den aldri treffe og forurense Enceladus eller Titan, der det kan finnes liv.",
        "On 15 September 2017, nearly out of fuel, Cassini is steered into Saturn and burns up. That way it can never hit and contaminate Enceladus or Titan, where there might be life.",
      ],
    ],
  },
  {
    id: "rosetta",
    craft: -226,
    no: "Rosetta",
    en: "Rosetta",
    chapters: [
      [
        "2004-03-02T07:17Z",
        0.2,
        DAY,
        "ESAs Rosetta skytes opp 2. mars 2004 for å følge en komet. Den trenger ti år og fire sving forbi jorda og Mars for å få samme fart som kometen.",
        "ESA's Rosetta launches on 2 March 2004 to follow a comet. It needs ten years and four swings past the Earth and Mars to match the comet's speed.",
      ],
      [
        "2014-08-06T00:00Z",
        0.05,
        2 * DAY,
        "6. august 2014 er den framme ved komet 67P/Tsjurjumov–Gerasimenko, 4 km bred, og går i bane rundt den.",
        "On 6 August 2014 it arrives at comet 67P/Churyumov–Gerasimenko, 4 km wide, and goes into orbit round it.",
      ],
      [
        "2014-11-12T00:00Z",
        0.05,
        DAY,
        "12. november 2014 lander Philae på kometen, den første landingen på en komet. Harpunene virker ikke, og den spretter inn i en skygge.",
        "On 12 November 2014 Philae lands on the comet, the first landing on a comet. The harpoons fail, and it bounces into a shadow.",
      ],
      [
        "2016-09-29T00:00Z",
        0.05,
        DAY,
        "30. september 2016 lander Rosetta selv sakte på kometen og slås av.",
        "On 30 September 2016 Rosetta itself lands slowly on the comet and is switched off.",
      ],
    ],
  },
  {
    id: "parker",
    craft: -96,
    no: "Parker Solar Probe",
    en: "Parker Solar Probe",
    chapters: [
      [
        "2018-08-12T07:31Z",
        0.3,
        DAY,
        "Parker Solar Probe skytes opp 12. august 2018 for å fly inn i solas ytre atmosfære. Å nå sola er vanskeligere enn å forlate solsystemet: farten jorda gir, må bremses.",
        "Parker Solar Probe launches on 12 August 2018 to fly into the Sun's outer atmosphere. Reaching the Sun is harder than leaving the Solar System: the speed the Earth gives must be shed.",
      ],
      [
        "2024-12-22T00:00Z",
        0.08,
        3 * 3600,
        "24. desember 2024 er den 6,1 millioner km fra solas overflate, med 192 km/s: det raskeste mennesker har laget. Varmeskjoldet tåler rundt 1 400 °C.",
        "On 24 December 2024 it is 6.1 million km from the Sun's surface, at 192 km/s: the fastest thing people have made. The heat shield withstands about 1,400 °C.",
      ],
    ],
  },
];

const name = (s: Story) => (EN ? s.en : s.no);

let card: HTMLElement | null = null;
let current: { story: Story; k: number } | null = null;
let page: StoryPage | null = null;

export function setupStories(pageApi: StoryPage): void {
  page = pageApi;
  addEventListener("keydown", (e) => {
    if (!current || (e.target as Element).closest?.("input, textarea")) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Escape") stop();
  });
}

function ui(): HTMLElement {
  if (card) return card;
  card = document.createElement("div");
  card.className = "tour story";
  card.innerHTML = `<div class="kicker"><span class="s-n"></span><time></time></div><p></p><i class="t-bar"><s></s></i>
    <div class="row"><button type="button" class="btn" data-s="prev">‹ ${tr("Forrige", "Previous")}</button><button type="button" class="btn primary" data-s="next"></button><button type="button" class="btn ghost" data-s="stop">${tr("Avslutt", "Close")} <kbd>Esc</kbd></button></div>`;
  document.body.appendChild(card);
  card.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-s]");
    if (!b) return;
    if (b.dataset.s === "stop") stop();
    else step(b.dataset.s === "next" ? 1 : -1);
  });
  return card;
}

export function startStory(id: string, k = 0): void {
  const story = STORIES.find((x) => x.id === id);
  if (!story) return;
  current = { story, k };
  show();
}

function step(d: number) {
  if (!current) return;
  const k = current.k + d;
  if (k < 0) return;
  if (k >= current.story.chapters.length) {
    stop();
    return;
  }
  current.k = k;
  show();
}

function show() {
  if (!current) return;
  const { story, k } = current;
  const [date, distance, warp, no, en] = story.chapters[k];
  const c = ui();
  const ms = date ? Date.parse(date) : null;
  const last = k === story.chapters.length - 1;
  element(".s-n", c).textContent =
    `${name(story)} · ${k + 1} ${tr("av", "of")} ${story.chapters.length}`;
  element("time", c).textContent = ms
    ? ` · ${new Date(ms).getUTCFullYear()}`
    : ` · ${tr("i dag", "today")}`;
  element("p", c).textContent = EN ? en : no;
  element<HTMLButtonElement>("[data-s=prev]", c).disabled = k === 0;
  element("[data-s=next]", c).textContent = last
    ? tr("Ferdig", "Done")
    : `${tr("Neste", "Next")} ›`;
  element(".t-bar s", c).style.width = `${((k + 1) / story.chapters.length) * 100}%`;
  c.classList.add("on");
  page?.show(story.craft, ms, distance, warp);
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.set("story", story.id);
  if (k) hash.set("chapter", String(k + 1));
  else hash.delete("chapter");
  writeHash(hash);
}

function stop() {
  if (!current) return;
  current = null;
  card?.classList.remove("on");
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.delete("story");
  hash.delete("chapter");
  writeHash(hash);
  page?.stop();
}

const yearOf = (chapter: Chapter) => chapter[0]?.slice(0, 4) ?? tr("i dag", "today");

/** The list for the spacecraft panel. */
export const storyList = (): string => {
  const rows = STORIES.map(
    (s) =>
      `<li><button type="button" data-story="${s.id}"><span>${name(s)}</span><small>${s.chapters.length} ${tr("kapitler", "chapters")} · ${yearOf(s.chapters[0])}–${yearOf(s.chapters[s.chapters.length - 1])}</small></button></li>`,
  );
  return `<div class="kicker" style="margin-top:16px">${tr("Historiene", "The stories")}</div>
  <p class="muted">${tr("Følg en sonde gjennom de store øyeblikkene, langs den ekte banen. Piltastene blar.", "Follow a spacecraft through its great moments, along its real path. The arrow keys turn the pages.")}</p>
  <ul class="list">${rows.join("")}</ul>`;
};

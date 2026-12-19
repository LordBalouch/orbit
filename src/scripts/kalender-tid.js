/* ORBIT, theme: the cosmic calendar. The whole history of the universe squeezed into one year
   (Carl Sagan's idea, in The Dragons of Eden, 1977): the Big Bang at midnight on 1 January, today
   at midnight at the end of 31 December. One day is 37.8 million years, one second 437 years.

   The events and their ages (years before now). The ages are the usual ones from the literature;
   the sources are in the README. Historical events are given by their year, so their age follows
   the clock. */

export const AGE = 13.787e9; // the age of the universe, Planck 2018
export const YEAR_S = 365 * 86400; // a calendar year in seconds (not a leap year)
export const PER_SECOND = AGE / YEAR_S; // years per calendar second, about 437

// key, kind, age (years ago, or { year } for a calendar year), Norwegian, English, text NO, text EN
const LIST = [
  ["bigbang", "cosmos", AGE, "Big Bang", "The Big Bang",
    "Universet begynner, varmt og tett. Alderen, 13,8 milliarder år, er målt fra bakgrunnsstrålingen.",
    "The universe begins, hot and dense. Its age, 13.8 billion years, is measured from the background radiation."],
  ["bakgrunn", "cosmos", AGE - 380e3, "Universet blir gjennomsiktig", "The universe turns transparent",
    "380 000 år etter Big Bang kan lyset slippe fri. Det ser vi fortsatt, som mikrobølger fra hele himmelen.",
    "380,000 years after the Big Bang, light breaks free. We still see it, as microwaves from the whole sky."],
  ["stjerner", "cosmos", AGE - 200e6, "De første stjernene", "The first stars",
    "Et par hundre millioner år etter Big Bang tenner de første stjernene. Ingen av dem er sett ennå.",
    "A couple of hundred million years after the Big Bang the first stars light up. None of them has been seen yet."],
  ["jades", "cosmos", AGE - 290e6, "En av de eldste galaksene vi har sett", "One of the oldest galaxies we have seen",
    "JADES-GS-z14-0, funnet med James Webb-teleskopet i 2024. Vi ser den slik den var 290 millioner år etter Big Bang.",
    "JADES-GS-z14-0, found with the James Webb Space Telescope in 2024. We see it as it was 290 million years after the Big Bang."],
  ["middag", "cosmos", 10.3e9, "Flest nye stjerner", "The most new stars",
    "Rundt 3,5 milliarder år etter Big Bang ble det født flest stjerner. Siden har det gått nedover.",
    "About 3.5 billion years after the Big Bang, the most stars were being born. It has gone downhill since."],
  ["sola", "earth", 4.567e9, "Sola og planetene", "The Sun and the planets",
    "Solsystemet blir til av en sky av gass og støv. Alderen er fra de eldste kornene i meteoritter.",
    "The Solar System forms from a cloud of gas and dust. The age is from the oldest grains in meteorites."],
  ["maanen", "earth", 4.5e9, "Månen", "The Moon",
    "En planet på størrelse med Mars treffer den unge jorda, og restene samler seg til Månen.",
    "A planet the size of Mars hits the young Earth, and the debris gathers into the Moon."],
  ["zirkon", "earth", 4.4e9, "Det eldste vi har fra jorda", "The oldest thing we have from the Earth",
    "Små zirkonkrystaller fra Jack Hills i Australia. De tyder på at det alt fantes vann.",
    "Tiny zircon crystals from Jack Hills in Australia. They suggest there was already water."],
  ["liv", "life", 3.48e9, "De eldste sikre sporene av liv", "The oldest sure traces of life",
    "Lagdelte matter av mikrober, stromatolitter, i Australia. Livet kan være enda eldre.",
    "Layered mats of microbes, stromatolites, in Australia. Life may be older still."],
  ["oksygen", "life", 2.4e9, "Oksygen i lufta", "Oxygen in the air",
    "Blågrønnbakterier har laget oksygen lenge nok til at det hoper seg opp i lufta.",
    "Cyanobacteria have made oxygen long enough for it to build up in the air."],
  ["kjerne", "life", 1.8e9, "Celler med kjerne", "Cells with a nucleus",
    "De første eukaryote cellene, forfedrene til alle planter, sopper og dyr. Tidspunktet er usikkert.",
    "The first eukaryotic cells, ancestors of all plants, fungi and animals. The date is uncertain."],
  ["kambrium", "life", 539e6, "Den kambriske eksplosjonen", "The Cambrian explosion",
    "Dyr med skall og skjelett dukker opp, og nesten alle dyregruppene vi kjenner i dag.",
    "Animals with shells and skeletons appear, and almost all the animal groups we know today."],
  ["planter", "life", 470e6, "Planter på land", "Plants on land",
    "De første plantene vokser på land.", "The first plants grow on land."],
  ["firbente", "life", 375e6, "Fisk med bein", "Fish with legs",
    "Fisker som Tiktaalik kryper opp på land. Fra dem stammer alle firbente dyr.",
    "Fish like Tiktaalik crawl onto land. All four-legged animals descend from them."],
  ["utryddelse", "life", 252e6, "Den store utryddelsen", "The Great Dying",
    "Over 80 % av artene i havet dør ut, den verste masseutryddelsen i jordas historie.",
    "Over 80 % of the species in the sea die out, the worst mass extinction in the Earth's history."],
  ["dinosaurer", "life", 233e6, "De første dinosaurene", "The first dinosaurs",
    "Dinosaurene dukker opp, og de skal styre i 165 millioner år.", "The dinosaurs appear, and they will rule for 165 million years."],
  ["blomster", "life", 130e6, "De første blomstene", "The first flowers",
    "Blomsterplantene dukker opp, og sammen med dem insektene som bestøver dem.",
    "Flowering plants appear, and with them the insects that pollinate them."],
  ["asteroiden", "earth", 66e6, "Asteroiden", "The asteroid",
    "En asteroide treffer Mexico. Dinosaurene dør ut, unntatt fuglene, og pattedyrene tar over.",
    "An asteroid hits Mexico. The dinosaurs die out, except the birds, and the mammals take over."],
  ["homo", "human", 2.8e6, "Slekten Homo", "The genus Homo",
    "Den eldste kjente kjeven av slekten vår, fra Etiopia.", "The oldest known jaw of our genus, from Ethiopia."],
  ["sapiens", "human", 300e3, "Homo sapiens", "Homo sapiens",
    "De eldste kjente fossilene av vår art, fra Jebel Irhoud i Marokko.", "The oldest known fossils of our species, from Jebel Irhoud in Morocco."],
  ["kunst", "human", 51.2e3, "Den eldste kjente kunsten", "The oldest known art",
    "Et hulemaleri av mennesker og en gris på Sulawesi i Indonesia.", "A cave painting of people and a pig on Sulawesi in Indonesia."],
  ["jordbruk", "human", 11.5e3, "Jordbruket", "Farming",
    "I Midtøsten begynner folk å dyrke korn og temme dyr.", "In the Middle East people begin to grow grain and tame animals."],
  ["skrift", "human", { year: -3200 }, "Skriften", "Writing",
    "Kileskrift i Mesopotamia. Herfra begynner historien.", "Cuneiform in Mesopotamia. History begins here."],
  ["pyramiden", "human", { year: -2560 }, "Den store pyramiden", "The Great Pyramid",
    "Bygd for farao Khufu i Giza.", "Built for the pharaoh Khufu at Giza."],
  ["tidsregning", "human", { year: 1 }, "Vår tidsregning", "The Common Era",
    "År 1 i kalenderen vår.", "Year 1 in our calendar."],
  ["vikinger", "human", { year: 793 }, "Vikingtiden", "The Viking Age",
    "Angrepet på Lindisfarne i 793 regnes som starten på vikingtiden.", "The raid on Lindisfarne in 793 is counted as the start of the Viking Age."],
  ["kopernikus", "human", { year: 1543 }, "Sola i midten", "The Sun in the middle",
    "Kopernikus flytter sola til midten av verdensbildet.", "Copernicus moves the Sun to the middle of the world."],
  ["teleskopet", "human", { year: 1610 }, "Teleskopet", "The telescope",
    "Galilei ser fire måner gå rundt Jupiter.", "Galileo sees four moons going round Jupiter."],
  ["hubble", "human", { year: 1929 }, "Universet utvider seg", "The universe is expanding",
    "Edwin Hubble viser at galaksene fjerner seg fra oss.", "Edwin Hubble shows that the galaxies are moving away from us."],
  ["maanelanding", "human", { year: 1969.55 }, "Mennesker på Månen", "People on the Moon",
    "Apollo 11 lander. Hele romfarten får plass i det siste kvarte sekundet.", "Apollo 11 lands. All of spaceflight fits into the last quarter of a second."],
];

// The current year as a decimal, so recent events keep their age as the years go by.
export const nowYear = (d = new Date()) => d.getUTCFullYear() + (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / (365.25 * 864e5);

export function events(en = false, now = nowYear()) {
  return LIST.map(([key, kind, age, no, eng, tno, ten]) => ({
    key, kind, age: typeof age === "number" ? age : now - age.year, name: en ? eng : no, text: en ? ten : tno,
  })).sort((a, b) => b.age - a.age);
}

// Calendar seconds before midnight on 31 December, for an age in years.
export const beforeMidnight = (age) => age / PER_SECOND;

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/* Where an age falls in the calendar: month (0 to 11), day (1 to 31), and the time of day in
   seconds. */
export function calendar(age) {
  const s = Math.max(0, Math.min(YEAR_S, YEAR_S - beforeMidnight(age)));
  let day = Math.min(364, Math.floor(s / 86400)), month = 0;
  const time = s - day * 86400;
  while (day >= DAYS[month]) day -= DAYS[month++];
  return { month, day: day + 1, time };
}
export { DAYS };

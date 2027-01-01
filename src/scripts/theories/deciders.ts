/* ORBIT, theme: theories. What could settle each idea: the measurement that would prove it
   wrong, or the one under way that might. An idea no test can touch says so. */

import { tr } from "../shared/language.ts";

export const DECIDERS: Readonly<Record<string, string>> = {
  fate: tr(
    "Om mørk energi endrer seg over tid. DESI og Euclid måler utvidelsen gjennom de siste ti milliarder årene. Ser de den endre seg tydelig, med mer enn 5 σ, må skjebnen regnes ut på nytt.",
    "Whether dark energy changes over time. DESI and Euclid measure the expansion over the last ten billion years. If they see it change clearly, at more than 5 σ, the fate has to be worked out again.",
  ),
  hubble: tr(
    "Nye veier til H0 som ikke bruker stigen: tyngdebølger fra nøytronstjerner som smelter sammen, og tiden lyset bruker på ulike veier rundt en gravitasjonslinse. Lander de på 73, mangler noe i modellen. Lander de på 67, er feilen i stigen.",
    "New routes to H0 that do not use the ladder: gravitational waves from merging neutron stars, and the time light takes on different paths round a gravitational lens. If they land on 73, something is missing from the model. If they land on 67, the error is in the ladder.",
  ),
  inflation: tr(
    "Inflasjonen skulle ha laget urbølger av tyngdebølger, og de ville satt et virvelmønster (B-moder) i polariseringen av bakgrunnsstrålingen. BICEP og Keck har ikke funnet det ennå, og har presset styrken under 0,036 av ujevnhetene ellers. Simons Observatory og satellitten LiteBIRD skal lete mye dypere. Et funn ville være nesten et bevis; uten funn faller de enkleste modellene.",
    "Inflation should have made primordial gravitational waves, and they would leave a swirl pattern (B-modes) in the polarisation of the background radiation. BICEP and Keck have not found it yet, and have pushed its strength below 0.036 of the other ripples. Simons Observatory and the LiteBIRD satellite will search far deeper. A find would be close to proof; without one the simplest models fall.",
  ),
  "first-elements": tr(
    "Bedre målinger av litium i de eldste stjernene, og av hvor fort kjernene reagerer med hverandre. LUNA-forsøket dypt under Gran Sasso målte reaksjonen som brenner deuterium i 2020. Kan ikke stjernene forklare det manglende litiumet, trengs ny fysikk i de første minuttene.",
    "Better measurements of lithium in the oldest stars, and of how fast nuclei react with each other. The LUNA experiment deep under Gran Sasso measured the reaction that burns deuterium in 2020. If the stars cannot explain the missing lithium, new physics is needed in the first minutes.",
  ),
  einstein: tr(
    "Et avvik der tyngden er aller sterkest eller avstandene aller minst. Event Horizon Telescope ser skyggene av svarte hull, og LISA skal fra rundt 2035 lytte etter svarte hull som smelter sammen. Og teorien er ennå ikke forent med kvantefysikken, så et sted må den slutte å gjelde.",
    "A deviation where gravity is strongest or distances smallest. The Event Horizon Telescope sees the shadows of black holes, and LISA is to listen from around 2035 for black holes merging. And the theory is not yet united with quantum physics, so somewhere it must stop holding.",
  ),
  "dark-matter": tr(
    "Finner et forsøk partikkelen, som LZ og XENONnT dypt under bakken, er saken avgjort. Galaksehopene er vanskelige for MOND. Hvis Euclid og Rubin finner at de minste galaksene ikke passer med mørk materie, blir det vanskelig for den.",
    "If an experiment finds the particle, like LZ and XENONnT deep underground, it is settled. Galaxy clusters are hard for MOND. If Euclid and Rubin find that the smallest galaxies do not fit dark matter, that is hard for it.",
  ),
  "fine-tuning": tr(
    "Utregningen av grensen står seg; spørsmålet er hva den betyr. Måler DESI og Euclid at den mørke energien endrer seg, er den kanskje ikke en konstant som må forklares, men noe som varierer. En teori som gir selve tallet, ville avgjøre saken. Ingen har en.",
    "The calculation of the limit holds; the question is what it means. If DESI and Euclid find that dark energy changes, it may not be a constant that needs explaining, but something that varies. A theory that gives the number itself would settle it. No one has one.",
  ),
  multiverse: tr(
    "Kanskje ingenting. Noen modeller sier at et annet bobleunivers kan ha kollidert med vårt og satt et rundt merke i bakgrunnsstrålingen. Forskere har lett i dataene fra WMAP og Planck uten å finne noe. Kan ingen måling avgjøre det, er det ennå ikke vitenskap.",
    "Perhaps nothing. Some models say another bubble universe may have collided with ours and left a round mark in the background radiation. Researchers have searched the WMAP and Planck data without finding one. If no measurement can settle it, it is not yet science.",
  ),
  "double-slit": tr(
    "Selve forsøket er avgjort; det er tolkningen som ikke er det. Forsøk med stadig større ting i to tilstander samtidig, fra store molekyler til små krystaller som vibrerer, tester om det finnes en grense der kvanteverdenen slutter. Finnes en slik grense, faller mange verdener.",
    "The experiment itself is settled; it is the interpretation that is not. Experiments with ever larger things in two states at once, from big molecules to small vibrating crystals, test whether there is a limit where the quantum world ends. If there is such a limit, many worlds falls.",
  ),
  "many-worlds": tr(
    "Ingen kjente forsøk skiller tolkningene, for de gir de samme målingene. Men forsøk som sender stadig større molekyler gjennom spalter, nå med rundt 2000 atomer, kan utelukke teorier der bølgen faller sammen av seg selv.",
    "No known experiment tells the interpretations apart, for they give the same measurements. But experiments sending ever larger molecules through slits, now about 2,000 atoms, can rule out theories where the wave collapses by itself.",
  ),
  fermi: tr(
    "Ett signal avgjør. SETI og Breakthrough Listen lytter etter radio, og JWST og senere Habitable Worlds Observatory leter etter gasser fra liv i luften rundt fjerne planeter. Ett funn avgjør mye; ingen funn avgjør lite.",
    "One signal settles it. SETI and Breakthrough Listen listen for radio, and JWST and later the Habitable Worlds Observatory look for gases from life in the air of distant planets. One find settles a lot; no find settles little.",
  ),
  hawking: tr(
    "Strålingen fra ekte svarte hull er milliarder av ganger for svak til å måles. Men hvis det ble laget små svarte hull i Big Bang, skulle de med en masse som et lite fjell fordampe akkurat nå, med et glimt av gammastråler. Fermi-teleskopet har lett uten å finne noe. I laboratoriet har forskere laget «svarte hull» for lyd i kalde atomer og sett noe som ligner.",
    "The radiation from real black holes is billions of times too faint to measure. But if small black holes were made in the Big Bang, those with the mass of a small mountain should be evaporating right now, with a flash of gamma rays. The Fermi telescope has searched without finding any. In the lab, researchers have made «black holes» for sound in cold atoms and seen something similar.",
  ),
  wormholes: tr(
    "Vanskelig: det er lett å vise at noe finnes, og nesten umulig å vise at det ikke gjør det. Et ormehull ville bøye lyset på sin egen måte, og ingen har sett det. Casimir-effekten viser at negativ energi finnes, men bare i ørsmå mengder.",
    "Hard: it is easy to show that something exists, and almost impossible to show that it does not. A wormhole would bend light in its own way, and no one has seen it. The Casimir effect shows that negative energy exists, but only in tiny amounts.",
  ),
  dimensions: tr(
    "Store ekstra dimensjoner ville endre tyngdekraften på korte avstander. Den er målt ned til rundt 50 mikrometer uten avvik. LHC har ikke sett små svarte hull eller partikler som lekker ut i andre dimensjoner.",
    "Large extra dimensions would change gravity over short distances. It has been measured down to about 50 micrometres with no change. The LHC has not seen small black holes or particles leaking into other dimensions.",
  ),
};

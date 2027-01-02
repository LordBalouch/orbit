# ORBIT

**[🚀 Åpne ORBIT: lordbalouch.github.io/orbit](https://lordbalouch.github.io/orbit/)**

Rommet, i nettleseren, i seks nivåer fra jorda og ut til kanten av det observerbare universet:

- **Nivå 1, Jorda:** alt som går i bane rundt jorda, i sanntid, rundt jorda slik satellittene
  så den i går. 15 767 aktive satellitter og 2 697 ruskbiter fra tre kjente hendelser. Klikk et
  punkt for å se hva det er, hvem som eier det, hvor det er nå og når det passerer over deg.
  Tidsmaskinen viser alt som har vært i bane, år for år siden 1957.
- **Nivå 2, solsystemet** (`solar-system.html`): planetene og 21 måner, 39 700 asteroider, kometer og
  objekter i Kuiperbeltet, de virkelige banene til 16 romsonder fra 1957 til 2050, og NASAs
  lister over det som kommer nær jorda.
- **Nivå 3, stjernene** (`stars.html`): 262 001 stjerner innenfor 326 lysår, målt av Gaia,
  og alle 6 477 kjente eksoplaneter.
- **Nivå 4, galaksene** (`galaxies.html`): nabogalaksene og 43 507 galakser ut til rundt
  2 milliarder lysår.
- **Nivå 5, hopene** (`clusters.html`): 6 689 galaksehoper og 601 superhoper, med Laniakea, vår
  egen superhop, og Shapley-superhopen.
- **Nivå 6, universet** (`universe.html`): hele det observerbare universet, 46 milliarder
  lysår i alle retninger. 150 000 kvasarer, de fjerneste kjente galaksene og
  bakgrunnsstrålingen ytterst.
- **Svarte hull** (`black-holes.html`): det svarte hullet i sentrum av Melkeveien med de målte
  banene til 39 stjerner rundt det, lys som bøyes rundt skyggen, og 282 kollisjoner målt med
  gravitasjonsbølger, med lyden av signalet. Knappen «Svarte hull» viser dem også på nivå 3 og 4.
- **Temaene** ved siden av nivåene: Størrelser, Kalenderen, Avstandene, Teorier, **Lyset**
  (spekteret, fargen på varme og strekkodene), **Tiden** (soltid, polarstjernen, kalenderen og
  klokkene) og **Liv i rommet** (hvor livet kan finnes og hvem som kan se oss). I menyen heter det
  siste bare «Liv», så hele raden får plass ned til 1 280 px.

**Ta turen** (pillen med månen nede til venstre) flyr deg gjennom alt, fra ISS til bakgrunnsstrålingen, med en kort
tekst ved hvert stopp. Nivåene henger sammen som én zoom: rull ut forbi kanten av ett nivå, så hopper du til det neste
(og inn igjen mot sola eller jorda). Menyen hopper på samme måte.

Øverst på hvert nivå står nivåene som store faner og temaene mindre ved siden av. Rett under
ligger visningene for nivået du står på. På Jorda er de delt i fire fargegrupper: satellitter
(blå), jorda nå (amber), formen (fiolett) og tid (rosa). Linja er `src/components/TopBar.astro`.
Klokka, farten og dato-glidebryteren står i en dokk nederst i midten. Verktøyene samles i
hjørnet nede til høyre: Søk, Del, Lyd, NO · EN og **?**. Spørsmålstegnet åpner en liten meny
med tastene for nivået, introduksjonen og «Slik virker ORBIT».
Øverst til høyre står filteret: hvor mye som vises og fargene du slår av og på, med Lag og
Kart på Jorda. × lukker det til én linje. Analysen under legges sammen med ▾. Begge valgene
huskes (`src/scripts/shared/panels.ts`).
Når en visning har et panel til venstre, får delene av det egne knapper på en tredje rad under
visningene. Et klikk blar panelet dit, og knappen for delen du leser lyser. «Skjul» tar bort
panelet; en del, en annen visning eller et nytt valg henter det fram igjen
(`src/scripts/shared/parts.ts`, som leser overskriftene i panelet).
De store handlingene i en visning («▶ Spill av året», «Vis dagens jord», «▶ Fra Pangea til i dag»,
«Fly inn til hullet» …) står i dokken over klokka. Panelet eier dem fortsatt: knappene er merket
`data-dock`, og dokken viser kopier som trykker på dem (`src/scripts/shared/dock-actions.ts`).

Knappene skal synes. Vanlige knapper (`.btn`), brytere (`.seg`), brikker (`.chip`) og
forklaringer man kan klikke (`.lg`) har en tydelig kant og litt fyll, og de lyser opp når musa
er over dem. Knapper som er slått på (`aria-pressed`), og hovedknappene (`.btn.primary`) er
farget. Lenkeknapper (`.link`) er understreket, og alt får en fokusring for tastaturet.
Fargene står i `--btn-bg`, `--btn-line` og `--btn-text`. Nivåene og fanene øverst har egen stil.

**Tilgjengelighet (WCAG 2.1 AA) for knappene:**

- **Kontrast:** tekst har minst 4,5:1, også over lys scene, og kanter og påslått-ring har minst
  3:1.
- **Påslått:** vises med ring og fyll, ikke bare med farge. Skjulte grupper i forklaringene er
  overstreket, men lesbare.
- **Fokus:** alt som kan få fokus, viser en ring (`:focus-visible`).
- **Dialogene** (`shared/dialogs.ts`) er modale. Fokus går inn når de åpnes, Tab holdes inne, Esc
  lukker «Om …», og fokus går tilbake til knappen som åpnet.
- **Navn:** knapper med bare symboler (▶▶, ❚❚, ‹, ×) får `title` som navn for skjermlesere
  (`shared/names.ts`), også etter bytte av språk.
- **Ikke-klikkbare forklaringer** ser ikke ut som knapper.
- **Mobil:** under 720 px samles nivåene og temaene bak en «Meny»-knapp (`aria-expanded`), som
  lukkes med Esc eller et klikk utenfor.

Sjekket med axe-core 4.14 (wcag2a/2aa/21a/21aa) på alle sider og visninger, med en egen
kontrastberegning over mørk og lys bakgrunn og en tastaturtest.

![Kloden med alle aktive satellitter, og analysepanelet til høyre](public/img/screens/active.jpg)

Alt regnes ut på din maskin, også posisjonene til alle objektene mange ganger i sekundet.
Grafikken går på skjermkortet ditt (WebGL). Siden er statiske filer og trenger ingen server.

## Nivå 1: hva du kan gjøre

- **Låse et mål.** Klikk et punkt eller søk (⌘K eller /). Du får et sikte, banen tegnet rundt
  jorda, høyde og fart akkurat nå, eier, oppskytingsdato og -sted, og de neste passeringene over
  Oslo. Historien hentes fra Wikipedia, på norsk når artikkelen finnes.
- **Spole i tid.** Sanntid, ×10, ×100 og ×1000, pause, og tilbake til nå.
- **Se rusk.** Bitene fra Kinas antisatellittest i 2007, kollisjonen mellom Iridium 33 og
  Kosmos 2251 i 2009, og Russlands test i 2021, hver i sin farge. Tallene viser hvor mange biter
  som ble sporet og hvor mange som fortsatt er i bane.
- **På himmelen i kveld.** Øverst i Norge-visningen: når det blir mørkt der du er, hvilke
  planeter og når månen er over horisonten i natt, høyest og i hvilken retning, og hvilke
  satellitter du kan se med øynene. En satellitt er synlig når den er over 10°, i sollys, og
  himmelen din er mørk. Romstasjonene, Hubble, de største satellittene og ferske Starlink-tog
  er med. Planetene regnes ut fra de samme JPL-elementene som nivå 2.
- **Norge.** De 19 aktive norskeide satellittene, og hvor mange objekter som er over horisonten
  der du er akkurat nå. Bruker du din egen posisjon, blir den i nettleseren. Togene og ferjene i
  Norge vises live fra Entur, hentet hvert 20. sekund, med linje, retning og forsinkelse når du
  holder musa over, og de mest forsinkede togene i panelet. Lenke: `#mode=norway`.
- **Filtrere med grafene.** Dra over et høydeintervall, et område i helning mot høyde eller et
  tidsrom, eller klikk en eier. Kloden og de andre grafene følger med.
- **Følge med på neste oppskyting.** Nedtellingen øverst kommer fra Launch Library 2. Klikk den
  for rakett, sted og status.
- **Dele en visning.** Lenker som `#select=25544` (ISS) eller `#mode=debris` åpner rett der.
- **Tidsmaskinen.** Alt som har vært i bane rundt jorda, år for år fra 1957: spill av, hopp til
  et år, eller sammenlign med et annet år i grått. I 1973 var det 4 674 sporede objekter i bane,
  i dag 35 403. Lenke: `#mode=history&year=1973`.
- **Jorda selv.** Dagsiden er jorda slik satellitten NOAA-20 så den i går, med gårsdagens skyer.
  Den hentes på nytt hver natt. På nattsiden lyser byene. Kystlinjer og landegrenser er
  tegnet oppå som tykke linjer (hvite grenser med mørk kant), og havet er litt blåere enn landet.
  I værvisningen og i «Kart» blir linjene kraftigere, så landene synes gjennom fargene.
- **Jorda nå.** Jordskjelvene de siste sju døgnene over hele verden, fra USGS (M 2,5 og mer),
  hentet av nettleseren hvert femte minutt. Hvert skjelv er en prikk: større jo sterkere, og
  fargen viser dybden (grunne røde, mellomdype oransje, dype blå). Fra skjelvene det siste døgnet
  og fra alle på M 6 eller mer sprer det seg ringer. Panelet viser de største og de nyeste.
  Klikk et skjelv på kloden eller i lista, så flyr kameraet dit og du får tid, dybde og lenke
  til USGS. I samme visning er hendelsene NASA følger akkurat nå (EONET, åpne fra de siste
  30 dagene): skogbranner (oransje ruter), vulkaner (røde trekanter), tropiske stormer (hvite
  ringer med sporet de har gått) og store isfjell (lyseblå firkanter), hver med kort og lenke
  til kilden. Knappene øverst i panelet (Alle, Jordskjelv, Branner, Vulkaner, Stormer,
  Isfjell) velger hva kloden og lista viser, og kloden snur seg mot det du velger. Jordskjelvene
  hentes rett fra USGS hvert femte minutt. Hendelsene og EPIC-bildene (under) hentes av den
  daglige jobben (`pipeline/earth-now.ts`, `make earth-now`) og ligger med siden; er kopien
  mer enn to døgn gammel, spør siden NASA selv. Kode i `src/scripts/earth/now.ts`. Lenke: `#mode=now`, eller for eksempel `#mode=now&show=volcanoes`.
  **Ildkuler** (`#mode=now&show=fireballs`): de 888 ildkulene med kjent sted som amerikanske
  myndigheters sensorer har sett siden 1988, fra NASA/JPL CNEOS: prikker etter energien (gule
  det siste året, ringer fra 1 kilotonn), de største og de nyeste i lista, og et kort med tid,
  energi i kilotonn TNT, høyde og fart. Den største er Tsjeljabinsk 15. februar 2013 (441 kt).
  CNEOS sitt API er stengt for nettlesere, så den daglige jobben (`pipeline/earth-now.ts`)
  henter lista til `public/data/earth/fireballs.json`.
- **Hva er hvor.** Hold musa over kloden, så lyser landet under den opp i gult med navnet.
  Klikk hvor som helst på jorda (utenom en satellitt eller et skjelv), så får du et kort om
  stedet: landet med flagg, nærmeste by og storby, klokka der (byens tidssone), om sola er oppe,
  når den står opp og går ned (eller midnattssol og mørketid), og været akkurat nå fra GFS.
  «Bruk som min posisjon» gjør stedet til ditt for passeringer, himmelen i kveld og været.
  Land og byer er fra Natural Earth (`public/data/earth/places.json`, laget med
  `make places`, ikke i den daglige jobben); norske landnavn kommer fra nettleseren.
  Under kortet kommer bilder astronauter har tatt av landet, fra NASAs bildebibliotek
  (images-api.nasa.gov, bare bildene fra besetningene på ISS, romfergene og Skylab).
  Kode i `src/scripts/earth/places.ts` og `src/scripts/earth/pictures.ts`.
- **Svermer.** Visningen «Svermer» (`#mode=constellations`) farger de store konstellasjonene hver for
  seg: Starlink, OneWeb, Kuiper, Qianfan, Guowang, Iridium, Globalstar, GPS, GLONASS, Galileo
  og BeiDou, og resten av det geostasjonære beltet, med beltet tegnet som en ring 35 786 km over
  ekvator. Kameraet trekker seg langt ut, så navigasjonssatellittene 20 000 km opp synes.
  Panelet viser eier, antall, typisk høyde og hva svermen er til; klikk én for å vise bare den.
  **Slik finner GPS deg:** linjer fra der du er til hver navigasjonssatellitt (GPS, GLONASS,
  Galileo, BeiDou) som står mer enn 10° over horisonten, hvor mange av hvert system, og hvor god
  spredningen over himmelen er (PDOP, regnet i nettleseren i `src/scripts/earth/gnss.ts`), med
  hvor nøyaktig posisjonen da blir. Velg et annet sted i stedskortet for å se himmelen der.
- **Over meg nå.** Klikk et sted på kloden, og trykk «Over meg nå» i stedskortet. Da tegnes
  himmelen over stedet som en kuppel, slik du ser den liggende på ryggen med hodet mot nord: alle
  aktive satellitter over horisonten i gruppefargene, sterke når de er i sollys mens det er mørkt
  der (da kan de største sees med øynene), ISS merket og sola når den er oppe. Ved siden av står
  hvor mange det er over horisonten og over 10°, per gruppe. Pek på en prikk for navnet, klikk
  for å velge den. Kuppelen følger klokka, også når tida spoles. Regnet i nettleseren fra
  posisjonene siden alt har (`src/scripts/earth/overhead.ts`).
- **Lys.** Visningen «Lys» (`#mode=light`) viser hvor det er dag, natt og skumring akkurat nå:
  ringer rundt punktet der sola står rett over for soloppgang og solnedgang og for borgerlig,
  nautisk og astronomisk skumring (6, 12 og 18° under horisonten), merker der sola og Månen står
  rett over, og breddegradene der midnattssola og mørketida begynner i dag. Panelet viser
  månefasen, hvor lang dagen er der du er og hvor mye den endrer seg til i morgen, og neste
  jevndøgn eller solverv. Alt regnes ut i nettleseren fra klokka (`src/scripts/earth/light.ts`); spol tiden
  for å se skumringen gli over kloden. Under panelet er det siste bildet av hele jorda fra NASAs
  EPIC-kamera på DSCOVR, 1,5 millioner km unna mot sola, og pilene blar gjennom dagens bilder.
  **Årstidene i ekte bilder** (`#mode=light&season=1`): knappen «Vis årstidene» bytter
  gårsdagens satellittbilde mot NASAs Blue Marble for måneden (ett bilde uten skyer for hver
  måned i 2004), tonet over i neste måned etter datoen på klokka, så snøen legger seg over
  Canada og Sibir om vinteren og skogen blir grønn om sommeren. Glidebryteren flytter datoen
  gjennom året med samme klokkeslett, og «Spill av året» går 30 dager i sekundet, så du ser
  skillet mellom dag og natt vippe med årstidene. Kameraet følger Jorda mens datoen flyttes.
  De tolv bildene (`public/img/earth/seasons/`, 2048×1024, til sammen 4,8 MB) lastes først når
  årstidene slås på, og lages med `make seasons` (macOS, bruker `sips`).
- **Bynavn.** Når du zoomer inn mot kloden, kommer bynavnene fram: de største først, og flere
  jo nærmere du er. Byene midt i bildet går foran dem ute ved kanten, hovedsteder (gul prikk)
  kommer litt før andre byer på samme størrelse, og ingen navn legger seg over hverandre. Byene
  er Natural Earths (`steder.json`), med norske navn der byen har et eget norsk navn (Moskva,
  Wien, Warszawa). Kan slås av under «Lag».
- **Bakkespor og «Sitt på».** Når et mål er låst, viser kloden bakkesporet (gult: hvor den
  passerer over de neste tre rundene, svakere bak den) og en turkis sirkel rundt bakken den kan
  se helt ut til horisonten. «Sitt på» i målkortet setter kameraet på satellitten: «Fremover»
  ser langs veien den flyr med horisonten foran, «Rett ned» ser bakken rett under. Linja nederst
  viser høyde, fart og landet den er over. Esc eller «Gå av» går tilbake til kloden.
- **Lag.** Knappen «Lag» samler det som kan slås av og på: satellittene, landegrensene,
  kystlinjene, landnavnet under musa, gårsdagens skyer, bylysene, atmosfæren, stjernene og
  «Kart». Valgene huskes, og «Vis alt» setter alt tilbake. Under «Utsikt» i samme meny flyr
  kameraet til hele kloden, over Norge, over Nordpolen, fra sola (dagsiden, full) eller fra
  Månen (siden Månen ser nå, med Månens posisjon fra en kort formel etter Meeus, riktig til
  omtrent en halv grad).
- **Kart.** Knappen «Kart» viser kloden uten skyer og jevnt opplyst rundt hele kloden, med
  tydeligere kyster og grenser, så det er lett å se hva som er hva. Valget huskes. Jo nærmere
  bakken du er, desto roligere roterer kloden når du drar, så bakken følger musa.
- **Været.** Vind, temperatur og regn over hele jorda det neste døgnet, fra værmodellen GFS
  (NOAA). Vinden er strømmer som driver med vinden 10 meter over bakken, 60 000 ganger fortere
  enn lufta, så mønsteret synes. Temperatur eller regn farger kloden. Tidsknappene spoler været
  også. Panelet viser været der du er (Oslo, eller din posisjon), de varmeste, kaldeste,
  våteste og mest vindfulle stedene akkurat nå, og grafene temperatur etter breddegrad og neste
  døgn der du er. Rutenettet er 1,5 grader (rundt 170 km). Lenke: `#mode=weather`.
- **Havet.** I Vær-visningen kan havet farges etter temperaturen på havflaten, hvor mye varmere
  eller kaldere den er enn normalt for årstiden (1985–2012), eller sjøisen. Panelet viser
  snittemperaturen, avviket, det varmeste havet og hvor mye av havet isen dekker i nord og sør
  (minst 15 % is, regnet på et rutenett på en halv grad). Stedskortet viser havet der du klikker.
  Fra NOAA Coral Reef Watch (daglige satellittmålinger, 5 km), hentet hver dag av
  `pipeline/sea.ts` fra ERDDAP hos PacIOOS til `public/data/earth/sea.json` og `sea.bin`.
- **Havstrømmer og bølger.** I havdelen av Vær-panelet viser «Havstrømmer» strømmene i
  overflaten som strømmer av lys, på samme måte som vinden (3 millioner ganger fortere enn vannet),
  og «Bølger» farger havet etter bølgehøyden. Panelet viser snittet, de høyeste bølgene (med en
  knapp som flyr dit) og hvor mye av havet som har bølger over 4 m. Stedskortet viser bølgene og
  strømmen der du klikker. Strømmene er geostrofiske strømmer fra satellittmålt havhøyde (NOAA
  CoastWatch), bølgene er WaveWatch III (NOAA/NCEP via PacIOOS). Begge på 1 grad, hentet hver
  dag av `pipeline/currents.ts` til `public/data/earth/currents.*` og `waves.*`.
- **Platene.** Visningen «Platene» tegner grensene mellom kontinentalplatene i fire farger etter
  hva som skjer der: spredning (havrygger og riftdaler), subduksjon, kollisjon og grenser der
  platene glir forbi hverandre. Jordskjelvene over 4,5 den siste måneden (USGS, live) ligger
  oppå, farget etter dybden. Hold pekeren over en grense for platene og farten i cm/år. En
  glidebryter går 250 millioner år tilbake, ti millioner år om gangen, til Pangea, og
  «Fra Pangea til i dag» spiller det av. Panelet sier hvor stedet ditt lå da (GPlates,
  live). Grensene er PB2002 (Bird 2003), kystlinjene Müller m.fl. 2019 fra GPlates Web
  Service. `make plates` (for hånd) lager `public/data/earth/plates.json` og
  `public/data/earth/pangea/*.json`. Lenke: `#mode=plates&ma=200`.
- **Klima.** Visningen «Klima» (`#mode=climate&climyear=1950`) farger kloden etter hvor mye varmere
  eller kaldere hvert år siden 1880 var enn snittet for 1951–1980 (NASA GISTEMP v4, hvert 4°),
  med glidebryter og «Spill av fra 1880». Varmestripene viser hele jorda år for år (klikk en
  stripe for å se året), og panelet viser avviket der du er og hvor mye varmere de siste ti
  årene har vært enn 1880–1909 (Oslo: 2,4 °C, hele jorda 1,3 °C), CO₂ ved Mauna Loa siden 1959
  og havisen i Arktis i september siden 1979. `pipeline/climate.ts` (`make climate`, for hånd)
  henter rutenettet som binær DAP2 fra NOAA PSL (raskere enn tekst) og lagrer årssnittene i
  `public/data/earth/climate.bin` (590 kB); hele jorda er snittet av rutene vektet etter areal
  og stemmer med NASAs egne tall innen 0,03 °C.
- **Potetjorda.** Visningen «Potetjorda» (`#mode=geoid&geoidx=15000`) viser geoiden: hvor havet
  ville stått over eller under den glatte ellipsen hvis det lå helt stille og bare fulgte
  tyngdekraften, fra −106,9 m i Indiahavet sør for Sri Lanka til +85,7 m over Ny-Guinea. Kloden
  tegnes med høydene blåst opp (glidebryter fra kule til ×15 000, «Fra kule til potet» vokser den
  fram) og farget etter høyden, med kontinentene litt lysere enn havet. Panelet viser høyden der
  du er (Oslo: +39,2 m, det GPS-en må trekke fra for å vise høyde over havet), og pekeren viser
  høyden der den er. Fra EGM2008 (`pipeline/geoid.ts`, `make geoid`, for hånd), ett punkt per
  grad i `public/data/earth/geoid.bin` (130 kB).
- **Magnetfeltet.** Visningen «Magnetfeltet» farger kloden etter hvor sterkt jordas magnetfelt er
  ved bakken, tegner feltlinjene ut i rommet og ned igjen, sporet til de magnetiske polene fra
  1900 til 2030 og aksen til den beste dipolen. Panelet viser hvor kompasset peker der du er
  (misvisning og helning), hvor nordpolen er nå og hvor fort den flytter seg, og Den
  sør-atlantiske anomalien, der feltet er svakest. En glidebryter går fra 1900 til 2030.
  Alt regnes i nettleseren fra koeffisientene til IGRF-14 (IAGA), som `make magnetic` henter
  til `public/data/earth/igrf.json`. Jorda er regnet som en kule. Lenke:
  `#mode=magnetic&magyear=1950`.
- **Nære møter.** Visningen «Nære møter» viser hvor mange ganger to objekter i bane passerer
  hverandre nærmere enn 1 km den neste uka, og de nærmeste med tid, avstand, fart og den største
  mulige sannsynligheten for treff. Klikk et møte, så spoles klokka til et minutt før, og kameraet
  følger det ene objektet mens det andre kommer mot det. Under står det som faller ned snart, med
  et grovt anslag for når, ut fra hvor fort banen krymper. Fra CelesTrak (SOCRATES og listen over
  objekter som faller), hentet av `pipeline/encounters.ts` til `public/data/earth/encounters.json`.
- **Nordlys og romvær.** I samme visning gløder nordlyset grønt 110 km over bakken, fra NOAAs
  OVATION-modell for den neste timen. Panelet viser Kp-indeksen, solvinden, NOAAs skalaer for
  storm og sjansen for nordlys der du er, og om det er mørkt nok. Grafen viser Kp de siste tre
  døgnene og varselet. Alt hentes fra NOAA SWPC av nettleseren, hvert tiende minutt.
- **Sola nå.** Under romværet står sola slik NASAs Solar Dynamics Observatory ser den de siste
  minuttene: i synlig lys, der solflekkene synes som svarte prikker, eller koronaen i ekstremt
  ultrafiolett. Under er solflekktallet og solsyklusen hver måned siden 1950 med NOAAs varsel,
  største røntgenutbrudd (flare) og antall M- og X-utbrudd de siste sju døgnene fra GOES, og NOAAs
  siste varsler. Data fra NOAA SWPC hentes av nettleseren; bildene vises rett fra NASA.
- **Formørkelser og stjerneskudd.** Alle sol- og måneformørkelser fram til 2035, fra NASA (Fred
  Espenak). Velg en solformørkelse, og stripen der sola blir helt dekket tegnes på kloden. Kloden
  går så på formørkelsens egen klokke: jorda snur seg og dagsiden lyses som den vil, og skyggen
  feier langs stripen. Den svake skiven rundt den er omtrent der sola er delvis dekket. For en
  måneformørkelse vises halvkula der Månen er oppe. Panelet sier om stedet ditt ligger i stripen
  (eller hvor langt unna), og om Månen er oppe der du er. Under står de ti neste meteorsvermene
  fra International Meteor Organization, med datoen for toppen (regnet fra jordas bane for hvert
  år), hvor mange i timen, og hvor mye av Månen som er opplyst. Lenke:
  `#mode=eclipses&eclipse=solar-2027-08-02`. Dataene lages med `make eclipses`
  (ikke i den daglige jobben; de endrer seg ikke).
- **Hva om? En kollisjon i bane.** Et utbrent rakettrinn (8,9 tonn) og en værsatellitt (1 tonn)
  kolliderer over Trøndelag, i 550, 840 eller 1 200 km. Tidslinjen går fra ti sekunder til 200 år
  etter, på logaritmisk skala. Du ser bitene:
  - strekke seg ut til to ringer langs banene i løpet av et døgn;
  - vris rundt jorda av J2 (jordas flattrykte form) til et skall i løpet av noen år;
  - falle ned med luftmotstanden, de letteste først.

  Panelet viser hvor mange som er igjen og hvor langt rundt jorda de har spredt seg. Grafen viser
  hvor lenge bitene blir i de tre høydene. Lenke: `#mode=whatif&height=840`.

  Modellen:
  - antall biter over 10 cm, størrelse og fart fra NASAs standard bruddmodell (5 090 biter her);
  - banene vris med J2;
  - luftmotstanden regnes i en enkel eksponentiell atmosfære (Vallado), ganget med 2,3 så
    modellen stemmer med kollisjonen i 2009: 726 av 2 382 biter igjen etter 17,85 år.

  Det er en modell, ikke en hendelse, og bitene treffer ikke noe videre, så selve kaskaden er
  ikke med. Fysikken ligger i `src/scripts/earth/kessler.ts` og testes i `kessler.test.ts`.

| Tidsmaskinen i 1973 | Jorda i går, med ISS låst |
| --- | --- |
| ![Tidsmaskinen i 1973: 4 674 objekter i bane](public/img/screens/time-machine-1973.jpg) | ![Kloden med gårsdagens skyer og bylys på nattsiden](public/img/screens/earth-yesterday.jpg) |

| Rusk fra tre hendelser | Mål låst: ISS |
| --- | --- |
| ![Ruskbitene fra de tre hendelsene, med forklaring](public/img/screens/debris.jpg) | ![ISS valgt, med høyde, fart, passeringer og Wikipedia-tekst](public/img/screens/iss.jpg) |

## Nivå 2: solsystemet

![Hovedbeltet mellom Mars og Jupiter, med grafene over avstand og banehelning](public/img/screens/solar-system-small-bodies.jpg)

- **Småplanetene beveger seg på skjermkortet.** Hver av de 39 700 prikkene har sine
  baneelementer, og skjermkortet løser Keplers ligning for alle sammen flere ganger i sekundet.
- **Grafene viser ekte struktur.** Avstanden fra sola viser hullene i asteroidebeltet der
  Jupiter har tømt banene (Kirkwood-hullene), trojanerne i Jupiters bane og Kuiperbeltet.
  Dra i en graf for å filtrere, som på nivå 1.
- **Planetene** regnes ut fra JPLs tabell for 1800–2050. Lås en planet for avstand fra sola og
  jorda, hvor lenge et signal bruker, masse, radius og Wikipedia-teksten.
- **Månene:** 21 store måner som kloder i ekte størrelse med banene sine, fra Månen og
  Phobos til de galileiske, Titan, Uranus-månene, Triton og Charon. Fly til en planet, så
  dukker de opp. Banene er fra JPL Horizons, og testene sjekker dem mot Horizons.
  - Trykk på en planet, så kommer månene fram som knapper nederst i bildet («Månene til
    Jupiter»), og panelet viser dem som en liste, med hvor mange måner planeten har i alt
    (IAU og NASA, 2025). Trykk på en måne, så får den en ring på skjermen og banen lyser opp,
    og kameraet trekker seg ut til du ser den sammen med planeten. Et kort forteller noe
    verdt å vite om den (`src/scripts/solar-system/words.ts`), med «Fly hit». Er månen utenfor
    bildet, peker en pil mot den. Ved en måne viser panelet søsknene og veien tilbake til
    planeten.
- **Klodene har ekte overflater.** Trykk «Fly hit», så kommer du nær nok til at kloden fyller
  mye av bildet, med sola bak deg. Ved en måne er planeten den går rundt i bakgrunnen, når
  den kan være det uten at månen blir mer enn halvt i skygge. Overflatene er kart fra
  romsondene (Galileo, Cassini, Voyager, New Horizons, MESSENGER og andre):
  - Kartene hentes først når kloden er noen få piksler stor, så siden laster ikke mer enn før.
    De ligger i `public/img/globes/` som 2048 × 1024 JPG (14 MB til sammen); jorda bruker
    kartene fra nivå 1, med bylysene på nattsiden.
  - Når Merkur, Venus, Mars, Jupiter, Saturn eller Månen fyller mye av bildet, byttes kartet
    ut med et skarpere på 4096 × 2048 (1–4 MB hver, `*-4k.jpg`), som bare lastes da.
  - Saturns ringer kaster skygge på planeten, og planeten kaster skygge på ringene. Fra siden
    bort fra sola er ringene mørke, bortsett fra lyset som slipper gjennom de tynne delene.
    Ringenes lysstyrke er fra Solar System Scope (4096 punkter fra innerst til ytterst).
  - Planetene snurrer etter IAUs rotasjonsmodeller, så jorda viser riktig dag og natt.
  - Tiden kan gå 30 minutter i sekundet, så planetene snurrer rolig. Flyr du til en klode
    mens tiden går fortere, settes den ned til 30 min/s.
    Venus vises med skyene, som går rundt på omtrent fire dager. Månene vender samme side mot
    planeten sin hele tiden, som de virkelige gjør, og Pluto og Charon mot hverandre.
  - Titan er en oransje dis i synlig lys; overflaten (Cassini i nær infrarødt) skinner svakt
    gjennom.
  - Det ingen sonde har fotografert, er en jevn flate i kartets gjennomsnittsfarge: nordsiden
    av Uranus-månene og Triton (Voyager 2 kom da sørsiden vendte mot sola) og sørpolen på
    Pluto. Panelet sier fra. I 2026 er det nordsiden av Uranus-månene som er opplyst, så de
    ser mest grå ut nå.
- **Landingsstedene på Månen.** Lås Månen, så viser panelet de 21 landingene som har virket,
  fra Luna 9 i 1966 til Blue Ghost og Athena i 2025: de seks Apollo-landingene (gule ringer)
  og robotene (blå). Når Månen er stor i bildet, står ringene på kloden der landerne står, bare
  på siden som vender mot deg. Trykk på en ring eller i lista for å fly rett over stedet og
  lese hva som skjedde der, og om det er dag eller natt der nå (Månen snurrer én gang på
  29,5 dager). Klokka går da i sanntid, så stedet ikke snurrer bort. Lenke:
  `solar-system.html#select=Moon&landing=apollo-11`. Data i `src/scripts/solar-system/landings.ts`.
- **Landingsstedene på Mars.** Lås Mars, så får du de elleve landingene som har virket, fra Mars 3
  i 1971 (20 sekunder) via Viking, Pathfinder, Spirit, Opportunity, Phoenix, Curiosity og InSight
  til Perseverance og Zhurong i 2021. Det virker som på Månen: ringer på kloden, «Fly hit», og om
  det er dag eller natt der nå. Mars snurrer på 24 t 37 min, så tiden settes ned til sanntid.
  Lenke: `solar-system.html#select=Mars&landing=curiosity`.
  - **Været i Gale-krateret.** Panelet for Mars viser den siste målingen fra værstasjonen på
    Curiosity: lufta og bakken, trykket (under én prosent av jordas), himmelen, sola opp og ned
    og årstiden. To grafer viser det siste marsåret: trykket stiger og synker fordi en del av
    lufta fryser til tørris på polen som har vinter. Noen få målinger som er åpenbart feil
    (30 °C fra naboene) tas bort.
  - **Ruta til Curiosity og Perseverance**, som et lite kart med målestokk, hvor langt de har
    kjørt og hvor høyt de har klatret. Perseverance har nå kjørt lenger enn Opportunity.
  - **De ferskeste bildene.** Seks rå bilder fra roveren, hentet rett fra NASA mens du ser på,
    med landskapskameraene (Navcam, Mastcam) først.
  - Været og rutene hentes av `pipeline/mars.ts` i «Ferske data» (`public/data/mars.json`);
    visningen er `src/scripts/solar-system/mars.ts`.
  - Nært nok henter siden et skarpere kart av Månen, 4096 × 2048 (4 MB), i stedet for det
    vanlige.
  - Navn på det som ligger bak en låst klode, skjules.
- **Hva veier du der?** Lås en planet, en måne, sola eller en dvergplanet, og skriv hva du
  veier hjemme: panelet viser hva vekta ville vist der, hvor høyt et hopp på en halv meter blir
  (på Deimos 2,9 km, siden tyngden svekkes på vei opp), hvor lenge en ball bruker fra to meter,
  og farten som trengs for å komme seg løs for godt, med søyler for de andre klodene. På
  kjempeplanetene gjelder tallene i skyene, der trykket er som på jorda. Tyngdekraften er
  GM/R² fra JPLs verdier, i `src/scripts/solar-system/gravity.ts`. Vekta huskes i nettleseren.
- **Tiden der.** Under vekta: skriv når du er født, så viser panelet hvor gammel du er i
  klodens år og datoen for neste bursdag der, hvor lenge det er fra soloppgang til soloppgang
  (Merkur 176 jorddøgn, Venus baklengs, månene følger runden rundt planeten), og årstiden nå
  med Ls, aksehelningen og neste jevndøgn eller solverv. Månene får planetens årstider. Polene
  er IAUs (Archinal mfl. 2018; Mars med de langsomme leddene), regnet om til ekliptikken mot
  klodens egen bane, i `src/scripts/solar-system/seasons.ts`. Fødselsdatoen huskes bare i
  nettleseren.
- **Sett fra jorda.** Panelet for hver planet viser neste gang den går baklengs på himmelen
  (for Mars 11. januar til 2. april 2027), når vi passerer den, og løkka blant stjernene som en
  liten tegning med øst til venstre. «Vis hvorfor, i rommet» stiller klokka til passeringen og
  tegner siktelinjene fra jorda gjennom planeten: der linjene krysser hverandre, går den
  baklengs. Regnet dag for dag fra de samme banene, i `src/scripts/solar-system/retrograde.ts`,
  og testet mot almanakkdatoene for Mars, Jupiter og Venus.
- **Reis dit.** Den enkleste veien fra jordbanen til hver planet: en halv ellipse rundt sola
  (Hohmann), med neste startvindu regnet fra de virkelige posisjonene, når du er framme,
  reisetiden og fartsendringene ut og inn, og hva de ekte sondene gjorde i stedet. «Vis reisen»
  tegner banen, stiller klokka til avreisen og lar den gå så turen varer et halvt minutt.
  `src/scripts/solar-system/transfer.ts`.
- **Stå der.** Planeter, måner og dvergplaneter har knapper som setter kameraet ned på bakken
  (på kjempeplanetene over skytoppene), med sola, planeten månen går rundt, eller jorda lavt
  over horisonten: Jupiter fyller 20° over Io, jorda er fire ganger så bred som fullmånen sett
  fra Månen, og panelet sier hvor stor sola er der. Esc går av. `scene.stand()` holder
  kameraet med et nærplan tilpasset høyden over bakken; `src/scripts/solar-system/stand.ts`.
- **Gjennom kloden.** Et kvart snitt gjennom sola, planetene, de store månene og Ceres/Pluto
  med lagene fra skorpe til kjerne (havene under isen på Europa, Ganymedes, Titan og
  Enceladus), hvor dypt hvert lag ligger, og hvordan vi vet det. Rundede tall fra skjelvmålinger
  (jorda, Apollo, InSight) og tyngdemålinger (Juno, Cassini, Galileo); tynne lag tegnes
  tykkere. `src/scripts/solar-system/interior.ts`.
- **Neste stup mot sola.** Panelene for Parker Solar Probe og Solar Orbiter viser de neste
  passeringene nærmest sola, med avstand og fart, funnet i JPLs bane (`perihelia` i
  `missions.ts`). Apophis har en nedtelling til 13. april 2029, da den passerer nærmere enn de
  geostasjonære satellittene.
- **Kometer nå.** Planetoversikten lister de klareste kometene akkurat nå, med lysstyrke, hva
  som skal til for å se dem og når de er nærmest sola; et trykk tegner banen. «Ferske data»
  henter hver dag alle kometer som passerer sola innen 4 AU fra et år tilbake til to år fram
  (`pipeline/comets.ts` → `public/data/comets.json`, JPL SBDB med M1 og K1), og siden regner ut
  posisjon og lysstyrke for alle baneformer (`src/scripts/solar-system/comets.ts`).
- **Formørkelser andre steder.** Klodene kaster skygger på hverandre: overflateshaderen får inntil
  fire «skyggekastere» (`scene.setCasters`), med kjerneskygge og halvskygge etter solas størrelse
  der, så månenes skygger glir over Jupiter og Saturn, Phobos gir en uskarp flekk på Mars, og
  Månen blir mørk i jordskyggen. Planetpanelet lister de neste skyggepassasjene (Mars, Jupiter,
  Saturn, Uranus, Neptun når de skjer) med «Se den»; `src/scripts/solar-system/shadows.ts`.
- **Ytterst ute.** Planetoversikten forteller om Kuiperbeltet, sjokkfronten, heliopausen og
  Oortskyen, med hvor langt ute Voyager 1 og 2 er nå og hvor lenge lyset bruker. «Vis grensene»
  tegner ringene ved 30, 50, 90 og 120 AU. `src/scripts/solar-system/outer.ts`.
- **Lyden der.** Mars, Jupiter, Ganymedes, Saturn, Enceladus og Voyager-sondene har lenker til
  NASAs ekte opptak: vinden på Mars fra Perseverances mikrofoner, og radio- og plasmabølger fra
  Juno, Cassini og Voyager gjort om til lyd. Lenkene er sjekket 22.12.2026 og ligger i
  `src/scripts/solar-system/sounds.ts`; lydene ligger hos NASA.
- **Planetmøter.** Planetoversikten viser de neste gangene to av de fem klare planetene står
  tettere enn 3 grader på himmelen sett fra jorda, med dato, avstand og om det er på kvelds-
  eller morgenhimmelen, og neste planetparade (minst fire planeter på samme side av sola, minst
  15 grader fra den). «Se den» stiller klokka og tegner siktelinjene fra jorda.
  `src/scripts/solar-system/meetings.ts`.
- **Sola vugger.** Solpanelet viser hvordan sola går rundt tyngdepunktet i solsystemet, med
  banen for 50 år sett ovenfra, hvor langt fra sentrum tyngdepunktet ligger nå og hvor fort sola
  beveger seg, og hvordan slik vugging avslørte de første planetene rundt andre stjerner.
  «Vis vuggingen» tegner tyngdepunktets vei rundt sola. Massene er IAUs.
  `src/scripts/solar-system/wobble.ts`.
- **Slik trodde de det så ut.** Planetoversikten har tre knapper: Ptolemaios tegner veiene
  planetene og sola faktisk tar rundt jorda de neste åtte årene (løkkene episyklene skulle
  forklare), Kopernikus tegner sirkelbanene med sola i midten, og Kepler tegner Mars' ellipse
  mot sirkelen, med begge brennpunktene. Teksten sier hvor mange grader rene sirkler bommer på
  Mars. `src/scripts/solar-system/models.ts`.
- **Oppdaget i rekkefølge.** «Spill av oppdagelsene» i planetoversikten spoler fra 1600 til i
  dag på 40 sekunder, og siden viser bare kloder, måner og dvergplaneter som var kjent det året,
  med en tidslinje og de siste funnene (Galileos måner 1610, Uranus 1781, Ceres 1801, Neptun
  1846, Pluto 1930 og så videre). `src/scripts/solar-system/discoveries.ts`.
- **Best å se.** Panelet for Mars, Jupiter, Saturn, Uranus og Neptun viser neste opposisjon,
  når jorda står mellom sola og planeten: dato, avstand og hvor stor den ser ut i kikkerten. For
  Mars vises de fem neste, med den beste (15.9.2035, 0,38 AU) merket. «Vis linja sol–jord–planet»
  stiller klokka og tegner linja. `src/scripts/solar-system/opposition.ts`.
- **Foran sola.** Panelet for Merkur og Venus viser neste gang planeten går over solskiva
  (Merkur 13.11.2032, Venus 11.12.2117), klokkeslett, varighet og veien over skiva, og forrige
  gang. Regnet ut fra de samme banene, med noen minutters nøyaktighet, sjekket mot NASAs
  katalog. `src/scripts/solar-system/transits.ts`.
- **Keplers tre lover.** Planetoversikten forklarer de tre lovene. «Vis like tider» tegner
  Halleys komet med en eike fra sola for hver 24-del av omløpet, så du ser at den suser forbi
  sola og sniker seg langt ute, og en tabell viser at T²/a³ er 1 for alle planetene, regnet fra
  sidens egne baner. `src/scripts/solar-system/laws.ts`.
- **Følg en lysstråle.** En lysring sendes ut fra sola, i lysets fart eller 1000 ganger
  fortere, og planetoversikten krysser av hver planet når ringen når den, med hvor lang tid lyset
  bruker til dit nå. Ringen har sin egen klokke og flytter ikke sidens tid.
  `src/scripts/solar-system/light.ts`.
- **Roche-grensen.** Planetpanelet viser hvor nær en ismåne kan komme før tidevannet river den i
  stykker (Saturn 2,15 radier, med ringene nesten helt innenfor), med en skyvebryter som drar
  månen innover til den blir en ring, og historier fra Mars (Phobos), Jupiter (Shoemaker-Levy 9)
  og Neptun (Triton). «Vis grensen i rommet» tegner den i planetens ekvatorplan. Tettheter fra
  NASAs faktaark. `src/scripts/solar-system/roche.ts`.
- **Hva om jorda gikk fortere?** Jordpanelet har en skyvebryter for farten (0,1 til 1,6 ganger
  dagens). Banen den ville fått, tegnes i rommet, og teksten sier hvor langt året blir, hvor nær
  og langt fra sola jorda kommer og omtrent hvor varmt det blir, eller at den faller inn i sola
  eller slipper fri (over 1,41 ganger). Bare sola trekker. `src/scripts/solar-system/whatif.ts`.
- **Solas framtid.** Solpanelet har en skyvebryter fra i dag til 7,7 milliarder år fram. Sola
  tegnes i rommet i riktig størrelse, med sonen der vann kan være flytende, og teksten følger
  fasene: sterkere sol, tørr jord, rød kjempe på 1,2 AU, heliumtenning, planetarisk tåke og hvit
  dverg. Tallene er avrundet fra stjernemodeller (Schröder og Smith 2008).
  `src/scripts/solar-system/future.ts`.
- **Hvordan solsystemet ble til.** Seks steg i planetoversikten: skya, skiva og snøgrensen,
  Jupiter først, «Grand Tack», Nice-modellen og månen. Hvert steg er merket med hvor sikker
  forskningen er (de samme fire merkene som på teorisiden), og skissene tegnes i rommet.
  `src/scripts/solar-system/formation.ts`.
- **Sammenleggbare seksjoner.** På nivå 2 er alle seksjonene i panelet lagt sammen til
  overskriften og to linjer, og åpnes med et klikk på overskriften eller på navnet i raden over.
  Det som er åpent, forblir åpent når panelet oppdateres. `src/scripts/solar-system/folds.ts`.
- **Lås først, fly etterpå.** Et klikk på en klode, en småplanet eller en romsonde låser kameraet
  på den: kameraet snur seg dit og følger den, men blir der det er. «Fly hit» i panelet går helt
  inn. En delt lenke til noe flyr fortsatt rett dit. `src/scripts/solar-system/main.ts`.
- **Grupperte deler.** På nivå 2 starter raden med fanene Se, Prøv selv, Historie og Fakta. Fanen
  viser bare sine deler, både i raden og i panelet, så det blir mindre å lese om gangen. Den
  første delen, panelets egen overskrift, står alltid. `src/scripts/solar-system/groups.ts` og
  `src/scripts/shared/parts.ts`.
- **Kast en stein.** «Kast en stein» ser rett ned på solsystemet. Klikk og dra i rommet: dragets
  lengde og retning blir steinens fart, og banen vises mens du sikter. Når du slipper, flyr steinen
  i 30 år, trukket av sola og de åtte planetene, og panelet sier om den gikk i bane, slapp fri,
  falt i sola eller traff en planet. `src/scripts/solar-system/throw.ts`.
- **Gjennom kikkerten.** Panelet for hver planet viser hvordan den ser ut akkurat nå med øyet,
  en kikkert og to teleskoper: ekte vinkelstørrelse, fasen (Merkur, Venus og litt Mars), hvor
  mye Saturns ringer heller mot oss, og månene der de står, de svake bare i de store
  instrumentene. Er kloden for liten til å se, vises den forstørret i et hjørne. Nord er opp og
  øst til venstre. `src/scripts/solar-system/telescope.ts`.
- **Linjal.** Panelet for hver planet måler avstanden til sola eller en annen planet akkurat
  nå, og regner om til tiden lyset, Voyager 1, et passasjerfly, en bil og en fotgjenger bruker.
  Det sier også hvor nær og hvor langt fra hverandre de to kan komme. Et trykk på en klode
  trekker linjen i rommet med avstanden på midten. `src/scripts/solar-system/ruler.ts`.
- **Dra planetene.** Slå det på, ta tak i en planet og dra den rundt sola. Klokka følger med
  etter Keplers andre lov, så alle de andre planetene flytter seg dit de var eller vil være, og
  panelet viser datoen og hvor langt fram eller tilbake du har dratt tiden.
  `src/scripts/solar-system/drag.ts`.
- **Lag din egen planet.** To glidebrytere for avstand fra sola og masse. Panelet sier hva
  slags planet det blir, hvor langt året er, hvor stor den er og hvor sterk tyngden er, hvor
  varm den er og om det kan være hav, og om en ekte planet er så nær at banen ikke holder. Banen
  tegnes i rommet, og planeten går rundt med sin egen fart. Oversikten skrives ikke lenger om
  mens en finger eller musa holder i den. `src/scripts/solar-system/myplanet.ts`.
- **Gravitasjonsslynge.** I Jupiters panel: velg om sonden går bak eller foran Jupiter og hvor
  nær. Til venstre banen sett fra Jupiter (en hyperbel, like fort ut som inn), til høyre
  fartene sett fra sola, der Jupiters egen fart legges til. Panelet sier hvor mye fart sonden
  vinner eller taper, og om den slipper fri fra sola, slik Voyager-sondene gjorde.
  `src/scripts/solar-system/sling.ts`.
- **Solsystemets musikk.** En linje går ut fra sola, og hver planet slår an sin tone når den
  krysser den: de indre lyst og ofte, de ytre dypt og sjelden, i en pentatonisk skala så alt
  passer sammen. Klokka går 100 dager i sekundet, og en ♪ blinker ved planeten som spiller. Lyden
  lages i nettleseren. `src/scripts/solar-system/music.ts`.
- **Krymp solsystemet.** Gjør sola til en klinkekule, en fotball eller et hus, og alt annet
  krymper like mye: en tabell gir størrelsen på hver planet (jorda blir et pepperkorn 24 m fra
  fotballen) og avstanden fra sola, hvor lenge det tar å gå ut til Neptun, og hvor langt unna
  den nærmeste stjernen havner. `src/scripts/solar-system/shrink.ts`.
- **Panel for småplanetene.** Småplaneter har fått sitt eget panel. «Snurr med Jupiter» lar
  kameraet følge Jupiter rundt sola, så Jupiter står stille: trojanerne samler seg i to svermer
  60° foran og bak, og Hilda-asteroidene (grønne, 3:2 med Jupiter) hoper seg opp i trekantens
  tre hjørner. «Rekordene» gir størst, minst målt, lengst ute, nærmest sola, mest skrå, baklengs
  og mest avlang, med et klikk for å låse kameraet på den. `src/scripts/solar-system/belt.ts`.
- **Jordas følgesvenn.** I panelet for småplanetene tegner «Vis årets løkke» banen til 3753
  Cruithne det neste året sett fra jorda, som om jorda sto stille: en nyreformet løkke som
  følger med når klokka går. Teksten forklarer hesteskoen den går på omtrent 770 år. Hesteskoen
  selv er ikke regnet ut, for den krever en finere integrasjon enn sidens. Samme fil.
- **Lagrange-punktene.** Panelet for hver planet forklarer de fem punktene der en liten ting kan
  følge planeten, hvor langt unna L1 og L2 ligger, og hvem som er der: trojanerne, og ved
  jorda SOHO, DSCOVR, James Webb og de andre. «Vis Lagrange-punktene» tegner dem i scenen og
  ser ned på banen. Hos Jupiter viser «Vis bare trojanerne» de to svermene som ligger rundt
  L4 og L5.
- **Bilder og film fra NASA.** Panelet for sola, planetene, månene og dvergplanetene viser ni
  bilder og tre filmer fra NASA Image and Video Library, hentet live med et søk som passer
  kloden (Cassini for Saturn, Galileo for Europa …). Tegninger, illustrasjoner og opptak fra
  oppskytinger filtreres bort. Trykk åpner bildet stort eller filmen hos NASA.
  `src/scripts/solar-system/gallery.ts`.
- **Besøkende fra andre stjerner.** Oversikten over planetene har ʻOumuamua (2017), Borisov
  (2019) og 3I/ATLAS (2025), de tre som har kommet hit fra rommet mellom stjernene. «Vis
  banene» tegner de åpne banene deres gjennom solsystemet. Trykk på en for å spole til fire
  måneder før den var nærmest sola og se den suse gjennom. Banene er fra JPLs Small-Body
  Database, i `src/scripts/solar-system/visitors.ts`.
- **Stjerneskudd og kometene de kommer fra.** De ti største meteorsvermene med neste
  toppdato, hver koblet til kometen eller asteroiden som la igjen støvet. Trykk på en sverm
  for å se banen til kometen og jorda den dagen den går gjennom støvet. Panelet for kometen
  nevner svermen. Svermtabellen deles med nivå 1 (`src/scripts/shared/showers.ts`).
- **Hvem er hvor nå.** Panelet for Merkur, Månen, Mars og Jupiter lister sondene som er der nå,
  og de som nylig er avsluttet (Mars Odyssey og MAVEN). Oversikten over planetene samler alt,
  med Hera ved asteroiden Didymos. Lista føres for hånd i `src/scripts/solar-system/missions.ts`
  og sier når den sist ble sjekket.
- **Kalenderen** i panelet for romsondene: det som har skjedd de siste tre månedene og det som
  kommer, fra BepiColombo ved Merkur til Lucy ved trojanerne i 2033. Trykk på en hendelse for å
  spole dit og låse på sonden.
- **Sola nå.** Lås sola, så får du det samme som på nivå 1 (bilder fra SDO, solflekktallet,
  utbrudd og varsler), og mer:
  - **Dagens solflekker på kloden.** Siden som vender mot jorda, får flekkene fra SDOs bilde av
    sola i synlig lys, der de faktisk er. Bildet hentes av «Ferske data» og ligger i
    `public/img/sun/hmi.jpg`, siden SDO ikke lar andre sider lese bildene sine fra et skript.
  - **Solvinden som spiral.** Farten måles ved L1 og hentes live fra NOAA. «Vis solvinden»
    tegner Parker-spiralen ut forbi Jupiter: vinden går rett ut, men sola snurrer under den, så
    strømmene legger seg i en spiral som er strammere jo saktere vinden er.
  - **Koronamasseutbrudd.** Utbruddene fra de siste 30 dagene er oransje skall på vei ut, med
    ekte retning, bredde og fart. Lista viser når NASAs modell (WSA-ENLIL) sier de treffer jorda,
    planetene og romsondene. Trykk på ett for å spole til det og se det gå.
  - Hentes av `pipeline/space-weather.ts` i «Ferske data» (`public/data/space-weather.json`).
    Med hemmeligheten `NASA_API_KEY` i repoet brukes en egen nøkkel til api.nasa.gov; ellers
    brukes den åpne `DEMO_KEY`, som holder til ett kall om dagen. Visningen er
    `src/scripts/solar-system/space-weather.ts`.
- **Nær jorda:** NASAs lister over asteroider og kometer som kommer nær. *Størst risiko* er
  NASAs risikoliste (Sentry) med sjansen for treff og Torino-skalaen. *Kommer nærmest* er de
  nærmeste passeringene de neste hundre årene. *De neste* er passeringene som kommer nå.
  Klikk for å låse kameraet på objektet («Fly hit» går nær), og «Se den» spoler til
  passeringen. Listene hentes på nytt to ganger i døgnet.
- **Hva om den traff?** Hvert objekt i Nær jorda har en knapp som regner ut et nedslag, og
  lista har en for et fritt valgt. Du ser:
  - energien;
  - om objektet sprekker i lufta eller lager krater, og hvor stort krateret blir;
  - jordskjelvet;
  - hvor ofte et slikt nedslag skjer;
  - hvor langt trykkbølgen knuser vinduer og river hus, tegnet som ringer rundt Oslo.

  Du kan endre størrelse, fart, vinkel og materiale, og sammenligne med Tsjeljabinsk, Tunguska,
  Meteor Crater, 1 km og nedslaget som tok dinosaurene. Kartet er asimutalt ekvidistant rundt
  Oslo, så ringene er ekte avstander også når de dekker halve jorda.

  Modellen er Collins, Melosh og Marcus (2005), den samme som i Earth Impact Effects Program.
  Trykkbølgen er skalert fra kjernefysiske sprengninger (Glasstone og Dolan 1977). Varme og
  tsunamier er ikke med. Kontroll: Tsjeljabinsk sprekker 35 km oppe (observert 27–30), og
  Meteor Crater blir 1,4 km (er 1,2). Fysikken ligger i `src/scripts/solar-system/impact.ts` og testes i
  `impact.test.ts`.
- **Romsondene** følger banene JPL har for dem: Voyager, Pioneer, New Horizons, Parker, Juno,
  Cassini og ti til. Banen så langt er sterk, resten svak.
- **Deep Space Network akkurat nå.** I visningen Romsonder står det hvem NASAs antenner i
  Goldstone, Madrid og Canberra snakker med nå, med antenne, retning og datafart, og linjer går
  fra jorda til sondene: strekene løper den veien dataene går. Sondene vi har baner for, får
  linja til der de er; de ved Mars og Månen får linja dit, og de nær jorda (JWST, SOHO, …) står
  bare i lista. Lås en sonde, så viser panelet om den snakker med jorda nå. Dataene hentes rett
  fra NASAs DSN Now hvert tiende sekund mens visningen er åpen, og linjene vises bare når
  klokka står på i dag. Koden ligger i `src/scripts/solar-system/dsn.ts`.
- **James Webb akkurat nå.** Under DSN står det hva romteleskopet James Webb ser på nå: målet,
  typen (galakse, stjerne, hop …), instrumentet, når det startet og hvor lenge det er igjen, og
  de neste tre målene. Planen er STScIs ukeplan, hentet av `pipeline/jwst.ts` i jobben «Ferske
  data» (`public/data/jwst.json`), og siden finner besøket som pågår nå.
- **Historiene.** Seks sonder har en historie i kapitler: Voyager 1 og 2, New Horizons, Cassini,
  Rosetta og Parker Solar Probe. For hvert kapittel hopper tidslinjen til datoen, kameraet låses
  på sonden der JPL-banen har den, og tiden går så du ser passeringen. Eksempler: Voyager 1 forbi
  Jupiter i 1979, Voyager 2 ved Neptun i 1989, Cassini inn i Saturn i 2017. Piltastene blar.
  Lenke: `solar-system.html#story=voyager2&chapter=5`.
- **Tidslinjen** går fra 1957 til 2050. Dra den til 5. mars 1979 og se Voyager 1 passere
  Jupiter. Fartsknappene går opp til 100 dager i sekundet.
- **Søk** finner planeter, sonder og alle småplanetene (Ceres, Apophis, 1P/Halley, …).
- **Lenker:** `solar-system.html#select=-31` (Voyager 1), `#select=Jupiter`, `#select=Titan`,
  `#mode=near`, `#mode=near&select=near:99942` (Apophis).

![Voyager 1 låst, 172 AU fra sola, signalet bruker 24 timer](public/img/screens/solar-system-voyager.jpg)

## Nivå 3: stjernene

![262 001 stjerner innenfor 326 lysår, med HR-diagrammet](public/img/screens/stars-neighbourhood.jpg)

- **Alle stjernene innenfor 326 lysår** (100 parsec), 262 001 stykker, målt av romteleskopet
  Gaia. Hver prikk er en ekte stjerne, i sin egen farge, og så lys som den ville sett ut fra
  der kameraet er.
- **Spol tiden hundre tusen år** fram eller tilbake og se stjernene bevege seg. Farten er Gaias
  målte bevegelse, og skjermkortet flytter alle stjernene hvert bilde.
- **HR-diagrammet** viser hovedserien, kjempene og de hvite dvergene. Dra over de hvite
  dvergene, så ser du hvor de 22 000 er i rommet.
- **Eksoplanetene:** alle 6 477 kjente planeter rundt 4 868 andre stjerner. Spill av funnene
  fra 1989 til i dag, og se Kepler-feltet fylles opp. Grafene viser varme Jupitere,
  radiusdalen rundt 1,8 jordradier og hvordan funnene fordeler seg på metodene.
- **Hvem kommer nær sola?** Panelet regner ut fra Gaias farter, med stjernene i rette linjer,
  hvilke stjerner som kommer nærmest: Gliese 710 går 0,13 lysår fra sola om 1,3 millioner år, inne
  i Oorts sky. Under står hvem som er vår nærmeste nabo gjennom ±100 000 år (Proxima Centauri nå,
  så Ross 248 og Gliese 445). Bare stjerner med målt fart mot eller fra oss teller, og farter over
  150 km/s holdes utenfor fordi de nesten alltid er feilmålinger. Et klikk spoler dit og låser
  kameraet på stjernen. `src/scripts/stars/encounters.ts`.
- **Hva ser de av jorda nå?** Panelet for en stjerne eller et planetsystem sier hvilket år på
  jorda lyset derfra har med seg i dag (avstanden i lysår trukket fra i år), og den siste
  hendelsen i en kort historieliste som har rukket fram: fra Aldebaran Sputnik 1, fra Vega OL på
  Lillehammer, fra Betelgeuse Columbus. Det står også om radio- og TV-lekkasjen (fra 1936) har
  nådd dit. `src/scripts/stars/lighttime.ts`.
- **Livet til en stjerne:** en glidebryter for massen (0,1 til 40 solmasser) i oversikten. Den
  viser spektralklasse, temperatur, lysstyrke og hvor lenge stjernen brenner hydrogen, hvordan den
  ender (hvit dverg, nøytronstjerne eller svart hull) og veien i et lite HR-diagram. Knapper for
  Proxima, sola, Sirius, Spica og Rigel. Tommelfingerregler for hovedserien, levetidene fra
  Schaller mfl. 1992. `src/scripts/stars/life.ts`.
- **Slik ble den funnet:** panelet for et planetsystem viser hvordan den første planeten ble
  funnet. Transitten: hvor mye svakere stjernen blir og hvor lenge, regnet fra planetens og
  stjernens radius og banen, med en planet som krysser stjernen og lyskurven i takt. Vinglingen:
  hvor fort planeten drar stjernen fram og tilbake (m/s), fra massen og omløpstiden. Jorda og
  Jupiter som målestokk. Mikrolinsing og direkte avbildning forklares med ord.
  `src/scripts/stars/found.ts`.
- **Parallaksen:** i panelet for en stjerne flytter en glidebryter jorda rundt sola, og stjernen
  flytter seg fram og tilbake mot stjernene langt bak (sterkt forstørret). Utslaget er én delt på
  avstanden i parsec, vist i buesekunder og som en mynt på 2 cm sett fra så og så mange km. Med
  Bessels første måling (61 Cygni, 1838) og Gaia. `src/scripts/stars/parallax.ts`.
- **Stjernebildet er en illusjon:** velg Orion, Store bjørn, Kassiopeia, Svanen, Skorpionen
  eller Sydkorset i oversikten. Strekene tegnes mellom de ekte stjernene, med siktlinjer fra
  sola, de andre stjernene dempes, og kameraet ser figuren fra sola før det flyr ut til siden.
  Panelet lister stjernene fra nær til fjern (i Orion fra 26 til nesten 2 000 lysår).
  `src/scripts/stars/illusion.ts`.
- **Sola på reise:** solas fart i forhold til naboene, regnet ut som gjennomsnittet av alle
  stjernene innenfor 100 parsec med målt radialfart, snudd (rundt 25 km/s mot Lyren, like ved
  Herschels Herkules). «Vis veien og spol» tegner veien fem millioner år framover og bakover,
  snur kameraet og spoler 10 000 år/s, så naboene strømmer forbi. `src/scripts/stars/apex.ts`.
- **Din alder i universet:** under «Prøv selv» skriver du inn fødselsdatoen din og ser hvor langt
  lyset fra den dagen har kommet, hvor mange stjerner det har nådd, hvilken stjerne du kan se
  med øynene der lyset dro omtrent da du ble født (født 1985: Capella), og hvilken den når
  neste gang. Pluss hvor langt du har reist med jorda og sola. Datoen lagres bare i nettleseren.
- **Stå på en planet:** i panelet for et planetsystem, en knapp per planet. Kortet tegner sola
  deres over horisonten i riktig størrelse og farge mot vår, og sier hvor bred og sterk den er,
  hvor lenge et år varer, hva 40 kg veier der, og temperaturen uten luft. Det som ikke er målt,
  utelates. `src/scripts/stars/stand.ts`.
- **Reis hit:** i panelet for en stjerne eller et planetsystem, hvor lenge reisen tar med lyset,
  Starshot-planen (20 % av lysfarten), Parker Solar Probe, Voyager 1, fly, bil og til fots, med
  antall generasjoner. Glidebryteren «Ditt eget skip» går opp til 99,9 % av lysfarten og viser
  hvor mye kortere tida blir om bord (spesiell relativitet). `src/scripts/stars/travel.ts`.
- **Naboene i den rekkefølgen vi fant dem:** en tidslinje i oversikten fra Halley (1718, stjernene
  beveger seg) via Bessel (61 Cygni, 1838), Proxima (1915) og Barnards stjerne (1916) til
  brune dverger, Luhman 16, Proxima b, TRAPPIST-1 og Gaia DR3. Navnet låser kameraet på stjernen
  eller systemet; 61 Cygni finnes etter posisjonen. `src/scripts/stars/discovered.ts`.
- **Rekordene blant naboene:** regnet ut fra dataene innenfor 326 lysår: den lyseste (Canopus), den
  svakeste, den som går raskest over himmelen (Barnards stjerne, 10,4″ i året), den rødeste, den
  nærmeste hvite dvergen, den nærmeste kjempen (Pollux) og systemet med flest planeter. Hver er en
  knapp som låser kameraet. Kjemper må ha absolutt størrelse under 2, ellers slipper feilmålte
  dverger med. `src/scripts/stars/neighbour-records.ts`.
- **Fanene Se, Prøv selv, Historie og Fakta** sorterer delene av panelet på nivå 3 også, etter
  overskriften (`src/scripts/stars/groups.ts`). En boks med egen overskrift inni, som artikkelen,
  regnes nå som sin egen del (`partBody` i `src/scripts/shared/parts.ts`).
- **Lås et planetsystem** for en tegning av banene med den beboelige sonen, og en tabell over
  planetene.
- **Himmelen herfra:** knappen i panelet setter deg på stjernen (eller på jorda, fra sola) og
  lar deg se deg rundt. Stjernene er så lyse som de ser ut derfra, sola er en av dem, og
  stjernebildene er tegnet mellom de samme ekte stjernene, så de blir forvridd jo lenger
  hjemmefra du er. Spol tiden, så ser du Karlsvogna og Orion gå i oppløsning over hundre tusen
  år. Panelet viser hvor lys sola er herfra og hvilket stjernebilde den står i (fra Alpha
  Centauri: størrelse 0,3 i Cassiopeia), den klareste stjernen og hvor mange øyet kan se. Dra
  for å se deg rundt, rull for å zoome, Esc for å gå ut. For stjerner innenfor 50 parsec.
- **Hvem har hørt oss?** Knappen **Radio** (R) viser radioboblen: alt fjernsyn, all radio og
  all radar som har lekket ut siden OL i Berlin i 1936, med lysets fart. I 2026 er den 90 lysår,
  med 5 782 stjerner og 288 planetsystemer inni. De 30 meldingene som er sendt med vilje mot
  bestemte stjerner, fra Arecibo-meldingen i 1974 til Sónar Calling GJ 273b i 2018, er streker
  der den lyse delen er så langt meldingen har kommet. Panelet viser når hver kom eller kommer
  fram (Message to Altair kom fram i 2000). Spol tiden for å se dem reise. Lekkasjen ville
  druknet i støy lenge før kanten med mottakere som våre egne, og det står i panelet.
- **Lenker:** `stars.html#select=Sirius`, `#mode=planets&select=system:TRAPPIST-1`,
  `#mode=planets`, `#sky=Rigil Kentaurus`, `#sky=Sun`, `#radio=1`.

![TRAPPIST-1: sju planeter, med den beboelige sonen i grønt](public/img/screens/stars-trappist.jpg)

## Nivå 4: galaksene

![Andromedagalaksen låst, 2,5 millioner lysår unna](public/img/screens/galaxies-andromeda.jpg)

- **Gaia-himmelen:** fire kart over hele himmelen fra Gaias tredje datautgivelse (2022): fart mot
  oss, bevegelse over himmelen, støv og metaller. Klippet ut og forminsket fra ESAs collage «Gaia:
  Exploring the multi-dimensional Milky Way» og lagret i `public/img/galaxies/gaia-*.jpg`. ESA/Gaia/
  DPAC, CC BY-SA 3.0 IGO, så utsnittene har samme lisens.
- **Metusalem-stjerna:** HD 140283, 200 lysår unna, med en 250-del av solas jern. Fire alderanslag
  med feilmarginer mot universets alder (13,79 milliarder år, Planck 2018): Bond m.fl. 2013 (14,46 ±
  0,8, «eldre enn universet»), Tang og Joyce 2021 (12,0 ± 0,5) og Guillaume m.fl. 2024 (12,3 med
  stjernas egen blanding, 14 med solas). Alderen henger på hva modellene antar.
- **Melkeveien som 100 stjerner:** 100 ruter fordelt på stjerneklassene O til M etter hvor vanlige
  de er nær sola (LeDrew 2001): 76 røde dverger, 12 K, 8 G, 3 F og 1 A. Knappen «Etter lys» vekter
  med typisk lysstyrke, og da tar de sjeldne B-stjernene over tre fjerdedeler av rutene. Trykk på en
  klasse for temperatur og levetid.
- **Hva Melkeveien består av:** en stolpe med Melkeveien fordelt etter masse, i runde tall: mørk
  materie 9·10¹¹ soler, stjerner 6·10¹⁰ (Licquia og Newman 2015), gass 10¹⁰, støv 10⁸, planeter
  grovt anslått 3·10⁷, det svarte hullet 4,3·10⁶ og jorda 3·10⁻⁶. Hver zoom tar bort den største
  delen, så resten fyller stolpen, helt ned til det svarte hullet mot jorda.
- **Navnene på Melkeveien:** hva folk har kalt båndet over himmelen, sortert etter hva de så i det:
  melk (gresk, latin), en vei (norrønt Vetrarbraut, ungarsk), en elv (kinesisk, japansk, sanskrit),
  fugler (nordsamisk Lodderáidaras, finsk, litauisk), halm og mel (arabisk, tyrkisk, cherokee) og
  mørke figurer i støvet (emuen i Australia, inkaenes lama).
- **Melkeveiens historie som ett døgn:** 13,6 milliarder år klemt sammen til 24 timer (én time er
  567 millioner år, ett sekund 157 000 år), med en viser og tolv hendelser: de eldste stjernene, den
  tykke og den tynne skiva, Gaia-Enceladus, Sagittarius-passasjene (Ruiz-Lara m.fl. 2020), sola,
  dinosaurene, den store magellanske skyen og mennesket, to sekunder før midnatt.
- **Jernet i blodet ditt:** periodesystemet til og med uran, farget etter hvor grunnstoffene ble
  laget, forenklet etter Jennifer Johnson (Science, 2019) til hovedkilden eller de to største: Big
  Bang, eksploderende massive stjerner, eksploderende hvite dverger, døende lette stjerner,
  kolliderende nøytronstjerner og kosmisk stråling. En glider for tiden etter Big Bang fyller
  tabellen i den rekkefølgen kildene kom i gang, og en knapp ringer inn det kroppen trenger.
- **Den store magellanske skyen drar i oss:** en glider for massen til skyen, 10 til 300 milliarder
  solmasser (Erkal m.fl. 2019 fant rundt 140). Et halvt støt, Δv ≈ G·M/(b·v) med b = 50 kpc og
  v = 321 km/s, gir hvor fort den indre Melkeveien dras, rundt 37 km/s, mens den ytre glorien
  henger igjen og ser ut til å strømme andre veien (målt til rundt 32 km/s av Petersen og
  Peñarrubia 2021).
- **Galaksens beboelige sone:** flytt sola fra 0,5 til 20 kpc fra sentrum og se to kurver dra mot
  hverandre: nok metaller til steinplaneter ([Fe/H] faller 0,06 per kpc utover, og kjempeplaneter
  ødelegger ved høy metallisitet) og rolig nok (supernovaer følger stjernene, skalalengde 2,9 kpc).
  Produktet topper seg rundt sola, en grov modell i ånden av Lineweaver, Fenner og Gibson (2004).
- **Supernovatelleren:** spol fram 100 eller 1000 år og se supernovaer dukke opp i Melkeveien, 1,63
  per hundreår (Rozwadowska m.fl. 2021), i en eksponentiell skive. Tre av fire er kjernekollaps
  (M_V ≈ −16,5), én av fire type Ia (−19,3). Støvet er 1 størrelsesklasse per kpc ved sola og
  tettere innover (33 mot sentrum), og bare de som blir lysere enn 6 sees med øyet. I modellen
  blir rundt 30 % sett; ingen er sett i virkeligheten siden Kepler i 1604.
- **Raske radioglimt:** et fossefallsbilde (64 kanaler, 1,1–1,5 GHz) av et glimt som er smurt ut
  av elektronene på veien, forsinkelse 4,149 ms · DM · (f⁻² − f_topp⁻²). Dra anslaget for DM til
  sveipet står rett og den samlede pulsen er høyest. Tre glimt: FRB 20200428A fra en magnetar i
  Melkeveien (DM 332,7), FRB 20121102A (557, z 0,193) og FRB 20220610A (1458, z 1,016). Avstanden
  anslås med Macquart-relasjonen (rundt 935 per z) og sammenlignes med den målte.
- **Støvet som skjuler sentrum:** en glider for bølgelengden fra fiolett til 21 cm viser hvor mye
  av lyset fra sentrum som kommer gjennom 26 000 lysår med støv: 1 av en billion i synlig lys (30
  størrelsesklasser), rundt 1 av 9 i nær-infrarødt (A_Ks 2,42, Nogueras-Lara m.fl. 2018) og nesten
  alt i radio. Tre potenslover skjøtt sammen, glattet over silikat-toppen ved 10 µm.
- **Pulsarkartet på Pioneer-platen:** de 14 pulsarene fra platen til Pioneer 10 og 11 (Sagan og
  Drake 1972), med dagens periode, oppbremsing, retning og avstand fra ATNF-katalogen (versjon
  2.6.0). Trykk på en linje for perioden i hydrogenenheter (0,704 ns) og i platens totallsskrift
  (| for én, — for null). En glider spoler fram tiden etter oppskytingen, og Krabbepulsarens nye
  periode forteller hvor lenge siden platen ble laget.
- **Vognhjulgalaksen:** en liten galakse (25 milliarder solmasser) skytes rett gjennom en skive
  med 4 000 stjerner (logaritmisk potensial, 200 km/s), sett rett ovenfra. Draget gjør at alle
  stjernene faller innover et øyeblikk og svinger ut igjen, og ringer løper utover som bølger i et
  vann. Der stjernene er presset sammen (60 % flere i en rute enn ved start), tegnes de blå. En
  glider flytter treffpunktet ut fra midten, og da blir ringen skjev. Som Vognhjulgalaksen i
  Billedhuggeren, truffet for rundt 400 millioner år siden.
- **Hør galaksen:** sentrum av Melkeveien fra Spitzer, Hubble og Chandra (NASAs PIA12348, lagret
  i `public/img/galaxies/centre-sound.jpg`) gjort om til lyd, slik Chandra-teamet har gjort siden
  2020. Bildet deles i 160 kolonner og 16 rader, og en linje går over det på 20 sekunder. Hver rad
  er en tone i en pentatonisk skala, og lysstyrken i hvert teleskops farge styrer hvor sterkt det
  teleskopets tone spiller (Web Audio). Hvert teleskop kan slås av og på.
- **Lysforurensning:** samme himmel fra ni steder, Bortle-klasse 9 (Oslo sentrum) til 1
  (Finnmarksvidda en vinternatt). Hver klasse gir den svakeste stjerna øyet ser, og dermed hvor
  mange stjerner som er oppe, N = 10^(0,48·m + 0,83)/2. Tegnet himmel med flere stjerner langs
  Melkeveien, et bånd som blekner og bylys fra horisonten. Falchi m.fl. (2016): over en tredjedel
  av menneskene ser ikke Melkeveien.
- **Sentrum sett fra Norge:** velg et sted eller en breddegrad og se hvor høyt sentrum av
  Melkeveien (deklinasjon −29°) kommer: 90° − |φ − δ|. Fra Oslo bare rundt 1°, nord for 61° aldri.
  Et bånd viser hele Melkeveien fra lengde +180° til −180°, regnet om med den galaktiske nordpolen
  (J2000) og farget etter hvor høyt hver del kan komme.
- **Kast en stjerne ut:** et stjernepar (to solmasser, 0,1 AU fra hverandre) faller inn mot
  Sgr A* (4,3 millioner solmasser). Innenfor tidevannsradien, rundt 13 AU, river hullet dem fra
  hverandre (Hills 1988): den ene blir fanget, og den andre skytes ut med tusenvis av km/s, som
  S5-HVS1 med 1755 km/s. Tre legemer regnet med Runge–Kutta og et skritt som krymper når noe er
  nært. Hvert nytt par snus med den gylne vinkelen, så de går forskjellig.
- **Nattehimmelen når Andromeda kommer:** en logaritmisk glider for avstanden, fra 2,5 til 0,05
  millioner lysår, viser Andromeda over en horisont med fullmånen i samme målestokk. I dag er den
  3,2° bred, rundt seks fullmåner (θ = 2·atan(D/2d), D = 140 000 lysår). Den blir større, men ikke
  lysere per flekk av himmelen. En knapp viser den usynlige glorien av varm gass rundt Andromeda,
  1,3 millioner lysår ut (Lehner m.fl. 2020, Project AMIGA): rundt 60° på himmelen allerede i dag,
  og nærmere enn 1,3 millioner lysår er vi inne i den.
- **Fermi-boblene:** de to boblene av gammastråler over og under sentrum, 25 000 lysår høye, funnet
  i 2010 (Su, Slatyer og Finkbeiner) i dataene fra NASAs Fermi-teleskop, med NASAs bilde. En glider
  for farten de vokste med gir alderen. Den målte farten, rundt 1000 km/s (Fox mfl. 2015), gir
  7,5 millioner år, og boksen viser hva som skjedde på jorda da.
- **Melkeveien i hånda:** krymp Melkeveien til en tallerken, en fotballbane eller Norge på langs,
  og se hvor solsystemet, nærmeste stjerne, Sola, Den store magellanske sky, Andromeda,
  Virgohopen og kanten av det synlige universet havner. Hver lengde holdes opp mot noe kjent. Med
  Melkeveien som tallerken er solsystemet 2,5 nm og Andromeda 6,5 m unna.
- **Melkeveiens vekt:** fire måter å veie Melkeveien på, med anslag og usikkerhet på en
  logaritmisk akse: rotasjonskurven fra Gaia DR3 (Jiao mfl. 2023, rundt 0,2 billioner soler),
  kulehopene (Watkins mfl. 2019, 1,5), de raskeste stjernene (Deason mfl. 2019, 1,0) og
  følgegalaksene (Callingham mfl. 2019, 1,2). Stjerner og gass er rundt 0,06, og boksen viser hvor
  stor andel som da må være mørk materie.
- **For store for tidlig:** JWST fant flere lyssterke galakser tidlig enn modellene ga. En glider
  for rødforskyvningen (6–15) gir universets alder (flat, H₀ = 70, 30 % materie) og hvor
  ultrafiolett lys havner (1 + z ganger lenger, langt inne i infrarødt), og tenner GN-z11,
  JADES-GS-z13-0, JADES-GS-z14-0 og MoM-z14 når de er minst så langt unna.
- **Galakser uten mørk materie:** kulehopene i NGC 1052-DF2 beveger seg bare rundt 8,5 km/s
  (van Dokkum mfl. 2018). En glider for farten gir massen, M = 4σ²R/G (Wolf mfl. 2010) innenfor
  2,2 kpc, sammenlignet med de 2·10⁸ solmassene i stjernene. Ved målt fart er det ikke plass til
  mørk materie. Ved 30 km/s, som er vanlig, trengs det ni ganger mer.
- **Fra Galileo til Gaia:** bildet av Melkeveien gjennom tidene, tegnet fra siden i samme
  målestokk med dagens Melkevei stiplet bak: Galileo (1610), Herschels slipestein (1785),
  Shapleys altfor store galakse (1918), Kapteyns lille linse (1922), støvet til Trumpler (1930) og
  Gaia. Størrelsene på de gamle modellene er omtrentlige.
- **Messiers liste:** alle 110 Messier-objekter i et rutenett. En glider fra 1770 til 1970 viser
  når de kom på lista (45 i 1774, 103 i 1781, 104–110 lagt til 1921–1966), og «Se dem med dagens
  øyne» farger dem etter hva de er: 40 galakser, 29 kulehoper, 26 åpne hoper, tåker og én
  supernovarest.
- **Gaia-Enceladus:** fartsdiagrammet som Gaia ga i 2018, med skiva som går rundt og «pølsa» av
  gamle stjerner som bare går inn og ut (Belokurov mfl. 2018, Helmi mfl. 2018). En knapp
  fremhever dem. Punktene er tegnet for å ligne det virkelige diagrammet. Under står Melkeveiens
  kjente måltider: Kraken/Heracles, Gaia-Enceladus, Sequoia, Sagittarius og de magellanske skyene.
- **Satellittproblemet:** modellene av mørk materie ga i 1999 rundt 500 små haloer rundt en
  galakse som vår, men vi kjente elleve følgesvenner. En glider fra 1930 til 2035 viser hvor mange
  som er funnet (SDSS, DES, Pan-STARRS, HSC, DELVE, rundt 60 i dag) mot de 500, og anslaget på
  noen hundre som har stjerner. Tallene er avrundet, og 2035 er en spådom for Rubin-observatoriet.
- **Bygg en radioantenne:** pek en antenne langs galaktisk lengde og se 21 cm-spekteret fra
  hydrogengassen, med en topp for hver arm langs siktlinja. Farten følger av en flat
  rotasjonskurve (236 km/s, Reid mfl. 2019), v = V₀ sin l (R₀/R − 1). Sveip hele himmelen, så
  tegner kartet over armene seg, slik Oort, Kerr og Westerhout gjorde i 1958. Armene er de samme
  som i «Du er her».
- **Stjernestrømmer:** Sagittarius-dvergen i polar bane rundt Melkeveien (sett fra siden), 60 kpc ut
  og 16 kpc inn. Hver nære passering river løs stjerner som legger seg i strømmer foran og bak den.
  Melkeveien har flat rotasjonskurve (220 km/s), dvergen er 4·10⁸ solmasser, og 1400 stjerner
  regnes med leapfrog. Etter fire passeringer på 3 milliarder år er rundt to tredjedeler revet løs.
- **Solas bølgende bane:** Sola vugger opp og ned gjennom skiva mens den går rundt galaksen.
  Fra høyden i dag (20,8 pc, Bennett og Bovy 2019) og farten oppover (7,25 km/s) og en periode på
  64 millioner år blir utslaget rundt 78 pc, og siste kryssing for knapt 3 millioner år siden. En
  glider fra 500 millioner år siden til 200 millioner år fram viser høyden, rundene, kryssingene og
  hva som skjedde på jorda.
- **Spektroskopet:** spekteret til M87, NGC 4889 i Coma, IC 1101 og kvasaren 3C 273 med linjene
  fra atomene. Dra linjene fra lampa til de passer, og få rødforskyvning, fart og avstand etter
  Hubbles lov (70 km/s per Mpc), sammenlignet med avstanden målt på andre måter. 3C 273 er
  kvasaren Maarten Schmidt forsto i 1963, med hydrogen flyttet 16 % mot rødt.
- **Spiralarmer er trafikkø:** stjerner går rundt med 220 km/s på alle avstander, mens to armer
  snurrer stivt med 25 km/s per kpc (tetthetsbølgen til Lin og Shu, 1964). Stjernene kjører inn i
  armene, bremses i køen og kjører ut igjen, og nye blå stjerner tennes der. Med «Armene er
  stjerner» vikler armene seg opp på noen hundre millioner år. En stjerne 13 000 lysår fra midten
  går gjennom en arm omtrent hvert 100. millioner år, Sola nesten aldri.
- **Synlig mot infrarødt:** Virvelgalaksen i fire paneler fra NASA (PIA23128), fra synlig lys
  til 24 mikrometer. En glider tenner ett panel om gangen og viser bølgelengdene på en
  logaritmisk linjal mot det øyet ser. Varmt støv ved 24 µm er rundt 121 K etter Wiens lov. M82
  vises i røntgen, synlig og infrarødt på én gang (PIA08093). Bildene hentes fra NASA.
- **Ekte bilder fra NASA:** panelet for Melkeveien, en hop eller en nabogalakse med navn
  (Messier, NGC, IC eller et kjent navn) viser bilder og film fra NASA Image and Video Library,
  hentet live som på nivå 2. Dvergene som bare har katalognummer, får ingen, siden søket ville gitt
  bilder av noe annet. `src/scripts/galaxies/pictures.ts`.
- **Fanene Se, Prøv selv, Historie og Fakta:** sidepanelet deler delene i fire faner, som på
  nivå 2 og 3. Faner uten innhold vises ikke.
- **Nabolaget:** alle 869 kjente galakser innenfor omtrent 85 millioner lysår, hver med sin
  egen målte avstand og i sin egen størrelse. Melkeveien med Magellanske skyer, Andromeda,
  Triangelgalaksen og gruppene rundt oss.
- **Det store bildet:** 43 507 galakser over hele himmelen fra 2MASS Redshift Survey, ut til
  rundt 2 milliarder lysår. Galaksene ligger i hoper, vegger og tråder. Virgo, Coma, Perseus,
  Den store attraktoren og de andre hopene er merket.
- **Lysets reise:** tidslinja viser hvor langt lyset har kommet, og hva som skjedde på jorda da
  lyset dro. Lyset fra Andromeda dro omtrent da slekten Homo oppsto, og lyset fra Comahopen 76
  millioner år før den største masseutryddelsen.
- **Grafene:** Hubbles lov (fart mot avstand), avstander, typer og størrelser. I det store
  bildet viser himmelkartet båndet der Melkeveiens støv skjuler galaksene bak.
- **Følgesvennene:** de 29 små galaksene innenfor en million lysår, nærmest først, med én setning
  om de best kjente (Magellanskyene, Skytten-dvergen som rives i stykker nå, Segue 1, Draco,
  Fornax, Leo I) og en skisse av Skytten-strømmen rundt skiva og Magellanstrømmen. Klikk for å
  velge.
- **Hvem kommer mot oss?** I panelet for nabolaget fargelegger knappene galaksene etter farten
  langs synslinja, blå mot oss og rød bort fra oss, sett fra sola eller fra Den lokale gruppen.
  79 av 761 kommer mot sola, men bare 39 mot Den lokale gruppen. Forskjellen er solas egen fart
  rundt Melkeveien: Bodes galakse ser ut til å komme mot oss, men det er vi som farer mot den.
  `src/scripts/galaxies/blueshift.ts`.
- **Mål Hubbles lov selv:** en glidebryter i panelet for nabolaget flytter den stiplede linja i
  Hubble-grafen. Panelet sier hvor langt galaksene mellom 3 og 33 millioner lysår ligger fra linja
  (median) og hvor gammelt universet blir (1/H). Den beste linja (minst avvik) er 66 km/s per
  megaparsec. Knapper for Hubbles eget tall fra 1929 (500, som gjør universet yngre enn jorda),
  Planck (67,4) og SH0ES (73), med Hubble-spenningen. Lenger ut er katalogen ikke komplett, så
  de galaksene er ikke med. `src/scripts/galaxies/hubble-law.ts`.
- **Spol utvidelsen:** i panelet for det store bildet spoler en glidebryter opp til 12 milliarder
  år tilbake, og alle avstandene mellom galaksene krymper med skalafaktoren for den tida (39 %
  for 9,6 milliarder år siden), mens galaksene selv beholder størrelsen. «Spill av» lar
  universet utvide seg fram til i dag. Sentrum kan være Melkeveien, Comahopen eller
  Perseushopen, og bildet er det samme fra alle: det finnes ikke noe midtpunkt.
  `src/scripts/galaxies/expansion.ts`.
- **Rotasjonskurven:** i panelet for nabolaget drar du en stjerne fra 16 000 til 82 000 lysår ut
  fra sentrum i Melkeveien. Den målte farten (Eilers mfl. 2019, Gaia og APOGEE) er nesten flat,
  229 km/s ved sola, mens det vi ser (en bule og en skive, 5,9·10¹⁰ solmasser) bare ville gitt
  105 km/s ytterst. Gapet er den mørke materien: ytterst trengs 3,8 ganger så mye masse.
- **Mål avstanden med en cefeide:** velg en cefeide i Melkeveien, Den store magellanske sky,
  Andromeda eller M100. Stjernen blinker i takt med perioden. Leavitts lov (Benedict mfl. 2007)
  gjør perioden om til hvor sterkt den egentlig lyser, og du drar avstanden til den ville sett
  like svak ut som den gjør. δ Cephei er målt og havner på 960 lysår, mot 887 fra parallaksen.
  For de andre er lysstyrken regnet ut fra avstanden vi kjenner. Med Hubbles V1 i Andromeda og
  hvorfor han fikk 900 000 lysår i 1925.
- **Vei en galakse:** Tully–Fisher. Dra rotasjonsfarten, eller velg Melkeveien, Andromeda,
  Triangelgalaksen, Den store magellanske sky eller dvergen DDO 154 med målt fart. 21-cm-linjen
  tegnes med to horn, og loven til McGaugh (2012) gir vekten av stjernene og gassen: 47 soler per
  (km/s)⁴. Dobbelt så fort er 16 ganger så tungt.
- **Lokalgruppen på én flytur:** en guidet flytur med ti stopp: Melkeveien, Skytten-dvergen,
  Magellanskyene, Barnards galakse, Andromeda, Triangelgalaksen, IC 1613, WLM og til slutt hele
  gruppen. Spill av, eller gå ett stopp av gangen.
- **Himmelen fra Andromeda:** fly til Andromeda eller Triangelgalaksen og se tilbake på
  Melkeveien. En tabell viser hvor store og lyssterke de tre store spiralene ser ut derfra, målt i
  fullmåner og i lysstyrke. Fra Andromeda er Melkeveien en tåke på 3,5, omtrent som Andromeda er
  herfra.
- **Lokalgruppen i bevegelse:** piler i 3D fra hvert medlem innenfor 5 millioner lysår, så lange
  som hvor langt galaksen kommer på en milliard år: blå mot Melkeveien, røde bort. Farten langs
  synslinja er regnet om fra sola til Melkeveiens sentrum. Med de raskeste begge veier.
- **Du er her:** et kart over Melkeveien sett ovenfra, med baren og spiralarmene forenklet
  etter Reid mfl. 2019, og sola i Orionarmen 26 000 lysår fra sentrum. Knapper markerer
  Oriontåken, Ørnetåken, Carinatåken, Dobbelthopen i Perseus og Sgr A*, og hvilken arm de ligger i.
- **Mørk materie-briller:** ta på brillene og se en lilla kule av mørk materie rundt hver
  nabogalakse. Stjernene veies fra K-lyset (0,6 solmasser per sol), haloen som hører til kommer
  fra Moster mfl. 2013, og størrelsen er R200. Melkeveiens og Andromedas haloer fyller over
  halvparten av avstanden mellom dem.
- **Rekordene (Fakta):** størst (Porphyrion, 23 millioner lysår), fjernest (MoM-z14, 280
  millioner år etter Big Bang), nærmest (Skytten-dvergen), mørkest (Segue 1), raskest
  (superspiralene, 570 km/s) og fjernest med blotte øyet (Bodes galakse), hver målt mot
  Melkeveien på en logaritmisk strek.
- **Stjernefødsel nå (Fakta):** en teller over stjernene universet har laget siden du åpnet
  siden, rundt 12 000 i sekundet (Madau og Dickinson 2014, over hele det observerbare universet).
  Sammenlign Melkeveien (en ny stjerne hver 111. dag), Andromeda, Den store magellanske sky,
  Sigargalaksen M82 og Antennene.
- **Leavitt og Hubble (Historie):** en glidebryter fra 1908 til 2025: Leavitts variable stjerner,
  loven i 1912, Hubbles «VAR!» på platen i 1923, Baades dobling i 1952 og Hubble-spenningen. For
  hvert år står det hvor langt unna Andromeda ble trodd å være, og Hubble-konstanten på den tiden.
- **Galaksene i den rekkefølgen vi fant dem (Historie):** dra i året fra 900 til 2025, og
  nabolaget i 3D fylles opp etter året katalogen som ga hver galakse navn kom ut: al-Sufi i 964,
  Messier 1781, NGC 1888, IC 1908, dvergene fra Palomar-platene, og til slutt de svake dvergene
  fra Sloan og radiokartleggingene etter 2005. Mange ble sett før katalogen, så året er en
  seneste dato.
- **Hubble Deep Field 1995 (Historie):** Robert Williams' veddemål: ti dager på en tom flekk
  ved Karlsvogna, og 3 000 galakser. Knapper for HDF 1995, Ultra Deep Field 2004 og eXtreme Deep
  Field 2012, hvert felt tegnet inne i fullmånen, og antallet ganget opp til hele himmelen: 100–200
  milliarder galakser.
- **Aktive galakser (Fakta):** den forente modellen: et svart hull med glødende skive, støvring og
  stråler. Dra synsvinkelen, og det samme blir en blasar, en kvasar eller Seyfert 1, eller en
  radiogalakse eller Seyfert 2. Med knapper til Centaurus A, Circinus og NGC 4945 i nabolaget.
- **Rød og død (Fakta):** nabogalaksene i et diagram over stjerner mot hydrogengass per sol av
  stjerner. Elliptiske, linseformede og sfæroidale galakser, og de med under en hundredel gass,
  regnes som røde og døde. En knapp viser bare dem i 3D.
- **Den store debatten 1920 (Historie):** Shapley mot Curtis 26. april 1920, i fem punkter:
  størrelsen, sola, spiraltåkene, novaen i 1885 og van Maanens snurr. Hva hver sa, hva vi vet i
  dag og hvem som fikk rett. Curtis vant 3–1 med én uavgjort, men Shapley vant det som varte
  lengst: sola er ikke i midten.
- **Bygg en galakse:** dra i bulen og gassen som er igjen, og trykk på «Stor kollisjon». Ut
  kommer en type på stemmegaffelen (E, S0, Sa, Sb, Sc eller uregelmessig), tegnet med armer, unge
  blå stjerner og rosa gasskyer, og et ekte eksempel: M87, Spindelgalaksen, Sombreroen, Andromeda,
  Triangelgalaksen eller Den store magellanske sky.
- **Tell galaksene:** et tegnet dypfelt et halvt bueminutt bredt, med like mange galakser per
  flate som Hubble Ultra Deep Field. Klikk galaksene i den gule ruta, og tellingen ganges opp til
  hele bildet og hele himmelen. «Vis fasit» viser dem du ikke fant.
- **Kollider to galakser selv:** Toomre-forsøket fra 1972 i 2D. To galakser er punktmasser med
  en skive av stjerner rundt, som kjenner tyngden fra begge, og de suser forbi hverandre på en
  parabel. Velg nærmeste avstand og om skivene snurrer samme vei som banen eller motsatt. Samme
  vei gir lange tidevannshaler, som i Antennene og Musene. Motsatt vei gir nesten ingen.
- **Det galaktiske året:** sola bruker omtrent 220 millioner år på én runde rundt Melkeveien. En
  glidebryter spoler tilbake til jorda ble til (20 runder), sola flytter seg bakover i banen, og
  panelet sier hva som skjedde på jorda nærmest den tiden: dinosaurene, den kambriske
  eksplosjonen, snøballjorda, oksygenet, de eldste sporene etter liv.
- **Stemmegaffelen:** Hubbles sortering etter form tegnet som en gaffel i begge panelene, med
  elliptiske på skaftet, linseformede der det deler seg, spiraler med og uten bjelke på grenene
  og de irregulære for seg. Hver del er en knapp som viser bare den typen (som forklaringen), med
  antall. Merknaden forteller at Hubble tok feil om utviklingen, og at katalogene ikke skiller
  spiraler med og uten bjelke. `src/scripts/galaxies/tuning-fork.ts`.
- **Kollisjonen med Andromeda (K):** en forenklet simulering av hva som kan skje når Andromeda
  kommer. To galakser med haloer av mørk materie som bremser hverandre (dynamisk friksjon), og
  14 000 stjerner som testpartikler, Sola med. Andromedas fart sidelengs er det store ukjente:
  med Hubble-målingen (17 km/s) møtes skivene om 4,1 milliarder år og smelter sammen om 4,9;
  med Gaia-målingen (76 km/s) passerer de hverandre 612 000 lysår unna om 5,1 milliarder år og
  smelter sammen om 9,6. Panelet sier ærlig at Sawala mfl. (2025) gir omtrent 50 % sjanse for
  sammenstøt innen ti milliarder år, og at M33 og Den store magellanske sky ikke er med.
  Knappen ligger i Andromedas dossier og i panelet for nabolaget.
- **Lenker:** `galaxies.html#select=Andromeda Galaxy`, `#mode=survey`,
  `#mode=survey&select=cluster:Coma Cluster`, `#collision=17` (eller `76`).

![Det store bildet: 43 507 galakser, med hopene merket](public/img/screens/galaxies-large-scale.jpg)

## Nivå 5: hopene

![Shapley-superhopen låst: 24 hoper, 700 millioner lysår unna](public/img/screens/clusters-shapley.jpg)

- **Fanene:** panelet er delt i Se, Prøv selv, Historie og Fakta, som på nivå 2–4.
  `src/scripts/cosmos/groups.ts`.
- **Gudsfingrene:** i panelet for en nær hop en tynn skive av 2MRS rundt hopen, sett fra siden
  med jorda under. Avstanden fra rødforskyvningen strekker hopen til en finger som peker mot oss
  (Coma: 25 ganger så lang som bred). En bryter viser hopen rund, slik den trolig ligger.
  `src/scripts/cosmos/fingers.ts`.
- **Perseus synger:** i oversikten over hopene lydbølgene i gassen i Perseushopen (Fabian mfl.
  2003): en b, 57 oktaver under b-en over midterste C, én svingning på 9,8 millioner år. Løft
  tonen oktav for oktav langs en linjal med ett år, ett døgn og 1 Hz; fra oktav 53 kan øret høre
  den, og knappen spiller den, laget i nettleseren. `src/scripts/cosmos/perseus.ts`.
- **Skyggen i bakgrunnsstrålingen:** dra en hop fra z = 0,05 til 2. Røntgenlyset per flate
  faller som (1+z)⁻⁴ (12 % ved z = 0,8), mens skyggen den kaster i bakgrunnsstrålingen
  (Sunyaev–Zeldovich) er like dyp. Fra katalogen: hopene bare Planck fant ligger på z = 0,32 i
  midten, røntgenhopene på 0,14. `src/scripts/cosmos/sz.ts`.
- **Maneter i hopen:** slipp en galakse som Melkeveien gjennom gassen i en hop som Coma
  (β-modell). Gass rives av der motvinden ρv² presser hardere enn galaksen holder (Gunn og Gott
  1972), og blir haler bak galaksen der nye stjerner tennes. Velg farten; ved 1 500 km/s er
  tre firedeler av gassen borte når galaksen er nær midten. Halene er tegnet, ikke regnet ut.
  `src/scripts/cosmos/jellyfish.ts`.
- **Hvor varm er hopen?** dra i spredningen i fart, eller velg Fornax, Virgo, Perseus, Coma eller
  El Gordo. kT ≈ μ·m<sub>p</sub>·σ² gir temperaturen (Coma: 74 millioner grader, målt 95), et
  termometer med sola til sammenligning, og bølgelengden gassen lyser med: røntgen.
  `src/scripts/cosmos/heat.ts`.
- **Den store attraktoren:** i oversikten over superhopene (Historie) de 4 196 galaksene fra 2MRS
  bak Melkeveiens bånd mot Centaurus, mellom 2 000 og 7 000 km/s. I synlig lys, med støv lagt på,
  er 2 428 igjen og båndet nesten tomt, slik «de sju samuraiene» hadde det i 1986. I infrarødt
  dukker Norma-hopen opp ved båndet, funnet av Kraan-Korteweg mfl. i 1996.
  `src/scripts/cosmos/attractor.ts`.
- **Kakestykket fra 1986:** galaksene fra 2MRS tegnet som de Lapparent, Geller og Huchra gjorde,
  i en vifte fra 8 til 17 timer i rektascensjon og ut til 12 000 km/s, med oss i spissen. Ved
  deklinasjon 25–35° står pinnemannen med Comahopen som kropp (1 301 galakser); glidebryteren
  flytter skiva over himmelen. `src/scripts/cosmos/cfa.ts`.
- **Bundet eller ikke?** velg Lokalgruppen, Virgo, Coma eller Laniakea, eller dra i masse og
  radius. Grensen for å holde sammen mot den mørke energien er R<sub>max</sub> = (3GM/Λc²)<sup>⅓</sup>
  (Pavlidou og Tomaras 2014). Gruppene og hopene er bundet; Laniakea (10<sup>17</sup> solmasser,
  261 millioner lysår i radius, grensen 168) er det ikke. `src/scripts/cosmos/bound.ts`.
- **Røntgen mot synlig lys:** Abell 1689 fra Hubble og Chandra, samme felt oppå hverandre. Dra fra
  galaksene og buene i synlig lys til den varme gassen i røntgen. Bildene ligger i
  `public/img/clusters/`. `src/scripts/cosmos/xray.ts`.
- **Hva en hop består av:** en hop på 10<sup>15</sup> solmasser i samme stolpe som oppskriften på
  nivå 4: mørk materie 85 %, varm gass 13 %, stjerner i galaksene 1,5 %, stjerner mellom
  galaksene 0,5 %, kald gass og svarte hull. Zoom inn, så fyller resten stolpen.
  `src/scripts/cosmos/cluster-recipe.ts` (stolpen er `partsOut` i `galaxies/recipe.ts`).
- **Farten vår gjennom universet:** hele himmelen i galaktiske koordinater med dipolen i
  bakgrunnsstrålingen, varm foran og kald bak, for sola (369,8 km/s, 3,36 tusendels grader,
  Planck 2018) og Lokalgruppen (620 km/s), og uten bevegelsen. Oppdelingen av de 620 km/s etter
  Tully mfl. 2008. `src/scripts/cosmos/dipole.ts`.
- **Hopen på himmelen:** i panelet for hver hop med målt masse hvor bred den er på himmelen (to
  ganger r<sub>500</sub> fra massen), tegnet ved siden av fullmånen, og hvor høyt den står over
  Oslo. Virgo er 5,5° (11 fullmåner), Coma 1,3°, og Fornax kommer aldri over horisonten.
  `src/scripts/cosmos/sky-size.ts`.
- **Hopenes historie:** en tidslinje fra Messiers «tåker» i Jomfruen (1781) via Zwicky, Abell,
  Uhuru, Sunyaev og Zeldovitsj, de første buene, Perseus, Kulehopen, Laniakea og Planck til
  eROSITA (2024), med hvor mange hoper katalogene kjente: 2 712, 4 073 og 12 247.
  `src/scripts/cosmos/cluster-history.ts`.
- **Slik ble Laniakea funnet:** i oversikten over superhopene (Historie) strømlinjer i det
  supergalaktiske planet, 320 Mpc på tvers, som følger tyngden fra hopene med målt masse (utjevnet
  over 20 Mpc) nedover til de står stille. Linjene farges etter hvilken tung hop de ender ved, og
  vår egen strøm ender ved Centaurus, rett ved Den store attraktoren, som i Tully mfl. 2014. En
  leke-versjon: galaksene og tomrommene er ikke med. `src/scripts/cosmos/laniakea.ts`.
- **Kannibalen i midten:** velg masse og avstand for en galakse i en hop som Coma, og se den
  spiralere inn mot kjempegalaksen i midten, bremset av dynamisk friksjon (Binney og Tremaine).
  10<sup>12</sup> solmasser fra 100 kpc blir spist på 1,2 milliarder år; lette galakser langt ute
  slipper unna. `src/scripts/cosmos/cannibal.ts`.
- **Fra blå til rød:** hundre galakser etter form, fra tomt rom (70 spiraler) til midten av en rik
  hop (12 spiraler, resten elliptiske og S0), etter Dressler 1980. `src/scripts/cosmos/dressler.ts`.
- **Det største vi vet om:** åtte strukturer som stolper, fra Den store muren (0,5 milliarder lysår)
  og Laniakea til Den store ringen, Sloans store mur, Quipu, Den kjempestore buen, Huge-LQG og
  Herkules–Nordkronen-muren (10 milliarder lysår), mot grensen der universet skal se jevnt ut
  (1,2 milliarder lysår, Yadav mfl. 2010). Trykk på en stolpe for historien. `src/scripts/cosmos/largest.ts`.
- **eROSITA-himmelen:** de 12 247 hopene og gruppene eROSITA fant i den tyske halvdelen av himmelen
  (eRASS1, Bulbul mfl. 2024), tegnet her fra katalogen på hele himmelen, blå nær og røde langt
  unna. Dra ut i rødforskyvning (ut til z = 0,24: 4 863). Hentes med
  `node pipeline/cosmos.ts fetch erass1` til `public/data/cosmos/erass1.json`, og lastes først når
  boksen vises. `src/scripts/cosmos/erosita.ts`.
- **Galaksehopene:** 6 689 hoper over hele himmelen. 1 743 er funnet med røntgenstråling fra den
  varme gassen mellom galaksene (MCXC), 543 til av Planck fra skyggen de kaster i
  bakgrunnsstrålingen, og 4 403 til er Abells hoper, talt fra fotografiske plater. 2 286 har
  målt masse. Coma, Virgo, Perseus, Kulehopen, El Gordo og de andre kjente har navn og
  Wikipedia-tekst.
- **Superhopene:** 601 superhoper fra Main SuperCluster Catalogue, tegnet som linjer fra hver hop
  til midten. Laniakea, vår egen superhop, er merket. Shapley-superhopen har 24 hoper.
- **Vei hopen som Zwicky:** i panelet for en nær hop (49 hoper, med Comahopen i oversikten)
  ligger de lyseste galaksene fra 2MRS innenfor 5 millioner lysår, blå mot oss og røde bort fra
  oss. Spredningen i fart (Coma: 1 008 km/s) gir massen med virialteoremet, lyset i infrarødt gir
  stjernene. Dra i massen: med bare stjernene flyr galaksene av gårde (55 av 67 i Coma), med det
  farten krever (281 ganger stjernene) blir de. Slik oppdaget Zwicky mørk materie i 1933.
  `src/scripts/cosmos/zwicky.ts`.
- **Kulehopen:** i oversikten over hopene kjører en glidebryter sammenstøtet i 1E 0657-56: en liten
  hop skyter gjennom en stor, gassen (rosa, røntgen) bremser i midten, mens massen fra linsingen
  (blå) følger galaksene videre. Tegnet etter Clowe mfl. 2006. Det beste beviset for mørk materie.
- **Gravitasjonslinse:** i panelet for en tung hop med rødforskyvning over 0,1 viser et lite
  bilde galakser langt bak, bøyd av massen. Dra den blå galaksen bak hopen, så blir den til buer,
  og til en Einstein-ring rett bak. Hver piksel spores tilbake gjennom linsen (en isoterm kule,
  massen fra katalogen), og en glidebryter endrer massen. Abell 1689 gir 29″ (målt er rundt 45″,
  fordi ekte hoper er tettere i midten). `src/scripts/cosmos/lens.ts`.
- **Bygg den kosmiske veven:** i oversikten over superhopene en leke-simulering i 2D: 500 klumper
  starter nesten jevnt med små krusninger, tyngdekraften drar dem sammen og utvidelsen holder
  igjen. Med mørk materie ligger 73 % i klumper i dag, med bare vanlig stoff (en sjettedel av
  massen) 7 %. Illustrasjon, ikke en ekte kosmologisk simulering.
- **Tomrommet:** Boötes-tomrommet, 330 millioner lysår på tvers med omtrent 60 galakser der vanlig
  rom har 2 000, tegnet side om side. Fra midten ville den nærmeste store galaksen hatt
  størrelsesklasse 12, langt under det øyet ser (6,5).
- **Din kosmiske adresse:** i panelet for superhopene står adressen vår som på et brev, fra Jorda
  via Solsystemet, Orion-armen, Melkeveien, Den lokale gruppen, Virgo-superhopen og Laniakea til
  det observerbare universet. Hvert ledd har størrelse, hva det rommer, hvor mange ganger større
  det er enn det forrige, en logaritmisk stolpe og en knapp til nivået der det vises.
  `src/scripts/cosmos/address.ts`.
- **Galaksene fra nivå 4** ligger under som et svakt slør og blir tydeligere når du flyr inn.
- **Grafene:** masse mot avstand, massefordelingen, lysets reisetid, kildene, og størrelse og
  antall hoper i superhopene.
- **Lenker:** `clusters.html#select=Coma Cluster`, `#mode=superclusters`,
  `#mode=superclusters&select=super:Shapley Supercluster`.

## Nivå 6: universet

![Det observerbare universet: bakgrunnsstrålingen ytterst, kvasarene innenfor](public/img/screens/universe.jpg)

- **Kanten:** universet er 13,8 milliarder år gammelt, men kanten av det vi kan se er 46
  milliarder lysår unna, fordi rommet har utvidet seg mens lyset var på vei. Alle avstander er
  der tingene er nå.
- **Bakgrunnsstrålingen** ytterst, 45,3 milliarder lysår unna: lyset fra da universet var 372 000
  år gammelt, kartlagt av WMAP.
- **Kvasarene:** 150 000 av 750 369 fra Sloan Digital Sky Survey, med alle 657 bortenfor z = 5.
  Den fjerneste i katalogen er på z = 7,02.
- **Landemerker:** JADES-GS-z14-0 og GN-z11, blant de fjerneste galaksene som er målt,
  kvasarene J0313−1806 og ULAS J1342+0928, og retningen til Hubble Ultra Deep Field.
- **Lysets reise:** spol tiden, så ser du bare det lyset som har nådd oss fram til da, og hva
  som skjedde i universet.
- **Reis bakover i rødforskyvning:** en glidebryter for z fra i dag til bakgrunnsstrålingen
  (z = 1 090), med knapper for landemerkene og da sola ble født. Panelet viser hvor lenge lyset
  har reist, hvor gammelt universet var, hvor langt unna kilden var da og er nå, hvor mye mindre
  universet var, hvor varm bakgrunnsstrålingen var (rundt z = 100 mellom frysepunktet og
  kokepunktet for vann), hvilken bølgelengde grønt lys har fått, og hvor mye raskere enn lyset
  kilden fjerner seg nå. En gul ring i rommet er der kilden er nå, en blå der den var.
  `src/scripts/cosmos/redshift.ts`.
- **Skogen foran kvasarene:** spekteret til en kvasar med en glidebryter for rødforskyvningen. Hver
  sky av hydrogen på veien tar en bit ved Lyman-alfa, og bortenfor z ≈ 6 smelter skogen sammen til et
  svart trau (Gunn og Peterson 1965, sett i 2001). Spekteret er tegnet: snittet følger målingene
  (Faucher-Giguère mfl. 2008), duppene er tilfeldige rundt det. `src/scripts/cosmos/lyman.ts`.
- **Den mørke tidsalderen og de første stjernene:** spol fra bakgrunnsstrålingen til 1,2 milliarder
  år: nøytral gass, de første stjernene, og bobler av ionisert gass som vokser til de fyller alt.
  Andelen følger Plancks modell (halvveis ved z = 7,7); boblene er en illustrasjon. Med 21
  cm-signalet (EDGES 2018 mot SARAS 3 2022). `src/scripts/cosmos/dark-ages.ts`.
- **Et sandkorn på armlengdes avstand:** Hubble Ultra Deep Field (Beckwith mfl. 2006) er 3,3
  bueminutter på hver side, rundt en tidel av bredden til fullmånen, og et sandkorn på 0,7 mm holdt på
  armlengdes avstand dekker det. Likevel var det rundt 10 000 galakser der. Himmelen rommer 13,5
  millioner slike felt, så rundt 140 milliarder galakser like dypt. Med Conselice mfl. 2016 (2
  billioner med de svakeste) og New Horizons (Lauer mfl. 2021, færre). `src/scripts/cosmos/deep-field.ts`.
- **En perfekt svart kropp:** de 43 punktene COBE FIRAS målte i spekteret til bakgrunnsstrålingen
  (Fixsen mfl. 1996, NASA LAMBDA), mot kurven for en svart kropp med temperaturen på glidebryter.
  Ved 2,725 K ligger alle på kurven, ingen mer enn 2,5 standardavvik unna, og målefeilen er rundt 1
  av 18 000 av toppen. Feilstolpene er tegnet 400 ganger større. Med Penzias og Wilsons 3,5 K.
  `src/scripts/cosmos/blackbody.ts`.
- **Supernovaene som avslørte akselerasjonen:** Hubble-diagrammet for 1 466 type Ia-supernovaer
  fra Pantheon+ (Scolnic mfl. 2022, Brout mfl. 2022), tegnet mot et tomt univers. En glidebryter for
  andelen mørk energi i et flatt univers; kurven flyttes opp og ned til den passer best, så det er
  formen som avgjør. Best passer 64,5 % (regnet bare med feilen til hver supernova, ikke de felles),
  og uten mørk energi bommer kurven tydelig. Ved z = 0,5 lyser en supernova 28 % svakere enn hvis
  utvidelsen bremset. Hentes med `node pipeline/cosmos.ts fetch pantheon` til
  `public/data/cosmos/supernovae.json`. `src/scripts/cosmos/supernovae.ts`.
- **Inflasjonen og horisontproblemet:** da bakgrunnsstrålingen ble sendt ut, hadde lyset bare rukket
  280 megaparsec, 1,2 grader på himmelen herfra, så himmelen består av rundt 31 000 flekker som aldri
  hadde hatt kontakt. En glidebryter for hvor mange doblinger med e inflasjonen ga; ved rundt 60 var
  alt vi ser én gang ett område. Tegningen er en illustrasjon. `src/scripts/cosmos/inflation.ts`.
- **Standardlinjalen:** lydbølgene som frøs fast 380 000 år etter Big Bang, 147 megaparsec (480
  millioner lysår), målt som linjal av DESI ved fem rødforskyvninger (DESI 2024, første år, D_M/r_d).
  Prikkene er delt på Plancks spådom. En glidebryter for andelen stoff i et flatt univers; skalaen er
  fri, så formen avgjør. Best passer 27,5 % stoff, og et univers av bare stoff bommer med 7
  standardavvik. Ved z = 0,5 er ringen 4,3 grader i radius. `src/scripts/cosmos/bao.ts`.
- **De tre første minuttene:** hvor mye helium, deuterium og litium som ble laget i de første
  minuttene, mot mengden vanlig stoff per foton (η), med tilnærmingene til Steigman (2012) og
  målingene (Aver mfl. 2021, Cooke mfl. 2018, Sbordone mfl. 2010). Ved Plancks verdi passer helium og
  deuterium, mens litium er tre ganger for mye: litiumproblemet. `src/scripts/cosmos/bbn.ts`.
- **Fjerne galakser ser større ut:** en galakse like stor som Melkeveien ser minst ut ved z ≈ 1,6
  (3,5 buesekunder). Lenger ut blir den større igjen, fordi vinkelen avgjøres av hvor langt unna den
  var da lyset dro: avstanden nå delt på 1 + z. Ved GN-z11 ser den dobbelt så stor ut, og da
  bakgrunnsstrålingen ble sendt ut, var det synlige universet bare rundt 41 millioner lysår unna oss.
  `src/scripts/cosmos/angular.ts`.
- **Tiden går saktere der ute:** lyskurven til en supernova nær og ved rødforskyvningen du velger.
  Alt kommer strukket med 1 + z, også blinkene: målt med supernovaer (Goldhaber mfl. 2001, Blondin
  mfl. 2008, DES 2024) og kvasarer (Lewis og Brewer 2023). Lyskurven er en enkel form.
  `src/scripts/cosmos/slow-time.ts`.
- **Grensen vi aldri når:** lys vi sender i dag, når aldri lenger enn til galakser som nå er 16,6
  milliarder lysår unna (den kosmiske hendelseshorisonten, z ≈ 1,85), fordi mørk energi får
  rommet til å vokse stadig fortere. Tre kuler i rommet: der farten er lik lysfarten nå (14,5),
  grensen (rød) og et lyssignal (grønt) som «Send et lyssignal» følger 100 milliarder år fram.
  95 % av galaksene vi ser, og 63 693 av kvasarene på kartet, når vi aldri.
  `src/scripts/cosmos/horizon.ts`.
- **Framtida:** spol opp til 150 milliarder år fram. Kula viser hvor langt ut en galakse kan være
  og fortsatt sende oss nytt lys, og den krymper: om 54 milliarder år er det 730 millioner lysår,
  om 103 milliarder år 41 millioner lysår (Virgohopen er ute), og til slutt er bare vår egen
  gruppe igjen. Det som er utenfor, dempes, og bakgrunnsstrålingen blekner mens den kjølnes
  (0,11 K om 54 milliarder år). Med Andromeda, sola som rød kjempe og hvit dverg.
  `src/scripts/cosmos/future.ts`.
- **Lag ditt eget univers:** glidebrytere for stoff, mørk energi og Hubble-konstanten, og
  Friedmann-likningene gir alderen, formen på rommet, slutten (Big Crunch eller evig vekst) og om
  det finnes tid til stjerner. Med nok mørk energi var det aldri noe Big Bang. Kurven for størrelsen
  vises ved siden av vår egen.
- **Flekkene i bakgrunnsstrålingen:** et forenklet spekter med to glidebrytere, vanlig stoff og
  alt til sammen. Mer vanlig stoff gjør annenhver topp høyere, et lukket rom flytter toppene og gjør
  flekkene større. Prøv å treffe Plancks fem topper (prikkene). En lærermodell med én bølge og én
  demping, ikke en ekte utregning.
- **Hvorfor er natta mørk?** Olbers' paradoks: i et uendelig og evig univers ville hver siktlinje
  ende på en stjerne. En glidebryter for hvor langt vi ser (10⁹ til 10²⁷ lysår) fyller en bit av
  himmelen med stjerneoverflate: med en milliard stjerner per kubikk-megaparsec må en siktlinje gå
  2·10²⁴ lysår før den treffer en, mens vi bare ser 1,4·10¹⁰ lysår, så 7·10⁻¹³ % av himmelen er
  dekket. Med Olbers (1823) og Poes svar (1848). `src/scripts/cosmos/olbers.ts`.
- **Fanene:** panelet er delt i Se, Prøv selv, Historie og Fakta, som på de andre nivåene.
  `src/scripts/cosmos/universe-groups.ts`.
- **Hva universet er laget av, gjennom tiden:** lys, nøytrinoer, vanlig stoff, mørk materie og mørk
  energi fra første sekund til 100 milliarder år fram. Lyset tynnes ut fortest, så stoffet, og mørk
  energi ikke i det hele tatt: lyset veide mest de første 51 000 årene, stoffet til for 3,6
  milliarder år siden, og mørk energi siden. Planck 2018. `src/scripts/cosmos/recipe-time.ts`.
- **Slik fant vi ut av universet:** tidslinje med 18 steg fra Sliphers rødforskyvninger i 1912 via
  Lemaître, Hubble, Zwicky, Alpher og Gamow, Hoyles «Big Bang», Penzias og Wilson, Rubin, Guth, COBE,
  supernovaene i 1998, WMAP, standardlinjalen og Planck til James Webb og DESI i 2024.
  `src/scripts/cosmos/universe-story.ts`.
- **Hvor stort er universet utenfor det vi ser?** Hvis rommet krummer seg tilbake på seg selv, er
  universet endelig. Planck med BAO måler krumningen til Ω_k = 0,0007 ± 0,0019, så et lukket univers må
  være minst 800 ganger så stort som det vi ser; er rommet flatt eller åpent, kan det være uendelig.
  En glidebryter for krumningen. `src/scripts/cosmos/beyond.ts`.
- **Det fjerneste du kan se med øyet:** en glidebryter for hvor mørk himmelen er, fra byen til den
  mørkeste fjellhimmelen. Fra byen ser du ingen andre galakser; fra landet Andromeda (2,5 millioner
  år gammelt lys), under svært mørk himmel Triangelgalaksen, og for de skarpeste øynene Bodes galakse
  (12 millioner år). Gammaglimtet GRB 080319B var synlig i et halvt minutt i 2008, lys som hadde reist
  i 7,5 milliarder år. Tersklene er avrundet. `src/scripts/cosmos/naked-eye.ts`.
- **Hvor tomt er universet?** Alt i universet smurt jevnt utover er massen av 5,1 protoner per
  kubikkmeter (den kritiske tettheten med Planck 2018), og det vanlige stoffet bare et kvart proton:
  ett i en kube på 1,6 meter. Mot vann, luft, det beste vakuumet på jorda, solvinden og gassen mellom
  stjernene og mellom galaksene. `src/scripts/cosmos/emptiness.ts`.
- **Hvor mye vokser rommet hos deg?** Rommet vokser med 1 del av 14,5 milliarder i året. Hvis det
  fikk dra i alt, ville du blitt et atom bredere hvert år og Månen 2,7 cm lenger unna. Men det som
  holdes sammen, deg, jorda, solsystemet, Melkeveien og Den lokale gruppen, holder seg like stort;
  først til Virgohopen vinner rommet. `src/scripts/cosmos/expand-here.ts`.
- **Støyen i hornantennen:** Penzias og Wilsons 6,7 K i 1965, del for del: lufta 2,3 K, antenna selv
  0,8 K, bakken bak 0,1 K og duene, som ikke forklarte noe. Igjen er 3,5 ± 1,0 K, like sterkt i alle
  retninger hele året: bakgrunnsstrålingen. Med Dicke i Princeton. Tallene er fra artikkelen deres
  (*ApJ* 142, 419). `src/scripts/cosmos/horn.ts`.
- **Lagene** (galakser, hoper, kvasarer, bakgrunnsstrålingen) slås av og på øverst til høyre.
- **Grafene:** avstand og lysets reisetid mot rødforskyvning, hva vi ser og hvor langt ut,
  kvasarenes rødforskyvning og hvor på himmelen de er.
- **Lenker:** `universe.html#select=GN-z11`, `#select=cmb`.

Sola på nivå 2 har kokende overflate og korona, og kometer nær sola får hale rett bort fra den.

![Sola på nært hold, med korona](public/img/screens/sun.jpg)

## Svarte hull

![Sagittarius A*: skyggen, ringen og banene til stjernene rundt, bøyd av hullet](public/img/screens/black-holes-sgr-a.jpg)

- **Fanene:** panelet er delt i Se, Prøv selv, Historie og Fakta, som på nivåene.
  `src/scripts/black-holes/groups.ts`.
- **Sagittarius A\*:** et svart hull på 4,3 millioner solmasser, 27 000 lysår unna. De 39
  stjernene rundt det går i banene som er målt gjennom 25 år. S2 går rundt på 16 år, kommer
  121 AU fra hullet (tre ganger Plutos avstand fra sola) og når 2,6 % av lysfarten. Fly inn
  (`H`), og lyset fra stjernene bak bøyes rundt skyggen. Nær hullet følger hver piksel
  lysstrålen sin nøyaktig gjennom det krumme rommet (Schwarzschild), også stråler som går
  rundt hullet og kommer tilbake. Det som ligger bak kameraet, hentes fra et kubekart av
  scenen. Knappen **Glødende skive** viser en akkresjonsskive som illustrasjon: baksiden
  løftes over hullet, og siden som kommer mot deg, lyser sterkest (Doppler). Sagittarius A\*
  har ingen slik skive, og det står i panelet. Lenke: `black-holes.html#select=Sgr A*&disk=1`.
- **Kast noe inn:** i panelet for Sagittarius A\* senkes en klokke og en person mot hullet. En
  glidebryter (fra 1 000 ganger horisonten og helt inn) gjør at klokka tikker saktere og blir
  rødere sett utenfra, til den stopper ved horisonten, og personen strekkes. Knapper for et lite
  hull på 10 solmasser (personen rives i stykker 3 750 km utenfor horisonten), Sgr A\* (du kommer
  inn i ett stykke, og fra horisonten til midten tar det høyst 67 sekunder) og M87\*.
  `src/scripts/black-holes/fall.ts`.
- **Gjør det om til et svart hull:** velg deg selv, Mount Everest, Månen, Jorda eller Sola, eller
  dra i massen fra 1 kg til 10⁴⁰ kg. Panelet viser hvor stort hullet blir (Jorda: 1,8 cm, som en
  klinkekule), Hawking-temperaturen og hvor lenge det varer før det har strålt seg bort (deg: 3·10⁻¹¹
  sekunder; Sola: 2·10⁶⁷ år). Store hull er kaldere enn bakgrunnsstrålingen og vokser i stedet.
  `src/scripts/black-holes/squeeze.ts`.
- **Fra mørk stjerne til bilde:** en tidslinje i 16 steg under Historie, fra Michells mørke stjerner
  (1783) og Schwarzschild (1916) via Cygnus X-1, Hawking, S2 og LIGO til bildene av M87* (2019) og
  Sgr A* (2022). `src/scripts/black-holes/story.ts`.
- **Hvor mange finnes det?** Rundt 100 millioner i Melkeveien og 40 trillioner i det synlige universet
  (Sicilia mfl. 2022), mot de kjente fra dataene på siden. En glidebryter for hvor mange Melkeveien har,
  gir hvor nær det nærmeste trolig er: rundt 40 lysår, mens det nærmeste kjente er 1 560.
  `src/scripts/black-holes/census.ts`.
- **Hvis sola ble et svart hull:** bytt sola med et hull med samme masse (5,9 km på tvers). Planetene
  går videre i de samme banene, vi merker det først etter 8 min 20 s, jorda fryser, og hullet bøyer
  stjernelyset innenfor 41 buesekunder. `src/scripts/black-holes/sun-hole.ts`.
- **De største og de minste:** ni hull på en log-skala, fra TON 618 og Holm 15A (rundt 40 milliarder
  solmasser) via M87*, Sgr A*, GW231123, Gaia BH3 og Cygnus X-1 til GW230529 (3,6). Trykk på et hull
  for å se hvor stor horisonten er: fra 21 km til 26 ganger Neptuns bane.
  `src/scripts/black-holes/extremes.ts`.
- **Michells mørke stjerne:** under Historie. Gjør sola større med samme tetthet, slik John Michell
  gjorde i 1783 (lyset slipper ikke ut fra 485 solradier, han sa 500), eller klem den sammen med samme
  masse (fra 2,95 km, nøyaktig Schwarzschild-radien). En lysprikk skytes opp og faller tilbake, slik
  Newton ville sagt. `src/scripts/black-holes/michell.ts`.
- **Hull og galakse vokser sammen:** massen til hullet mot farten til stjernene rundt midten av
  galaksen (σ) for 203 galakser fra van den Bosch (2016), med Kormendy og Ho (2013) som linje og
  Melkeveien markert. Trykk på en galakse for å se hvor langt den ligger fra linja. σ er nå med i
  `galaxies.json` (`logSigma`). `src/scripts/black-holes/msigma.ts`.
- **Sgr A\* blusser:** en varm flekk går rundt hullet, som GRAVITY så i 2018 (rundt 45 minutter, rett
  utenfor den innerste stabile banen). Flekken lyser sterkere når den kommer mot oss, og lyskurven
  ved siden av følger den. Glidebryter for hvor langt ut, og knapper for nesten ovenfra og fra siden.
  `src/scripts/black-holes/flares.ts`.
- **M87\* ved siden av Sgr A\*:** de to svarte hullene Event Horizon Telescope har tatt bilde av, tegnet
  slik vi ser dem på himmelen (51,8 og 42 µas) og i ekte størrelse, der ringen til M87\* er 667 AU
  og Sgr A\* er en prikk innenfor Plutos bane.
- **Baner nær hullet:** to glidebrytere setter en stein i bane (start og fart sideveis), og
  banelikningen for et hull som ikke spinner tegner banen ved siden av Newtons. Nær hullet dreier
  banen seg for hver runde (en rosett), innenfor den innerste stabile banen (3 Schwarzschild-radier)
  spiraler den inn, og med for lite fart faller den gjennom horisonten.
- **Skyt en lysstråle:** sikt en stråle forbi hullet, med knapper for én og tre runder. Den bøyes
  litt langt ute, går rundt hullet nær fotonsfæren (1,5 Rs) og faller inn hvis den sikter nærmere
  enn 2,6 Rs. Derfor er skyggen 2,6 ganger så stor som horisonten. Glidebryteren er finest rundt
  kanten. `src/scripts/black-holes/light.ts`.
- **Et teleskop like stort som jorda:** slå av og på teleskopene i Event Horizon Telescope (de fra
  2017, pluss GLT og NOEMA som kom senere). Sporene i uv-planet regnes fra hvor teleskopene står og
  hvordan M87 går over himmelen, og ringen til M87* smøres ut så mye som de lengste grunnlinjene
  tillater: 25 × 37 µas med teleskopene fra 2017, mot 42 µas for ringen. Sydpolen ser aldri M87.
  `src/scripts/black-holes/eht.ts`.
- **Fortere enn lyset?** Glidebrytere for farten til en klump i strålen og vinkelen fra siktlinja,
  med knapper for M87 (rundt 6 ganger lysfarten, som Hubble så), 3C 279 (rundt 20) og sett fra siden.
  Til venstre geometrien, til høyre klumpen på himmelen mot en lysprikk. `src/scripts/black-holes/jets.ts`.
- **Hvordan rakk de å bli så store?** Et frø (100 solmasser fra en av de første stjernene, eller
  100 000 fra en gassky som falt rett sammen) vokser ved Eddington-grensen fra 100 millioner år etter
  Big Bang. Glidebrytere for frøet, hvor mye av tida det spiser for fullt, og hvor mye som blir lys.
  Kurven holdes opp mot GN-z11, UHZ1, ULAS J1342+0928, J0313–1806 og J0100+2802: et lite frø rekker
  det bare hvis det spiser hele tida og lyser lite. `src/scripts/black-holes/growth.ts`.
- **Kraftverket:** energi per kilo for TNT, bensin, uran, fusjon som i sola, et svart hull (6–32 %
  etter spinnet) og antimaterie, på log-skala. Ett kilo inn i et hull gir like mye som Norges
  strømforbruk i 4–21 døgn. Eddington-grensen: Sgr A* kunne lyst som 140 milliarder soler, men lyser
  som rundt 260. `src/scripts/black-holes/power.ts`.
- **Vei et svart hull:** velg Cygnus X-1, V404 Cygni eller A0620-00. Perioden og farten til
  følgestjernen gir massefunksjonen, det minste det mørke kan veie, og to glidebrytere for helningen og
  følgestjernens masse gir resten: 21, 9 og 6,6 solmasser med de målte verdiene, alle tyngre enn en
  nøytronstjerne. For V404 Cygni er massefunksjonen alene nok (6,1). `src/scripts/black-holes/weigh.ts`.
- **Fra stjerne til rest:** dra i massen stjernen fødes med (0,5 til 300 solmasser), eller velg Sola,
  Sirius A, Betelgeuse og andre. Kurven viser hva som blir igjen: en hvit dverg, en nøytronstjerne,
  et svart hull, eller ingenting når stjernen sprenger seg selv (par-ustabil supernova, 130–260
  solmasser). Med lite metall og som sola. Spranget fra nøytronstjerne til hull og hullet i kurven
  fra 45 til 130 er de to massegapene. En grov modell for stjerner alene.
  `src/scripts/black-holes/remnant.ts`.
- **Et hull som spinner:** dra i spinnet fra 0 til 0,998, eller velg GW150914, M87\* eller Cygnus
  X-1. Horisonten krymper til halvparten, den innerste stabile banen flytter seg fra 3 Rs inn til
  0,6 Rs for en stein som går med spinnet og ut til 4,5 Rs for en som går mot (begge går rundt i
  bildet). Ergosfæren, der rommet drar alt med seg, vokser, opptil 32 % av massen blir til lys på
  vei inn, og skyggen blir flat på siden som kommer mot deg. `src/scripts/black-holes/kerr.ts`.
- **En stjerne blir revet i stykker:** dra i massen til hullet og velg stjerne. Tidevannsradien
  tegnes mot horisonten: Sgr A\* river sola i stykker langt utenfor, mens et hull over omtrent
  110 millioner solmasser sluker den hel uten et glimt. En rød kjempe rives i stykker av alle.
  Lyskurven faller som t^(−5/3).
- **Kollisjoner:** 282 sammenstøt målt av LIGO, Virgo og KAGRA, 273 av dem mellom to svarte
  hull. Den du velger, spiraler inn og smelter sammen i sakte film, regnet fra de målte massene.
  Bølgene brer seg utover et rutenett, og du kan høre signalet slik det kom fram til jorda.
  GW150914 mistet 3,1 solmasser som bølger, like mye energi som sola stråler ut på 46 billioner
  år.
- **Arealregelen:** i panelet for en kollisjon mellom to hull vises horisontene før og etter, med
  areal (GW150914: to horisonter på til sammen 60 % av Norge blir én som er 56 % større). Hawkings
  regel fra 1971 holder for alle kollisjonene: arealet vokser med 26 til 68 %. Spinnene før er satt
  til null, den strengeste prøven. `src/scripts/black-holes/area.ts`.
- **Massegapene:** i panelet for en kollisjon er massene til alle hullene og nøytronstjernene tegnet
  i et histogram, før kollisjonene eller etter. Det nedre gapet (2,5–5 solmasser) er nesten tomt, og i det
  øvre (60–130, der stjerner sprenger seg selv i stykker) er det brått færre. Hullene i gapene kan trykkes på, og
  kollisjonen du har valgt er merket. Tallene regnes fra dataene, så de følger den daglige
  hentingen. `src/scripts/black-holes/gaps.ts`.
- **Bølgene fra pulsarene:** i panelet for en kollisjon. Hellings–Downs-kurven, fingeravtrykket til
  de langsomme bølgene fra par av supermassive hull, i en simulering med 67 pulsarer: dra i årene med
  målinger og se kurven komme fram av støyen (rundt 3–4 σ etter 15 år, som NANOGrav i 2023). Knapp
  for nye pulsarer. `src/scripts/black-holes/pulsars.ts`.
- **Lag din egen kollisjon:** to glidebrytere for massene (1 til 10 000 solmasser) i panelet for
  en kollisjon, med knapper for to nøytronstjerner, GW150914, GW190521 og et ulikt par. Hør
  kvitringen, se bølgeformen, hvor tungt det nye hullet blir og hvor fort det spinner, hvor mye
  som ble til bølger, og om LIGO hører den (to nøytronstjerner i 3 minutter, de tyngste bare som
  ringing, og over rundt 900 solmasser bare LISA). Tilpasninger til simuleringer (Barausse mfl.
  2012, Rezzolla mfl. 2008). `src/scripts/black-holes/own-merger.ts`.
- **På nivå 3 og 4:** knappen «Svarte hull» (eller `B`) viser 34 svarte hull i Melkeveien (de
  nærmeste er Gaia BH1, 1 600 lysår unna, og Gaia BH3 på 33 solmasser) og 219 supermassive
  hull med målt masse i andre galakser.
- **Grafene:** avstanden til hullet over tid, banene, toppfarten, massene, funn per år, hvor
  lenge bølgene reiste, og hvor mye masse som ble til bølger.
- **Lenker:** `black-holes.html#select=S2`, `#select=Sgr A*`, `#mode=mergers&select=GW150914`,
  `stars.html#holes=1&select=hole:Gaia BH3`, `galaxies.html#select=hole:M87`.

![GW250114: to svarte hull på 34 og 32 solmasser rett før de smelter sammen](public/img/screens/black-holes-merger.jpg)

## Størrelser

`sizes.html`, egen fane i menyen: 61 ting side om side i ekte forhold. Det er 62 tierpotenser
i én zoom, fra Plancklengden til det observerbare universet.

- **Det store:** fra en rusbit på 10 cm og et menneske, via ISS, asteroider, måner, planeter,
  sola og kjempestjerner, til svarte hull og galakser.
- **På jorda (`earthly.ts`):** ting å holde det store opp mot:
  - en blåhval;
  - en fotballbane, med linjer og mål;
  - Eiffeltårnet, et gitter med buen mellom beina;
  - Galdhøpiggen og Mount Everest, med snøgrense;
  - Fastlands-Norge, med omrisset fra nivå 1 forenklet i `norway.ts`. Lengden er 1 778 km, den
    lengste rette linjen over fastlandet, fra Lista til Vardø.
- **Det lille (`micro.ts`):**
  - kvanteskala: Plancklengden som et boblende skum, og en vibrerende streng merket som
    hypotese;
  - partikler: elektron og kvark tegnet med de øvre grensene, et proton med tre kvarker og
    gluoner, og en gullkjerne med 79 protoner og 118 nøytroner;
  - hydrogenatomet som elektronsky;
  - molekyler: vann, C₆₀, DNA og hemoglobin;
  - liv: koronavirus, E. coli med flageller, og et rødt blodlegeme med formen fra Evans og
    Fung;
  - smått, men synlig: hårstrå, sandkorn, loppe, maur og sukkerbit.

Siden starter ved Plancklengden, og alt ligger i én rekke, så du kan zoome sømløst over alt.
Rull, bruk piltastene, klikk en ting, eller trykk avspillingsknappen for hele reisen (rundt 110
sekunder).

Størrelser som bare er en grense eller et anslag, får `<` eller `~` foran. Kortet
sammenligner dem ikke med den forrige tingen. Kortet viser størrelsen, en setning og hvor mange ganger større tingen er enn den
forrige. Lenke: `sizes.html#thing=betelgeuse`.

**Deg som målestokk:** skriv inn høyden din nederst på kortet, så måles hver ting i deg («7,3
millioner av deg på rad»), i hvor lenge du ville gått for å komme tvers over i 5 km/t (Jorda: 106
dager, sola: 32 år, universet: mange ganger universets alder) og i tierpotensen den hører til.
Høyden lagres bare i nettleseren din.

**Mål i noe du kjenner (`compare.ts`):** under hver ting står den målt i en målestokk, for
eksempel «109 × Jorda» eller «Jorda ÷ 3,7», og kortet sier det samme i en setning. Under «Mål i»
på kortet velger du målestokken:
- «Nærmeste kjente» (standard) bruker den som er nærmest i størrelse for hver ting;
- eller deg, et proton, et hydrogenatom, et rødt blodlegeme, Jorda, sola eller Melkeveien.

Ting med bare en grense eller et anslag (elektron, kvark, streng) får ingen sammenligning.

**Slik vet vi det (`measure.ts`):** kortet sier hvordan størrelsen er funnet, for hver ting:
- linjal, lysmikroskop, elektronmikroskop, røntgenkrystallografi;
- spredning, partikkelkollisjoner, spektrallinjer;
- radar, romsonder, satellittgeodesi, vinkel og avstand, interferometri;
- standardlys, galaksestrømmer og kosmologi.

Det har gjerne litt historie med, som Eratosthenes' pinne, Rutherfords gullfolie og Franklins
«Foto 51». Kortet sier også hvor lenge lyset bruker på tvers: Plancktiden for Plancklengden, 42
millisekunder for Jorda, 93 milliarder år for det observerbare universet.

**Legg over Norge (`over-norway.ts`, `over-map.ts`):** knappen på kortet åpner et kart for ting
fra 5 km til sola. Tingen tegnes som en sirkel midt på Oslo, Bergen, Trondheim, Bodø eller
Tromsø, eller der du klikker.
- **Kartet** har kyster og grenser fra nivå 1 (`data/earth/lines.json`, hentes først da) og
  er asimutal ekvidistant. Sirkelen er derfor riktig på bakken også for Jorda.
- **En setning** sier hvor langt kanten rekker, for eksempel «forbi Stockholm» for Ceres og
  «forbi New York» for Jorda.

**Størrelse og masse (`mass.ts`, `mass-chart.ts`):** knappen nederst åpner et diagram med
hver ting som har en egen masse, etter størrelse og masse.
- **Linjene:**
  - linjen for svarte hull (4GM/c² = størrelsen): over den er noe så lite og tungt et svart
    hull;
  - kvantegrensen (ħ/Mc = størrelsen): under den er noe så lett at kvantefysikken gjør det
    uskarpt;
  - en stiplet linje for tettheten til vann.

  De to første møtes ved Plancklengden.
- **Bruk:** hold musa over en prikk for tallene, eller klikk for å gå dit. Tallene står også i
  en tabell.
- **Setningen** sier hvor stor tingen ville vært som svart hull. Jorda ville for eksempel vært
  1,8 cm på tvers.

Usikre masser er rundet og merket i koden. Galaksene er regnet med mørk materie, og universet
med vanlig og mørk materie.

**Volum og tomrom (`volume.ts`):** kortet har to linjer til.
- **Volum:** hvor mange av den nærmeste runde målestokken (proton, hydrogenatom, Jorda, sola)
  som får plass inni, for eksempel «plass til 1,3 millioner jorder inni».
- **Tomrom:** for vanlig stoff hvor stort det ville vært uten tomrommet i atomene, klemt til
  tettheten i en atomkjerne. Jorda ville vært 367 m, og sola 25 km, som en nøytronstjerne.

  Noen ting har egne fakta:
  - atomet som en fotballbane med et sandkorn i midten;
  - hele menneskeheten i en sukkerbit;
  - en teskje nøytronstjerne;
  - sola som sandkorn med Jorda, Neptun og nærmeste stjerne;
  - ett atom per fire kubikkmeter i universet.

**Målestigen under glidebryteren:** en stripe viser hvilken metode som når hvilke skalaer, fra
bare teori via akseleratorer, mikroskop, linjal, radar, parallakse, Cepheider og supernovaer til
rødforskyvning (`LADDER` i `lengths.ts`). Trinnet du er på, lyser, og navnet står over
glidebryteren.

**Din skala (`scale.ts`):** velg en ting og et hverdagsobjekt, for eksempel «La sola være en
fotball». En tabell viser da alle tingene i den skalaen og hvilket hverdagsobjekt de ligner:
- Jorda blir 2 mm, som et knappenålshode;
- Jupiter blir 2,2 cm, som en klinkekule;
- Betelgeuse blir 170 m, som en fotballbane.

**Din egen ting (`own.ts`):** «+ Legg til din egen ting» på kortet tar et navn og en størrelse
fra en nanometer til universet.
- Tingen får sin plass i rekka, tegnet som en ring i sin størrelse.
- Den lagres bare i nettleseren, og du kan ha opptil åtte.
- Navnet renses for `<>&"`.

**Mer om en ting (`info.ts`, `info-panel.ts`):** klikk på en ting, eller «Mer om den →» på
kortet, så åpnes et panel til høyre.
- Panelet viser tre eller fire fakta utover størrelsen, for eksempel masse, alder, når den ble
  oppdaget og noe overraskende. Faktaene er skrevet for hånd på norsk og engelsk.
- Under faktaene kommer bilde og sammendrag fra Wikipedia: norsk artikkel først, ellers engelsk.
  Teksten hentes i nettleseren litt etter at tingen er valgt, så rask rulling ikke gir mange
  forespørsler.
- Panelet følger tingen i fokus til det lukkes med ✕ eller Esc. Raden glir til venstre så tingen
  ikke havner bak panelet.

**Tid og lyd:**
- **Tid:** over glidebryteren står hvor lenge lyset bruker over skjermen, fra 10⁻⁴³ sekunder ved
  Plancklengden til milliarder av år.
- **Lyd:** når lyden er på, slår en klokke for hver ting som kommer i fokus. Den er høy for det
  minste og fem oktaver dypere for det største, alltid i en pentatonisk skala, så reisen fra
  Plancklengden spilles som en melodi (`sizeNote` i `shared/sound.ts`).

**Om lengder (`lengths.ts`):** knappen «Om lengder» åpner en side om lengder:
- **Meteren:** hvordan den er definert, fra jordmeridianen i 1793 til lyset i 1983.
- **Enhetene:** fra Plancklengden via fermi, ångström, mil, AU, lysår og parsek til gigaparsek.
- **Stigen ned:** øyet, lysmikroskopet, elektronmikroskop og røntgen, akseleratorer, og til slutt
  bare teori.
- **Stigen opp (avstandsstigen):** radar og laser, parallakse, Cepheider, type Ia-supernovaer og
  rødforskyvning.

Klikk en enhet eller et trinn, så zoomer rekka dit.

**I 3D (three.js):** én verdensenhet er én piksel i planet gjennom rekka, så plass og størrelse
kommer rett fra zoomen, uansett hvor mange tierpotenser det er mellom tingene (`scene.ts`).
Modellene er i `models.ts`:
- **Planeter og måner** har fotograferte kart, og Ceres har kratere tegnet i en canvas.
  Planetene har atmosfære i kanten der de har en.
- **Steiner** er ujevne former med kratere, lik hver gang, og 67P og Arrokoth har to lober.
- **Stjerner** koker (støy i en shader), med store celler på Betelgeuse.
- **Nøytronstjernen** feier to stråler rundt seg.
- **Svarte hull** har en glødende skive, og den bortre delen av skiven er bøyd over hullet.
- **Galakser** er skyer av punkter i spiralarmer.
- **Områdene** viser det de rommer: planetbanene, galaksene i Den lokale gruppen, trådene i
  Laniakea, og det kosmiske nettet med Plancks kart over bakgrunnsstrålingen som hud.
- **Mennesket, ISS og Starship** er bygd av enkle former.

Dra for å snu tingene.

**Rutenett å måle etter:** bak rekka ligger ruter med en rund lengde på tvers:
- tierpotenser av meter opp til 100 milliarder meter,
- så AU,
- så lysår.

Lengden står under glidebryteren («Hver rute: 10 000 km»). Hver tiende linje er sterkere, og de
små rutene tones inn når de blir store nok (`gridStep` i `things.ts`).

Svarte hull er tegnet med hendelseshorisonten regnet ut fra massen (4GM/c²). Størrelsene på
kjempestjerner og galakser er usikre, og det står på siden. Alt ligger i `src/scripts/sizes/`,
uten data fra jobben.

## Kalenderen

`calendar.html`, fanen etter Størrelser: den kosmiske kalenderen, Carl Sagans idé fra *The
Dragons of Eden* (1977). Hele universets historie, 13,787 milliarder år (Planck 2018), presses
inn i ett år: Big Bang ved midnatt 1. januar, i dag ved midnatt nyttårsaften. Én dag er 37,8
millioner år, ett sekund 437 år. Sola og planetene kommer 2. september, asteroiden treffer 30.
desember kl. 06, og skriften kommer 12 sekunder før midnatt. Månelandingen er 0,13 sekunder
før.

**Kalenderen** (fanen som åpner først, `grid.ts` og `sheets.ts`) er en kalender på veggen. Året
er tolv månedsark med dagruter, og dager med hendelser er fargelagt. En rute åpner arket under:
- en måned med dager;
- en dag med 24 timer;
- en time med 60 minutter;
- et minutt med 60 sekunder;
- et sekund med ti tideler;
- en tidel med ti hundredeler, der hver rute er 4,4 år.

Kalenderen ser ut som en plakat: hver måned har sitt eget bilde av hvordan universet eller jorda
så ut da (`month-pictures.ts`, `pictures.ts`, bildene i `public/img/calendar/`). Det er 60 bilder:
- **fotografier fra Hubble, Webb og ESO:** dypfeltet, galakser som kolliderer, Skapelsens søyler,
  HL Tauri og ringtåka;
- **NASA-tegninger og -fotografier:** den unge jorda, kollisjonen som laget Månen, asteroiden,
  Andromeda på himmelen og jorda i dag;
- **Charles R. Knights malerier fra Field Museum (1920-årene):** livet fra urhavet til mammutene og
  hulemalerne, som er fri bruk;
- **bilder fra Wikimedia Commons:** stromatolitter, båndet jern, snøballjorda, Ediacara og Burgess
  Shale, Olduvai, Lascaux og Göbekli Tepe.

Året på én side viser tolv bilder samtidig, så der brukes små kopier på 640 px
(`public/img/calendar/small/`, lages med `make calendar-small`, macOS). Siden laster da 0,7 MB bilder
i stedet for 3,1 MB. En måned for seg selv bruker det store bildet.

Hvert bilde har en alder, og en måned får bildet nærmest midten av måneden. Finnes ingen, får den
det nærmeste. Fem måneder er valgt for hånd: bakgrunnsstrålingen i universets januar, HL Tauri i
september og jorda i desember, dinosaurene i jordas desember og hulemalerne i menneskenes desember.
Hva bildet er og hvem som har laget det, står nederst på arket og i hjørnet av hver måned på
plakaten. Alle bildene i kalenderen, med lenke og lisens, står i «Om kalenderen».
Over bildet ligger tynne linjer, store månedsnavn og den siste hendelsen hver dag skrevet i
ruta. Et navn flyter videre inn i tomme dager samme uke.
**⤓ Last ned plakaten** (på årsarket, `poster.ts`) maler hele året på nytt i trykkstørrelse,
3632 × 5592 piksler, omtrent A2 i 150 dpi, med tittel øverst, og lagrer det som JPG. Den samme
tegningen ligger på gulvet.
Hver hendelse har et lite bilde (`icons.ts`, strektegninger på 24 × 24, for eksempel en spiral for
en galakse, en fisk, en blomst eller et skip). Bildet står foran navnet, stort i hjørnet av ruta på
arkene med bilder, i listen på nyttårsaften og på gulvet. Arkene under en måned ligger på
månedens bilde, så alle timene og sekundene 31. desember ligger på jorda.

Hver rute viser hvor lenge siden den var. Stien øverst og Esc går opp igjen, og ← → hopper
mellom hendelsene. «▶ Mot midnatt» går selv ned gjennom den siste ruta på hvert ark, fra året
til det siste hundredels sekundet. En hendelse åpner arket der den står klar av midnatt, for
eksempel asteroiden i timene 30. desember og månelandingen blant hundredelene.

- **Tidsepokene** (`eras.ts`) ligger som et fargebånd over hvert ark og som farge i rutene.
  Båndene er tida før jorda, eonene, eraene og til slutt Paleogen, Neogen, Pleistocen og Holocen.
  Grensene er fra ICS 2024. Årsarket viser at to tredjedeler av året er før jorda. I det siste
  minuttet går Pleistocen over i Holocen.
- **▶ Fortell** går gjennom alle hendelsene i rekkefølge, fra den som er valgt. Hver hendelse
  vises på sitt ark, med kortet og en klokke når lyden er på. Hver hendelse står i 3–7 sekunder,
  etter hvor lang teksten er. Alle andre klikk og piltaster stopper fortellingen.
- **🕛 Nyttårsaften** (`eve.ts`, `#view=eve`): 31. desember som en klokke med 24 timer, midnatt
  øverst, og dagens hendelser i en liste ved siden av. «▶ Spill av» går fra hele døgnet ned til
  hundredelene på 45 sekunder. Hver tierpotens nærmere midnatt tar like lang tid, så viserne
  raser gjennom morgenen og sniker seg gjennom de siste sekundene. Hendelsene lyser opp når
  viserne passerer, de siste ti sekundene telles ned, og ved midnatt er det fyrverkeri (ikke med
  redusert bevegelse). Glideren og listen går rett til et tidspunkt. Esc går tilbake.
- **Neste år** (lenken på årsarket): det som kommer, som et eget år fra midnatt
  (`futureEvents` i `timeline.ts`). Der står Betelgeuse som supernova (senest 00:03 1. januar),
  Fobos, et nytt superkontinent, den siste totale solformørkelsen, havene, Andromeda, sola som rød
  kjempe 13. mai og som hvit dverg 31. juli. Tidslinjen viser bare det som har skjedd.
- **I dag i kalenderen:** årsarket sier hvilken dag i den kosmiske kalenderen dagens dato er, for
  eksempel at 29. desember er 113 til 75 millioner år siden, i Mesozoikum. «Vis dagen» åpner
  timene den dagen.
- **Livet ditt:** skriv inn året du ble født på kortet, så står det hvor mange av de siste
  sekundene livet ditt er, og «★ Du blir født» står i ruta blant hundredelene. Året lagres bare i
  nettleseren (`orbit-born`).

**Gulvet** (`floor.ts` og `floor-layout.ts`, `#view=floor`) er kalenderen som et gulv i 3D, som i
TV-serien Cosmos. Hele plakaten ligger på gulvet, med en meter for hver dag, tre måneder i bredden
og fire nedover. Hver dag med hendelser har en lysende søyle, høyere jo mer som skjedde. Den siste
dagen blir et tårn. Ved 31. desember står en person på 1,8 m for målestokk. Med en meter per dag
er ett skritt 28 millioner år, og all skrevet historie er de siste 0,13 millimeterne av gulvet.
- Dra for å snu, rull for å gå nærmere, og klikk en dag for å gå dit og vise hendelsen.
- Musa over en dag viser datoen, hvor lenge siden og tidsepoken.
- **▶ Gå gjennom året** går måned for måned med kortet på, og ender i øyehøyde ved personen og
  tårnet.
- **Hele året** og **31. desember** går rett dit. ← → går til forrige og neste hendelse, og
  Esc viser hele året.
- **⤵ Åpne 31. desember** folder den siste dagen ut foran plakaten (`unfold.ts`): de 24 timene,
  den siste timen med 60 minutter, det siste minuttet med 60 sekunder, og tidelene og
  hundredelene av det siste sekundet. Hvert ark har en meter for hver rute, lysende linjer fra den
  siste ruta til arket den åpner, og hendelsene skrevet inn. Kameraet går gjennom arkene, og kortet
  viser den siste hendelsen på hvert av dem.
- **Neste år →** flyr til neste år, som ligger som et mørkt gulv til høyre for årets gulv. Det har
  bildene for framtida med rosa slør: Betelgeuse, kometer, nye fjell, et superkontinent, jorda
  som Venus, Andromeda, sola som rød kjempe, ringtåke og hvit dverg, og til slutt mørket. Framtidshendelsene står som rosa søyler, og ← → går over fra James Webb til Betelgeuse.
- **🚶 Gå selv** (`walker.ts`) lar deg gå på gulvet i øyehøyde, fra 1. januar. Piltastene eller
  WASD går og svinger, Shift løper, og musa dras for å se seg rundt. Hver ny dag gir en tone,
  høyere jo nærmere i dag, og den siste hendelsen den dagen kommer på kortet. Linja under knappene
  sier hvilken dag du står på og hvor mange skritt og millioner år du har gått. Esc går ut.
- Gulvet lages først når fanen åpnes, og tegnes bare mens den er åpen.

**☰ Alle hendelser** (lenken nederst, `list.ts`) viser alle hendelsene som en tabell: det som har
skjedd og det som kommer, med bilde, tekst, dato i kalenderen, hvor lenge siden og slag. Den kan
søkes i (navn og tekst, uten hensyn til aksenter), og et navn går til hendelsen i visningen som er
åpen. Tabellen er laget for å lese og for skjermlesere.

**Hvem sitt år** (knappene Universet, Jorda, Dyrene og Menneskene, `#scale=`): den samme
kalenderen for en annen historie (`SCALES` i `timeline.ts`).
- **Universet**, 13,8 milliarder år fra Big Bang, er den kosmiske kalenderen.
- **Jorda**, 4,57 milliarder år fra sola og planetene: en dag er 12,5 millioner år.
- **Dyrene**, 539 millioner år fra den kambriske eksplosjonen.
- **Menneskene**, 2,8 millioner år fra slekten Homo: en måned er 233 000 år, ilden kommer i
  august og jordbruket 31. desember.

Hendelser eldre enn starten faller ut, og bare det som kommer innen ett år, er med i neste år. Alt
regnes ut fra `SPAN` når siden lastes, så et nytt valg laster siden på nytt. Månedene får bildet fra
sin egen tid, så jordas år begynner med den glødende unge jorda, og menneskenes år går fra
savannen til hulemaleriene.

**🎯 Quiz** (lenken nederst, `quiz.ts`): hvor i året hører hendelsen hjemme? Det er ti spørsmål,
fire fra før desember, tre fra desember og tre fra 31. desember. Du svarer med måneden. Riktig
desember spør videre om hvilken del av desember, og riktig nyttårsaften om hvilken del av døgnet.
- 3 poeng for helt riktig.
- 2 poeng for riktig måned.
- 1 poeng for måneden ved siden av.

Etter hvert svar kommer datoen og teksten, og «Vis i kalenderen» går dit. Bare knapper, så quizen
fungerer med tastatur og skjermleser.

**Tidslinjen** (`main.ts`, `#view=line`): i dag står til høyre, og du ruller for å zoome inn mot
det, fra hele året til de siste hundre årene. Linja har kalendertid over og ekte år under.

Begge visningene har 71 hendelser fra universet, jorda, livet og menneskene, blant dem noen
norske: de første i Norge, norrøne i Amerika og Grunnloven. Kortet viser datoen i kalenderen,
hvor lenge siden det var, og hvor lenge før midnatt. Historiske hendelser er gitt med årstall, så de glir mot midnatt etter hvert som årene
går. Lenke: `calendar.html#event=asteroid`. Hendelsene og regningen ligger i
`src/scripts/calendar/timeline.ts`, tegningen i `src/scripts/calendar/main.ts`.

## Avstandene

`distances.html`, fanen etter Kalenderen: avstandsstigen, hvordan vi vet hvor langt unna ting
er. Ingen metode rekker fra Månen til kanten av universet, så det er åtte trinn, og hvert
kalibreres der det overlapper trinnet under. Hvert trinn har en tegning som beveger seg, en
glidebryter med ekte tall, og en knapp som tar deg dit det synes i ORBIT:

1. **Antikken:** Eratosthenes måler jorda med skyggen av en stang i Alexandria mens sola står
   rett over Syene (7,2° gir 250 000 stadier, rundt 39 400 km), og Aristarkhos måler vinkelen
   mellom Månen og Sola ved halvmåne (87° gir 19 ganger lenger unna, riktig er 89,85° og 390).
   To glidebrytere, og vinklene hos Eratosthenes er tegnet tre ganger større.
2. **Laser og radar:** jorda og Månen i riktig skala, og en laserpuls i ekte fart. Avstanden er
   Månens akkurat nå, og ekkoet kommer etter omtrent 2,5 sekunder. Radar fra Venus ga den
   astronomiske enheten. Knappen går til Apollo 15-speilet på nivå 2.
3. **Venuspassasjen:** Halleys metode. Observatører i Vardø (Maximilian Hell, 1769) og på
   Tahiti (James Cook) ser Venus gå over sola langs to spor, og avstanden mellom sporene gir
   avstanden til sola. Glidebryteren starter på Enckes 153 millioner km (1824). Sporene er
   tegnet åtte ganger lenger fra hverandre, og grunnlinja er forenklet til 10 000 km.
4. **Parallakse:** jorda rundt sola og en nær stjerne som vingler mot de fjerne. Glidebryteren
   gir vinkelen fra 4 til 30 000 lysår, sammenlignet med en mynt på 2 cm.
5. **Cepheider:** en stjerne som pulserer, lyskurven og Leavitts lov (Benedict mfl. 2007).
   Hubbles V1 i Andromeda, 31,4 dager og størrelsesklasse 19,1, gir 2,4 millioner lysår.
6. **Supernovaer type Ia:** en galakse med en supernova som blusser opp, og hvor svak den ser ut
   på skalaen fra øyet til JWST, fra 10 millioner til 10 milliarder lysår.
7. **Rødforskyvning:** spekteret i laboratoriet og fra galaksen, og en bølge som strekkes på
   veien. Avstanden og reisetiden regnes med Planck-verdiene, som på nivå 5 og 6.
8. **Den kosmiske linjalen:** lydbølgene fra det unge universet (480 millioner lysår), og de to
   svarene for hvor fort universet vokser: 67,4 fra Planck og 73,0 fra stigen. Hubble-spenningen.

Hvert trinn har også et ekte bilde på kortet, som åpnes stort med kreditering: Eratosthenes
malt av Bernardo Strozzi, speilet Apollo 11 satte på Månen, Venus foran sola i 2012 (SDO), Gaias himmel, cefeiden RS Puppis med
lysekkoet, supernova 1994D, Webbs første dype felt og bakgrunnsstrålingen fra WMAP (`src/scripts/distances/pictures.ts`, filene i
`public/img/distances/`).

**Mål selv** (`distances.html#view=measure`) er den andre fanen. Der står øvelser du gjør selv:

- **Blink og finn stjernen:** to bilder av himmelen fra januar og juli blinker fram og tilbake,
  slik astronomene gjorde med blinkkomparatoren. Klikk på stjernen som hopper (eller «Vis
  stjernen»), og dra linjalen til den passer med hoppet. Hoppet er to ganger parallaksen, og det
  gir avstanden. Fem stjerner: 61 Cygni (Bessel 1838), Vega (Struve 1837), Alfa Centauri A
  (Henderson 1839), Barnards stjerne og Proxima Centauri, med parallakser fra Gaia DR3 og
  Hipparcos. `src/scripts/distances/blink.ts` og `measure.ts`.
- **Rømer og Io** (`#view=measure&ex=romer`): flytt Jorda fra opposisjonen, se lyset fra
  Jupiter i en tegning i riktig skala, og ta tiden på formørkelser av Io (hver med et halvt
  minutts målefeil). Snittet gir lysfarten, ved siden av Rømers 22 minutter og Huygens' rundt
  210 000 km/s fra 1676–1690. `src/scripts/distances/romer.ts`.
- **Finn perioden** (`#view=measure&ex=fold`): 44 netter med cefeiden V1 i Andromeda ser ut som
  støy til du bretter dem med riktig periode (31,4 dager). En måler viser hvor godt de ligger på
  linje, og perioden gir avstanden med Leavitts lov. Nettene er simulert ut fra den ekte perioden
  og lyskurven, og det står på siden. `src/scripts/distances/fold.ts`.
- **Mål rødforskyvningen** (`#view=measure&ex=spectrum`): strekk laboratoriets linjer til de
  sitter på linjene i spekteret til M87 (z = 0,0043), NGC 4889 i Comahopen (0,0217) eller
  kvasaren 3C 273 (0,158, Schmidt 1963). z gir farten og avstanden nå med Planck-modellen.
  Spektrene er tegnet, men linjene sitter der de faktisk er. `src/scripts/distances/spectrum.ts`.
- **Strekk supernovaene** (`#view=measure&ex=phillips`): seks simulerte type Ia-supernovaer med
  Phillips-regelen (brede er lysere). En glider strekker dem til samme bredde og flytter
  lysstyrken, og spredningen i avstand faller fra ± 9 % til ± 2 %.
  `src/scripts/distances/phillips.ts`.
- **Bygg stigen selv** (`#view=measure&ex=puzzle`): seks trinn hulter til bulter, flytt dem opp og
  ned (knapper, virker med tastatur) til hvert står på trinnet under, og sjekk. Feil trinn får vite
  hva de står på. `src/scripts/distances/puzzle.ts`.
- **Radarekko fra Venus** (`#view=measure&ex=radar`): send en puls når Venus er nærmest, se
  ekkoet på mottakerens skjerm og stopp klokka. Tiden (276 s fram og tilbake, klokka går 20
  ganger fortere) gir avstanden til Venus og så til sola, og hvor mye du bommet.
  `src/scripts/distances/radar.ts` og `radar-view.ts`.
- **Fotonene som kommer tilbake** (`#ex=photons`): én laserpuls til månen, steg for steg, etter
  APOLLO i New Mexico. En puls på 115 mJ ved 532 nm har 3·10¹⁷ fotoner. Flekken på månen er
  rundt 2 km bred, ekkoet fra de små prismene er 13 km bredt når det kommer hjem, og rundt 1 av
  1000 kommer gjennom luft, speil og detektor. Omtrent 1 av 10¹⁷ blir talt. Du kan endre luften,
  speilet og reflektoren (Apollo 11 eller 15), og skyte i ett sekund for å telle det som kommer
  tilbake. `src/scripts/distances/photons.ts` og `photons-view.ts`.
- **Feilen følger med opp** (`#ex=carry`): to glidebrytere legger en feil i parallaksene (±10 %)
  eller i lysstyrken til cefeidene (±0,25 størrelsesklasser). Avstandene på trinnene over flytter
  seg like mye, og Hubble-konstanten fra stigen (73,0) flytter seg mot eller bort fra Planck
  (67,4). For å treffe Planck må alle avstandene være 8,3 % lengre. `carry.ts` og `carry-view.ts`.
- **Hvilken avstand?** (`#ex=four`): en glidebryter for rødforskyvningen fra 0,01 til 20 gir de
  fire avstandene til samme galakse (der den er nå, hvor langt lyset reiste, ut fra lysstyrken og
  ut fra størrelsen), og en graf over hvor stor en galakse på 100 000 lysår ser ut. Den er minst
  ved z ≈ 1,6 og ser større ut igjen lenger ute. Planck-verdiene. `four.ts` og `four-view.ts`.

**Andre veier** (`#view=routes`) er den tredje fanen: fem metoder ved siden av stigen, hver med
et ekte bilde, rekkevidde og hvilken Hubble-konstant den gir, på én linje med Planck og stigen.
Toppen av de røde kjempene (CCHP 2024: 69,96) og Tully–Fisher (Schombert, McGaugh og Lelli 2020:
75,1) står på stigen. Vannmaseren i NGC 4258 (Megamaser Cosmology Project 2020: 73,9),
gravitasjonsbølgene fra GW170817 (LIGO og Virgo 2017: 70, +12/−8) og linsene med
tidsforsinkelse (H0LiCOW 2020: 73,3) klarer seg uten. `src/scripts/distances/routes.ts`.

**Stamtavlen** (`#view=pedigree`) viser hva avstanden til elleve ting på himmelen står på, fra
Månen (laser, ± 1 mm) og Sola (radar, ± 3 m) via Sirius, Plejadene, Den store magellanske sky,
Andromeda, NGC 4258 (vannmaseren hopper over hele stigen), M87 og Comahopen til GN-z11 og
bakgrunnsstrålingen, der modellen av universet er det usikre. Hvert trinn har sin egen feil, og
feilene legges sammen i kvadratur på en logaritmisk strek fra en billiondel til 10 %. Knappen «Se
trinnet» går til trinnet i stigen. `src/scripts/distances/pedigree.ts`.

Under stamtavlen står **Hvor liten er en vinkel?**: fra Månens bredde (30′) via øyet (1′), lufta
(1″), Proxima Centauris parallakse, Hubble og Hipparcos (1 tusendels buesekund) til ringen i M87
og Gaias beste (10 milliontedels buesekund, en mynt på Månen). En glider gjør hvilken som helst
vinkel om til en mynt på 2 cm og en stjerne med den parallaksen. `src/scripts/distances/angles.ts`.

Lenker videre: «Finn perioden» peker til Leavitt og Hubble på nivå 4, «Andre veier» til
Hubble-spenningen under Teorier, vinklene til stjernebildene fra siden på nivå 3, og «Hvor langt?»
til lyset fra fødselsdagen og radioboblen på nivå 3.

Nederst på fanene Mål selv, Andre veier, Stamtavlen, Historien og Hvor langt? står en
**utfordring**: ett spørsmål med tre svar som fanen selv gir svaret på. Riktige svar lagres i
nettleseren (`orbit-distance-challenges`), og hver boks viser hvor mange av de fem som er klart.
`src/scripts/distances/challenges.ts`.

**Historien** (`#view=history`) viser hvor mye hver måling bommet da den var ny, som en strek ut
fra «riktig» på logaritmisk skala: avstanden til sola fra Aristarkhos (20 ganger for lite) via
Cassini og Richer 1672, Encke 1824 og Newcomb 1895 til radaren fra Venus 1961, de første
parallaksene (Struve, Bessel, Henderson), Melkeveiens størrelse, Andromeda (Curtis 1917, Hubble
1925, Baade 1952) og Hubble-konstanten fra Hubbles 500 til Planck. Under står den store debatten
26. april 1920: velg Shapley eller Curtis på tre spørsmål før svaret kommer, og til slutt cefeiden
V1 som avgjorde det. `src/scripts/distances/history.ts`. Nederst står **Baade-knappen**: gjør cefeidene 1,5
størrelsesklasser lysere, som Walter Baade fant i 1952, og se avstanden til Andromeda og
universets alder (1 / H0) doble seg, fra yngre enn Jorda (3,3 milliarder år, kjent i 1952) til
eldre. `src/scripts/distances/baade.ts`.

**Hvor langt?** (`#view=far`) har to deler:
- **Hvor lenge tar det?** Turen til hvert landemerke på stigen til fots, med bil, fly, Voyager 1
  (17 km/s), Parker Solar Probe (192 km/s), lysseil (0,2 c, bare en plan) og lyset. Strekene er
  logaritmiske, med et døgn, et liv og universets alder merket av. Til slutt står en merknad om at
  lys vi sender i dag aldri når galakser mer enn rundt 16 milliarder lysår unna.
  `src/scripts/distances/travel.ts`.
- **Mauren på strikken.** Fotonet og galaksen som sendte det, så langt fra oss som de faktisk var,
  mot tiden siden Big Bang (Planck-modellen), for 3C 273, en galakse ved z = 1,6, GN-z11 og
  bakgrunnsstrålingen. Lyset fra lenger ute enn z ≈ 1,6 ble båret bort til 5,8 milliarder lysår
  før det begynte å vinne. En glider og «Spill av». `src/scripts/distances/stretch.ts`.
- **Horisontene.** Tre ringer i riktig skala: Hubble-sfæren (14,5 milliarder lysår),
  hendelseshorisonten (16,6, regnet ut fra Planck-modellen) og det vi kan se (45). For Andromeda,
  Comahopen, 3C 273, en galakse ved z = 1,6, GN-z11 og bakgrunnsstrålingen står det hvor fort de
  fjerner seg nå, og om lys vi sender i dag kommer fram. `src/scripts/distances/horizons.ts`.
- **Hvor langt kan du se?** Øynene (Andromeda), en kikkert (M81), et amatørteleskop på 20 cm
  (kvasaren 3C 273, over to milliarder år), Hubble (GN-z11) og JWST (JADES-GS-z14-0, z = 14,2):
  hvor mye lys hver samler, hvor svakt den når, det fjerneste den viser, og trinnet avstanden står
  på. `src/scripts/distances/reach.ts`.
- **Stigen i nabolaget ditt.** Gjør sola til en fotball, en klinkekule, et sandkorn eller et atom,
  og se hvor langt unna resten havner, ved siden av en avstand du kjenner. Med sola som et atom
  ligger Proxima 3 mm unna, Andromeda 1,7 km og Comahopen like langt som Oslo–Bergen.
  `src/scripts/distances/model.ts`.
- **Gjett avstanden.** Ti ting fra romstasjonen ISS til bakgrunnsstrålingen kommer i tilfeldig
  rekkefølge. Du gjetter på en logaritmisk glidebryter fra 100 km til 100 milliarder lysår, og
  svaret merkes av på den samme. Du får 100 poeng for riktig svar og mister 25 for hver faktor ti
  du bommer med. Det gir 1000 poeng til sammen. `src/scripts/distances/quiz.ts`.

**Reisen** (`#view=journey`) er den sjette fanen: en vei i 3D (three.js) fra jordas radius til
bakgrunnsstrålingen, like lang for hver tierpotens. Hvert trinn er et farget felt langs veien der
metoden virker, så du ser hvor de overlapper og gir stafettpinnen videre, og ekte bilder av
landemerkene (Månen, Venuspassasjen, Gaia, RS Puppis, Andromeda, NGC 4258, Stephans kvintett,
Webbs dype felt med flere) står ved veikanten. Reisen tar 45 sekunder og starter av seg selv,
med mindre du har bedt om mindre bevegelse. `src/scripts/distances/journey.ts`.

Til høyre står stigen på logaritmisk skala, med landemerker fra jorda til bakgrunnsstrålingen;
klikk et trinn for å gå dit. Lenke: `distances.html#rung=parallax`. Regningen ligger i
`src/scripts/distances/ladder.ts`, tegningene i `src/scripts/distances/drawings.ts`.

## Teorier

`theories.html`, fanen etter Avstandene. Resten av ORBIT er data; her er de store idéene, hver på
et kort med en tegning som beveger seg. Hvert kort sier hvor solid idéen er (godt underbygd,
uavklart, tolkning, spekulativt), og om tegningen er **målt**, **utregnet** eller bare en
**illustrasjon**. Kortene ligger i fem faner: **Universet**, **Tyngde og materie**, **Tolkninger**,
**Liv** og **Oversikt** (`theories.html#view=gravity`). Under kortene står lenker til nivåene som viser det samme med data (`links.ts`), for eksempel fra
Hawking-stråling til Svarte hull og fra Hubble-spenningen til stamtavlen på Avstandene. Hvert kort har en boks, **Hva kan avgjøre det?**, med
målingen som kan motbevise idéen eller forsøkene som pågår, og sier det rett ut når ingen måling
kan røre den. En lenke til et kort åpner fanen det ligger i:

- **Hvordan ender universet?** Friedmann-likningene regnet ut i nettleseren (RK4): ΛCDM med
  Planck 2018 gir alder 13,8 milliarder år og varmedøden, mørk energi med w = −1,5 gir Big Rip om
  22 milliarder år, og et tenkt univers med Ωm = 3 faller sammen etter 41. Utregnet. Knappen **Vis DESI 2025** legger til mørk energi som endrer seg (w0 = −0,75, wa = −0,86,
  DESI DR2 med CMB og DES-supernovaer, 4,2 σ fra en konstant): den var tettest ved z ≈ 0,4, og følger
  vi formelen videre, slutter utvidelsen å gå fortere om 5,5 milliarder år. Kortet sier at framtiden
  fra den formelen er en gjetning.
- **Hubble-spenningen:** H0 fra Planck 2018, DESI 2024, CCHP 2024 (JWST) og SH0ES 2022 med
  ett standardavvik. Målt. To knapper prøver de mest omtalte utveiene: tidlig mørk energi løfter verdiene
  fra det tidlige universet, og en feil i lysstyrken til cefeidene flytter SH0ES. Kortet sier hvor
  mange σ Planck og SH0ES da er fra hverandre (4,9 som målt), og hva utveien koster.
- **Inflasjonen og horisontproblemet:** himmelen som et kart, fylt med flekkene som rakk å jevne seg
  ut før bakgrunnsstrålingen ble sendt ut, i riktig størrelse: rundt 2,3° over, og rundt 10 000 av
  dem (utregnet fra horisonten og avstanden til strålingen). Knappen **Med inflasjon** blåser ett
  område opp til hele himmelen. Himmelen er tegnet; flekkstørrelsen er utregnet.
- **Urstoffene:** én glidebryter for hvor mye vanlig materie det er per foton, og kurver for helium,
  deuterium og litium fra tilpassede formler for Big Bang-nukleosyntesen (Steigman 2012) mot det
  som er målt. Ved Planck-verdien (6,13) treffer helium og deuterium, mens litium bommer med en
  faktor tre. Det er litiumproblemet. Utregnet.
- **Einstein på prøve:** fire knapper, fire prøver av den generelle relativitetsteorien. Merkurs bane
  dreier 43″ per hundre år mer enn Newton sier, stjernelys bøyes 1,75″ ved Sola (Eddington 1919), lys
  som klatrer 22,5 m mister 2,5 × 10⁻¹⁵ av energien (Pound og Rebka), og GPS-klokkene går 38,5 µs
  foran per døgn, som uten retting ville gitt over 11 km feil hvert døgn. Einstein og Newton er
  utregnet fra massene; de målte tallene står ved siden av. Tegningene er forstørret og sier hvor mye.
- **Mørk materie eller MOND:** rotasjonskurven til en galakse med 6 × 10¹⁰ solmasser, med bare
  synlig masse, med en halo av mørk materie og med MOND (a0 = 1,2 × 10⁻¹⁰ m/s²). Utregnet. Knappen
  **Se beviset: Kulehopen** viser det ekte bildet av Kulehopen (NASA/CXC, offentlig eiendom), der
  massen har gått en annen vei enn gassen.
- **Dobbeltspalten:** partikler lander én og én på en skjerm og bygger opp stripene til en bølge.
  Knappen **Se hvilken spalte** setter en måler ved spaltene, og stripene forsvinner. Under står tre
  tolkninger (København, mange verdener, pilotbølge) som er enige om alt som kan måles. Treffene er
  simulert, trukket fra mønsteret kvantemekanikken gir, og kortet sier det.
- **Finjustert for galakser?** En glidebryter gjør den mørke energien fra 1/100 til 100 000 ganger
  vår, og kortet regner ut lineær vekst av strukturer: når den mørke energien tar over, og hvor mye
  strukturene rekker å vokse. Over rundt 200 ganger vår blir det ikke vanlige galakser, over rundt
  30 000 ingen i det hele tatt (grove grenser, Weinbergs argument fra 1987). Utregnet.
- **Multiverset, mange verdener og skjulte dimensjoner:** illustrasjoner.
- **Fermis paradoks:** Drake-likningen med glidebrytere. De tre første leddene er målt (1,65 nye
  stjerner i året, nesten alle har planeter, 0,4 har en beboelig planet); liv, intelligens,
  signaler og hvor lenge de sender er gjetning. Ut kommer hvor mange som sender nå, avstanden til
  den nærmeste, hvor mange samtaler de rekker, og hvor mange vi burde ha i vår egen radioboble.
  Melkeveien tegnes ovenfra med én prikk per sivilisasjon. Utregnet.
- **Hawking-stråling:** knapper for et fjell, Månen, Sola, Sagittarius A\* og M87\*, og en glidebryter
  fra 100 000 tonn til 50 milliarder soler. Ut kommer radius, temperatur og hvor lenge hullet lever
  (Sola: 62 milliarddels grad og 2 × 10⁶⁷ år), tegnet som levetid mot masse med universets alder. Alt
  tyngre enn rundt Månen er kaldere enn bakgrunnsstrålingen og vokser i dag. Utregnet, bare fotoner.
- **Ormehull:** Flamms paraboloide speilet; formen er utregnet, broen er tenkt. Knapper velger et mål
  (Proxima, TRAPPIST-1, Melkeveiens sentrum, Andromeda, Comahopen) og setter reisen med lyset og
  med Parker Solar Probe mot snarveien, med hva den ville kreve.
- **Hvor lenge ventet de på bevis?** (Oversikt) En tidslinje fra 1910 til i dag med 14 idéer, fra
  de ble foreslått til de ble bekreftet (grønt) eller fortsatt venter (gult, stiplet). Tyngdebølgene
  ventet lengst, 99 år. Den samme lista ligger som tabell bak knappen **Vis som tabell**.
- **Målt, forutsagt eller spekulasjon?** (Oversikt) Tolv påstander, én om gangen, og tre knapper
  for kurvene. Hvert svar forklarer hvorfor og lenker til kortet som sier mer (lenken åpner riktig
  fane). Tegningen er kurvene som fylles, med riktig og feil skrevet ut.

Fysikken ligger i `src/scripts/theories/physics.ts` og testes i `physics.test.ts`, tegningene i
`src/scripts/theories/plot.ts`. Lenke til et kort: `theories.html#multivers`.

## Lyset

`light.html`, et tema ved siden av Teorier. Vi har aldri vært ved en stjerne, men vet hvor varme
de er, hva de er laget av og om planeter går rundt dem. Alt er lest ut av lyset, og siden viser
hvordan, på kort som på Teorier (målt, utregnet eller forenklet). To faner: **Spekteret** og
**Strekkodene** (`light.html#view=lines`). Kortene ligger i `src/scripts/light/`, og sidene med kort
bruker `src/scripts/shared/card-page.ts`.

- **Spekteret, og hva lufta slipper gjennom:** en glider fra gammastråler (1 fm) til radiobølger
  (100 m) med navnet på båndet, bølgelengden og frekvensen, noe like stort som én bølge (fra en
  atomkjerne til en fotballbane), hva som lyser slik og hvilket teleskop som ser det. Bak står
  høyden der lufta har tatt halvparten, forenklet etter NASAs kjente figur: synlig lys og radio
  når bakken, røntgen stoppes 60 km oppe, og de lengste radiobølgene kastes tilbake av ionosfæren.
- **Fargen er temperaturen:** Planck-kurven fra 2,7 K (bakgrunnsstrålingen) til 50 000 K, med
  Wiens lov, fargen øyet ser (regnet med CIE 1931-kurvene, tilpasset av Wyman, Sloan og Shirley
  2013) og hvor mye hver kvadratmeter gir mot sola. Knapper for deg (310 K), rødglødende jern,
  en glødepære, Betelgeuse, sola, Sirius og Rigel.
- **Sola i seks bølgelengder, nå:** de siste bildene fra Solar Dynamics Observatory, fra synlig
  lys (5 800 K) til jern ved 10 millioner K, med laget og temperaturen hver bølgelengde viser.
- **Fotonene som treffer øyet ditt:** hvor mange fotoner i sekundet som går inn gjennom en pupill
  på 7 mm fra sola, fullmånen, Sirius, Vega, Polarstjernen, Andromeda og den svakeste stjernen du
  ser (under tusen), og hvor lenge lyset har vært underveis.
- **Hvert stoff har sin strekkode:** linjene til elleve stoffer fra NIST, som lyse linjer fra varm
  gass og mørke linjer i lys gjennom kjøligere gass.
- **Hvilke stoffer er det?** Et spill: finn atomene i et gammelt gatelys, et neonskilt, et lysrør,
  nordlyset, Orion-tåken og sola. Riktig svar gir historien (nebulium, helium funnet i sola før på
  jorda, de «forbudte» linjene i nordlyset).
- **Stjernen som slingrer:** en planet drar stjernen i en liten sirkel, og linjene flytter seg
  (Doppler). 51 Pegasi b (55 m/s), Jupiter og sola (12,5 m/s), jorda og sola (9 cm/s) og Proxima b,
  med glidere for massen og tiden rundt, og hvilken spektrograf (ELODIE, HARPS, ESPRESSO) som kunne
  målt det.

## Tiden

`time.html`, et tema etter Lyset. Himmelen var den første klokka, og siden viser hvor ujevn den
er, på kort i tre faner: **Himmelen**, **Kalenderen** (`time.html#view=calendar`) og **Klokkene**
(`time.html#view=clocks`). Kortene ligger i `src/scripts/time/`.

- **Når er det egentlig midt på dagen?** Analemmaet og et ur som viser når sola står høyest i
  Bergen, Oslo, Trondheim, Bodø, Tromsø, Vardø eller der du er, hver dag i året, med sommertid.
  Regnet med NOAAs formler for tidslikningen. Hele Norge har hatt tiden ved 15° øst siden 1895.
- **Stjernedøgnet er fire minutter kortere:** jorda snurrer 360° på 23 t 56 min 4 s, men må
  snurre litt til før sola er tilbake. En glider for datoen sier når Orion står høyest i Oslo.
- **Polarstjernen byttes ut:** polen på himmelen gjennom 25 772 år blant 13 klare stjerner, fra
  Thuban da pyramidene ble bygget til Vega om 12 000 år, og hvilket stjernebilde sola står i ved
  vårjevndøgn (Fiskene nå, Vannmannen fra rundt år 2600).
- **Kalenderen som gikk feil:** vårjevndøgn i den julianske og den gregorianske kalenderen fra år
  0 til 4000, med 1582, Danmark-Norge i 1700, Sveriges 30. februar 1712 og Russland i 1918.
- **Jorda bremser:** døgnets lengde fra fossiler og lag i fjellet (de Winter mfl. 2020, Wells 1963,
  Williams 2000, Meyers og Malinverno 2018), med en glider for hvor lenge siden.
- **Skuddsekundene:** alle 27 fra 1972 til 2016 (IERS) som trapp, og et ur som viser 23:59:60.
- **Fra vannur til atomur:** hvor mye åtte ur går feil per døgn, fra et kvarter til 0,2 ps.
- **Klokka på Galdhøpiggen går fortere:** et bord, Galdhøpiggen, Everest, romstasjonen og GPS,
  regnet med den generelle relativitetsteorien (og farten i banen), med en teller som spoler et år
  per sekund.

## Liv i rommet

`life.html`, et tema etter Tiden. Ingen har funnet liv andre steder enn på jorda, men siden viser
hvor vi leter, hvordan det kunne sees og hvem som kan se oss. To faner: **I solsystemet** og
**Langt unna** (`life.html#view=far`). Kortene ligger i `src/scripts/life/`.

- **Hvor mye tåler livet?** Det livet vi kjenner tåler (−20 til 122 °C, pH 0 til 12,5), mot havet
  på jorda, overflaten på Mars, havene under isen på Europa og Enceladus, skyene på Venus og Titan.
- **Der vi leter i solsystemet:** hva som er målt på Mars (Cheyava Falls), Europa, Enceladus
  (fosfat i sprutene), Titan og Venus (fosfin, ikke bekreftet), med en tidslinje for Europa
  Clipper, JUICE, Rosalind Franklin og Dragonfly.
- **Å lese lufta på en planet vi ikke ser:** gassene tar lys ved sine egne bølgelengder. Jorda,
  Mars, K2-18 b og en tørr planet med oksygen (en falsk positiv), og knapper for hver gass. Oksygen
  og metan sammen er den sterkeste biosignaturen. Tegnet, ikke målt.
- **Hvem kan se oss?** De 1 372 stjernene i stjernekartet som ligger innenfor 0,264° av ekliptikken,
  der jorda kan sees passere foran sola (Kaltenegger og Pepper 2020; Kaltenegger og Faherty 2021
  fant 1 402), hvor mange av dem radiosendingene våre har nådd, og de 26 kjente planetsystemene i
  sonen. Regnes av `pipeline/life.ts` (`make life`) fra stjernekartet til
  `public/data/life/transit.json`; kjøres på nytt når stjernene bygges på nytt.
- **Den lyseblå prikken:** Voyager 1s bilde av jorda fra 6 milliarder km (1990, bearbeidet 2020).

## Turen

![Turen ved ISS](public/img/screens/tour.jpg)

Én knapp, **▶ Ta turen**, og kameraet flyr selv gjennom 22 stopp på alle nivåene: jorda nå,
ISS, tidsmaskinen fra 1957, solsystemet, Saturn, Apophis, Voyager 1, stjernene, Proxima Centauri,
TRAPPIST-1, Sagittarius A\* og lyset som bøyes rundt det, GW150914, nabogalaksene, Andromeda og
de 43 507 galaksene, galaksehopene, Comahopen, Shapley-superhopen, hele det observerbare
universet, en av de fjerneste kvasarene og bakgrunnsstrålingen. Mellom nivåene går den gjennom warp, alltid utover. Du kan pause, hoppe
videre eller avslutte (`Esc`).

**Følg ett atom** (lenken under pillen) er en tur andre veien, innover: et karbonatom i kroppen din
fra protonene i det første sekundet etter Big Bang, gjennom de første galaksene, den kosmiske veven og
Melkeveien, til en rød kjempe der tre heliumkjerner blir til karbon, sola og planetene som blir til,
og karbonets ring på jorda. Sju stopp. Stegene for begge turene ligger i
`src/scripts/shared/tour-steps.ts`.

## Introduksjon og «Slik virker ORBIT»

Første gang noen åpner ORBIT, på hvilket nivå som helst, kommer fire korte kort: hva ORBIT er,
hvordan nivåene henger sammen, hvordan du styrer, og hvor du vil begynne (turen eller på egen
hånd). Introduksjonen kan hoppes over, vises bare én gang og kommer tilbake med `?` ved siden
av ORBIT-logoen. Første besøk på hvert nivå gir i stedet ett kort tips nederst.
`?intro` i adressen viser den hver gang.

`about.html` («Slik virker ORBIT») forklarer nivåene, styringen, kildene, hvordan alt regnes ut,
hva som er ekte og hva som er pynt, og teknologien.

## Norsk og engelsk

Hele ORBIT finnes på norsk og engelsk: alle nivåene, turen, introduksjonen, grafene og
«Slik virker ORBIT». Knappen **NO · EN** nede til høyre bytter, og valget huskes. Første
besøk får norsk hvis nettleseren er på norsk (nb, nn eller no), ellers engelsk. `?lang=en` eller
`?lang=no` i adressen velger språk direkte. Fortellingen fra Wikipedia hentes fra den
engelske eller norske utgaven, etter språket.

Teksten står i begge språk side om side: HTML-en har den norske teksten og `data-en="…"` (og
`data-en-title`, `data-en-aria-label` og så videre) med den engelske, og JavaScript bruker
`tr("norsk", "English")`. `src/scripts/shared/language.ts` velger språk og bytter tekstene. Adressene, lenkenøklene
(`#mode=`, `#select=`) og navnene i dem er engelske på begge språk. Gamle norske adresser
(`sol.html`, `#modus=rusk&velg=25544` og så videre) leder fortsatt rett.

## Del

**Del** nede til høyre, på alle nivåene, har tre valg:

- **Kopier lenke til visningen.** Lenken åpner samme nivå, visning og mål.
- **Lagre bilde.** En PNG av 3D-bildet i full oppløsning, med en tynn linje nederst: ORBIT,
  nivået, tidspunktet og adressen.
- **Ta opp video.** Opptil 60 sekunder WebM (opptil 1920 piksler bred) med samme linje nederst.
  Knappen viser tiden og blir til **Stopp**.

Bildet og videoen lages i nettleseren og lastes ned. Ingenting sendes noe sted. Panelene er
ikke med, bare 3D-bildet.

## Lyd

**♪ Lyd** nede til høyre (eller `M`) slår på romlyd: en lav, langsom tone som er dypere jo
lenger ut du er, et svakt sus og nå og da en klokketone som ekker bort. Warp-overgangen suser,
og turen klinger ved hvert stopp. Når en kollisjon spilles, dempes romlyden. Alt lages i
nettleseren, uten lydfiler. Lyden er av til du slår den på, og valget huskes.

## Én zoom

![Hoppet fra nivå 3 til nivå 4](public/img/screens/warp.jpg)

Rull ut til kanten av et nivå, og en knapp nederst sier hvor du kommer: «Rull videre ut → Nivå
3 · Stjernene». Ruller du videre, strekker stjernene seg til streker, og neste nivå åpner der
forrige slapp: solsystemet starter ved jorda, stjernene ved sola, galaksene rett utenfor
Melkeveien. Det går like godt innover, mot sola eller (med jorda låst) inn til jorda. Skalaen
nederst viser hvor bred skjermen er, fra kilometer til milliarder lysår.

## Kjøre den selv

Krever Node 24 eller nyere.

```
make setup   # npm ci
make data    # henter og bygger dataene til nivå 1
make serve   # Astro sin utviklingsserver
```

Åpne så http://127.0.0.1:8770/orbit/ (nivå 1). De andre sidene er `solar-system.html`,
`stars.html`, `galaxies.html`, `clusters.html`, `universe.html` og `black-holes.html`, og fanene
`sizes.html`, `calendar.html`, `distances.html`, `theories.html` og `about.html`.
`make data` laster ned kildene til nivå 1 og bygger filene siden leser. `make solar-system`,
`make stars`, `make galaxies`, `make black-holes` og `make cosmos` (nivå 5 og 6) gjør det samme
for resten.
Dataene i `public/data/` er med i repoet, så `make serve` alene holder for å se siden. De er fra
da siden ble lagd, og den publiserte siden har nyere data (se under).

`npm run build` bygger siden til `dist/`. `make test` kjører testene (vitest), `make lint`
sjekker koden med oxlint og formateringen med oxfmt, `make typecheck` kjører TypeScript, og
`make fmt` formaterer. CI kjører alt dette på hver pull request.

CelesTrak gir ikke ut de samme dataene igjen før det er gått to timer. Spør du for ofte, blir du
stengt ute en stund. `make fetch` beholder da den forrige kopien og sier fra.

## Ferske data

Nivå 1 (med bildet av jorda, været, naturhendelsene og EPIC-bildene), listene over objekter nær jorda på nivå 2, eksoplanetene på nivå 3 og
kollisjonene mellom svarte hull får nye data to ganger i døgnet. Resten av nivå 2 og stjernene endrer seg sakte og bygges for hånd
(`make solar-system`, `make stars`) innimellom. Jobben `Ferske data`
(`.github/workflows/data.yml`) henter alt på nytt kl. 03.23 og 15.23 UTC, bygger siden med Astro og
publiserer `dist/`. Dataene committes ikke. Ellers ville repoet vokst med flere hundre MB i året.

- **Hvis noe feiler**, publiseres siden med dataene den allerede har, og jobben blir rød, så
  GitHub sender e-post.
- **Hvis de nye dataene ser ufullstendige ut**, brukes de ikke. `node pipeline/earth.ts check` krever minst
  ni tideler av objektene som er ute nå.
- **Hvis dataene blir mer enn tre dager gamle**, sier siden selv fra nederst til venstre.

Jobben kjører også ved push til `main`, så kodeendringer publiseres. Kommer en push innen to
timer etter forrige henting, sier CelesTrak nei, og siden publiseres med dataene som er ute.

## Slik virker det

1. **`pipeline/earth.ts fetch`** laster ned banedata, katalog og navnetabeller fra CelesTrak,
   operatører og artikler fra Wikidata, kommende oppskytinger og kystlinjer fra Natural Earth.
2. **`pipeline/earth.ts build`** gjør dette om til små JSON-filer i `public/data/earth/`. Den regner ut
   høyde, helning og baneklasse, setter satellittene i grupper ut fra navnet i katalogen, teller
   ruskbitene per hendelse og lager kurven over objekter i bane fra 1957.
3. **Nettleseren** regner posisjonene med SGP4, samme modell som banedataene er laget for
   (satellite.js i en egen tråd, `src/scripts/earth/worker.ts`). three.js tegner kloden og
   punktene, og ECharts tegner grafene. Sidene bygges med Astro (`src/pages/`), og koden i
   `src/scripts/` er TypeScript.

Nivå 2: **`pipeline/solar-system.ts`** henter planettabellen, småplanetene og romsondebanene fra JPL og
fakta fra Wikidata. Sondebanene hentes per dag (Parker og Solar Orbiter hver sjette time) og
tynnes ut slik at rette linjer mellom punktene aldri avviker mer enn 30 000 km fra JPLs bane.
Voyager 1 går fra 26 416 punkter til 434. Regnestykkene i `src/scripts/solar-system/kepler.ts` testes
mot posisjoner fra JPL Horizons (`kepler.test.ts`).

Nivå 3: **`pipeline/stars.ts`** henter stjernene fra Gaia-arkivet med en ADQL-spørring og
sjekker at svaret har like mange rader som spørringen gir (arkivet stopper ellers ved 50 000).
Posisjoner og farter regnes om til galaktiske koordinater og lagres binært, 23 byte per
stjerne. Eksoplanetene bygges på nytt to ganger i døgnet og kobles til stjernene med Gaia-
eller Hipparcos-nummer.

## Tallene

Hentet 14. desember 2026:

- 18 464 objekter på kloden: 15 767 aktive satellitter og 2 697 ruskbiter.
- Av de aktive er 10 548 Starlink.
- I hele katalogen er 35 403 sporede objekter i bane: 20 563 satellitter, 12 525 ruskbiter,
  2 307 rakettrinn og 8 av ukjent type. Kloden viser bare de aktive satellittene
  og rusket fra de tre hendelsene, ikke alt dette.
- 1 392 av objektene har en oppføring i Wikidata med navn, operatør eller artikkel.

Nivå 2, hentet samme dag:

- 39 700 småplaneter av 1 603 751 kjente: 19 994 i hovedbeltet, 8 484 i Kuiperbeltet, 4 812
  jordnære, 4 511 Jupiter-trojanere, 1 145 kentaurer, 610 kometer og 144 andre.
- 20 447 av dem har målt diameter. Størrelsesgrafen viser bare dem.

Nivå 3:

- 262 001 stjerner innenfor 100 parsec: 256 326 fra Gaia og 5 675 fra Hipparcos. 122 navngitte
  stjerner lenger ut er med i 3D, men ikke i grafene. 405 stjerner har offisielt navn.
- 8 887 stjerner til lenger ut enn 100 parsec, alle Hipparcos-stjerner klarere enn størrelse 7,
  er bare med i «Himmelen herfra», så himmelen fra jorda har alle stjernene øyet kan se (8 168
  klarere enn 6,5). 881 av 893 hjørner i stjernebildene treffer en ekte stjerne innen 0,4°.
- 186 498 røde dverger (M og kaldere), 27 263 K, 13 604 G, 9 345 F, 1 445 A og 121 B,
  1 205 kjemper og 22 520 hvite dverger. Typene er anslått fra farge og lysstyrke.
- 6 477 eksoplaneter i 4 868 systemer, 1 108 av dem rundt en stjerne i stjernekartet.
- Posisjonene i `stars.bin` er lagret som 16-biters heltall med tre skalaer (`POSITION_SCALES` i
  `src/scripts/stars/data.ts`): trinn på 0,0003 parsec innenfor 10 parsec, 0,003 innenfor 100 og
  0,1 lenger ut. Det er finere enn usikkerheten fra de lagrede farts-tallene, og fila er 4,0 MB
  komprimert i stedet for 5,3.

Svarte hull, hentet 16. desember 2026:

- 39 S-stjerner med målte baner (40 i katalogen, én uten bane som lukker seg).
- 34 svarte hull i Melkeveien med kjent avstand: Gaia BH1–3, Cygnus X-1 og 30 fra BlackCAT.
- 219 supermassive hull med målt masse, og 55 der katalogen bare har en øvre grense.
- 282 kollisjoner: 273 mellom to svarte hull, 7 mellom et svart hull og en nøytronstjerne, 2
  mellom to nøytronstjerner.

Nivå 5 og 6, hentet 16. desember 2026:

- 6 689 galaksehoper: 1 743 fra røntgen (MCXC), 543 bare fra Planck og 4 403 bare fra Abell.
  2 286 har målt masse.
- 601 superhoper med 5 426 Abell-hoper.
- 750 369 kvasarer med rødforskyvning i SDSS DR16Q. 150 000 vises, og 657 er bortenfor z = 5.
- Universet er 13,786 milliarder år gammelt. Kanten er 46,19 milliarder lysår unna, og
  bakgrunnsstrålingen 45,27 milliarder lysår.

## Verdt å vite

- **Nøyaktighet:** posisjonene stemmer typisk innen noen kilometer når banedataene er ferske
  (de hentes to ganger i døgnet), og blir dårligere jo eldre de er og jo lenger du spoler.
- **Hva som mangler:** hemmelige satellitter er ikke i den offentlige katalogen, og biter under
  omtrent 10 cm spores ikke.
- **Tidsmaskinen** har antallet og høyden og helningen til hver bane fra katalogen, men ikke hvor
  på banen hvert objekt var, så det er spredt tilfeldig. For det som har falt ned, er banen den
  siste før det falt, og kan være lavere enn der det gikk det meste av tiden. 1 661 objekter
  mangler bane i katalogen og er bare med i tallene.
- **Jorda** fra i går har sømmer der satellittens striper møtes, og polarnatten er tom. Der
  brukes Blue Marble.
- **Sola og kometenes haler** er tegnet, ikke bilder. Halene peker riktig vei, lengden er
  omtrentlig.
- **Rusket:** noen biter som fortsatt regnes som i bane, har ingen ferske banedata. De er talt
  med i «fortsatt i bane», men vises ikke på kloden.
- **Gruppene** er satt ut fra navnet i katalogen (for eksempel STARLINK eller NAVSTAR), ikke for
  hånd per satellitt.
- **Wikidata:** når to oppføringer har samme katalognummer (ISS og modulen Zarja), brukes den
  med lavest Q-nummer, og opplysningene blandes aldri.
- **Bakgrunnsstjernene** er pynt, ikke ekte posisjoner.

Nivå 2:

- **Avstander og størrelser er ekte.** På avstand er sola og planetene mindre enn en piksel og
  vises som lysende punkter. Klikk på en, så flyr kameraet dit og følger den, og du kan zoome
  inn til en klode i riktig størrelse, opplyst fra sola. Fargene og stripene er forenklet.
- **Utvalget:** asteroider med absolutt størrelse under 14 (omtrent 5–10 km og større),
  jordnære under 20 (omtrent 300 m og større), alle i Kuiperbeltet og alle kentaurer, og de
  nummererte kometene.
- **Nøyaktighet:** planetene stemmer med JPL Horizons til omtrent en tusendel av avstanden fra
  sola. Småplanetene følger én fast bane fra datoen banen gjelder for, uten dragningen fra
  planetene. Rundt i dag er de nøyaktige, men tiår unna er de omtrentlige.
- **Romsondene etter i dag** er JPLs prognoser.
- **Oppskytingsdatoer:** Wikidata oppgir 1973 for Pioneer 10, mens JPLs bane begynner 3. mars
  1972, som er riktig. Der de to ikke stemmer, viser siden JPLs dato og sier fra.
- **Nær jorda:** sjansene og avstandene er NASAs egne tall. Siden tegner banene enklere, uten
  jordas dragning, så selve passeringen i bildet er omtrentlig. Apophis kommer i bildet nærmest
  29 000 km fra jordas sentrum, omtrent tre timer etter NASAs tidspunkt. NASA regner 38 000 km.
- **Månene** stemmer med Horizons innen noen tideler av en prosent. Jordas måne regnes fra
  Astronomical Almanacs formel og stemmer innen omtrent 0,2 %.
- **Den gule prikklinja** nær Jupiter-banen er ekte: over 50 biter av kometen
  73P/Schwassmann–Wachmann, som brakk opp i 1995 og 2006.

Nivå 3:

- **Bevegelsen** er en rett linje. Uten målt fart mot eller fra oss beveger stjernen seg bare
  på tvers av synslinja.
- **Hipparcos-stjernene** har omregnet farge og lysstyrke og er ikke med i HR-diagrammet. Tette
  dobbeltstjerner kan ha unøyaktige avstander: Alfa Centauri A og B får 4,32 og 4,09 lysår,
  mens de beste målingene gir 4,37.
- **Himmelen herfra** viser ikke slike dobbeltstjerner fra hverandre: avstandsfeilen kan
  plassere følgestjernen tusenvis av AU foran eller bak, så Toliman ville lyst som størrelse −5
  sett fra Rigil Kentaurus. En stjerne i nesten samme retning fra sola (innen 3 bueminutter) og
  innen en halv parsec er derfor utelatt, og panelet sier hvilken. Fra stjerner lenger ute enn
  326 lysår mangler de som er for svake til å ses fra jorda, så himmelen kan være litt for tom
  i den retningen. Stjernebildet sola står i, regnes med grensene slik de er sett fra jorda.
- **Masser og radier** i grafene er bare de målte. Arkivets anslag fra en modell er utelatt.

Nivå 4:

- **Avstanden i det store bildet** er regnet fra rødforskyvningen, i et flatt univers med
  Hubble-konstant 70 og 30 % materie (z = 0,1 gir 418 Mpc og 1,30 milliarder år, som vanlige
  kalkulatorer). Galaksenes egen fart flytter dem noen titalls millioner lysår, så hopene er
  strukket ut mot oss.
- **Hubble-diagrammet flater ut** lenger ut enn 36 millioner lysår. Det skyldes utvalget:
  katalogen tar bare med galakser som er nærmere enn det eller beveger seg saktere enn omtrent
  600 km/s.
- **Melkeveien** er en skisse av riktig størrelse, ikke data.
- **VizieR** svarer fra flere speil som kommer og går. Nedlastingen prøver dem etter tur.
- **Lysbøyningen** rundt svarte hull bruker Einsteins formel for lys som passerer et stykke
  unna (2 Rs / b). Helt inn mot skyggen bøyes lyset enda mer, så bildet der er riktig i form,
  ikke i hver detalj. Skyggen har riktig størrelse. Ringen rundt den er tegnet, og
  bakgrunnsstjernene på siden om svarte hull er pynt.
- **Kollisjonene** er regnet med Newtons tyngdekraft og energitapet fra relativitetsteorien fram
  til den innerste stabile banen, og deretter som en utklingende tone. Det er en forenkling av
  det detektorene målte, men tallene stemmer: GW150914 brukte 0,17 sekunder fra 35 Hz til
  sammenstøtet og ringte på omtrent 250 Hz. Rutenettet har riktig form og takt, men bølgene
  er gjort milliarder av milliarder ganger høyere. Retningen til kollisjonene er bare kjent som
  store områder på himmelen, så de står ikke på kartet.
- **Under tre solmasser** regnes som nøytronstjerner. De tegnes som glødende kuler, ikke som hull.

Nivå 5 og 6:

- **Avstandene** er regnet fra rødforskyvningen med Planck 2018 (Hubble-konstant 67,66, 31 %
  materie, flatt univers). Nivå 4 bruker de rundere tallene 70 og 30 %, så galaksene ligger
  noen prosent lenger ut på nivå 5 og 6. Testene sjekker at datajobben og siden regner likt
  (`pipeline/cosmos.test.ts`).
- **Hopene langt ute** er bare de tyngste. Lette hoper er for svake å se så langt unna.
- **Superhopene** er Abell-hoper som ligger tett. Linjene går fra hver hop til midten av
  superhopen og er ikke tråder i rommet. Laniakea er merket ved midten, ikke tegnet.
- **Kvasarene** er der Sloan så, mest på den nordlige himmelen bort fra Melkeveien. Hullene
  mellom feltene er ikke tomt rom.
- **Bakgrunnsstrålingen** er WMAPs kart lagt på en kule, med fargene skrudd opp. Variasjonene er
  på noen hundretusendeler av en grad.

## Kilder og lisenser

Koden er MIT-lisensiert (se `LICENSE`).

| Hva | Kilde | Vilkår |
| --- | --- | --- |
| Banedata, katalog, eier- og stedskoder | [CelesTrak](https://celestrak.org) | Offentlige data, kreditert her |
| Operatør, bilder, artikkellenker | [Wikidata](https://www.wikidata.org) | CC0 |
| Artikkeltekst (hentes live) | [Wikipedia](https://www.wikipedia.org) | CC BY-SA 4.0 |
| Oppskytinger | [Launch Library 2, The Space Devs](https://thespacedevs.com) | Gratis, med grense på antall kall |
| Jorda i går | [NASA GIBS](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api), VIIRS på NOAA-20 / Suomi NPP | NASA, fritt |
| Jorda (der bildet mangler data) og bylysene | NASA Blue Marble Next Generation og Black Marble 2016 (via Wikimedia Commons og NASA Earth Observatory) | NASA, fritt |
| Været (nivå 1) | Værmodellen GFS fra NOAA/NCEP, via [PacIOOS ERDDAP](https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global.html) (University of Hawaii), med [NOAA CoastWatch](https://coastwatch.pfeg.noaa.gov/erddap/griddap/NCEP_Global_Best.html) som reserve | Fritt å bruke og dele |
| Nordlys, Kp og solvind (nivå 1, hentes live) | [NOAA Space Weather Prediction Center](https://www.swpc.noaa.gov), OVATION og Kp | Offentlig eiendom |
| Solflekktall, solsyklus, utbrudd og varsler (nivå 1, hentes live) | [NOAA SWPC](https://www.swpc.noaa.gov/products/solar-cycle-progression), GOES røntgen og varsler | Offentlig eiendom |
| Bilder av sola (nivå 1, vises live) | [NASA Solar Dynamics Observatory](https://sdo.gsfc.nasa.gov/data/), HMI og AIA 193 Å | Fri bruk, NASA/SDO |
| Ildkuler (nivå 1, hentes daglig) | [NASA/JPL CNEOS Fireball Data API](https://ssd-api.jpl.nasa.gov/doc/fireball.html), målinger fra amerikanske myndigheters sensorer | Offentlig (NASA/JPL) |
| Naturhendelser (nivå 1, hentes daglig) | [NASA EONET](https://eonet.gsfc.nasa.gov/) v3, åpne hendelser siste 30 dager | Offentlig (NASA) |
| Land og byer til stedskortet (nivå 1) | [Natural Earth](https://www.naturalearthdata.com/) 1:50m, admin 0 countries og populated places | Offentlig eiendom |
| Havtemperatur, avvik og sjøis (nivå 1) | [NOAA Coral Reef Watch](https://coralreefwatch.noaa.gov/) (CoralTemp og avvik, 5 km), via [PacIOOS ERDDAP](https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.html) | Offentlig eiendom (NOAA) |
| Hele jorda fra L1 (nivå 1, lista hentes daglig, bildene fra NASA) | [NASA EPIC](https://epic.gsfc.nasa.gov/) på DSCOVR | Offentlig (NASA) |
| Bilder tatt fra rommet (stedskortet, hentes live) | [NASA Image and Video Library](https://images.nasa.gov/) | Offentlig (NASA), kreditert her |
| Nære møter og det som faller ned (nivå 1) | [CelesTrak SOCRATES](https://celestrak.org/SOCRATES/) og CelesTrak-listen over objekter som faller | Offentlige data, kreditert her |
| Havstrømmer (nivå 1) | [NOAA CoastWatch](https://coastwatch.pfeg.noaa.gov/erddap/griddap/nesdisSSH1day.html), havhøyde og geostrofiske strømmer fra altimetri | Offentlig eiendom (NOAA) |
| Bølger (nivå 1) | WaveWatch III (NOAA/NCEP) via [PacIOOS ERDDAP](https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.html) | Fritt å bruke og dele |
| Årstidene i «Lys» (nivå 1) | [NASA Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), topografi og havbunn, én for hver måned i 2004 (Reto Stöckli, NASA Earth Observatory) | Offentlig (NASA) |
| Klima (nivå 1) | [NASA GISTEMP v4](https://data.giss.nasa.gov/gistemp/) via [NOAA PSL](https://psl.noaa.gov/data/gridded/data.gistemp.html); CO₂ fra [NOAA GML Mauna Loa](https://gml.noaa.gov/ccgg/trends/); havisen fra [NSIDC Sea Ice Index](https://nsidc.org/data/g02135) v4 | Offentlig (NASA, NOAA); NSIDC fritt med kreditering |
| Potetjorda (nivå 1) | EGM2008, National Geospatial-Intelligence Agency, 5-minutters rutenett fra [GeographicLib](https://geographiclib.sourceforge.io/C++/doc/geoid.html) | Offentlig (NGA) |
| Magnetfeltet (nivå 1) | [IGRF-14](https://www.ncei.noaa.gov/products/international-geomagnetic-reference-field), International Association of Geomagnetism and Aeronomy, via NOAA NCEI | Offentlig, fritt å bruke |
| Plategrensene (nivå 1) | [PB2002](http://peterbird.name/oldFTP/PB2002/), Peter Bird, «An updated digital model of plate boundaries», G³ 4(3), 2003 | Fritt for forskning og undervisning, kreditert her |
| Kystlinjene tilbake til Pangea og hvor du var (nivå 1) | Platemodellen til Müller m.fl. 2019 (Tectonics), via [GPlates Web Service](https://gws.gplates.org/) (EarthByte, Universitetet i Sydney) | CC BY 4.0 |
| Jordskjelv (nivå 1, hentes live) | [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php), alle skjelv fra M 2,5 siste sju døgn | Offentlig eiendom |
| Tog og ferjer i Norge (nivå 1, hentes live) | [Entur, sanntidsposisjoner](https://developer.entur.org/pages-real-time-vehicle-positions) | NLOD |
| Kystlinjer, landegrenser og Norges grense | [Natural Earth](https://www.naturalearthdata.com) | Fritt (public domain) |
| Planetene (nivå 2) | [JPL, Approximate Positions of the Planets](https://ssd.jpl.nasa.gov/planets/approx_pos.html) | NASA/JPL, kreditert her |
| Småplanetene (nivå 2) | [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html) | NASA/JPL, kreditert her |
| Romsondebaner og måner (nivå 2) | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | NASA/JPL, kreditert her |
| Deep Space Network akkurat nå (nivå 2) | [NASA DSN Now](https://eyes.nasa.gov/dsn/dsn.html) (`dsn.xml` og `config.xml`), hentet i nettleseren | NASA, kreditert her |
| Været på Mars (nivå 2) | [NASA, Mars Weather (REMS, Centro de Astrobiología)](https://science.nasa.gov/mission/msl-curiosity/) | Offentlig, kreditert her |
| Rutene til roverne (nivå 2) | [NASA JPL, MMGIS-kartene for MSL og Mars 2020](https://mars.nasa.gov/maps/location/) | Offentlig |
| Rå bilder fra Mars (nivå 2) | [NASA JPL, Raw Images](https://science.nasa.gov/mission/mars-2020-perseverance/raw-images/) | Offentlig (NASA/JPL-Caltech) |
| Aksene og rotasjonen (nivå 2) | [IAU WGCCRE](https://doi.org/10.1007/s10569-017-9805-5), Archinal mfl. 2018: nordpol og rotasjon | Fakta |
| Kometer nå (nivå 2) | [JPL Small-Body Database Query API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html): baneelementer og lysstyrke (M1, K1) | Offentlig (NASA/JPL) |
| Tyngdekraften på klodene (nivå 2) | [JPL, Planetary Physical Parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html) og [Planetary Satellite Physical Parameters](https://ssd.jpl.nasa.gov/sats/phys_par/), GM og radius | Offentlig (NASA/JPL) |
| Bilder og film av klodene (nivå 2, hentes live) | [NASA Image and Video Library](https://images.nasa.gov/) | NASA, fritt med kreditering ([retningslinjer](https://www.nasa.gov/nasa-brand-center/images-and-media/)) |
| Interstellare besøkende (nivå 2) | [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html), baneelementene til 1I, 2I og 3I | Offentlig (NASA/JPL) |
| Koronamasseutbrudd (nivå 2) | [NASA CCMC, DONKI](https://kauai.ccmc.gsfc.nasa.gov/DONKI/), via [api.nasa.gov](https://api.nasa.gov/) | Offentlig (NASA) |
| Solflekkene på kloden (nivå 2) | [NASA Solar Dynamics Observatory](https://sdo.gsfc.nasa.gov/data/), HMI i synlig lys | Fri bruk, NASA/SDO |
| Solvindens fart (nivå 2, hentes live) | [NOAA SWPC](https://www.swpc.noaa.gov/products/real-time-solar-wind), målt ved L1 | Offentlig eiendom |
| James Webb akkurat nå (nivå 2) | [STScI, JWST Observing Schedules](https://www.stsci.edu/jwst/science-execution/observing-schedules) | Offentlig, kreditert her |
| Nær jorda (nivå 2) | [JPL Sentry](https://cneos.jpl.nasa.gov/sentry/) og [Close Approach Data](https://cneos.jpl.nasa.gov/ca/) | NASA/JPL, kreditert her |
| Stjernene (nivå 3) | [ESA Gaia DR3](https://www.cosmos.esa.int/web/gaia/dr3) og Hipparcos, via [Gaia-arkivet](https://gea.esac.esa.int/archive/) | ESA/Gaia/DPAC, kreditert her (CC BY-SA 3.0 IGO) |
| Stjernebildene (nivå 3) | [d3-celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn: strekene og IAU-grensene | BSD 3-Clause, se `public/data/stars/constellations-LICENSE.txt` |
| Meldingene til andre stjerner (nivå 3) | [Wikipedia, List of interstellar radio messages](https://en.wikipedia.org/wiki/List_of_interstellar_radio_messages); posisjoner fra Wikidata og Hipparcos | CC BY-SA 4.0 (Wikipedia), CC0 (Wikidata) |
| Stjernenavn (nivå 3) | [IAU Catalog of Star Names](https://www.iau.org/public/themes/naming_stars/) | CC BY |
| Eksoplanetene (nivå 3) | [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu) | NASA, kreditert her |
| Nabogalaksene (nivå 4) | [Updated Nearby Galaxy Catalog](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/AJ/145/101), Karachentsev mfl. 2013, via VizieR | Kreditert her |
| Andromeda-kollisjonen (nivå 4) | Massene og odds fra [Sawala mfl. 2025](https://doi.org/10.1038/s41550-025-02563-1) (Nature Astronomy); Andromedas fart fra [van der Marel mfl. 2012](https://doi.org/10.1088/0004-637X/753/1/8); tidevannshaler som hos Toomre og Toomre 1972 | Egen modell, tall fra artiklene |
| Den kosmiske kalenderen | Idéen fra Carl Sagan, *The Dragons of Eden* (1977); alderen fra Planck 2018; alderne fra forskningen: JADES-GS-z14-0 (Carniani mfl. 2024), stjernedannelsen (Madau og Dickinson 2014), solsystemet (Connelly mfl. 2012), Jack Hills-zirkon (Wilde mfl. 2001), Dresser-stromatolittene, den geologiske tidsskalaen (ICS 2024), Tiktaalik (Daeschler mfl. 2006), Homo (Villmoare mfl. 2015), Jebel Irhoud (Hublin mfl. 2017), hulemaleriet på Sulawesi (Oktaviana mfl. 2024); flere hendelser: Gaia-Enceladus (Helmi mfl. 2018), mørk energi (Riess mfl. 1998, Perlmutter mfl. 1999), Acasta-gneisen (Bowring og Williams 1999), rødalger (Bengtson mfl. 2017), Lomekwi (Harmand mfl. 2015), Dmanisi (Lordkipanidze mfl. 2013), Wonderwerk (Berna mfl. 2012), L'Anse aux Meadows (Kuitems mfl. 2021) | Egne tekster |
| Bildene i den kosmiske kalenderen | [ESA/Hubble](https://esahubble.org/images/), [ESA/Webb](https://esawebb.org/images/), [ESO](https://www.eso.org/public/images/), [NASA Image and Video Library](https://images.nasa.gov/) og [Wikimedia Commons](https://commons.wikimedia.org/); maleriene av Charles R. Knight (Field Museum, Princeton University Art Museum). Hvert bilde med kreditering og lenke står i `src/scripts/calendar/pictures.ts` og i «Om kalenderen» | CC BY 4.0 (ESA, ESO), fri bruk (NASA, Knight) og CC BY / CC BY-SA for bildene fra Commons, som oppgitt per bilde |
| Kulehopen på Teorier | NASA/CXC/M. Weiss. X-ray: NASA/CXC/CfA/M. Markevitch et al.; Optical: NASA/STScI, Magellan/U. Arizona/D. Clowe et al.; Lensing: NASA/STScI, ESO WFI, Magellan/U. Arizona/D. Clowe et al. (Wikimedia Commons, 1e0657_scale.jpg) | Offentlig eiendom, kreditert på siden |
| Spektrallinjene på Lyset | [NIST Atomic Spectra Database](https://physics.nist.gov/PhysRefData/ASD/lines_form.html), de sterkeste linjene i synlig lys | Offentlig eiendom (NIST) |
| Sola i seks bølgelengder på Lyset (vises rett fra NASA) | [NASA/SDO](https://sdo.gsfc.nasa.gov) og AIA-, EVE- og HMI-teamene | NASA, kreditert på siden |
| Fargen på et varmt legeme | CIE 1931 som tilpasset i [Wyman, Sloan og Shirley 2013](https://jcgt.org/published/0002/02/01/) | Formler |
| Den lyseblå prikken på Liv i rommet (`public/img/life/pale-blue-dot.jpg`, utsnitt) | NASA/JPL-Caltech, [PIA23645](https://photojournal.jpl.nasa.gov/catalog/PIA23645) (Wikimedia Commons) | Offentlig eiendom, kreditert på siden |
| Transittsonen på Liv i rommet | Regnet fra stjernekartet (Gaia DR3) og NASA Exoplanet Archive, etter [Kaltenegger og Pepper 2020](https://doi.org/10.1093/mnrasl/slaa161) | Som stjernekartet |
| Bildene på avstandsstigen | ESA/Hubble: PGC 18431 (potw1523a), NGC 4710 (heic0914a), M106 (heic1302a) og HE0435-1223 (heic1702a); ESO: nøytronstjerner (eso1733a); Bernardo Strozzi, *Eratosthenes underviser i Alexandria* (1635, PD, Wikimedia Commons); NASA (Apollo 11 og SDOs bilde av Venuspassasjen 2012, PD); ESA/Gaia/DPAC (CC BY-SA 3.0 IGO); ESA/Hubble: RS Puppis (heic1323a) og SN 1994D (opo9919i); NASA, ESA og Hubble Heritage Team: cefeiden V1 (opo1115a); ESA/Webb: weic2209a; NASA/WMAP | Fri bruk eller CC BY 4.0 / CC BY-SA 3.0 IGO, kreditert på siden |
| Avstandsstigen | Leavitts lov fra Benedict mfl. (2007, *AJ* 133, 1810); V1 i Andromeda fra Hubble (1925) og AAVSO; Hubble-konstanten fra Riess mfl. (2022, SH0ES) og Planck (2018); den kosmiske linjalen (BAO) fra Planck 2018; Månens avstand fra Astronomical Almanac | Egne tekster |
| Formørkelsene (nivå 1) | [NASA Eclipse Web Site](https://eclipse.gsfc.nasa.gov/), Fred Espenak (GSFC): tiårstabellene og stitabellene | Offentlig (NASA), kreditert her |
| Meteorsvermene (nivå 1) | [International Meteor Organization](https://www.imo.net/), Meteor Shower Calendar: toppene, timetallene og radiantene | Kreditert her |
| Det store bildet (nivå 4) | [2MASS Redshift Survey](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/ApJS/199/26), Huchra mfl. 2012, via VizieR | Kreditert her |
| S-stjernene | [Gillessen mfl. 2017](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/ApJ/837/30), via VizieR | Kreditert her |
| Svarte hull i Melkeveien | [BlackCAT](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/A+A/587/A61), Corral-Santana mfl. 2016; Gaia BH1–3 (Gaia DR3, El-Badry mfl. 2023, Gaia-samarbeidet 2024); Cygnus X-1 (Miller-Jones mfl. 2021) | Kreditert her |
| Svarte hull i andre galakser | [van den Bosch 2016](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/ApJ/831/134), via VizieR | Kreditert her |
| Kollisjonene | [GWTC, LIGO, Virgo og KAGRA](https://gwosc.org/eventapi/html/GWTC/), via Gravitational Wave Open Science Center | CC BY 4.0 |
| Galaksehoper fra røntgen (nivå 5) | [MCXC](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/A+A/534/A109), Piffaretti mfl. 2011, via VizieR | Kreditert her |
| Galaksehoper fra Planck (nivå 5) | [PSZ2](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/A+A/594/A27), Planck-samarbeidet 2016, via VizieR | Kreditert her |
| Abell-hoper og superhoper (nivå 5) | [Main SuperCluster Catalogue](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/MNRAS/445/4073), Chow-Martínez mfl. 2014, via VizieR | Kreditert her |
| Abell 1689 i røntgen og synlig lys (nivå 5) | [Chandras bildearkiv](https://chandra.harvard.edu/photo/2008/a1689/): røntgen NASA/CXC/MIT/E.-H. Peng mfl., synlig lys NASA/STScI (Hubble), lagret i `public/img/clusters/` | NASA, fritt med kreditering ([retningslinjer](https://chandra.harvard.edu/photo/image_use.html)) |
| eROSITA-himmelen (nivå 5) | [eRASS1](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/A+A/685/A106), Bulbul mfl. 2024, eROSITA-DE DR1, via VizieR; kartet er tegnet fra katalogen | Kreditert her |
| Kvasarene (nivå 6) | [SDSS DR16Q](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=VII/289), Lyke mfl. 2020, via VizieR | Kreditert her |
| Supernovaene (nivå 6) | [Pantheon+](https://github.com/PantheonPlusSH0ES/DataRelease), Scolnic mfl. 2022 og Brout mfl. 2022 (*ApJ* 938); bare rødforskyvning, avstand og feil er lagret | Kreditert her |
| Bakgrunnsstrålingen (nivå 6) | [WMAP, 9 år](https://science.nasa.gov/mission/wmap/), NASA / WMAP Science Team, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:WMAP_2012.png) | NASA, fritt (public domain) |
| Landemerkene (nivå 6) | Carniani mfl. 2024, Bunker mfl. 2023, Wang mfl. 2021, Bañados mfl. 2018, Beckwith mfl. 2006 | Kreditert her |
| Overflatene til planetene og Månen (nivå 2) | [Solar System Scope](https://www.solarsystemscope.com/textures/), bygd på NASA-data | CC BY 4.0 |
| Landingsstedene på Månen (nivå 2) | Wikipedia, [List of landings on extraterrestrial bodies](https://en.wikipedia.org/wiki/List_of_landings_on_extraterrestrial_bodies) og sidene om hver ferd, med posisjoner fra NASAs Lunar Reconnaissance Orbiter | Fakta; tekstene er skrevet her |
| Overflatene til månene og Pluto (nivå 2) | [USGS Astrogeology](https://astrogeology.usgs.gov/search?pmi-target=), globale mosaikker fra Galileo, Voyager, Cassini og New Horizons (Io, Europa, Ganymedes, Kallisto, Enceladus, Tethys, Dione, Rhea, Iapetus, Titan, Triton, Pluto); Mimas fra DLR (Roatsch mfl., Cassini); Phobos, Deimos, Uranus-månene og Charon fra [NASA 3D Resources](https://science.nasa.gov/3d-resources/) (USGS/JPL) | Offentlig eiendom, kreditert her |
| Hubble-konstanten (Teorier) | Planck-samarbeidet 2020 (2018-dataene), DESI-samarbeidet 2024, Freedman mfl. 2024 (CCHP), Riess mfl. 2022 (SH0ES) | Kreditert her |
| 3D-grafikk | [three.js](https://threejs.org) 0.183.2 | MIT |
| Baneberegning | [satellite.js](https://github.com/shashwatak/satellite-js) 5.0.0 | MIT |
| Grafer | [Apache ECharts](https://echarts.apache.org) 5.6.0 | Apache 2.0 |
| Skrift | Inter og JetBrains Mono | SIL OFL 1.1 |

three.js er låst til 0.183.2, siste versjon som virker i litt eldre nettlesere. Bibliotekene
kommer fra npm (lisensene følger pakkene), og skriftene ligger med lisensfilene i
`public/fonts/`.

## Oppsettet

Alle seks nivåene og siden om svarte hull har samme oppsett: noe du kan låse, en mappe med fakta, tid du kan spole i
og koblede grafer. Tiden er sanntid på jorda, år og tiår i solsystemet, hundre tusen år for
stjernene og lysets reise for galaksene, hopene og universet.


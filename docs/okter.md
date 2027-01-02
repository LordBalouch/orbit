# Øktnotat for ORBIT

Sist oppdatert: 2027-01-02 (gjennomgang og optimalisering #352–#357; økten kjørte på brukerens MacBook i ~/kode/orbit). Før det: 2027-01-01 natt (tre nye temaer #347–#350: Lyset, Tiden, Liv i rommet). Før det: 2026-12-30 kveld (kalenderen #307: ekte bilder bak månedene; før det samme dag #296–#306: plakat, gulv, nyttårsaften, bilder, nedlasting, liste, skalaer, utfolding, gå selv, neste år, quiz; før det 2026-12-28: størrelser #277–#289; økten kjørte på brukerens MacBook i ~/kode/orbit)

Denne filen er hukommelsen til prosjektet. Claude sin egen hukommelse og samtaleloggen ligger
bare på maskinen der økten kjørte, så alt en ny økt trenger for å fortsette, skal stå her.
Les hele filen før du gjør noe. Oppdater den underveis og på slutten av hver økt (se
`CLAUDE.md`).

## Hvor vi slapp

- **Nyest (2027-01-02, MacBook, `~/kode/orbit`): gjennomgang, «hva kan vi gjøre mer optimalt og
  bedre» (#352–#357).** Claude målte alle sidene (4G-struping), bygget, data, kode og CI, foreslo ti
  punkter, og brukeren sa «gjør det». Gjort:
  - **#352 ECharts:** `src/scripts/shared/echarts.ts` laster bare linje/stolpe/punkt og komponentene
    som brukes (grid, tooltip, legend, markLine, brush, toolbox, axisPointer). Importer alltid
    derfra, aldri `"echarts"` direkte. 336 → 195 kB gzip på sju sider.
  - **CLAUDE.md** hadde pytest/ruff (feil); rettet til npm/vitest/oxlint/oxfmt/fallow (ed10153).
  - **#353 CI:** `npm run lint` = `oxlint --deny-warnings` (0 advarsler nå; `no-unassigned-import`
    er av), og `npx fallow dead-code` er eget steg. Sjekkrekka trenger ikke lenger å telle 16
    advarsler.
  - **#354:** kalenderens år bruker små bilder (640 px, `public/img/calendar/small/`,
    `make calendar-small`): 3,1 → 0,7 MB ved åpning. Skriftene forhåndslastes i `Layout.astro`.
  - **#355 mobil:** under 720 px en «Meny»-knapp (`LevelNav.astro`, `shared/nav-menu.ts`) som
    åpner nivåer og temaer i to kolonner; Esc/klikk utenfor lukker. Temasidene hadde ingen meny på
    mobil før, 3D-toppen rullet sidelengs.
  - **#356 stjernekartet:** posisjonene i `stars.bin` er int16 med tre skalaer
    (`POSITION_SCALES` = 3000/300/10 per parsec, kolonnen `scale` sier hvilken) og leses med
    `unpackPositions` (`src/scripts/stars/data.ts`). gzip 5,3 → 4,0 MB. Bygget på nytt fra rådata
    (`make stars-build`); transittsonen ble 1 372 (én stjerne på kanten).
  - **#357:** Teorier bruker nå `shared/card-page.ts` (`mountCards(box, tabs, cards, { head, more,
    aliases })`); private kopier av `output`/`pressOne` i Lyset og Tiden fjernet. −180 linjer.
  - **Ikke gjort, med vilje:** dele opp `app.css` (10 000 linjer). Sidespesifikk CSS er bare
    ~20 kB av 136 kB (~5 kB gzip per side); ikke verdt risikoen.
  - **Mulig neste:** bildene i `public/img` (56 MB JPG) kan bli WebP (Chrome 90 kan det);
    `small-bodies.json` (1,6 MB gzip) og `objects.json` (1,2 MB gzip) er de neste store filene.
    På temasidene brytes EN·NO-knappen til egen linje på PC fordi menyen er lang.
  - Sjekkrekka nå: `npx tsc --noEmit -p . && npx oxfmt --check && npm run -s lint && npx fallow
    dead-code && npx vitest run && npx astro build` (974 tester).

- **Nyest (2027-01-01 natt, MacBook, `~/kode/orbit`): tre nye temaer, alle ferdige (#347–#350).**
  Brukeren: «andre ideer om flere nivåer?», så «kanskje flere med flere ideer. deretter bare gjør
  det så ser jeg på det når alt er ferdig, one go». Claude foreslo først Lyset, Tyngdebølgene,
  Stjernestøv, Liv, Nedslag og Utforskningen, men fant at mye finnes fra før (tyngdebølger med lyd
  på Svarte hull, periodesystemet etter opphav på nivå 4, ildkuler på nivå 1, Sentry og
  nedslagskalkulator på nivå 2, beboelig sone, Arecibo og radioboblen på nivå 3, Drake under
  Teorier). Utforskningen venter (brukeren tidligere: «Vent med fly og skip»). Laget tre sider med
  kort i faner, som på Teorier:
  - **Felles kortside:** `src/scripts/shared/card-page.ts` (`mountCards`, `seeAlsoLine`,
    `setOutput`, `pressOne`). Teorier ble flyttet over i #357.
  - **#347 Lyset** (`light.html`, `src/scripts/light/`): spekteret og lufta (forenklet, merket),
    fargen er temperaturen (Planck + CIE 1931-fit), sola i seks bølgelengder (SDO live), fotonene
    som treffer øyet, strekkodene (NIST), spillet «Hvilke stoffer er det?» (6 kilder, bl.a.
    nordlyset og nebulium), Doppler-slingringen (51 Peg b 55 m/s, Jupiter 12,5, jorda 0,09).
  - **#348 Tiden** (`time.html`, `src/scripts/time/`): soltid mot klokketid (NOAA-formler,
    analemma, seks byer + geolokasjon), stjernedøgnet (Orion), presesjonen (13 stjerner,
    stjernebildet ved vårjevndøgn), kalenderen (1582, 1700, Sveriges 30. februar 1712, 1918),
    jorda bremser (fossildata), skuddsekundene (27, IERS), fra vannur til atomur, klokka på
    Galdhøpiggen (23 ns/døgn).
  - **#349 Liv i rommet** (`life.html`, `src/scripts/life/`): livets grenser mot seks steder,
    stedene vi leter + ferdene (Clipper 2030, JUICE 2031, Rosalind Franklin 2028, Dragonfly 2034),
    å lese lufta (biosignaturer, tegnet), hvem kan se oss (jordas transittsone: 1 371 stjerner,
    26 planetsystemer; Kaltenegger og Faherty fant 1 402), den lyseblå prikken
    (`public/img/life/pale-blue-dot.jpg`, NASA PIA23645, PD). Ny pipeline `pipeline/life.ts`
    (`make life`) → `public/data/life/transit.json`; kjør på nytt når stjernene bygges på nytt.
  - **#350:** menyen fikk plass igjen (rullet sidelengs under ~1 430 px). «Liv» i menyen, tettere
    lenker under 1 500 og 1 366 px; siste lenke ender på 1 272 px ved 1 280 px. README-innledningen
    nevner temaene.
  - **#351:** direkte lenke til https://lordbalouch.github.io/orbit/ øverst i README (brukerens ønske).
  - Alle tre sider: axe 0 brudd på alle faner, testet i nettleseren. Tester 914 → 974.
  - **oxlint-grensen er nå 16 advarsler** (var 13): hver ny side har samme
    `no-unassigned-import`-advarsel for skriptet som alle sidene har. Bruk 16 i sjekkrekka.
  - **Neste steg / åpne spørsmål:** brukeren ser gjennom alt. Mulig neste: Utforskningen (når
    brukeren vil), flytte Teorier over på `card-page.ts`, utfordring/quiz per tema. Ingen kjente
    feil.

- **Forrige (2027-01-01 kveld, MacBook, `~/kode/orbit`): idéer for Teorier, alle ferdige (#334–#346).**
  Brukeren: «ide for nivå Theories», så «gjør det» til Claudes rekkefølge 0–13.
  Simuleringshypotesen er holdt ute (ingenting å regne på eller måle).
  - 0 axe-sjekk av siden slik den var: 0 brudd, ingen endring. Etter alt: 0 brudd på alle fem faner.
  - **#334:** fire faner (`views.ts`, `#view=gravity`; kort-lenker og gamle norske navn åpner riktig
    fane). **#344** la til en femte, **Oversikt**.
  - **#335:** «Hva kan avgjøre det?» på hvert kort (`deciders.ts`, én tekst per kort-id).
  - **#336:** Einstein på prøve (`einstein.ts`): Merkur 43″, lys 1,75″, Pound–Rebka, GPS 38,5 µs.
  - **#337:** Vis DESI 2025 på skjebnekortet (`desi.ts`). `cosmicFate` tar nå `wa` (CPL).
    DESI DR2 + CMB + DESY5: w0 −0,752, wa −0,86, Ωm 0,3191, H0 66,74.
  - **#338:** Urstoffene (`bbn.ts`, Steigman-formler, σ med teoriusikkerhet).
  - **#339:** Inflasjonen (`inflation.ts`, flekker 2,3°, ~10 000).
  - **#340:** Dobbeltspalten (`slit.ts`, simulert og merket, tre tolkninger).
  - **#341:** Kulehopen (`bullet.ts`, `public/img/theories/bullet-cluster.jpg`, NASA, PD, kreditert
    og i README-kildelisten).
  - **#342:** Hawking-stråling (`hawking.ts`). **#343:** Finjustert for galakser? (`finetune.ts`,
    lineær vekst, grove grenser ~200× og ~30 000×).
  - **#344:** tidslinjen (`timeline.ts`; `support` er valgfritt på kort). **#345:** sorteringsspill
    (`sort.ts`; `main.ts` lytter på `hashchange`). **#346:** lenker videre (`links.ts`) og ny
    innledning.
  - **Neste steg / åpne spørsmål:** Teorier har nå 15 kort. Mulig neste: egen utfordring per fane
    som på Avstandene, og om spillets poeng skal huskes i localStorage. Ingen kjente feil.

- **Eldre (2027-01-01, MacBook, `~/kode/orbit`): runde 2 med ideer for Avstandene, alle ferdige (#321–#333).** Brukeren:
  «flere ideer til nivå distances?», og så «gjør det» til Claudes rekkefølge. Rekkefølgen:
  - Først axe-sjekk (WCAG 2.1) av fanene og øvelsene fra runde 1.
  - 5 Stamtavlen til en avstand (velg et objekt, se trinnene det hviler på og usikkerheten).
  - 1 Rømer og Io (lysfarten fra formørkelsene).
  - 2 Finn perioden til en cepheide (brett ekte målepunkter).
  - 4 Mål rødforskyvningen i et spekter.
  - 6 Mauren på strikken (fotonet i et rom som utvider seg).
  - 8 Hvor liten er en vinkel (buesekund til Gaias mikrobuesekunder).
  - 10 Hvor langt kan du se (øyne, kikkert, teleskop, Hubble, JWST).
  - 3 Strekk supernovaene (Phillips).
  - 9 Baade-knappen 1952.
  - 7 Horisontene.
  - 11 Bygg stigen selv (puslespill).
  - 13 Lenker til andre nivåer.
  - 12 Utfordringen på hver fane.
  - Utelatt fordi det finnes fra før: Hubble-spenningen (teorier), Leavitt og «Mål Hubbles lov
    selv» (nivå 4), stjernebildene i 3D, avstanden til fødselslyset og radioboblen (stjerner).
  - **Ferdig:**
    - axe-sjekken: 0 brudd på alle faner og øvelser på Avstandene. Ingen endring trengtes.
    - **#321:** fanen «Stamtavlen» (`#view=pedigree`, `pedigree.ts`), elleve objekter.
    - **#322:** «Rømer og Io» (`#ex=romer`, `romer.ts`).
    - **#323:** «Finn perioden» (`#ex=fold`, `fold.ts`). Nettene er simulert fra V1, og det står
      på siden.
    - **#324:** «Mål rødforskyvningen» (`#ex=spectrum`, `spectrum.ts`). Spektrene er tegnet.
    - **#325:** «Mauren på strikken» i Hvor langt? (`stretch.ts`).
    - **#326:** «Hvor liten er en vinkel?» under Stamtavlen (`angles.ts`).
    - **#327:** «Hvor langt kan du se?» i Hvor langt? (`reach.ts`).
    - **#328:** «Strekk supernovaene» (`#ex=phillips`, `phillips.ts`), simulert og merket.
    - **#329:** «Baade-knappen, 1952» i Historien (`baade.ts`).
    - **#330:** «Horisontene» i Hvor langt? (`horizons.ts`). Hendelseshorisonten er regnet ut
      fra Planck-modellen (16,6 mrd. lysår).
    - **#331:** «Bygg stigen selv» (`#ex=puzzle`, `puzzle.ts`).
    - **#332:** lenker videre (`.see-also`) til nivå 4, Teorier (`theories.html#hubble`) og
      nivå 3 (`stars.html#radio=1`).
    - **#333:** en utfordring nederst på fem faner (`challenges.ts`), lagret i `localStorage`
      under `orbit-distance-challenges`.
  - **Alle 13 ideene i runde 2 er ferdige og publisert.** Hver er testet i headless Chrome, og
    axe fant ingen brudd.
  - Headless Chrome regnes som «mindre bevegelse» (`PREFERS_STILL`), så avspilling hopper rett til
    slutten i testene. Det er riktig.
  - **Neste:** vente på brukerens inntrykk. Fanen Mål selv har nå elleve øvelser i to rader; det
    kan bli verdt å gruppere dem.

- **2026-12-31, MacBook, `~/kode/orbit`: ideer til nivå Avstandene, alle ferdige (#308–#320).** Brukeren: «nå
  ideer til nivå distances». Claude la fram 16 ideer i fire grupper:
  - **Visuelt:**
    1. Faner.
    2. 3D-reise ut gjennom stigen.
    3. Ekte bilder per trinn.
  - **Trinnene som mangler:**
    4. Antikken: Eratosthenes og Aristarkhos.
    5. Venuspassasjen 1769 med Hell i Vardø.
    6. Radarekko fra Venus.
    7. Sidegrenene: TRGB, Tully–Fisher, maser i NGC 4258, gravitasjonsbølger (GW170817) og
       linser.
  - **Mål selv:**
    8. Blink-parallakse.
    9. Laserfotonene.
    10. Feilen som forplanter seg.
    11. Hvilken avstand? (fire mål og vinkelstørrelsen som snur).
  - **Forstå:**
    12. Historien om målingene.
    13. Den store debatten 1920.
    14. Reisetid.
    15. Avstandene i nabolaget ditt.
    16. Quiz.
  - Brukeren: «kjør i den rekkefølgen du mener er best». Planen er 3, 4, 5, 1 med 8 og 6, så 10,
    7, 11, 2, 12, 13, 9, 14, 15 og 16.
  - **Ferdig:**
    - **#308:** et ekte bilde per trinn (`distances/pictures.ts`, `public/img/distances/`). Knappen
      på kortet åpner bildet stort med kreditering, og Esc lukker.
    - **#309:** trinnet antikken (`ancient`), med Eratosthenes og Aristarkhos.
    - **#310:** trinnet Venuspassasjen (`transit`), etter laseren fordi stigen må stige. `SEE` er
      nå per trinn.
    - **#311:** fanene Stigen og Mål selv (`#view=measure`), med blinkkomparatoren
      (`blink.ts` og `measure.ts`).
    - **#312:** radarekko fra Venus (`radar.ts` og `radar-view.ts`). Velgeren for øvelser bruker
      `#ex=`.
    - **#313:** «Feilen følger med opp» (`carry.ts` og `carry-view.ts`), en øvelse under Mål selv.
    - **#314:** fanen «Andre veier» (`#view=routes`, `routes.ts` og `routes-view.ts`), med fem
      sidegrener, H0 for hver og et bilde per kort.
    - **#315:** «Hvilken avstand?» (`four.ts` og `four-view.ts`), med fire avstander og
      vinkelstørrelsen som snur ved z ≈ 1,6.
    - **#316:** fanen «Reisen» (`#view=journey`, `journey.ts`), en vei i 3D med et felt per
      trinn og ekte bilder langs veien. three.js lastes først når fanen åpnes.
    - **#317:** fanen «Historien» (`#view=history`, `history.ts` og `history-view.ts`). Den viser
      hvor mye hver måling bommet, og har den store debatten der du velger Shapley eller Curtis.
      Bildet er V1 fra ESA/Hubble opo1115a.
  - `ship.sh` venter nå på CI med `gh api` i en løkke, så nettfeil ikke stopper den.
  - **Pass på:** `git add -A src` tar med nye filer som ennå ikke er ferdige. Det var slik et
    utkast av `radar.ts` kom med i #311.
    - **#318:** øvelsen «Fotonene som kommer tilbake» (`photons.ts` og `photons-view.ts`). Den
      følger APOLLO: 115 mJ ved 532 nm, seeing, speilstørrelse og reflektor (Apollo 11/15), og du
      kan skyte 20 pulser og telle fotonene som kommer tilbake.
    - **#319:** fanen «Hvor langt?» (`#view=far`). Reisetid med sju fartøy fra gange til lys
      (`travel.ts`), der det som tar lenger tid enn universets alder blir oransje. Skalamodellen
      (`model.ts`) lar Sola være fotball, klinkekule, sandkorn eller atom. Idé 15 (nabolaget) ble
      skalamodellen med kjente avstander fra hverdagen.
    - **#320:** «Gjett avstanden» (`quiz.ts` og `quiz-view.ts`) nederst i «Hvor langt?»: ti
      avstander, en logaritmisk glider og poeng etter hvor mange tierpotenser du bommer med.
  - **Alle 16 ideene er ferdige og publisert.**
  - **Neste:** vente på brukerens inntrykk. En axe-sjekk (WCAG 2.1) av de nye fanene og
    øvelsene på Avstandene er ikke gjort ennå. Alt er testet i headless Chrome uten feil i
    konsollen.

- **Nyest (2026-12-30 kveld, MacBook, `~/kode/orbit`): ekte bilder i kalenderen (#307).**
  Brukeren syntes de kodetegnede maleriene var stygge, særlig januar–mars på skalaen Jorda, og
  spurte om en spillmotor ville hjelpe. Svaret var nei: Claude kan ikke lage rasterbilder, og en
  motor gjør ikke kunsten bedre. Anbefalingen var ekte bilder. Brukeren: «gjør det med bildene i
  kalenderen så tror jeg det går greit med de andre». Andre nivåer skal altså IKKE gjøres om nå.
  Ingen KI-bilder, bare ekte bilder med fri lisens.
  - **Gren `cal-pictures`, PR #307, flettet inn 21:11Z.** CI sto i kø i over fire timer fordi
    GitHub Actions var treg. Forsøk 2 gikk grønt.
  - **Neste:** vente på brukerens inntrykk av bildene.
  - 60 bilder i `public/img/calendar/` (ca. 13 MB, maks 1600 px, JPEG q80):
    - Hubble, Webb og ESO: dypfelt, kvasar, Malstrømgalaksen, Antennene, Stephans kvintett,
      Skapelsens søyler, HL Tauri, Betelgeuse og Ringtåken.
    - WMAP-bakgrunnsstrålingen.
    - NASA-tegninger og -foto: sammenstøtet som lagde Månen, bombardementet, Blue Marble, Voyager,
      formørkelsen, ISS-bilder, Venus og Andromeda.
    - Charles R. Knights malerier fra Field Museum (fri bruk): kambrium til pliocen, mammuter,
      Le Moustier og Font-de-Gaume.
    - CC BY / CC BY-SA fra Wikimedia Commons: hadeikum, stromatolitter, jernbånd, snøballjord,
      Volvox, Ediacara, Olduvai, håndøks, Lascaux og Göbekli Tepe.
  - `src/scripts/calendar/pictures.ts` er generert. Hvert bilde har `file`, `age` (år siden;
    negativ for framtida), `no`, `en`, `credit`, `license`, `source` og eventuelt `focus`.
  - `month-pictures.ts` erstatter `month-art.ts`, som er fjernet:
    - `monthAges` regner ut hvilken tid en måned dekker. `pickPicture` velger bildet nærmest
      midten av den tiden, eller det nærmeste hvis ingen ligger innenfor.
    - `CHOSEN` overstyrer fem måneder: universets januar (CMB), september (HL Tauri) og desember
      (Blue Marble), Jordas desember (dinosaurer) og Menneskenes desember (Font-de-Gaume).
    - `paintMonth` beskjærer bildet som «cover» på plakaten, gulvet og utfoldingen, og
      `loadPictures()` laster bildene først.
  - Bildet krediteres i hjørnet av arket (`.cal-credit`), nederst i hver måned på plakaten og
    som en liste med lenker i «Om kalenderen» (`#cal-credits`, `listCredits()` i `main.ts`).
    README har en ny kilderad.
  - Svake punkter brukeren kan be om å bytte:
    - Menneskene gjentar bilder (savanne, Olduvai, håndøks og ild to ganger hver).
    - Volvox og is-planeten er mørke.
    - Neste år gjentar noen bilder.
  - Verktøy i kladdemappen `pics/`, som forsvinner med maskinen:
    - `cat.py` lister Commons-kategorier.
    - `nasa.py` og `nget.py` henter fra NASAs bilde-API.
    - `grab.py` henter fra ESA og ESO.
    - `build.py` beskjærer, krymper og skriver `pictures.ts`.
    - PIL virker bare med `arch -x86_64 python3`. Python-SSL feiler, så skriptene bruker curl.
  - Ikke gjort: axe-sjekk.

- **Nyest (2026-12-30, MacBook, `~/kode/orbit`): kalenderen som plakat og som gulv i 3D.**
  Brukeren: «kjør ide 10, deretter kom opp med forslag og ideer til nivå calender». Underveis
  sendte brukeren et bilde av en kosmisk kalender-plakat: hver måned et eget maleri (Big Bang i
  januar, galakser, solsystemet, lava, hav og jord i desember), tynne hvite ruter, store
  månedsnavn og hendelsene skrevet i dagene. Plakaten er et annet menneskes kunstverk, så vi
  kopierer den ikke. Maleriene tegnes med kode.
  - **#296:** `calendar/month-art.ts`:
    - `paintMonth` maler hver måned med canvas 2D: stjerner, tåker, galakser, svart hull, kometer
      og planeter.
    - Land og skyer i oktober til desember er value noise via `surface()`.
    - `monthPicture(m, w, h)` gir en JPEG-data-URL som lagres i cachen.
    - `grid.ts` legger bildene som CSS-variabler (`--art-s3`, `--art-l11`) på roten, med et
      mørkt slør. Bare dette året er malt, neste år ikke.
    - Årsarket har tre kolonner. Den siste hendelsen hver dag står i ruta, og navnet flyter inn
      i tomme dager samme uke (`--room`).
    - Arkene under en måned ligger på månedens maleri (`.cal-cells.art`).
  - **#297:** fanen «Gulvet» (`#view=floor`):
    - `floor-layout.ts`: 1 m per dag, tre måneder i bredden og fire nedover, `dayPlace`/`dayAt`,
      med tester.
    - `floor.ts`: three.js med plakaten som `CanvasTexture` (112 px/m), lysende søyler
      (0,5 + 0,55·√n m), en person på 1,8 m ved 31. desember og OrbitControls.
    - Kameraet flyttes til høyre for kortet med `setViewOffset`.
    - «▶ Gå gjennom året», «Hele året» og «31. desember». Klikk på en dag går dit. Merkelappene
      er HTML (`.cal-floor-tag`).
    - Gulvet lages først når fanen åpnes (`floor ??= setupFloor`).
    - oxlint forbyr en egenskap som heter `then` (`no-thenable`), så den heter `arrive`.
  - Testhjelperen `earthcheck.py` i kladdemappen var borte. Den nye er `cdp.mjs` (Node,
    CDP på port 9333) med skript som `floor.mjs`.
  - Brukeren svarte: «dropp mine egne hendelser, men kjør alle de andre i den rekkefølgen som er
    best». Rekkefølgen er:
    1. nyttårsaften;
    2. bilder;
    3. plakat;
    4. liste;
    5. skalaer;
    6. 31. desember åpner seg på gulvet;
    7. gå selv på gulvet;
    8. neste år som mørkt gulv;
    9. quiz.
  - **#298:** `eve.ts` gjør nyttårsaften til en klokke (`#view=eve`, knappen «🕛 Nyttårsaften» på
    arket).
    - Tiden spilles logaritmisk: `beforeAt(p) = 86400·10^(−7p)`.
    - Nedtelling de siste 10 sekundene, og fyrverkeri ved midnatt, men ikke med redusert
      bevegelse.
  - **#299:** `icons.ts` har strekikoner for alle 79 hendelsene (`iconSvg`, `iconPath`). De vises
    i årsarket, månedsarkene (stort i hjørnet, `.cal-pic`), nyttårsaften og på gulvet (Path2D).
  - **#300:** `poster.ts` (`paintPoster`, `eventsByDay`, `downloadPoster`). Gulvet bruker samme
    tegning. «⤓ Last ned plakaten» gir en JPG på 3632 × 5592.
  - **#301:** `list.ts` er dialogen «☰ Alle hendelser», med søk.
  - **#302:**
    - `SCALES` og `SCALE` i `timeline.ts` leses fra `#scale=`, og `SPAN` og `YEARS_PER_SECOND`
      følger skalaen.
    - Universet, Jorda (4,567e9), Dyrene (539e6) og Menneskene (2,8e6). Byttet laster siden på
      nytt.
    - `HISTORY`, `yearsText` og `unitsText` ligger i `words.ts`. `painterFor` velger maleriet
      for samme tid i universets år.
    - Rettet: `shortAgo` skrev «15,3 000 år».
  - **#303:** `unfold.ts`, knappen «⤵ Åpne 31. desember» på gulvet.
    - Arkene fra `pathToMidnight().slice(2)` legges foran plakaten (1 m per rute), med lysende
      linjer fra den siste ruta.
    - Kameraet går gjennom arkene, og kortet viser den siste hendelsen utenfor ruta som åpner
      neste ark.
  - **#304:** `walker.ts`, knappen «🚶 Gå selv»: førsteperson med piltaster eller WASD, Shift og
    musa.
    - Floor-API-et har fått `walkingSelf()`. Da overlater `main.ts` tastene til gulvet, og Esc
      går ut.
    - `dt` er begrenset til 0,25 s.
  - **#305:** neste år som mørkt gulv til høyre (`NEXT_X`).
    - Plasser: dag (0–364) eller `NEXT` (1000) + dag. Hjelperne `placeOf`, `slotAt`, `dateOf` og
      `agoOf` ligger øverst i `floor.ts`.
    - `paintPoster(…, next)`, `eventsByDay(…, next)` og `NEXT_PAINTERS`.
    - Gulvet får nå `EVENTS`, ikke `PAST`.
  - **#306:** `quiz.ts`, lenken «🎯 Quiz»: ti spørsmål, med oppfølging om desember og
    nyttårsaften (`decemberPart`, `evePart`, `pickQuestions`).
  - Ferdig: alle ideene unntatt «egne hendelser», som brukeren droppet.
  - Ikke gjort: axe-sjekk denne runden, fordi `audit.py` brukte den borteblitte `earthcheck.py`.
    Lyden er ikke hørt (testnettleseren har ikke lyd).
  - Neste: vente på brukerens inntrykk.
  - Testhjelper i kladdemappen: `ship.sh <gren> <tittel> <commit> <pr>` (filene må være lagt
    til), som committer, pusher, lager PR, venter på CI og fletter.

- **Nyest (2026-12-29, MacBook, `~/kode/orbit`): kalenderen som i Cosmos.** Brukeren: «vil ha en
  calender som i cosmos serien», så «kjør i den rekkefølgen du mener er best». Planen var 1+2
  (ark for ark), 4 (flere hendelser), 3 (tidsepoker som fargebånd), 7 (fortellermodus), 5 (neste
  år), 6 (i dag i kalenderen), 8 (livet ditt). 9 (andre skalaer) og 10 (3D) bare hvis brukeren
  vil.
  - **#291:** `calendar/sheets.ts` (ark: år, måned, dag, time, minutt, sekund og tidel;
    `pathTo(age)` stopper når en rute er kortere enn 1/5 av tiden til midnatt) og
    `calendar/grid.ts` (`setupGrid` med `showEvent`, `mark` og `up`; «Mot midnatt» går gjennom
    den siste ruta på hvert ark). Formateringen er flyttet til `calendar/words.ts` (`sig` i
    stedet for `fmt`, fordi fallow klaget på duplikat). Fanene `#mode` er «Kalenderen» og
    «Tidslinjen» (`#view=line`). 1. januar er en mandag.
  - **#292:** 41 nye hendelser, 71 i alt. Kildene står i README-tabellen.
  - **#293:** `calendar/eras.ts` legger tidsepokene (ICS 2024) som et bånd over arket og som farge
    i rutene. Fargene regnes ut i JS, ikke med `color-mix`. «▶ Fortell» går gjennom alle
    hendelsene (`tellFrom` i `main.ts`, `sizeNote` som klokke).
  - **#294:**
    - `futureEvents` (negative aldre) er neste år, med `NEXT_YEAR_SHEET`, `monthSheet(m, base)` og
      epoken «Framtida». Tidslinjen bruker bare `PAST`.
    - Årsarket har en linje om hva dagens dato er i den kosmiske kalenderen (`todayCell`).
    - Fødselsåret på kortet (`orbit-born`) gir «★ Du blir født» blant hundredelene.
  - **#295, en feil fra #294:** `#event=`-lenker endte på James Webb. `showYou()` tegnet arket
    før `setView`. Nå kjører `showYou()` etter `setView`, og `setYou` flytter ikke kortet.
  - Ferdig: 1–8. Ideene 9 (andre skalaer) og 10 (3D-gulv) tar vi bare hvis brukeren vil.
  - Neste: vente på brukerens inntrykk.

- **Nyest (2026-12-29, MacBook, `~/kode/orbit`): mer om hver ting på Størrelser (#290).**
  Brukeren: «på hver bildet vi ser under nivå size, på vi greie å trykke på og få litt generell
  info på høyre skjerm i eget vindu».
  - Klikk på en ting, eller «Mer om den →» på kortet, åpner `#sz-info` til høyre.
  - `sizes/info.ts`: `INFO[key]` har Wikipedia-titler (norsk, tom hvis den mangler, og engelsk)
    og 3–4 håndskrevne fakta per ting. `factsHtml(key)` lager listen, og etikettene er felles.
  - `sizes/info-panel.ts`: `setupInfo()` returnerer `open`, `follow`, `isOpen` og `covers`.
    Wikipedia hentes med `story()` fra `shared/explorer.ts` 350 ms etter valget, med `about = /./`.
    Panelet følger fokus, lukkes med ✕ eller Esc (ikke når en dialog er åpen), og fokus går
    tilbake til knappen.
  - `main.ts`: `inset` glir mot panelets bredde (bare over 900 px). `pxPerMetre`, merkelappene
    og skjermbredde-teksten regner med `width - inset`, så raden glir til venstre for panelet.
    Pekeren er en hånd over tingene (`.over-thing`).
  - Wikipedia gir 429 til skript med generisk User-Agent. Titlene ble sjekket med
    `action=query` i bolker på 20.
  - Norske titler som ikke finnes, går rett til engelsk: Chelyabinsk, Bennu, Phobos, TON 618,
    LMC, Laniakea, Jordbanen og Plancklengden. Mars og Neptun peker til «(planet)».
  - Neste: vente på brukerens inntrykk. Småpuss som står igjen: hvalformen, og navnelapper i
    massediagrammet der sola ligger.

- **Nyest (2026-12-26, MacBook, `~/kode/orbit`): Størrelser i ekte 3D.** Brukeren: «nå nivå
  "sizes" vi må gjøre det extremt mye bedre visuelt». Svar på spørsmål om retning:
  - Ekte 3D i three.js.
  - Noe i bakgrunnen eller på skjermen å forholde seg til.
  - Eventuelt en fane som zoomer fra kvanteskala (strengteori, Plancklengden) til det
    observerbare universet.

  **Ferdig #274:**
  - `sizes/scene.ts`: én verdensenhet er én piksel i planet gjennom rekka. Med det slipper vi
    presisjonsproblemer over 27 tierpotenser. Kamera med fov 24, bloom, stjernehimmel og et
    rutenett bak.
  - `sizes/models.ts`: modellene per sort ting.
  - `gridStep` i `things.ts` (rutene er m, så AU, så lysår), med teksten «Hver rute: …» under
    glidebryteren.
  - Dra snur tingene.
  - Navnelappene ligger på et eget 2D-lerret, `#sz-labels`.
  - Støy-GLSL er flyttet til `shared/noise-glsl.ts`.

  **Ferdig #275 (samme dag):** Plancklengden. Brukeren valgte:
  - én lang rekke med to faner, «Fra et menneske» og «Fra Plancklengden», som bare velger hvor
    zoom og avspilling starter;
  - strenger med, merket som hypotese;
  - alle småtingene.

  Det er 19 nye ting i `sizes/micro.ts`, og felles byggeklosser ligger i
  `sizes/model-kit.ts`. Størrelser som bare er grenser eller anslag, får `<` eller `~` foran
  (`UNSURE` og `sizeLabel` i `things.ts`), og kortet sammenligner dem ikke. `sizeText` har nå
  mm, µm, nm, fm og 10⁻ⁿ m.

  **Ferdig #276:** brukeren ba om «A x person» eller «X ganger større enn Jorda, sola osv.».
  - Hver navnelapp har nå en tredje linje, «109 × Jorda» eller «Jorda ÷ 3,7».
  - Kortet sier det i en setning.
  - «Mål i» på kortet velger målestokken. Standard er «Nærmeste kjente», ellers deg, proton,
    hydrogenatom, rødt blodlegeme, Jorda, sola eller Melkeveien. Koden er i `sizes/compare.ts`.

  **Ferdig 2026-12-28 (samme Mac og mappe):** brukeren: «drop the "from a person" … add some
  extra info about length … how we calculate distances … more cool stuff».
  - **#277:** fanene er borte. Siden starter alltid ved Plancklengden, og ▶ spiller hele reisen
    på rundt 110 s.
  - **#278 `sizes/measure.ts`:** kortet sier hvordan størrelsen er funnet for hver av de 55
    tingene, med metoden i fet skrift og én setning. `HOW` har en rad per nøkkel, og en test
    krever at alle har en. Kortet viser også hvor lenge lyset bruker på tvers (`lightText`), med
    Plancktiden for Plancklengden.
  - **#279 `sizes/lengths.ts`:** knappen «Om lengder» i linja nederst åpner en dialog:
    - meterens historie, 1793–1983;
    - 14 enheter fra Plancklengden til gigaparsek;
    - stigen ned: øyet, lysmikroskop, elektronmikroskop og røntgen, akseleratorer, bare teori;
    - avstandsstigen opp: radar, parallakse, Cepheider, Ia-supernovaer, rødforskyvning.

    Klikk en enhet eller et trinn, så zoomer rekka til fem av den på skjermen.

  **Ferdig #280 (2026-12-28, samme Mac og mappe): tydeligere knapper over hele siden.**
  Brukeren ville ha knappene «her og der» mer synlige, men ikke nivåene eller kategoriene.
  - I `app.css` har `.btn`, `.btn.ghost`, `.btn.small`, `.btn.primary`, `.seg:not(.big)`,
    `.chip`, `.lg` og `.link` fått kant, fyll, hover-glød, fokusring og farge for
    `aria-pressed`. Variablene er `--btn-bg`, `--btn-line` og `--btn-text`.
  - Urørt: `.viewrow .seg.big` (nivå- og temafaner) og `.partrow .part-group`
    (Se/Prøv selv/Historie/Fakta).
  - Ikke gjort ennå: klikkbare listerader (for eksempel «Hvem kommer nær sola?») og «+» på
    sammenfoldede deler. Gjør dem tydeligere hvis brukeren vil.

  **Ferdig #281 (2026-12-28): knappene er tilgjengelige etter WCAG 2.1 AA.** Brukeren: «make
  sure all buttons are wcag2.1 and accessable».
  - `:focus-visible`-ring på alt.
  - `--btn-line` er 0,58 (3:1).
  - Påslått-ring; skjulte `.lg` er overstreket, ikke på 0,38 opasitet.
  - `min-height` 24 px.
  - `shared/dialogs.ts` (`setupDialogs`): modale dialoger, fokus inn og tilbake, Tab holdes
    inne, Esc for `.about`.
  - `shared/names.ts` (`setupNames`): symbolknapper får `title` som `aria-label`.
  - Begge kalles fra `Layout.astro`.

  **Sjekk på nytt:** hent axe-core med `npm pack axe-core` til scratchpad (ikke i prosjektet),
  og kjør den mot `astro preview` via CDP med taggene wcag2a/2aa/21a/21aa.
  - axe kan ikke regne kontrast over WebGL-lerretet («incomplete»). Regn den selv over mørk og
    grå bakgrunn.
  - Status: 0 brudd på alle 11 sider og alle visninger, og tastaturtesten er grønn.
  - Ikke dekket: å velge ting i 3D-scenene med tastatur. Søk (⌘K) og listene er alternativet.

  **Runde «flere idéer for størrelser» (2026-12-28).** Brukeren: «kjør i den rekkefølgen du
  mener er best». Rekkefølgen:
  1. ting på jorda
  2. legg over Norge
  3. størrelse mot masse
  4. hva får plass i (volum)
  5. hvor tomt
  6. trinnet på stigen
  7. egen skala
  8. egen ting
  9. tid i tierpotenser
  10. lyd

  **Ferdig:**
  - **#282 `sizes/earthly.ts`:** blåhval, fotballbane, Eiffeltårnet, Galdhøpiggen, Everest og
    Norge. Norge er 1 778 km, den lengste linjen over fastlandet, regnet ut fra omrisset i
    `sizes/norway.ts`.
  - **#283 `sizes/over-norway.ts` og `over-map.ts`:** kart med asimutal ekvidistant projeksjon,
    sentrert på en by eller der man klikker. Data er `data/earth/lines.json`.

  - **#284 `sizes/mass.ts` og `mass-chart.ts`:** diagram over størrelse mot masse, med linjen
    for svarte hull og kvantegrensen. Fargene `#f43f5e`/`#8b5cf6` er validert med
    dataviz-validatoren på mørk bakgrunn. Har hover, klikk og tabell.
  - **#285 `sizes/volume.ts`:** linjer på kortet for volum (nærmeste runde målestokk) og
    tomrom (klemt til kjernetetthet, `squeezedSize`), med egne fakta for noen ting.

  - **#286:** målestigen er en stripe under glidebryteren (`LADDER` og `rungAt` i
    `lengths.ts`).
  - **#287 `sizes/scale.ts`:** «Din skala», for eksempel «La sola være en fotball». `sizeText`
    har fått `rough` med to gjeldende siffer.
  - **#288 `sizes/own.ts`:** egne ting i localStorage `orbit-own-things` (opptil 8), tegnet som
    en ring. `layOut(english, own)`. Global regel `[hidden] { display: none !important }`,
    fordi `.btn` overstyrte `hidden`.
  - **#289:** lyset over skjermen står ved bredden, og `sizeNote` (klokke i pentatonisk skala
    per ting i fokus) ligger i `shared/sound.ts`.

  **Runden er ferdig.** Neste: vent på brukerens inntrykk. Mulig finpuss:
  - hvalen kan få en bedre form;
  - navnelappene i massediagrammet overlapper noe i solklyngen.

  Eldre idéer:
  - en levende linje som viser hvilket trinn på stigen som når dit du er;
  - finpuss: nattlys og skyer på Jorda, og hemoglobin med mer struktur.

  Merk: hodeløs Chrome gir 8 fps både her og på nivå 2, så det er miljøet.
- **Forrige (2026-12-25 kveld): nivå 6 (universet), 18 idéer.** «ideas for nivå 6», så «kjør i den
  rekkefølgen du mener er best». Idéene: 1 kvasarene var flere før, 2 bakgrunnsstrålingen er en
  perfekt svart kropp (COBE FIRAS), 3 supernovaene og akselerasjonen (Pantheon+), 4 et riskorn på
  armlengdes avstand (HUDF), 5 Lyman-alfa-skogen, 6 fjerne galakser ser større ut, 7 de tre første
  minuttene (BBN), 8 standardlinjalen (BAO), 9 inflasjon og horisontproblemet, 10 tiden går saktere
  der ute, 11 hvor mye vokser rommet hos deg, 12 støyen i hornantennen (Penzias og Wilson), 13
  tidslinje, 14 den mørke tidsalderen og 21 cm, 15 hva universet er laget av gjennom tiden, 16 hvor
  tomt er universet, 17 hvor stort er universet utenfor det vi ser, 18 det fjerneste du ser med
  øyet. Rekkefølge: faner, 1, 6, 3, 2, 7, 8, 12, 15, 5, 10, 9, 4, 11, 13, 14, 16, 17, 18.
  **Ferdig:** faner (#256 `cosmos/universe-groups.ts`), 6 (#257 `cosmos/angular.ts`), 3 (#258
  `cosmos/supernovae.ts`; Pantheon+ fra GitHub-utgivelsen, `node pipeline/cosmos.ts fetch pantheon`,
  1 466 supernovaer i `supernovae.json`; repoet har ingen lisensfil, så bare tall fra artikkelen
  lagres og krediteres), 2 (#259 `cosmos/blackbody.ts`, FIRAS-tallene ligger i modulen), 7 (#260
  `cosmos/bbn.ts`, Steigman 2012-tilnærminger, glidebryter bare η 3–10 der de holder), 8 (#261
  `cosmos/bao.ts`, DESI 2024 DR1 D_M/r_d), 12 (#262 `cosmos/horn.ts`), 15 (#263
  `cosmos/recipe-time.ts`, Fakta), 5 (#264 `cosmos/lyman.ts`, tegnet spekter). **Fallgruve:** sjekkekjeden
  må ha `npm run -s lint >/dev/null 2>&1 &&` med; å telle advarsler fanger ikke lint-feil (#259 feilet i
  CI på det). Så 10 (#265 `cosmos/slow-time.ts`), 9 (#266 `cosmos/inflation.ts`, tegningen er en
  illustrasjon, 60 doblinger dekker himmelen), 4 (#267 `cosmos/deep-field.ts`; ble «sandkorn», ikke
  «riskorn», fordi 3,3′ på armlengde er 0,7 mm), 11 (#268 `cosmos/expand-here.ts`), 13 (#269
  `cosmos/universe-story.ts`, 18 steg 1912–2024), 14 (#270 `cosmos/dark-ages.ts`, Plancks tanh-modell
  z_re = 7,7), 16 (#271 `cosmos/emptiness.ts`), 17 (#272 `cosmos/beyond.ts`, Ω_k-grense 0,0031), 18
  (#273 `cosmos/naked-eye.ts`). **Alle unntatt 1 er ferdige og merget.** **Utsatt: 1** – en ærlig telling per volum krever lysstyrken til kvasarene
  (bare de over en fast lysstyrke), men alle VizieR-speilene svarte 404/tomt 2026-12-25. Prøv igjen
  senere med en magnitudekolonne fra VII/289/dr16q; tellingen per volum uten den topper ved z ≈ 1,
  ikke 2, fordi SDSS ser svake kvasarer nært.

- **Nyest (2026-12-25): svarte hull, runde 2, 18 idéer.** «ideer til vivå blackhole», så «kjør i
  den rekkefølgen du mener er best». Idéene: 1 spinnende hull (Kerr: ISCO, ergosfære, skjev skygge),
  2 skyt en lysstråle (fotonsfæren, hvorfor skyggen er 2,6 × horisonten), 3 vei hullet i Cygnus X-1
  (massefunksjonen), 4 fra stjerne til rest (startmasse → hvit dverg/nøytronstjerne/hull/ingenting),
  5 kraftverket (6–42 % av mc² mot 0,7 % for fusjon, Eddington), 6 hvordan rakk de første å bli
  store (Eddington-vekst fra frø), 7 strålen som ser ut til å gå fortere enn lyset (M87, 6c), 8 et
  teleskop like stort som jorda (EHT, uv-dekning), 9 massegapene i de 282 kollisjonene, 10 Hawkings
  arealregel per kollisjon, 11 Sgr A* blusser (GRAVITY 2018, 45 min), 12 bakgrunnsbølgene fra
  pulsarene (NANOGrav, Hellings–Downs), 13 M–σ (trenger σ fra katalog), 14 hvis sola ble et svart
  hull, 15 de største og minste, 16 hvor mange finnes, 17 tidslinje Michell 1783 → EHT, 18 Michells
  mørke stjerne. Rekkefølge: faner først, så 1, 2, 9, 4, 10, 3, 5, 6, 7, 8, 11, 17, 18, 15, 14, 16,
  12, 13. Ferdig: faner (#236 `black-holes/groups.ts`; Wikipedia-boksen «Historien» havner under
  Historie, som på nivåene), 1 (#237 `kerr.ts`), 2 (#238 `light.ts`), 9 (#239 `gaps.ts`, i panelet
  for en kollisjon; det øvre gapet satt til 60–130 fordi dataene har 34 masser der mot 130 mellom 30
  og 40, så teksten sier «brått færre», ikke «tomt»). Nettlesersjekk: `earthcheck.py` i kladdemappa
  var borte, ny CDP-hjelper skrevet (websocket-client). fallow skriver «No issues» til stderr, så
  sjekken er `npx fallow dead-code 2>&1 | grep -c "No issues"`. Så 4 (#240 `remnant.ts`, grov
  enkeltstjernemodell, lite metall/som sola), 10 (#241 `area.ts`, i kollisjonspanelet; spinn før = 0,
  spinn etter fra `remnant()` i own-merger.ts; holder for alle 273, +26–68 %), 3 (#242 `weigh.ts`,
  Cygnus X-1, V404 Cygni, A0620-00), 5 (#243 `power.ts`), 6 (#244 `growth.ts`; et frø på 100
  solmasser med 10 % til lys rekker ikke J0313–1806, det er poenget), 7 (#245 `jets.ts`, #246 retting
  av tallformat), 8 (#247 `eht.ts`, uv-spor fra stedene, bildet er ringen smurt ut etter lengste
  grunnlinje, ikke ekte avbildning), 11 (#248 `flares.ts`, SMIL-animasjon), 17 (#249 `story.ts`,
  Historie), 18 (#250 `michell.ts`, Historie), 15 (#251 `extremes.ts`, ni hull fra minst til
  størst), 14 (#252 `sun-hole.ts`), 16 (#253 `census.ts`; «hørt i kollisjoner» = 2·BBH + NSBH =
  553), 12 (#254 `pulsars.ts`, i kollisjonspanelet; **simulering**, støyen satt så det gir rundt
  4 σ etter 15 år som NANOGrav), 13 (#255 `msigma.ts`, Se, 203 galakser fra van den Bosch 2016 med
  Kormendy og Ho 2013 som linje). For 13 henter røret nå også kolonnen `logsigma` (SMBH-katalogen
  på VizieR), og `galaxies.json` har feltet `logSigma`; dataene ble hentet på nytt 2026-12-25.
  **Alle 18 er ferdige og merget.** Neste: vent på brukerens gjennomgang. Spill og quiz kommer
  helt til slutt, mobil venter. **Fallgruve:** et Python-heredoc etterfulgt
  av linjeskift og så `&&`-kjeden stopper ikke kjeden når Python feiler (linjeskift er `;`). Sett
  `&&` rett etter `EOF`-linja, eller kjør Python alene først.

- **Nyest (2026-12-24 ettermiddag): nivå 5 (hopene), 18 idéer.** «ideer til nivå 5», så «kjør i
  den rekkefølgen du mener er best». Idéene: 1 Perseus synger, 2 Gudsfingrene, 3 røntgen mot synlig
  lys, 4 hopene på himmelen (mot fullmånen), 5 eROSITA-himmelen (sjekk lisens), 6 SZ-skyggen, 7
  maneter (ram pressure), 8 hvor varm er hopen, 9 bundet eller ikke, 10 kannibalen i midten, 11 fra
  blå til rød (Dressler 1980), 12 Den store attraktoren bak Melkeveien, 13 CfA-skiva (1986), 14
  hopenes historie (tidslinje), 15 hvordan Laniakea ble funnet (strømlinjer), 16 hva en hop består
  av, 17 farten vår mot bakgrunnsstrålingen, 18 det største vi vet om. Rekkefølge: 2, 1, 6, 7, 8,
  12, 13, 9, 3, 16, 17, 4, 14, 15, 10, 11, 18, 5. Først fikk nivå 5 faner (#217
  `cosmos/groups.ts`, `clusterGroupOf`; nye overskrifter må inn i regexene der). **Ferdig:** 2
  (#218 `cosmos/fingers.ts`, Se, i panelet for nære hoper; `skyAxes` brukes også av zwicky.ts), 1
  (#219 `cosmos/perseus.ts`, Se, tonen lages med Web Audio), 6 (#220 `cosmos/sz.ts`, Prøv selv), 7
  (#221 `cosmos/jellyfish.ts`, Prøv selv, canvas-simulering), 8 (#222 `cosmos/heat.ts`), 12 (#223
  `cosmos/attractor.ts`, Historie, superhoper), 13 (#224 `cosmos/cfa.ts`, Historie), 9 (#225
  `cosmos/bound.ts`), 3 (#226 `cosmos/xray.ts`, Abell 1689 fra Chandra-arkivet, NASA, lagret i
  `public/img/clusters/`), 16 (#227 `cosmos/cluster-recipe.ts`, bruker `partsOut` fra
  `galaxies/recipe.ts`), 17 (#228 `cosmos/dipole.ts`), 4 (#229 `cosmos/sky-size.ts`, i panelet
  for hver hop med masse), 14 (#230 `cosmos/cluster-history.ts`, Historie), 15 (#231
  `cosmos/laniakea.ts`, Historie, leke-strømlinjer fra hopenes tyngde i det supergalaktiske planet,
  utjevnet 20 Mpc; vår strøm ender ved Centaurus), 10 (#232 `cosmos/cannibal.ts`), 11 (#233
  `cosmos/dressler.ts`), 18 (#234 `cosmos/largest.ts`, Fakta), 5 (#235 `cosmos/erosita.ts`, Se).
  eROSITA-bildet fra MPE har ingen åpen lisens, så kartet tegnes fra eRASS1-katalogen (Bulbul mfl.
  2024, VizieR J/A+A/685/A106/emain), hentet med `node pipeline/cosmos.ts fetch erass1` til
  `public/data/cosmos/erass1.json` (210 kB, lastes først når boksen vises). Fane-raden gjør første
  bokstav stor, så regexen må ha «EROSITA-himmelen». **Hele runden er ferdig (PR #217–#235).**
  Neste: venter på brukerens gjennomgang av nivå 5. Spill og quiz til slutt (blant annet «gjett
  hopen» og å fly til Den store attraktoren), mobil venter. Boksene for hopene står i
  `showOverview` (modus «clusters» eller «superclusters») eller `showDossier` i
  `cosmos/clusters.ts`. Les fallow-utdata nøye: `grep -c "No issues"` må gi 1.
- **Nyest (2026-12-24): nivå 4 runde 3, 18 nye idéer.** «flere ideer og kule ting vi kan gjøre
  med nivå 4», så «kjør i den rekkefølgen du mener er best». Idéene: 1 sentrum sett fra Norge, 2
  lysforurensning (Bortle), 3 hør galaksen (lyd), 4 Vognhjulgalaksen (ringbølge), 5 Andromedas
  usynlige glorie (knapp i nattehimmel-boksen, ~55° på himmelen), 6 pulsarkartet på
  Pioneer-platen, 7 raske radioglimt (dispersjon), 8 støvet som skjuler sentrum (bølgelengde →
  andel fotoner), 9 galaksens beboelige sone (Lineweaver 2004), 10 Magellanske skyer drar i
  Melkeveien, 11 supernovatelleren (1,6 per hundre år, ingen sett siden 1604), 12 jernet i blodet
  (periodesystem etter kilde), 13 Melkeveiens historie som ett døgn, 14 navnene på Melkeveien, 15
  hva Melkeveien består av, 16 Melkeveien som 100 stjerner, 17 Metusalem-stjerna, 18
  Gaia-himmelen (sjekk ESA-lisens). Rekkefølge: 1, 2, 3, 4, 6, 5, 8, 7, 11, 9, 10, 12, 13, 14, 15,
  16, 17, 18. **Ferdig:** 1 (#198 `galaxies/centre-north.ts`, Se), 2 (#199 `galaxies/bortle.ts`, Se),
  3 (#200 `galaxies/sound.ts`, Se, bildet lagret lokalt i `public/img/galaxies/centre-sound.jpg`
  fordi NASA-serveren ikke sender CORS, så piksler kan ikke leses fra deres adresse), 4 (#201
  `galaxies/cartwheel.ts`, Prøv selv), 6 (#202 `galaxies/pioneer.ts`, Prøv selv, data fra
  ATNF-katalogen), 5 (#203, knapp i `galaxies/night-sky.ts`; glorien er 2·asin(1,3/2,5) ≈ 63°, ikke
  55°), 8 (#204 `galaxies/dust.ts`, Prøv selv), 7 (#205 `galaxies/frb.ts`, Prøv selv), 11 (#206
  `galaxies/supernova.ts`), 9 (#207 `galaxies/habitable.ts`), 10 (#208 `galaxies/lmc-pull.ts`), 12
  (#209 `galaxies/elements.ts`, Historie), 13 (#210 + rettelse #211 `galaxies/day.ts`, Historie), 14
  (#212 `galaxies/names.ts`, Historie), 15 (#213 `galaxies/recipe.ts`, Fakta), 16 (#214
  `galaxies/hundred.ts`, Fakta), 17 (#215 `galaxies/methuselah.ts`, Historie), 18 (#216
  `galaxies/gaia-sky.ts`, Se; fire kart klippet ut av ESAs DR3-collage, lagret i
  `public/img/galaxies/gaia-*.jpg`, ESA/Gaia/DPAC, CC BY-SA 3.0 IGO, kreditering og lenke i
  boksen). **Hele runde 3 er ferdig.** Neste: venter på brukerens gjennomgang av nivå 4. Spill og
  quiz (med Galaxy Zoo, pulsarnavigering, «gjett galaksetypen») til slutt, mobil venter. Web Audio i
  headless Chrome trenger et ekte museklikk (`Input.dispatchMouseEvent`), ikke `.click()`. zsh deler
  ikke `$var` i ord, så bruk Python-løkker for parameterforsøk.
- **Nyest (2026-12-23 kveld): nivå 4 runde 2, 20 nye idéer.** «more cool ideas?», så «kjør i egen
  rekkefølge. one go». Idéene: 1 lyset forlot galaksen da …, 2 Melkeveien som tallerken, 3 solas
  bølgende bane, 4 Fermi-boblene, 5 stjernestrømmer (Sagittarius), 6 spiralarmer som trafikkø, 7
  gravitasjonslinse, 8 spektroskopet, 9 Galaxy Zoo, 10 radioantenne 21 cm, 11 stjerne kastet ut, 12
  Gaia-Enceladus, 13 Messiers liste, 14 fra Galileo til Gaia, 15 satellittproblemet, 16 galakser
  uten mørk materie, 17 for store for tidlig (JWST), 18 Melkeveiens vekt, 19 Milkomeda, 20
  nattehimmelen om 4 mrd år. **Hoppet over:** 7 (finnes på nivå 5, `cosmos/lens.ts`) og 19 (finnes i
  `galaxies/collision-view.ts` med Sawala 2025). Rekkefølge: 1, 6, 8, 3, 5, 10, 15, 12, 2, 4, 11,
  13, 14, 16, 17, 18, 20, 9. Én PR per idé. Idé 1 fantes også (`lightNote`/`eventAt` i
  `galaxies/words.ts`), hoppet over. **Ferdig:** 6 (#181 `galaxies/spiral.ts`, Prøv selv), 8 (#182
  `galaxies/spectroscope.ts`; #183 rettet dobbelt eksportnavn: kjør fallow med `&&` i kjeden), 3 (#184 `galaxies/sun-wave.ts`), 5 (#185 `galaxies/stream.ts`,
  Sagittarius revet i stykker, leapfrog), 10 (#186 `galaxies/radio.ts`, 21 cm-kart; eksporterer nå
  `ARMS`/`armRadius`/`R_SUN` fra `you-are-here.ts`), 15 (#187 `galaxies/missing.ts`, Fakta), 12 (#188
  `galaxies/enceladus.ts`, Historie), 2 (#189 `galaxies/in-hand.ts`), 4 (#190 `galaxies/fermi.ts`, NASA-bilde), 11 (#191
  `galaxies/hills.ts`, tre legemer med RK4, logaritmisk bilde), 13 (#192 `galaxies/messier.ts`), 14 (#193
  `galaxies/models.ts`), 16 (#194 `galaxies/no-dark.ts`), 17 (#195 `galaxies/too-early.ts`), 18
  (#196 `galaxies/mw-mass.ts`), 20 (#197 `galaxies/night-sky.ts`). **Runden er ferdig.** Idé 9
  Galaxy Zoo er utsatt til spill- og quizrunden til slutt, fordi den i praksis er en quiz.
  Fallgruver: fallow klager på like eksportnavn på tvers av filer (`speedOf`, `FIRST`/`LAST`,
  `MEASURED`, `STARS`), og oxlint på `no-shadow` mot navn i main (`frame`, `shown`), `prefer-set-has`
  og hjelpefunksjoner inni tester. Kjør hele kjeden med `&&`.
  **Neste:** venter på brukerens gjennomgang av nivå 4. Spill og quiz (med Galaxy Zoo) til slutt,
  mobil venter.

- **Nyest (2026-12-23): nivå 4 (galaksene), 21 idéer.** Brukeren: «nå til Galaxy, kom opp med masse
  ideer», så **«kjør alle sammen i den rekkefølgen som du mener er best»**. Idéene: 1 faner Se/Prøv
  selv/Historie/Fakta, 2 fly gjennom Lokalgruppen, 3 «du er her» (spiralarmene), 4 himmelen fra
  Andromeda, 5 ekte bilder (NASA), 6 synlig mot infrarødt, 7 kollider to galakser selv (Toomre), 8 mål
  avstanden med en cefeide, 9 vei en galakse (Tully–Fisher), 10 bygg en galakse, 11 mørk
  materie-briller (haloer), 12 tell galaksene (Deep Field), 13 den store debatten 1920, 14 Leavitt og
  Hubble, 15 galaksene i rekkefølgen vi fant dem, 16 Hubble Deep Field, 17 rekordene, 18 aktive
  galakser, 19 stjernefødsel nå, 20 rød og død, 21 Lokalgruppen i bevegelse. Rekkefølge valgt av
  Claude: 1, 7, 8, 9, 13, 3, 11, 17, 19, 14, 15, 16, 2, 4, 10, 12, 18, 20, 21, 5, 6. Én PR per idé.
  **Ferdig:** 1 (#159), 7 (#160 Toomre, `galaxies/toomre.ts`; halene vises best ~100 mill. år etter
  passeringen, så kjøringen stopper der). 8 (#161 cefeide, `galaxies/cepheid.ts`), 9 (#162 Tully–Fisher,
  `galaxies/tully-fisher.ts`), 13 (#163 debatten, `galaxies/debate.ts`; la også felles stil for
  valgte `.life-presets`-knapper), 3 (#164 du er her, `galaxies/you-are-here.ts`), 11 (#165 mørk materie-briller,
  `galaxies/haloes.ts`, egen punktsky «haloes» i scenen; #166 rettet dobbelt eksportnavn, som
  CI ikke fanger: kjør alltid `npx fallow dead-code` lokalt), 17 (#167 rekordene, Fakta),
  19 (#168 stjernefødsel nå, Fakta, teller med setInterval), 14 (#169 Leavitt og Hubble), 15 (#170
  rekkefølgen vi fant dem, `galaxies/found.ts`, skjuler galakser i 3D via `state.found`).
  16 (#171 Hubble Deep Field), 2 (#172 Lokalgruppen på én flytur, overskriften må begynne med
  «Lokalgruppen» for Se-regexen), 4 (#173 himmelen fra Andromeda, kamera via `flyTo(..., dir)`),
  10 (#174 bygg en galakse, lerret), 12 (#175 tell galaksene, klikk på lerret i panelets
  click-lytter), 18 (#176 aktive galakser), 20 (#177 rød og død, `state.dead` i apply()), 21 (#178
  Lokalgruppen i bevegelse, `scene.setArrows`), 5 (#179 ekte bilder fra NASA: galleriet fra nivå 2
  i panelet for Melkeveien, hoper og navngitte galakser, søkeord fra `galaxies/pictures.ts`), 6 (#180
  synlig mot infrarødt, `galaxies/infrared.ts`: Virvelgalaksen i fire NASA-paneler med glider, M82 i
  røntgen/IR/synlig; bildene lastes rett fra images-assets.nasa.gov). **Alle 21 er ferdige.**
  Fallgruve: en `.kicker` inne i en boks blir en egen del i fanene, så bruk en annen klasse for
  overskrifter inni. Nye overskrifter må passe regexene i `galaxies/groups.ts`.
  **Neste:** venter på brukerens gjennomgang av nivå 4. Spill og quiz til slutt, mobil venter.

- **Nyest (2026-12-23): runde 2, 24 nye idéer.** Brukeren spurte «more ideas?» to ganger.
  Første liste (nivå 4–6 og svarte hull): 1 rotasjonskurven, 2 det galaktiske året, 3
  følgesvennene (Magellanske skyer, Sagittarius-strømmen), 4 bygg den kosmiske veven (2D-simulering),
  5 Kulehopen, 6 Boötes-tomrommet, 7 lag ditt eget univers (Ωm, ΩΛ, H0), 8 flekkene i
  bakgrunnsstrålingen (akustiske topper), 9 hvor gammelt er lyset der, 10 S-stjernene rundt Sgr A*,
  11 baner nær hullet (rosetter, ISCO), 12 en stjerne blir revet i stykker (TDE). Andre liste: 13
  zoom med kroppen din (tierpotenser), 14 hvor lang tid tar det, 15 din alder i universet
  (fødselsdato), 16 kosmisk dag, 17 prøv Hubble-spenningen selv, 18 Fermis paradoks (Drake), 19
  ormehull som snarvei, 20 «hva er dette?» på alt, 21 følg ett atom (guidet tur), 22 lyset fra ett
  punkt, 23 ukas himmel i Norge, 24 lydlandskap. Claude anbefalte 13, 15, 18, 21. Brukeren:
  **«kjør i den rekkefølge, deretteer resten»**. Tolket som 13, 15, 18, 21, så resten i
  nummerrekkefølge 1–24. Én PR per idé. **Ferdig:** 13 (#141, `sizes/you.ts`: høyden din på
  kortet i Størrelser, antall av deg, gåtid, tierpotens), 15 (#142, `stars/birth.ts`: fødselsdato
  under «Prøv selv» på nivå 3, bare stjerner synlige med øyet), 18 (#143, `theories/fermi.ts`:
  nytt Teorier-kort; kortene kan nå ha `controls`/`act`). 21 (#144, ny tur «Følg ett atom» innover; stegene
  flyttet til `shared/tour-steps.ts`, lenke under tur-pillen). 1 (#145, `galaxies/rotation.ts`: Melkeveiens
  målte kurve, Eilers 2019, mot synlig masse), 2 (#146, `galaxies/galactic-year.ts`: solas bane og
  jordas historie), 3 (#147, `galaxies/satellites.ts`; #148 ga `eventAt` nytt navn
  `nearestEvent` for fallow, BSD-sed kan ikke `\b`), 4 (#149/#150, `cosmos/web.ts`: 2D-leke-simulering
  i superhop-oversikten, tidsstyrt fordi headless Chrome bare gir 3 bilder/s der; viser knuter, ikke
  tydelige tråder, og teksten sier det). 5 (#151, `cosmos/bullet.ts`: Kulehopen),
  6 (#152, `cosmos/void.ts`: Boötes). 7 (#153, `cosmos/own-universe.ts`, bruker
  `cosmicFate` fra theories/physics.ts). 8 (#154, `cosmos/cmb-peaks.ts`: forenklet
  spekter, lærermodell). 9 og 10 hoppet over: finnes alt (lightNote i hvert valg + rødforskyvning
  #128; S-stjernene med 39 målte baner). 11 (#155, `black-holes/orbits.ts`: Schwarzschild-baner,
  rosett, ISCO). 12 (#156, `black-holes/tde.ts`). 14 og 16 hoppet over:
  dekket av gåtid (13), Reis dit/Reis hit, og den kosmiske kalenderen. 17 (#157,
  `theories/tension.ts`: knapper på Hubble-kortet). 19 (#158, `theories/shortcut.ts`: knapper på ormehull-kortet).
  20, 22, 23 og 24 ikke laget: finnes i stor grad (hvert objekt har panel; Lysets reise og Følg en
  lysstråle; «På himmelen i kveld» i Norge-visningen; Lyd med romlyd per nivå). Kan tas opp igjen
  hvis brukeren vil ha dem som egne ting (f.eks. en ukevisning av himmelen).
  **Runde 2 ferdig: #141–#158.** **Neste:** brukeren tester; nye idéer når de ber om det. Spill/quiz
  og mobil venter fortsatt til slutt.

- **Nyest (2026-12-23): nivå 4–6 og svarte hull, runde 1.** Brukeren ba om «flere kule
  forslag». Forslag: 1 mål Hubbles lov selv, 2 spol utvidelsen, 3 hvem kommer mot oss
  (blå/rød), 4 stemmegaffelen, 5 vei en hop som Zwicky, 6 din kosmiske adresse, 7
  gravitasjonslinse, 8 glidebryter for rødforskyvning, 9 grensen vi aldri når (hendelseshorisont
  ~16,7 mrd. lysår), 10 framtida (100 mrd. år), 11 Olbers' paradoks, 12 lyden av sammenstøtet,
  13 kast noe inn (klokke, spaghettifisering), 14 gjør det om til et svart hull (Hawking-tid), 15
  M87* ved Sgr A*. Brukeren: **«start med 1,5,8,12 deretter resten»**.
  **Ferdig:** 1 (#126, `galaxies/hubble-law.ts`: glidebryter flytter linja i Hubble-grafen,
  `GalaxyCharts.setHubble`; tilpasningen bruker 1–10 Mpc fordi UNGC bare er komplett dit, og
  «beste linje» er minst median-avvik, 66,2, ikke minste kvadrater, som ga 75 men større
  median), 5 (#127, `cosmos/zwicky.ts`: galaksene fra 2MRS rundt nære hoper, Coma σ = 1 008 km/s,
  virialmasse 281 × stjernene, galakser flyr ut med for lite masse; 49 hoper får boksen), 8
  (#128, `cosmos/redshift.ts`: z fra 0 til 1 090, gule/blå ringer via `setLinesScale`; egen
  tekst for den mørke tidsalderen fordi `historyAt` er for grov der), 12 (#129: lyden fantes
  allerede, så det ble **«Lag din egen kollisjon»**, `black-holes/own-merger.ts`, to
  massebrytere, kvitring, nytt hull, LIGO/LISA).
  **Resten også ferdig, én PR per idé:** 2 spol utvidelsen (#130, `galaxies/expansion.ts`, skalerer
  posisjonene i nivå 4 rundt valgt sentrum), 3 hvem kommer mot oss (#131, `galaxies/blueshift.ts`,
  79 galakser nærmer seg sola, 39 Lokalgruppen), 4 stemmegaffelen (#132,
  `galaxies/tuning-fork.ts`, klikk filtrerer typen), 6 kosmisk adresse (#133, `cosmos/address.ts`,
  i oversikten over superhoper), 7 gravitasjonslinse (#134, `cosmos/lens.ts`, dra en bakgrunn
  bak hopen; hoper med masse og z ≥ 0,1), 9 grensen vi aldri når (#135, `cosmos/horizon.ts`,
  hendelseshorisont 16,6 mrd. lysår, send et signal), 10 framtida (#136, `cosmos/future.ts`, til
  150 mrd. år), 11 Olbers (#137, `cosmos/olbers.ts`), 13 kast noe inn (#138,
  `black-holes/fall.ts`, klokke, spaghettifisering, 10 M☉ river en person 3 753 km utenfor), 14
  gjør det om til et svart hull (#139, `black-holes/squeeze.ts`, radius og Hawking-tid), 15 M87*
  ved Sgr A* (#140, `black-holes/compare.ts`, himmelstørrelse og ekte størrelse med Plutos bane).
  Alt sjekket i headless Chrome uten konsollfeil. **Neste:** brukeren tester; nye idéer når de
  ber om det. Spill/quiz og mobil venter fortsatt til slutt.

- **Nyest (2026-12-23, natt): nivå 3 runde 1 helt ferdig, alle tolv idéer.** Etter første
  pulje kom resten, hver sjekket i Chrome 90 uten konsollfeil: 3 stjernebildet er en illusjon
  (#119, `illusion.ts`: strekene og siktlinjene tegnes, de andre stjernene dempes, kameraet ser
  fra sola og flyr til siden), 4 sola på reise (#120, `apex.ts`: solas fart fra snittet av
  naboene, 25 km/s mot Lyren; «Vis veien og spol»), 7 stå på en planet (#121, `stand.ts`, i
  systempanelet), 8 reis hit (#122, `travel.ts`, med eget skip nær lysfarten), 10 naboene i
  den rekkefølgen vi fant dem (#123, `discovered.ts`; 61 Cygni finnes etter posisjon og står i
  `KNOWN`), 11 rekordene blant naboene (#124, `neighbour-records.ts`; farten gjennom rommet og
  «varmest» ble utelatt fordi tallene ikke holdt), 12 fanene på nivå 3 (#125, `stars/groups.ts`;
  `partBody` i `shared/parts.ts` stopper nå ved en boks med egen overskrift, som artikkelen).
  **Neste:** brukeren tester nivå 3. Oversikten på nivå 3 er blitt lang; fanene hjelper, men
  rekkefølgen kan vurderes. Ingen nye idéer er valgt.

- **Nyest (2026-12-23, natt): nivå 3, første pulje ferdig.** Publisert, hver sjekket i Chrome 90
  uten konsollfeil: 1 hvem kommer nær sola (#114, `stars/encounters.ts`), 2 hva ser de av jorda
  nå (#115, `lighttime.ts`, i stjerne- og systempanelet), 5 livet til en stjerne (#116,
  `life.ts`, glidebryter i oversikten med lite HR-diagram), 6 slik ble den funnet (#117,
  `found.ts`, transitt og vingling i systempanelet), 9 parallaksen (#118, `parallax.ts`, i
  stjernepanelet). **Neste:** resten i rekkefølge 3, 4, 7, 8, 10, 11, 12, én PR per idé.

- **Nyest (2026-12-22): nivå 3, runde 1 med idéer.** Forslag: 1 hvem kommer nær sola (nærmeste
  passeringer fra Gaia-fartene), 2 hva ser de av jorda nå (lysets alder, historiske hendelser),
  3 stjernebildet er en illusjon (fly til siden), 4 sola på reise (apex), 5 livet til en stjerne
  (masse → levetid, farge, slutt, i HR-diagrammet), 6 slik fant vi planetene (transitt og
  vugging), 7 stå på en eksoplanet, 8 reis til stjernene, 9 parallaksen (dra jorda), 10
  oppdaget i rekkefølge, 11 rekordene blant naboene, 12 fanene Se/Prøv selv/Historie/Fakta også
  på nivå 3. Brukeren: **«start 1,2,5,6 og 9, deretter resten»**. Én PR per idé.

- **Nyest (2026-12-22, sent): lås først, fly etterpå (#113).** Brukeren: et klikk på en planet
  både fløy inn og låste kameraet, så «Kamera låst» og «Fly hit» var meningsløse. Nå låser et
  klikk (`lockOn` i `main.ts`: snur kameraet dit og følger, beholder avstanden, eller rygger ut
  til vanlig visning om man er nærmere), og «Fly hit» (`flyHere`) går nær. Gjelder klikk i
  rommet, lister, søk og kalenderen. En delt lenke med `#select=` flyr fortsatt rett inn.

- **Nyest (2026-12-22, kveld): gruppert rad og Småplaneter.** Brukeren: «gjør det» om å gruppere
  raden i Se/Prøv selv/Historie/Fakta, og «under Småplaneter er det ingenting morsomt som skjer».
  **Ferdig:** grupperte deler (#110; `groups.ts` sorterer etter overskrift på norsk og engelsk,
  `setPartGroups` i `shared/parts.ts`, fanen filtrerer rad og panel, `.group-hidden`), eget panel
  for Småplaneter (#111, `belt.ts`: «Snurr med Jupiter» der kameraet følger Jupiter via
  `scene.turnView` og Hildaene farges grønne, og «Rekordene» med fly dit; «A/»-objekter og
  baner med e ≥ 0,9 holdes utenfor «lengst ute»), «Jordas følgesvenn» (#112, Cruithnes årsløkke
  i jordas roterende ramme). Prøvde å regne ut Cruithnes hestesko med `fly()` fra `throw.ts`
  over 800 år: den driver jevnt i stedet for å snu, så den er droppet (bare tekst). **Neste
  mulige for Småplaneter:** framheve Kirkwood-hullene i scenen, fly gjennom beltet (hvor tomt
  det er), asteroidefamilier, en «Prøv selv»-del (Småplaneter har ingen ennå), lenke til «Hva om
  en traff?».

- **Nyest (2026-12-22): runde 4 på nivå 2, «prøv selv».** Brukeren: «nå er det mye info, andre
  interactive ting vi kan legge på nivå 2». Forslag: 0 sammenleggbare seksjoner og gruppert
  undermeny (mindre tekst), 1 kast en klode (sandkasse med planetenes tyngde), 2 dra planetene
  langs banen (styrer klokka), 3 gjennom kikkerten (ekte vinkelstørrelse, faser, Jupiters måner,
  Saturns ringer), 4 linjal mellom to kloder, 5 lag din egen planet, 6 gravitasjonsslynge forbi
  Jupiter, 7 solsystemets musikk, 8 krymp solsystemet (sola = fotball). Brukeren: «gjør det».
  Tolket som 0, 1, 3, 4 først, så 2, 5, 6, 7, 8. Én PR per idé.
  **Ferdig:** 0 sammenleggbare seksjoner (`folds.ts`, #101; den grupperte undermenyen er ikke
  gjort, raden rulles fortsatt sidelengs), 1 kast en stein (`throw.ts`, #102; Verlet med sola og
  åtte planeter, 4 AU drag = jordas fart, `scene.eclipticAt`), 3 gjennom kikkerten
  (`telescope.ts`, #103; øye/kikkert/teleskop, ekte vinkelstørrelse, fase, Saturns ringhelning,
  måner med grov lysstyrke, forstørret utsnitt når kloden er liten), 4 linjal (`ruler.ts`, #104,
  i planetpanelet), 2 dra planetene (`drag.ts`, #105; Keplers andre lov, lytter på `document`
  fordi merkene ligger over lerretet), 5 lag din egen planet (`myplanet.ts`, #106; oversikten
  skrives ikke om mens pekeren holdes nede i panelet), 6 gravitasjonsslynge (`sling.ts`, #107, i
  Jupiters panel), 7 solsystemets musikk (`music.ts`, #108; egen AudioContext, linje ut fra
  sola, 100 d/s), 8 krymp solsystemet (`shrink.ts`, #109). **Alle ni er ferdige**
  (PR #101–#109), bortsett fra den grupperte undermenyen fra idé 0: raden med deler er nå svært
  lang og rulles sidelengs. **Neste:** brukeren tester; foreslå å gruppere raden (f.eks. «Se»,
  «Prøv selv», «Historie», «Fakta») hvis brukeren vil. Lærdom: `gh run list` rett etter push
  kan gi tom id; vent 20 s før `gh run watch`. Lærdom: `earthcheck.py` i scratch definerer egne globale navn (f.eks. `n`), så
  sjekkskript må bruke egne navn; i zsh splittes ikke `set -- $x`.

- **Nyest (2026-12-22): runde 3 på nivå 2 kjøres.** Brukeren spurte «flere ideer?», fikk tolv
  (A himmelen fra jorda: 1 planetmøter/parader, 2 opposisjon, 3 Merkur/Venus foran sola;
  B fysikk: 4 sola vugger rundt tyngdepunktet, 5 Roche-grensen, 6 Keplers lover synlig,
  7 endre jordas fart; C historie: 8 Ptolemaios/Kopernikus/Kepler i scenen, 9 oppdagelsene i
  rekkefølge; D 10 hvordan solsystemet ble til, 11 solas framtid; E 12 følg en lysstråle) og
  svarte **«kjør 1,4,8,9. deretter resten»**. Rekkefølge: 1, 4, 8, 9, så 2, 3, 6, 12, 5, 7, 11,
  10. Én PR per idé, publiseres selv. Fortsett der lista slutter hvis økten faller ut.
  **Ferdig:** 1 planetmøter/parader (`meetings.ts`, #88), 4 sola vugger (`wobble.ts`, #89; ny
  `onTop` i `scene.setSketch`), 8 Ptolemaios/Kopernikus/Kepler (`models.ts`, #90),
  9 oppdagelsene i rekkefølge (`discoveries.ts`, #91; `scene.setOrbitVisible`, `isKnown` i
  frame-løkka og labels), 2 opposisjon (`opposition.ts`, #92; lint-retting #93), 3 Merkur/
  Venus foran sola (`transits.ts`, #94, sjekket mot NASAs katalog), 6 Keplers lover (`laws.ts`,
  #95), 12 lysstråle (`light.ts`, #96), 5 Roche-grensen (`roche.ts`, #97, ringen i planetens
  ekvatorplan), 7 hva om jorda gikk fortere (`whatif.ts`, #98), 11 solas framtid (`future.ts`,
  #99, ny `.sure`-stil), 10 hvordan solsystemet ble til (`formation.ts`, #100). **Alle tolv er
  ferdige.** Lærdom: sjekk `npm run lint; echo $?` (feil, ikke bare antall advarsler), og
  `gh pr merge` merger selv om CI feilet, så vent alltid på grønn CI først.
  **Neste:** brukeren tester og sier hva som skal rettes, eller ber om mer. Mulige finpusser:
  undermenyen i planetoversikten er blitt lang (rulles sidelengs); Grand Tack-skissen er grov.

- **Nyest (2026-12-22): runde 2 med nivå 2-idéer er publisert** (PR #78–#87). Brukeren sa «kjør
  alt sammen i din egen rekkefølge, one go». Fire av de 15 idéene fantes fra før (DSN live,
  historiene om Voyager/Cassini/Rosetta/Parker, størrelsessiden, Apophis delvis). Nytt:
  1. Tiden der: alder, døgn og årstid på hver klode (`seasons.ts`, #78). Mars-polen er IAU-verdien
     med de langsomme leddene (317,68°/52,89°); grunnverdien alene gir 1,3° feil helning.
  2. Sett fra jorda: neste baklengsperiode, løkka som SVG, siktelinjer i rommet
     (`retrograde.ts`, #79). Ny generell `scene.setSketch(key, pts, color, {pairs})`.
  3. Reis dit: Hohmann-bane og neste startvindu (`transfer.ts`, #80).
  4. Stå der: kameraet på bakken med sola/planeten/jorda lavt over horisonten (`stand.ts`,
     `scene.stand()`, #81). Esc går av.
  5. Gjennom kloden: kvart snitt med lagene (`interior.ts`, #82).
  6. Neste stup mot sola for Parker/Solar Orbiter (`perihelia` i `missions.ts`) og Apophis-
     nedtelling (#83).
  7. Kometer nå: nytt steg «Kometer nå» i «Ferske data», `pipeline/comets.ts` →
     `public/data/comets.json` (JPL SBDB, M1/K1); `comets.ts` regner posisjon og lysstyrke (#84).
  8. Formørkelser andre steder: skyggekastere i overflateshaderen (`scene.setCasters`), månenes
     skygger på planetene og planetens skygge på månene, og lista over neste skyggepassasjer
     (`shadows.ts`, #85).
  9. Ytterst ute: Kuiperbeltet, sjokkfronten, heliopausen, Oortskyen, Voyagers avstand
     (`outer.ts`, #86).
  10. Lyden der: lenker til NASAs opptak (`sounds.ts`, #87).
  **Neste: brukeren tester og sier hva som skal rettes**, eller ber om mer. Mulige finpusser:
  Jorda sett fra Månen er mørk rundt fullmåne (riktig, men kan overraske); kometlista har få
  klare kometer akkurat nå; Parkers perihel fra JPL-banen er ~2 % for nær (interpolasjon).
- **Nyest (2026-12-22 natt): hele nivå 2-planen er publisert** (PR #69–#76). Brukeren sa
  «kjør rekkefølgen … one go, så ser vi på det til slutt … og korrigerer eller flere ideer».
  **Neste: brukeren tester og sier hva som skal rettes**, eller ber om flere idéer. Det som er
  nytt, og hvor det vises (`solar-system.html`):
  1. Mars: landinger, vær, ruter, råbilder (lås Mars).
  2. Sola: flekker på kloden, solvind-spiral, CME-skall og -liste (lås sola). Romvær hentes i
     «Ferske data» (`NASA_API_KEY` valgfri secret).
  3. «Hva veier du der?» på alle kloder; Lagrange-punktene og «Vis bare trojanerne» (Jupiter).
  4. «Romsonder ved X nå» (Merkur, Månen, Mars, Jupiter), «Hvem er hvor nå» i
     planetoversikten, Kalenderen i romsondepanelet. Håndført i `missions.ts`, sjekket
     21.12.2026: hold den oppdatert.
  5. Bilder og film fra NASA i hvert klodepanel (`gallery.ts`, live).
  6. 4k-kart for Merkur/Venus/Mars/Jupiter/Saturn (lastes nær), Saturns ringskygger.
  7. Interstellare besøkende (planetoversikten, «Vis banene») og meteorsvermene med kometene
     (`visitors.ts`; svermtabellen er nå `shared/showers.ts`, delt med nivå 1). **Steg 7
     publisert** (PR #76, merge `53a3c04`). **Steg 6 publisert** (PR #75): `*-4k.jpg` i
     `public/img/globes/` (fra Solar System Scope 8k, skalert med `sips`), ringskygge i
     overflateshaderen (`uRing`, `uRingMap`) og planetskygge/motlys i ringshaderen.
  **Rettet etter tilbakemelding** (PR #77): et trykk på en fane på nivå 2 slipper målet og
  zoomer ut med én gang (før: Esc to ganger).
  Mulige finpusser: Lyridene mangler kometen (Thatcher er ikke i dataene); valgt komets bane er
  grov (få punkter); solflekkene er små i dag (1024-bildet); Lagrange-visningen skjuler L3 bak
  månelinja av og til.
- **Nyest (2026-12-21 natt): nivå 2-planen kjøres «i ett strekk»**, brukeren ser på alt til
  slutt. **Steg 2 Sola publisert** (PR #71, merge `471f5c6`): `pipeline/space-weather.ts`
  (DONKI CME via api.nasa.gov, `NASA_API_KEY` valgfri, ellers DEMO_KEY; SDO
  `latest_1024_HMIIC.jpg` → `public/img/sun/hmi.jpg`), steget «Romvær» i data.yml,
  `make space-weather`. Klienten `solar-system/space-weather.ts` (`SpaceWeather`, `cmeDistance`,
  `cmeDirection`, `windPitch`): solflekkene på jordsiden av sola (sjekket at de havner der
  SDO-bildet har dem; dagens flekker er små), Parker-spiral med 5 armer og vindfart live fra
  NOAA, CME-skall med kantglød (shader), trykk i lista spoler og fremhever det valgte. Rettet
  også `.moonbar[hidden]` (tom mørk pille under sola). Skallene og vinden vises bare når sola
  er valgt. **Steg 3 publisert** (PR #72, merge `197fc5d`): `solar-system/gravity.ts` med
  GM/radius-tabell (JPL) for sola, planetene, 21 måner og Ceres/Pluto/Eris/Haumea;
  `weighHtml`/`wireWeigh` (vekt i `localStorage` `orbit-kg`, regnet relativt til jorda),
  hopp med 1/r-potensial (Deimos 2,9 km), fall fra 2 m, unnslipningsfart, søyler.
  Lagrange: `lagrangePoints`/`massRatio`, DOM-ringer `.label.site.lag` i `drawLagrange`,
  `data-act="lagrange"` (ser ned fra 4a med litt helning) og `trojans` (Jupiter, `state.group`
  = 2). **Steg 4 publisert** (PR #73): `solar-system/missions.ts`, håndført liste (sjekket
  21.12.2026 med nettsøk: MAVEN tapt 6.12.2025 og gitt opp 2026, Mars Odyssey slått av
  7.12.2026, BepiColombo i Merkur-bane 21.11.2026, Hera ved Didymos nov. 2026, Europa Clipper
  forbi jorda 3.12.2026, Juno fortsatt i drift) i panelene for Merkur/Månen/Mars/Jupiter og
  oversikten over planetene; kalenderen i panelet for romsondene (`data-act="calgo"` spoler og
  låser sonden). **Oppdater lista når noe endrer seg.** **Steg 5 publisert** (PR #74):
  `solar-system/gallery.ts` henter 9 bilder + 3 filmer live fra images-api.nasa.gov (CORS ok)
  med søk per klode, filtrerer tegninger/oppskytinger; `#gallery` i panelene. **Neste:** 6
  skarpere kart + Saturns ringer, 7 interstellare + meteorsvermer.
- **Nyest (2026-12-21 natt): ny knappeplassering, steg 1 publisert** (PR #62, merge på main):
  `src/components/TopBar.astro` på de ti nivåsidene (ikke about/theories). Nivåene som store
  faner (`.levels a.lvl`, LevelNav gir `lvl` når siden ikke har `navClass`), temaene mindre.
  Visningene (`#mode`, flyttet ut av `.hud-tr`) i `.viewrow` rett under; `html.with-views`
  setter `--bar: 104px` (ellers 58px). Jorda: `data-group` sat/now/form/time + `.view-sep`.
  `.hud-tl`/`.hud-tr` starter under `--bar`; analysen bruker `--hudr-bottom` (målt i
  `warp.ts`) i stedet for faste topper. ?-knappen står etter logoen.
  **Brukerens svar på spørsmålene:** 1) flytt alle verktøy (Søk, Del, Lyd, NO·EN, ?) ned i
  hjørnet til høyre; 2) panelet åpnes som knapper under nivå/visning, egne for hver visning
  (Claude tolker: en tredje rad med delene, f.eks. Lys: Oversikt, Årstidene, Skumringen …, og
  hver knapp åpner panelet med den delen); 3) tastatur-hjelpen inn bak «?»; 4) samme oppsett på
  alle nivåer. **Steg 2 publisert** (PR #63): `.dock` nederst i midten med `.clockline`,
  fartsknappene (`.seg`) og `.timeline` (egen linje over), flyttet ut av `.hud-tl` på de sju
  sidene med tid. `--dock-lift` (warp.ts) løfter stedskort, ride, tour, toast, hint, moonbar og
  edge. Knappene for visningen i dokken er IKKE gjort ennå (hører til steg 6, panelet).
  **Steg 3 publisert** (PR #64, merge `afe8019`): `<div class="hud corner">` nede til høyre på
  de ti sidene. Søk står i markupen; Lyd, Del og NO·EN legges dit av `sound.ts`, `share.ts` og
  `language.ts`, rekkefølgen styres med CSS `order`. «?» (`intro.ts` `addHelpButton`) åpner
  `.help-menu` oppover med tastene (første `<span>` med `kbd` i `.hud-bl`, flyttes inn), knappen
  «Introduksjon» og lenken «Slik virker ORBIT» (ikke lenger i bunnteksten). Om-siden beholder ?
  ved logoen. «Ta turen» (`tour.ts`), Analyse, Lag og Kart står fortsatt i `.hud-tr .tools`.
  **Steg 4 publisert** (PR #65, merge `467ea86`): `.hud-tr.filter` er ett kort med
  `.filter-head` («Viser …» + `#toggle-filter` ×/▾), fargene og `.tools` (Lag/Kart, BH/Radio).
  `#toggle-analysis` er flyttet inn i `.a-top` i analysens overskrift (▾/▸); `body.no-analysis`
  legger den sammen til overskriften i stedet for å skjule den. Felles kode i
  `shared/panels.ts` (`setupCards`), lagret i `orbit-filter-closed` / `orbit-analysis-closed`.
  **Steg 5 publisert** (PR #66): `tour.ts` setter `.tour-btn` først i `.hud-bl` (pille med
  `.tour-orb` der månen er `i::after` som går rundt, `tourglow`-puls, `.running` = rød «Stopp
  turen»). Sidepanelets `max-height` bruker `--hudbl-h` (målt i `warp.ts`). Temasidene har ikke
  turen (hadde det ikke før heller).
  **Steg 6a publisert** (PR #67): `shared/parts.ts` (`setupParts`, kalt fra `setupNav`) lager
  `.partrow` i `.topbar` fra `.kicker`-overskriftene i `#side` (MutationObserver, én gang per
  frame). Klikk blar dit, scroll markerer `.on`, «Skjul» = `body.side-folded` (visibility
  hidden, åpnes igjen ved ny visning/valg). `html.with-parts` gir `--bar` 98/144px, og
  `orbit:bar`-hendelsen får `watchHudBottom` til å måle på nytt.
  **Steg 6b publisert** (PR #68, merge `e834232`): knapper merket `data-dock` i panelene (Lys,
  Klima, Magnetfeltet, Platene, Hva om?, Tidsmaskin, Potetjorda, kollisjonen, Svarte hull) vises
  som kopier i `.dock-actions` øverst i dokken (`shared/dock-actions.ts`); kopien trykker på
  originalen, `html.dock-acts` skjuler originalene. **Knappeopprydningen (steg 1–6) er ferdig.**
  **Neste:** brukeren tester den nye plasseringen og sier fra. Mulige finpusser: Stjernene
  (exoplanet-avspillingen) og Solsystemet («Fly hit», «Hva om den traff?») har ingen
  `data-dock` ennå; delenavn som «Neste» (Lys) er korte fordi de kuttes ved kolon.
- **2026-12-21 sen kveld: brukeren synes knappene er uoversiktlige** og ba om en
  løsning (design, farge, plassering) **før vi lager mer**. Claude la fram et forslag med skisse
  (claude.ai-skisse «ORBIT – ny plassering av knappene», privat for brukeren). **Venter på svar,
  ingen kode skrevet.** Forslaget:
  1. Topplinje over hele bredden: logo, én knapp «Nivå 1 · Jorda ▾» som åpner nivåmenyen
     (nivå 1–6 med en linje hver, og temaene Svarte hull, Størrelser, Kalenderen, Avstandene,
     Teorier), nedtellingen til oppskyting i midten, verktøy til høyre (▶ Ta turen, Søk, Del,
     Lyd, NO·EN, ?).
  2. Venstre skinne (84 px) med alle visningene, ikon og navn, i fire fargegrupper:
     Satellitter blå `#60a5fa` (Aktive, Rusk, Svermer, Norge, Nære møter), Jorda nå amber
     `#f59e0b` (Vær, Hendelser = Jorda nå, Lys, Klima), Formen fiolett `#a78bfa` (Platene,
     Magnetfeltet, Potetjorda), Tid rosa `#fb7185` (Tidsmaskin, Hva om?, Formørkelser).
  3. Panelet rett ved skinnen, med gruppefargen som stripe øverst, tittel, skjul-knapp, og
     seksjonene som sammenleggbare rader.
  4. Kartkortet øverst til høyre: «viser N», fargebryterne, fargeskalaen og «Flere lag ▾»
     (Lag og forklaringen slått sammen).
  5. Analysen som skuff på høyre kant, lukket som standard.
  6. Tidslinja nederst i midten: LIVE, dato/klokke, pause, ×1–×1000, NÅ.
  **Brukerens svar samme kveld (forslag 2, skissen er oppdatert):** ingen venstre skinne.
  Øverst nivåknappene som nå, bare litt større (Jorda, Solsystemet … og temaene mindre ved
  siden av). Trykk et nivå, så legger visningene (Aktive, Rusk …) seg på en rad rett under, i
  de fire fargegruppene. Filteret (Starlink blå, andre bredbånd lilla …) står fortsatt over
  analysen, åpent men kan lukkes. Nederst i midten en «dokk»: knappene for visningen (Spill av
  året, Vis dagens jord …) over tid og fart (×1–×1000, NÅ); brukeren foreslo farten der, Claude
  er enig. «Ta turen» får en egen, synlig knapp nede til venstre med en liten måne i bane og et
  svakt pulserende lys. Claude la Lyd og NO·EN nede til høyre for å få plass øverst.
  Nedtellingen til oppskyting står over panelet til venstre. Venter på svar på åpne spørsmål
  (se svaret i økten): bunnlinja, panelet, andre nivåer.
  Fire knappetyper: navigasjon (uten ramme), bryter (med fargeprikk), handling (tynn ramme),
  hovedknapp (fylt cyan, høyst én). Cyan betyr bare «her er du». Tastatur-hjelpen flyttes bak
  «?». Samme skall på alle nivåer. Mobil senere: skinnen blir fanelinje nederst.
- **2026-12-21 kveld: alle ti idéene for Jorda er ferdige og publisert** (PR #52–#61).
  **Neste:** be brukeren teste dem (lista under), rette det de finner, og så spørre hva som skal
  bygges videre. Fortsatt venter: mobil, fly og skip («vent med fly og skip»), og spill og quiz
  helt til slutt.
  Brukeren sa «fortsett med de neste stegene», altså de resterende idéene for Jorda (3, 5–10) i
  rekkefølge, uten å stoppe.
  - **3 Årstidene publisert** (PR #55, merge `ea8f4e1`): i «Lys», `#mode=light&season=1`. Tolv
    Blue Marble-bilder (2004, én per måned, `public/img/earth/seasons/`, `make seasons` med
    `sips`) tones etter datoen (`monthBlend` i `earth/seasons.ts`, midten av hver kalendermåned).
    `scene.setGround(a, b, mix)` (uniform `uSeason` tar bort gårsdagens satellittbilde).
    «Spill av året» går hele døgn (30/s) med samme klokkeslett; kameraet dreies med
    `earth.rotation.y` mens datoen flyttes, ellers snurrer kloden én gang i året under det.
    Lys-panelet skriver nå bare `#light-main` på nytt hvert 2. s, så boksene står. Tidsmaskinen
    skjuler nå også Lys.
  - **Plassering av resten** (Claude bestemte, så menyen ikke blir for bred): 5 «Potetjorda» blir
    egen visning; 6 GPS i Svermer, 7 ildkuler i Jorda nå, 8 klima i Vær, 10 sola sammen med
    romværet i Vær (nordlys og Kp finnes allerede i `space-weather.ts`), 9 «Over meg nå» fra
    stedskortet.
  - **5 Potetjorda publisert** (PR #56, merge `801efed`): ny visning `#mode=geoid&geoidx=15000`.
    `pipeline/geoid.ts` (`make geoid`, for hånd) leser GeographicLibs `egm2008-5.pgm`
    (SourceForge; offset −108, skala 0,003, origo 90N 0E, 4320×2161) til `geoid.bin` (1°,
    int16 dm, 130 kB). `earth/geoid.ts`: `geoidAt` (bilineær), `Potato` (SphereGeometry
    360×180 forskjøvet på CPU, farge per hjørne, kontinentene fra dagkartet), `pick` finner
    punktet på den overdrevne flaten med fire kulesnitt. Skjuler globen, atmosfæren og dagens
    kyster. **Fallgruve:** Platene og Potetjorda bruker begge `setToday`; i `setMode` skjules
    den som går av først, ellers skrur Platene kystene på igjen.
  - **6 GPS publisert** (PR #57, merge `74fa7db`): i Svermer, øverst i panelet (`#gnss`).
    `earth/gnss.ts`: `NavSky` (linjer fra observatøren til navigasjonssatellittene over 10°,
    oppdatert hvert bilde i `app.fam.frame()`), `dop()` (PDOP/GDOP, testet mot håndregnet
    tilfelle). Oslo: 37–39 satellitter, PDOP 0,8–0,9. Tidsmaskinen skjuler nå ringen og linjene
    (`app.fam.setVisible`).
  - **Fallgruve, CI:** `gh pr checks N --watch` rett etter `gh pr create` kan avslutte med 0 før
    sjekkene finnes. PR #56 ble merget mens CI kjørte (den ble grønn etterpå). Bruk heller
    `sleep 15`, så `gh run watch <id> --exit-status`.
  - **7 Ildkuler publisert** (PR #58, merge `6563bd0`): fane i Jorda nå,
    `#mode=now&show=fireballs`. CNEOS-API-et har ikke CORS, så `pipeline/earth-now.ts` henter
    `fireballs.json` daglig (`packFireballs`). `now.ts`: `Dots` (felles tegning) med `Quakes` og
    `Fireballs`. Meteorsvermene fantes alt i Formørkelser; panelet lenker dit. `show=` fjernes nå
    fra lenka når du forlater Jorda nå.
  - **8 Klima publisert** (PR #59, merge `3d467ce`): egen visning (ikke i Vær, den trenger egen
    bryter og eget lag), `#mode=climate&climyear=1950`. `pipeline/climate.ts` (`make climate`,
    for hånd, endres månedlig): GISTEMP v4 fra NOAA PSL som **binær DAP2** (`.dods`, 20× raskere
    enn `.ascii`; tekst ville tatt over en time), hvert 2. punkt (4°), årssnitt per rute (minst
    6 måneder), int8 tiendedeler, `climate.bin` 590 kB; global middel vektet med cos(bredde)
    stemmer med NASAs CSV innen 0,03 °C. CO₂ fra NOAA GML, havis fra NSIDC **v4.0** (v3.0 gir
    404). `earth/climate.ts` (`ClimateLayer`, `climateCell`), `gridSphere` har nå valgfritt
    `step`. Pekeren slår opp visningenes `tip` i et objekt (`own` i `ui/pointer.ts`).
    Menyen har nå 15 knapper på nivå 1; det er omtrent fullt på 1600 px.
  - **10 Sola nå publisert** (PR #60, merge `f8b9063`): i Vær, rett under romværet.
    `earth/sun.ts`: `SunNow` henter fra NOAA SWPC (åpen CORS, hvert 10. min når Vær åpnes)
    solflekktall per måned siden 1950 + NOAAs varsel, GOES-utbrudd siste 7 døgn
    (`flareClass` fra fluks) og `products/alerts.json` (`latestAlerts`: overskriftslinja, ett
    av hvert, siste 3 døgn). Bilde fra SDO som `<img>` (`latest_512_HMIIC.jpg` / `_0193`),
    knappene `data-sunimg` går via `panelClick` i `main.ts` til `app.wx.sunPicture`. DONKI
    (CME) svarte ikke, så den er ikke med.
  - **9 Over meg nå publisert** (PR #61, merge `75fb6ec`): knappen «Over meg nå» i stedskortet
    (`ui/place.ts`) åpner en himmelkuppel (`earth/overhead.ts`: `altAz`, `domeXY`, `sunlit`,
    `OverheadSky`). Nord opp, øst til venstre (som liggende på ryggen). Aktive satellitter (ikke
    skrot) i gruppefargene, sterke når de er i sollys mens sola er under −6° på stedet; ISS
    merket, sola tegnet. Tegnes på nytt hvert 0,5 s i `place.frame()`; pek gir navn, klikk
    velger. Stedskortet har fått `max-height` og rulling. Oslo kl. 18 UTC: ~1 040 over
    horisonten, ~336 Starlink.
  - **Fallgruve, testing:** Chrome 90 uten vindu (swiftshader) tegner ~1 bilde/s, så ved ×1000
    ekstrapoleres posisjonene tusenvis av sekunder og alt havner langt ute. Opp til ×100 er det
    riktig. Ikke en feil på siden; test kuppel og kloden med ×1–×100.
- **Nyest (2026-12-21): brukeren valgte idé 1, 2 og 4 for Jorda** («kjør 1,2,4 hvis alt går greit,
  bare fortsett videre»).
  - **1 Platene publisert** (PR #52): ny visning `#mode=plates&ma=200`. Grensene fra PB2002
    (`pipeline/plates.ts`, `make plates`, for hånd) i fire farger, jordskjelv M4,5+ siste måned
    (USGS, live, `Quakes` tar nå en URL), glidebryter 0–250 mill. år med kystlinjer fra GPlates
    (`public/data/earth/pangea/{ma}.json`, lastes ved behov) og hvor stedet ditt lå (GPlates
    `reconstruct_points`, live, åpen CORS). `scene.setToday(false)` skjuler dagens kyster,
    grenser og bynavn mens det gamle kartet vises.
  - **2 Havstrømmer og bølger publisert** (PR #53): knapper i havdelen av Vær-panelet.
    `pipeline/currents.ts` (nytt steg i «Ferske data») henter geostrofiske strømmer
    (CoastWatch `nesdisSSH1day`, ligger ~3 uker etter) og WaveWatch III (PacIOOS `ww3_global`;
    CoastWatch `NWW3_Global_Best` videresender dit). Strømmene utelatt innen 3° fra ekvator.
    Felles fargelag: `gridSphere()` i `sea.ts`.
  - **4 Magnetfeltet publisert** (PR #54): ny visning `#mode=magnetic&magyear=1950` (ikke
    `year`, den bruker Tidsmaskinen). `pipeline/magnetic.ts` (`make magnetic`, for hånd, ny
    IGRF hvert femte år) lager `igrf.json`; `earth/magnetic.ts` regner feltet (Schmidt-
    Legendre, testet mot lukkede formler og mot Oslo/polene), feltstyrke som farge,
    feltlinjer (RK2 fra bakken), dippolenes spor (søk i stadig mindre felt), dipolaksen.
    Jorda er regnet som kule (Oslo: 73,2° helning mot ~74° i NOAAs kalkulator).
  - Rettet underveis: Tidsmaskinen skjuler nå platene og magnetfeltet (`setMode("history")`
    returnerer før `setVisible`-kallene, så `enterHistory` må skjule nye lag selv).
  - **Neste:** be brukeren teste Platene, Magnetfeltet og strøm/bølger i Vær, og velge blant
    de resterende idéene (3, 5–10 i «Nye idéer for Jorda»; 10 = solstormer og solflekker, notert for senere).
- **Nyest (2026-12-20 kveld): jordsiden er delt i moduler** (PR #51, merge `862e9e8`).
  `src/scripts/earth/main.ts` er 537 linjer (var 3 427): data, scene, worker, klokke,
  `setMode`, `side()` og frame. Hver visning er en modul i `earth/modes/` (`history`, `crash`,
  `debris`, `constellations`, `encounters`, `eclipses`, `now`, `light`, `norway`, `weather`),
  resten i `earth/ui/` (`filters`, `dossier`, `ride`, `place`, `pointer`, `search`, `launch`,
  `layers`, `about`). Hver eksporterer `createX(app)` og gir tilbake det de andre trenger; de
  deler ett `App` (`earth/app.ts`) og kaller hverandre via `app.x.y()` når de kjører. Modulen
  som eier et objekt, gjør jobben med det (f.eks. `app.wx.frame()`, `app.wx.setVisible()`,
  `app.wx.at(lon, lat)` for stedskortet, `app.norway.tip()`), ellers ser ikke fallow at
  klassemedlemmene brukes. oxlint: 0 advarsler på jordsiden. Rettet: `$` kaster når elementet
  mangler; der det kan mangle, bruk `find()` (gir null) fra `format.ts` («Missing #live» to
  ganger i sekundet før). Sidepanelet starter under venstre kolonne (`--hud-bottom` fra
  `warp.ts`), så nedtellingen til oppskyting ikke dekker det. Sjekket i Chrome 90 uten feil.
- **Idéer for Jorda lagt fram 2026-12-20, brukeren har ikke valgt.** Se «Neste steg» → «Nye
  idéer for Jorda». Claude anbefalte 1, 2 og 4.
- **Nyest (2026-12-20): ombyggingen er publisert** (PR #50, merge `f467a27`). Siden er nå
  Node 24 + TypeScript + Astro (`src/pages`, `src/scripts`, `pipeline/`), bygget til `dist/`,
  med vitest, oxlint, oxfmt og fallow, og engelske navn og adresser (gamle lenker virker).
  Python er borte. Detaljer under «Neste steg» → «Ombyggingen». Kjør: `make setup`,
  `make serve` (http://127.0.0.1:8770/orbit/), `make test`, `make lint`, `make typecheck`.
  Stiene lenger ned i notatet (`docs/js/…`, `orbit/*.py`, `#modus=…`) er historiske.
- **Publisert:** alt til og med PR #7, «Nivå 5 Hopene og nivå 6 Universet», merget 2026-12-16
  (`4fb4dab`). Siden er live på https://lordbalouch.github.io/orbit/ og har sju sider:
  1 Jorda · 2 Solsystemet · 3 Stjernene · 4 Galaksene · 5 Hopene · Svarte hull · 6 Universet.
  Den publiserte siden er sjekket i headless Chrome uten feil.
- **Steg 1 publisert 2026-12-16:** introduksjonen (`docs/js/intro.js`), et tips per nivå og
  `om.html` «Slik virker ORBIT» på norsk og engelsk (PR #8). `docs/js/sprak.js` er grunnlaget
  for engelsk: `data-en="…"` i HTML, `tr(no, en)` i JS, `?lang=en` for å teste.
  `BUTTON = false` til alle nivåene er oversatt.
- **Steg 2 publisert 2026-12-16: engelsk på hele siden** (PR #9, merge `72fbee1`). Alle
  nivåene, svarte hull, turen, grafene og Om-siden. Knappen **NO · EN** står øverst til høyre
  (også på `om.html`), `BUTTON = true`. Første besøk følger nettleserens språk. Sjekket live
  uten feil på begge språk.
- **Steg 3a+b publisert 2026-12-16: været** (PR #10, merge `47ac838`). Visningen **Vær** på
  nivå 1 (`#modus=vaer`) har:
  - vindstrømmer, og temperatur eller regn på kloden;
  - et panel med været der du er og ytterpunktene;
  - to grafer.

  `orbit/vaer.py` henter GFS fra PacIOOS ERDDAP (CSV, bare standardbiblioteket). Det er 1,5°,
  hver tredje time i 24 timer, 1 MB. Det er et eget steg i «Ferske data», og det virket i CI.
  Kode i `docs/js/vaer.js`.
- **Steg 3d publisert 2026-12-16: tog og ferjer** (PR #11, merge `2081491`). Norge-visningen
  viser tog (grønne) og ferjer (blå) fra Entur. Nettleseren henter dem hvert 20. sekund med
  `ET-Client-Name: orbit-web`, og CORS er åpent. Hover gir linje, forsinkelse og operatør.
  Panelet viser de mest forsinkede togene. Kode i `docs/js/trafikk.js`. Entur sin modus heter
  `FERRY`, ikke `WATER`. Busser er utelatt, for det er tusenvis.
- **Steg 4 publisert 2026-12-16: nordlys og romvær** (PR #12, merge `30e618b`). Det ligger i
  Vær-visningen, ikke som en egen knapp:
  - OVATION-ovalen som grønn glød (r = 1,017);
  - Kp målt og varslet, solvind og Bz, og skalaene G, S og R;
  - sjansen for nordlys der du er, og om det er mørkt.

  Kode i `docs/js/romvaer.js`. SWPC har åpen CORS. Solvindfilene i `json/rtsw/` er 2–3 MB, så
  vi bruker `products/summary/*`. `products/solar-wind/*` finnes ikke lenger (404).
- **Steg 5 publisert 2026-12-16: «På himmelen i kveld»** (PR #13, merge `3d86f98`). Øverst i
  Norge-panelet, for der du er:
  - når det er mørkt (sola under −6°);
  - planetene og månen over 10° i mørket;
  - synlige passeringer av ISS, Tiangong, Hubble, de 25 største og nye Starlink-tog.

  En passering teller når satellitten er over 10°, i sollys (sylinderskygge) og sola under −6°
  hos deg. Kode i `docs/js/ikveld.js` og `visible` i `worker.js`. Sjekket for Oslo: Saturn om
  kvelden, Jupiter og Mars senere, Venus om morgenen.
- **Steg 6 publisert 2026-12-16: Del** (PR #14). Knappen **Del** øverst til høyre på alle sju
  sidene (`docs/js/del.js`, kalt fra `setupNav` i `warp.js`):
  - kopierer lenken;
  - lagrer PNG av 3D-bildet med en tekstlinje nederst;
  - tar opp opptil 60 s WebM.

  Bildet tas med `drawImage` i en animasjonsramme rett etter nivåets egen, så ingen trenger
  `preserveDrawingBuffer`. `captureStream` til video ga grått i stedet for svart.
- **Steg 7a publisert 2026-12-16: «Hva om?» på nivå 1** (PR #15). Visningen
  `#modus=hvaom&hoyde=840`: et rakettrinn (8,9 t) og en satellitt (1 t) kolliderer over
  Trøndelag. Tidslinjen er logaritmisk, fra 10 s til 200 år.
  - Fysikken ligger i `docs/js/kessler.js` (ingen three, testes i Node):
    - NASAs standard bruddmodell gir 5 090 biter;
    - banene vris med J2;
    - luftmotstanden regnes i Vallados eksponentielle atmosfære.
  - Luftmotstanden er ganget med 2,3, kalibrert mot kollisjonen i 2009: 30 % igjen etter
    17,85 år, mot 51 % uten faktoren.
  - Tegningen ligger i `docs/js/hvaom.js`.
  - Kaskaden selv (biter som treffer andre) er ikke med.
- **Steg 7b publisert 2026-12-16: «Hva om den traff?» på nivå 2** (PR #16). Et vindu fra hvert
  objekt i Nær jorda, og fra lista.
  - Fysikken ligger i `docs/js/nedslag.js` og følger Collins, Melosh og Marcus (2005), modellen bak
    Earth Impact Effects Program.
  - Trykkbølgen er skalert fra kjernefysiske sprengninger og måles fra der sprengningen skjer.
  - Kartet er asimutalt ekvidistant rundt Oslo (`docs/js/sol/nedslag-vis.js`) og henter
    `data/jorda.json`, 700 KB, så det kommer etter noen sekunder.
  - Kontroller ligger i testene.
  - Sentrys `v` er v∞, og er nå merket «fart mot jorda».
- **Steg 8a publisert 2026-12-16: historiene om seks romsonder på nivå 2** (PR #17).
  - Sondene er Voyager 1 og 2, New Horizons, Cassini, Rosetta og Parker.
  - Lista ligger i Romsonder-panelet, og kortet nederst blar kapitlene.
  - Lenke: `sol.html#historie=voyager2&kapittel=5`.
  - Koden ligger i `docs/js/sol/historier.js`. Hvert kapittel har dato, visningsavstand i AU,
    tidsfart og tekst.
  - JWST og Artemis er ikke med, fordi de ikke ligger i sondedataene.
- **Steg 8b publisert 2026-12-17: Størrelser** (PR #18). Ny fane `storrelser.html`, sist i
  menyen på alle sidene.
  - 36 ting i ekte forhold over 27 tierpotenser.
  - Siden er et 2D-lerret med id `gl`, så Del virker der også.
  - Den er nøkkel 8 i `warp.js`, og fanene utenfor zoomen er «temaer».
  - Koden ligger i `docs/js/storrelser.js`.
- **Steg 9 publisert 2026-12-17: Teorier** (PR #19, merge `10594df`). Ny fane
  `teorier.html` etter Størrelser i menyen på alle sidene. Dokumentside som `om.html`, med sju
  kort. Hvert kort har en tegning på lerret, et merke for tegningen (målt, utregnet eller
  illustrasjon) og et nivå for idéen (godt underbygd, uavklart, tolkning, spekulativt).
  - Universets skjebne: Friedmann-likningene med RK4. ΛCDM gir 13,79 milliarder år og
    varmedøden, w = −1,5 gir Big Rip om 22,4, og Ωm = 3 gir Big Crunch om ≈ 41.
  - Hubble-spenningen: Planck, DESI, CCHP og SH0ES.
  - Mørk materie mot MOND: rotasjonskurver; MOND flater ut på 176 km/s.
  - Multiverset, mange verdener og skjulte dimensjoner er illustrasjoner. Ormehullet er
    Flamms paraboloide speilet.
  - Fysikken ligger i `docs/js/teorier/fysikk.js` (testes i `tests/test_teorier.py`),
    tegningene i `docs/js/teorier/main.js`. Lenke til kort: `teorier.html#ormehull`.
    `window.__theories` brukes til testing.
- **Steg 10 publisert 2026-12-17: ekte overflater på klodene** (PR #20, merge `de7ef12`).
  Brukeren ba om bedre bilder av planetene og månene når man trykker «Fly hit».
  - Kartene ligger i `docs/img/kloder/`, 2048 × 1024 (Charon 720), 14 MB, og lastes først når
    kloden er noen piksler stor. Kilder: Solar System Scope (CC BY 4.0) for planetene og Månen;
    USGS Astrogeology-mosaikker (S3-bøtta `asc-pds-services`, skalert ned med `sips`), DLR for
    Mimas, NASA 3D Resources for Phobos, Deimos, Uranus-månene og Charon. Steve Albers' kart er
    bare til ikke-kommersiell bruk og ble valgt bort.
  - Kartenes midtlengdegrad er (Min+Max)/2 i USGS-etikettene: 180 for Europa, Ganymedes,
    Kallisto, Titan og Pluto, ellers 0.
  - Planetene snurrer etter IAU (`SPIN` i `sol/main.js`); bundne måner får lengdegrad 0 mot
    planeten og polen fra banen (`moonAxes`), og nord er på ekliptikkens nordside unntatt ved
    Pluto.
  - Klodene tegnes med `modelViewMatrix` (float32 i AU ga hakkete kanter), og bloom-terskelen
    heves nær en klode (ellers en skarp kant ved terskelen).
  - «Fly hit»: 4,2 radier (Saturn 7, sola 9), med sola bak; ved en måne står planeten 28° ut
    til siden hvis månen da er mer enn halvt opplyst.
- **Steg 11 publisert 2026-12-17: «Himmelen herfra»** (PR #21, merge `4f66573`). Forslag 1 og 2
  er slått sammen til én funksjon. Den er sjekket live: fra Rigil Kentaurus er sola 0,3 i
  Cassiopeia.
  - **Bruk:** knappen «Himmelen herfra» i panelet for en stjerne eller et planetsystem innenfor
    50 parsec, og «Himmelen fra jorda» for sola. Lenke: `stjerner.html#himmel=<nøkkel>`, med
    samme nøkler som `velg`. `fromKey` godtar nå både «Sola» og «Sun».
  - **Kameraet:** står 1e-5 pc bak stjernen. Det dreies med OrbitControls med negativ
    `rotateSpeed` (= −fov/360), så du «tar tak i himmelen». Rull endrer fov (10–100°) i stedet
    for zoom. `scene.setSky(on)` i `stjerner/scene.js` setter `uLim` 6,5, `uFloor` 0 og
    `uPow` 0,25, slik at de klare stjernene blir større.
  - **Sola:** er et ekstra punkt nummer n i stjernebufferen (mg 4,67), og er bare på i denne
    visningen.
  - **Data:** nytt hentesteg `synlige` i `orbit/stjerner.py` henter 8 887 Hipparcos-stjerner med
    Hp < 7 lenger ut enn 100 pc (flagg `utenfor` uten `navn`). De er skjult utenfor himmelen
    (`skyOnly`). `meta.utenfor` teller nå bare navngitte lenger ute (122), og
    `meta.synlige_fjerne` er 8 887. Stjernedataene ble bygd på nytt lokalt med fersk
    eksoplanetfil.
  - **Stjernebildene:** `docs/data/stjernebilder.json` kommer fra d3-celestial (BSD 3-Clause,
    lisensfil ved siden av). Det har 89 bilder (Serpens i to), med strekene `l` og IAU-grensene
    `g` i RA/Dec. Grensene er «pakket ut» forbi ±180°, og ringene rundt polene er lukket over
    polen. Navnene er rettet til IAU-stavemåte (Canis Major, Ursa Major, Boötes).
  - **Strekene:** hvert hjørne matches i nettleseren til nærmeste stjerne klarere enn 6,6 sett
    fra sola, innen 0,4°. 881 av 893 treffer. Strekene oppdateres hvert bilde fra `starAt`, så
    de forvris med tid og ståsted.
  - **Hvilket stjernebilde sola står i:** strålekryssing flatt i RA/Dec (`conOf`).
    Vinkelsum-metoden på kula ble forkastet, fordi den ikke skiller en retning fra den motsatte.
  - **Følgestjerner:** stjerner innen 3′ i retning og 0,5 pc fra ståstedet er utelatt (`here()`),
    fordi avstandsfeilen gjorde Toliman til størrelse −5 sett fra Rigil Kentaurus. Panelet sier
    fra om det.
  - **Tester:** `tests/test_himmel.py`, 5 stykker, 74 tester i alt.
- **Steg 12 publisert 2026-12-17: «Hvem har hørt oss?»** (PR #22, merge `23ae46f`). Sjekket
  live: boblen er 90 lysår.
  - **Bruk:** knappen **Radio** (tast R, `#radio=1`) på nivå 3.
  - **Boblen:** regnes fra 1936,58 (OL i Berlin på fjernsyn) og følger stjerneklokka.
  - **Panelet** (`radioPanel`/`radioLive`) viser stjerner i utvalget og planetsystemer inni, og
    lista over meldinger sortert etter ankomst.
  - **Data:** `docs/data/meldinger.json` har 30 rader fra Wikipedia «List of interstellar radio
    messages», med RA/Dec fra Wikidata (SPARQL) og Hipparcos (Gaia-arkivet, `public.hipparcos`
    har HD-nummer). SIMBAD svarte ikke den dagen.
  - **Matching:** målene finnes i nettleseren som nærmeste stjerne innen 2′ og ±25 % av
    Wikipedia-avstanden. Messier 13 og TZ Arietis mangler i kartet og får avstanden fra
    Wikipedia.
  - **Tegning:** `scene.setRadio`/`updateRadio` tegner et skall med kantglød, og streker med en
    lys del så langt meldingen har kommet. Radio skjules i himmelvisningen.
  - **Tester:** 76 i alt.
- **Steg 13 publisert 2026-12-17: eksakt strålesporing ved Sagittarius A\*** (PR #23, merge
  `c486225`). Sjekket live.
  - **Strålene:** `lightPath`/`lightPaths` i `svarte/fysikk.js` løser u'' + u = 3/2 u² (Rs = 1)
    med RK4. Tabellen har 512 rader ψ, symmetrisk logaritmisk rundt ψc med `PATH_EPS` 1e-4, ×
    160 φ opp til 3π. Den er pakket som RG HalfFloat-tekstur: R = u(φ), G = slutt-φ (negativ =
    falt inn). Den regnes på nytt når r0 endres mer enn 0,4 %.
  - **Shaderen:** `EXACT_SHADER` i `svarte/scene.js` henter bakgrunnen fra skjermbildet når
    retningen er på skjermen, ellers fra et `CubeCamera`-kart (512). Stråleretningen regnes fra
    fov (`uTan`), fordi `projectionMatrixInverse` ble helt feil med det bitte lille nærplanet.
  - **Når den brukes:** bare i Sgr A\*-modus (`setExact`), 2,5 < r0/Rs < 4000. Kollisjonene
    bruker fortsatt formelen for svakt felt.
  - **Skiven:** `#skive=1` og knappen «Glødende skive». Den går fra 3 til 12 Rs, og
    Doppler-faktoren g har u' analytisk fra b. Den er merket som illustrasjon.
  - **Punkt 5** (gravitasjonsbølger du kan høre) fantes allerede på siden (kollisjoner med lyd),
    så den er hoppet over.
- **Steg 14 publisert 2026-12-17: Andromeda-kollisjonen** (PR #24, merge `5f493cf`). Sjekket
  live (`galakser.html#kollisjon=17`).
  - **Fysikken:** `docs/js/galakser/kollisjon.js`. To Hernquist-kuler (MW 1,0e12, a 17,5 kpc;
    M31 1,3e12, a 21,6 kpc), Chandrasekhar-friksjon med lnΛ = 3, leapfrog med dt 1 Myr for
    sentrene. `centres()` gir også `vmw`/`vm31` (startfart), og stjernene i `discs(sim, …)` får
    galaksens fart lagt til; uten det ble de liggende igjen. 6 000 + 8 000 testpartikler,
    partikkel 0 er Sola. Sidefarten ligger i Melkeveiens plan (retningen er ukjent).
  - **Resultat:** 17 km/s (Hubble 2012): skivene møtes om 4,1, smelter sammen om 4,9 mrd. år.
    76 km/s (Gaia, Sawala mfl. 2025): første passering 188 kpc (612 000 lysår) om 5,1, sammen
    om 9,6. Panelet sier ærlig ~50 % sjanse innen 10 mrd. år, og at M33/LMC ikke er med.
  - **På siden:** knapp i Andromedas dossier og i nabolagspanelet, tasten K, `#kollisjon=17|76`,
    Esc ut, Mellomrom pause. Stjernene integreres live (300 Myr/s, høyst 6 steg per bilde);
    kameraet zoomer selv til brukeren ruller. `body.collide` skjuler tidslinja, analysen m.m.
    `__gal.collideRun(gyr)` hopper fram (for testing). Etter sammensmeltingen heter den
    «Milkomeda».
- **Steg 15 publisert 2026-12-17: den kosmiske kalenderen** (PR #25, merge `3bc38a0`). Sjekket
  live (`kalender.html#hendelse=asteroiden` gir «30. desember kl. 06:03»).
  - `docs/js/kalender-tid.js`: alder 13,787 mrd. år, 30 hendelser i `LIST`, `calendar(age)`.
    `docs/js/kalender.js`: lerret med tidslinje som ender i «nå» til høyre, logaritmisk zoom,
    kort `#cal-*`, `#hendelse=…`. Nivå 9 i `warp.js`, fanen «Kalenderen» etter Størrelser.
  - Fallgruver: hakene regnes i kalendersekunder fra 1. januar (ellers ble månedene baklengs),
    og etikettbredden må måle både navn og dato.
- **Steg 16 publisert 2026-12-17: formørkelser og meteorsvermer på nivå 1** (PR #26, merge
  `bbe81c7`).
  - `orbit/formorkelser.py` henter NASAs tiårstabeller og banetabellene (2026–2035) og skriver
    `docs/data/formorkelser.json` (22 sol, 23 måne). Kolonnene i banetabellen er faste
    (`line[8+20k : 8+20k+19]`, to ord per koordinat). Kjøres med `python -m orbit.formorkelser`,
    ikke i «Ferske data» (tabellene endres ikke).
  - `docs/js/formork.js`: skyggebånd, sentrallinje, halvskygge og kjerneskygge som går over
    kloden i en 14 s løkke; for måneformørkelser nattsiden der Månen står opp. Meteorsvermene
    (10 fra IMO) regnes fra solas lengde, med hvor mye av Månen som er opplyst.
  - Visningen «Formørkelser» (`#modus=formork&formork=sol-2027-08-02`). Panelet sier om
    formørkelsen synes der du er.
- **Steg 17 publisert 2026-12-17: landingsstedene på Månen** (PR #27, merge `9c9171c`).
  - `docs/js/sol/landinger.js`: 21 landinger 1966–2025 (koordinater fra Wikipedia/LRO, sjekket
    2026-12-17; ingen vellykkede landinger i 2026). `local(lat, lon)` gir punktet i klodens
    egen ramme (y nord, x lengde 0 mot jorda, øst = −z).
  - `scene.bodySurface(k, v, out)` gir punktet i ekliptikken og om det vender mot kameraet.
    `scene.cameraDistance(p)`. `mapHi` i klodespesifikasjonen: Månen henter
    `img/kloder/maanen-4k.jpg` (Solar System Scope 8k, nedskalert) over 220 px.
  - I `sol/main.js`: `drawSites`, `siteAt`, `siteNow` (solhøyde på stedet), `siteCard`,
    `openSite`, `flySite` (rett over stedet, klokka til sanntid). `#landing=apollo-11`.
    Navn bak en låst klode skjules nå i `drawLabels`.
- **Steg 18 publisert 2026-12-17: avstandsstigen** (PR #28, merge `7748f73`).
  - `avstander.html`, fanen «Avstandene» etter Kalenderen, nivå 10 i `warp.js`, tips i
    `intro.js`. `docs/js/stigen-tall.js` har regningen og `RUNGS` (rekkevidde, farge, lenke),
    `docs/js/stigen.js` tegner på lerret: ett trinn om gangen pluss stigen til høyre.
  - Trinnene: laser (Månens avstand nå fra `K.lunarPosition`), parallakse, Cepheider (Leavitt,
    Benedict 2007; V1 gir 2,43 mill. lysår), supernovaer Ia (M = −19,3), rødforskyvning
    (`kosmos/kosmologi.js`), den kosmiske linjalen med Hubble-spenningen (67,4 mot 73,0).
  - `#trinn=parallakse`. «Se det på nivå N» bruker `W.go` med hash.
  - **Deployen for PR #27 feilet** fordi værhentingen fikk tidsavbrudd mot begge ERDDAP-ene;
    merge av PR #28 startet en ny kjøring som tar med begge.
- **Steg 19 publisert 2026-12-17: Deep Space Network akkurat nå** (PR #29, merge `4c27c95`).
  - DSN Now (`eyes.nasa.gov/dsn/data/dsn.xml`) har `Access-Control-Allow-Origin: *`, så siden
    henter direkte hvert tiende sekund (`?r=` forbi timescachen). `docs/js/sol/dsn.js`:
    `parseNow` (regex, testbar i node), `parseNames` (config.xml), `PLACES` (NAIF-nummer →
    Mars/Måne/nær jorda), `poll`.
  - `scene.setLinks`/`updateLinks`: linjer fra jorda med streker i dataretningen. Bare i
    Romsonder og bare når klokka står på i dag (`dsnLive`). Dossieret til en sonde får raden
    «Snakker med jorda nå».
- **Steg 20 publisert 2026-12-17: James Webb akkurat nå** (PR #30, merge `619791a`).
  - STScI-planen har ikke CORS, så `orbit/jwst.py` henter de to nyeste ukeplanene i «Ferske
    data» (nytt steg «James Webb») til `docs/data/jwst.json`. Kolonnene leses fra strekene
    under overskriften. Panelet under DSN viser besøket som pågår nå og de neste tre målene.
- **Neste: brukeren sa 2026-12-17 «gjør alt det»** om forslagene under, og spill og quiz venter
  til etter dem. Rekkefølgen jeg anbefalte:
  1. ~~himmelen sett fra en annen stjerne~~ (ferdig, PR #21);
  2. ~~stjernehimmelen gjennom tid~~ (ferdig, i samme funksjon);
  3. ~~«Hvem har hørt oss?»~~ (ferdig, PR #22);
  4. ~~et svart hull som bøyer lyset~~ (ferdig, PR #23);
  5. ~~gravitasjonsbølger du kan høre~~ (fantes allerede);
  6. ~~Andromeda-kollisjonen~~ (ferdig, PR #24);
  7. ~~den kosmiske kalenderen~~ (ferdig, PR #25);
  8. ~~formørkelser og meteorsvermer~~ (ferdig, PR #26);
  9. ~~et nærbilde av Månen med landingsstedene~~ (ferdig, PR #27);
  10. ~~hvordan vi vet avstandene~~ (ferdig, PR #28).

  **Hele lista er ferdig**, og DSN Now og JWST-planen er bygd (steg 19 og 20). Neste: spør
  brukeren hva som er viktigst nå. Det som står igjen: mobilversjonen (brukeren sa den er
  dårlig), fly og skip (venter på mellomtjener), og spill og quiz helt til slutt.

  Kildene må sjekkes for DSN Now og JWST-planen. Fly og skip venter på mellomtjener.
- **Steg 21 publisert 2026-12-17: roligere kloder, landegrenser og «Kart»** (PR #31, merge
  etter `95237ac`, og PR #32). Dette er brukerens tilbakemelding etter testing:
  - Nivå 2: ny fart **30 min/s** (`WARPS = [0, 1, 1800, 86400, …]`, tastene 1–5).
    `slowForGlobe` setter farten ned til 1800 ved «Fly hit» eller valg av planet, måne eller Pluto.
  - Nivå 1: **landegrenser** fra Natural Earth `ne_50m_admin_0_boundary_lines_land` (`fetch.py`
    lagrer `borders.geojson`, og `build.py` legger dem i `jorda.json` som `grenser`). Kysten har
    opasitet 0,42, og havet er blåere i shaderen.
  - Knappen **«Kart»** (`#toggle-map`, `localStorage` `orbit-kart`): uniformen `uMap` fjerner
    skyene, gir jevnt lys (dempet så bloom ikke blåser ut Sahara) og sterkere linjer.
    `scene.setMapMode(on)`.
  - **Musa nær bakken:** `rotateSpeed = 0.5 * min(1, max(0.01, h / 3.8))`, h = høyde i
    jordradier. Da følger bakken musa omtrent én til én (FOV 45°).
  - Sjekket live: 390 grenselinjer, «Kart» virker, 30 min/s finnes. 105 tester.
- **Steg 22 publisert 2026-12-17: kraftige landegrenser** (PR #33). Brukeren syntes grensene
  fortsatt var vanskelige å se, særlig i værvisningen.
  - Årsak: værlaget ligger på r 1,003 og dekket kyster (1,0015) og grenser (1,0013).
  - Nå er det ekte tykke linjer med `LineSegments2`/`LineMaterial` fra three.js 0.183.2, lagt i
    `docs/vendor/three/addons/lines/`. Rekkefølgen er mørk kant (r 1,0048, renderOrder 10),
    hvite grenser (1,005, 11) og kyst (1,0052, 12). Norge-linja ligger på 1,0055 (13).
    `resolution` settes i `resize()`.
  - `scene.setWeatherLines(on)` kalles i `setMode`. `_lines()` gir sterke linjer i vær og
    «Kart» (kyst 2,2 px, grense 1,8 px, kant 4,5 px) og demper bloom (terskel 0,75, styrke
    0,5), ellers 1,3/1,1/2,6 px og bloom 0,32/0,75.
  - Fallgruve: med lav `renderOrder` (2–4) forsvant grensene av og til nær midten av bildet,
    med dybdetest på. Årsaken ble ikke funnet. Linjene tegnes derfor sist (10+).
- **Steg 23 publisert 2026-12-17: månene i planetpanelet** (PR #34, merge `d3c411b`, og
  PR #35, merge `8cca04d`). Brukeren ville ha mer fokus på detaljer: trykk på en planet, få
  månene som en liste, trykk på en måne og se den lyse opp eller zoome til den, med info.
  - Panelet til en planet (og Pluto) har «Månene · 4 av 97 kjente» rett under knappene.
    Tallene står i `KNOWN_MOONS`, og ett faktum per måne (NO/EN) i `MOON_FACTS`. Begge ligger
    i `docs/js/sol/maanefakta.js`. Merkur og Venus sier at de ikke har måner.
  - Trykk på en måne (`spot(j)`, `state.spot`): ringen `#spot` rundt den, banen cyan
    (`scene.styleLocalLine`), og kortet åpnes med faktum, avstand (× planetens radius),
    diameter, omløpstid, «Fly hit» og «Lukk». Kameraet trekker seg ut til banen får plass i
    det frie feltet mellom panelene (`freeBox()`). Musa over en rad lyser opp uten å flytte
    kameraet (`spotHover`).
  - Utenfor bildet blir ringen en pil på kanten av det frie feltet (`scene.markOnScreen`).
  - Ved en måne står faktumet under knappene, og lista viser søsknene («du er her») og
    «← Planet» (`data-pick`).
  - Fallgruve: «Ferske data» feilet to ganger i deploy-pages med «No artifacts named
    github-pages» (feil hos GitHub). «Re-run failed» ga «Multiple artifacts». Det som virket,
    var en ny kjøring med `gh workflow run data.yml --ref main`.
    Kjør den bare én gang: flere kjøringer tett på hverandre fikk CelesTrak til å tidsavbryte,
    og da feiler varslingssteget (siden publiseres likevel med dataene som er ute).
- **Steg 24 publisert 2026-12-17: måneraden** (PR #36, merge `1908bd3`). Brukeren mente at
  månene skal komme fram med en gang man trykker på planeten. Nå vises de som knapper midt
  nederst i bildet (`#moonbar`, `moonBar(sel)` i `select`): «Månene til Jupiter», med søsken og
  «← planeten» ved en måne. Knappene virker som lista i panelet (`spot`, hover).
  - Feil som var live fra PR #34 til #36: `state.spot` var udefinert uten `#velg` i lenka, og
    tegneløkka stoppet etter første bilde. Den starter nå på −1. Test alltid nivå 2 også uten
    `#velg`, med en feillytter (`addEventListener("error")`) i headless Chrome.
- **Neste: brukeren vil pusse og lage mye kult på nivå 1 (Jorda) før resten.** 2026-12-17
  ga Claude forslag (bare ideer, ingen kode). Venter på at brukeren velger:
  1. Klikk på kloden gir et stedskort (land, by, lokal tid, sol opp/ned, været, hva som er over).
     Hold musa over et land, så lyser det opp med navn.
  2. Bynavn som dukker opp når du zoomer inn.
  3. Jorda i bevegelse, live: jordskjelv (USGS), vulkaner, stormer, branner og isfjell (NASA
     EONET), alle åpne og uten nøkkel.
  4. Orkaner og tropiske stormer med spor og varslet bane.
  5. «Sitt på med ISS»: kamera fra romstasjonen, fotavtrykk og bakkespor for neste runder.
  6. Nære møter mellom satellitter (CelesTrak SOCRATES) og hva som faller ned snart.
  7. Konstellasjonene i farger (Starlink, GPS, Galileo, det geostasjonære beltet).
  8. Lys og årstider: skumringssonene, midnattssol og mørketid over Norge, punktet der sola og
     Månen står rett over.
  9. Havet: havtemperatur og sjøis (ERDDAP, som været).
  10. Bilder fra astronautene av stedet du klikker på (NASA), og hele jorda fra DSCOVR/EPIC.
  11. Kameravalg: over Norge, over Nordpolen, fra sola, fra Månen.
  12. En «Lag»-meny som samler alt som kan slås av og på.
  Claude anbefalte rekkefølgen 1, 3, 12 og 5.
- **Plan avtalt 2026-12-17 (kveld).** Brukeren har bare 25 % av ukekvoten igjen og vil at vi
  jobber så ingenting går tapt hvis vi må vente noen dager. Arbeidsmåten er små biter: hver
  bit er en egen PR som publiseres, og øktnotatet oppdateres etter hver. Rekkefølgen:
  - **A. «Jorda nå»**: ny visning på nivå 1 med jordskjelv fra USGS (live i nettleseren),
    deretter EONET-hendelser.
  - **B. Stedskortet**: klikk på kloden, og land lyser opp når musa er over.
  - **C. «Lag»-menyen.**
  - **D. «Sitt på med ISS».**

  Kryss av her når en bit er publisert.
  - [x] **A1, jordskjelv** (PR #37, merge `a59ca00`): `docs/js/jordanaa.js` (klassen `Quakes`,
    en `THREE.Points` med egen shader på r 1,004 med `depthTest` av og bakside-fading,
    `renderOrder` 14). Modusen heter `naa` og knappen «Jorda nå». I `main.js` ligger
    `enterNow`, `nowLoad` (hvert 5. min), `nowPanel`, `showQuake` og `quakeSt`, og `hover`
    og `pointerup` tar skjelvene i denne modusen. Satellittene skjules, og grensene er
    kraftige. USGS-feeden har åpen CORS og bruker 5–10 s på å svare.
  - [x] **A2, EONET** (PR #38, merge `bb1bbae`). Klassen `Events` i `jordanaa.js` (shader
    med symboler per `kind`: ruter, trekanter, ringer og firkanter; stormspor som
    `THREE.Line`) og den felles `nearestOnEarth`. I `main.js` ligger `showEvent`,
    `eventsSection` og `quakeSt.ev`. Hendelsene lastes på nytt etter 30 min. Importen heter
    `KINDS as EV_KINDS` (trafikk.js har `KINDS`). Analysepanelet og `#legend` skjules i
    `naa` med CSS.
  - [x] **A3, knapper per type** (PR #39, merge `921683b`). Brukeren ville skille tydeligere
    mellom skjelv, branner og resten. `quakeSt.show` («alle», «skjelv» eller en nøkkel i
    `EV_KINDS`), `setShow`, `nowFilter`, `nowTabs`, `quakesSection` og `eventsSection(K)`.
    `Events.setKinds(K)` er en shader-uniform `uOnly`. Kloden snur seg mot midten av
    hendelsene, og valget står i lenka som `&vis=`.
  - [x] **B, stedskortet** (PR #40, merge `cfb4571`).
    - `orbit/steder.py` bygger `docs/data/steder.json` for hånd: Natural Earth 1:50m med
      `land` (iso, en, bbox, ringer, forenklet 0,15° og små holdt hele) og `byer` (navn, lon,
      lat, folketall, tidssone, iso, hovedstad). Den er 690 kB, 250 kB komprimert, og lastes
      først ved behov.
    - `docs/js/steder.js` har `countryAt` (bbox og even-odd), `nearestCity`, `zoneFor`,
      `sunAlt` og `sunTimes` (egen solformel, 2-min skritt), `CountryOutline` (gul
      `LineSegments2`, r 1,006, `renderOrder` 16) og `lonLatAt` (raycast mot kula).
    - I `main.js`: `PLACE_MODES`, `placeHover`, `openPlace`, `closePlace`, `drawPin` og
      `#place`/`#place-pin` i index.html. Klikk på tom klode åpner kortet, og
      «Bruk som min posisjon» setter `state.observer`.
    - Norske landnavn kommer fra `Intl.DisplayNames`. Landkoden tas fra `ISO_A2_EH` når
      `ISO_A2` er −99 (Norge og Frankrike).
  - [x] **C, «Lag»-menyen** (PR #41, merge `e95648d`). `#toggle-layers` og `#layers` i
    index.html. I `main.js` ligger `LAYERS`, `layers` (localStorage `orbit-lag`), `setLayer`
    og `layersMenu`. Scenen har fått `setLayer` og jordshaderen `uClouds` og `uLights`.
    `setCoast` bruker valgene på nytt.
  - [x] **D, «Sitt på» og bakkespor** (PR #42, gren `sitt-paa`). Planen A–D er ferdig.
    - Workeren har `ground(i, t)`: lon/lat fra en kvart runde bak til tre runder fram, og
      `now` er indeksen for nå. `requestGround()` i `main.js` ber om den ved valg og hvert
      20. sekund.
    - `GroundTrack` i `steder.js` tegner sporet (gult, svakere bak) og `setSeen`, sirkelen ut
      til horisonten med vinkel acos(R / (R + h)). Den oppdateres i `dossierLive` fra
      `liveInfo`.
    - Scenen har `ride(i, look)` og `_ride()`. «ahead» setter kameraet litt bak og over
      satellitten og ser 26° ned langs farten; «down» ser rett ned. `scene.vel` settes i
      frame. Banelinja og loddlinja skjules mens du sitter på.
    - I `main.js` ligger `rideStart`, `rideStop`, `rideHud` og `#ride` (index.html).
      `body.riding` skjuler sidepanelene og skalaen. Esc går av først. Knappen «Sitt på»
      står i målkortet.
    - Testet i headless Chrome med ISS (`#velg=25544`), på norsk og engelsk, uten feil.

- **Plan E–K, avtalt 2026-12-18 (formiddag).** Brukeren sa «kjør alle neste stegene»: resten
  av idélista for nivå 1 over, i små PR-er som publiseres hver for seg, med øktnotatet
  oppdatert etter hver. Rekkefølgen:
  - [x] **E. Bynavn** (PR #43). `CityLabels` i `steder.js`: HTML-merker i `#cities`, fra
    2,2 jordradier og nærmere. Kandidatene rangeres etter folketall × (vendt mot kamera)²,
    hovedsteder ×4, og legges grådig uten overlapp (maks 48). `cityName` gir norske navn
    (`NB_CITY`), også i stedskortet. Laget «byer» i «Lag».
  - [x] **F. Utsikt** (PR #44). `VIEWS` og `view(k)` i `main.js`, knapper nederst i «Lag».
    `moonDirection(ms)` i `scene.js` (Meeus, største ledd, med `.km`). Sjekket mot tre
    solformørkelser (0,4–0,8° geosentrisk, som ventet). Kan brukes til G (punktet under Månen).
  - [x] **G. «Lys»** (PR #45, `#modus=lys`, `docs/js/lys.js`). `Twilight` har ringene
    (−0,833/6/12/18°) i en gruppe i verdensrommet som dreies mot sola, breddegradslinjer for
    mørketid/midnattssol og DOM-merkene `.subpt` (husk `.subpt[hidden]{display:none}`, ellers
    overstyrer flex `hidden`). `under(v, ms)` gir lon/lat under en retning; `moonPhase`,
    `nextSeason` (halvering på solas lengde), `dayLength`. `lightPanel()` i `main.js`, fornyes
    hvert 2. s.
  - [x] **H. «Svermer»** (PR #46, `#modus=svermer`). `FAMS` (familie, farge, eier, formål) og
    `famOf` (indeks, `FAMS.length` for resten av GEO, −1 ellers) i `main.js`; `famHidden`,
    `famPanel`, `famSolo` (skjuler også −1). GEO-ring r 6,618 i `scene.scene`. `#legend` er
    skjult i denne visningen.
  - [x] **I. Bilder fra rommet** (PR #47, `docs/js/bilder.js`). EPIC
    (`epic.gsfc.nasa.gov/api/natural`, CORS åpen) i «Lys»-panelet via `epicBox` som legges inn
    igjen etter hver nytegning. Astronautbilder fra `images-api.nasa.gov` (CORS åpen), søk
    «<land> earth observation», filtrert på besetnings-ID-er, i stedskortet. Feilretting:
    `scene.pick` brukes bare når `scene.points.visible`.
  - [x] **J. Havet** (PR #48, `orbit/hav.py`, `docs/js/hav.js`). NOAA Coral Reef Watch
    `dhw_5km` via PacIOOS ERDDAP (CoastWatch tidsavbrøt herfra), hentet hver halve grad og pakket
    til 1° i `hav.bin` (3 lag à 180×360: temp `(°C+2)*7`, 255 = land; avvik i tideler med
    fortegn, −128 = land; is i %, 255 = ingen) med nøkkeltall i `hav.json`. Datajobben har
    steget «Havet» (`continue-on-error`), og `make hav`. `Ocean` er en egen kule (r 1,0025) i
    `scene.earth`; havlaget og værlaget utelukker hverandre (`setOcean`). Valg i Vær-panelet
    (`data-olayer`), og stedskortet har raden «Havet».
  - [x] **K. Nære møter** (PR #49, `#modus=moter`, `orbit/moter.py`). Leser starten av
    `SOCRATES/sort-minRange.csv` (20 MB i alt, sortert på avstand) bare ned til 1 km. Møter som
    er passert, og par under 1 km/s (flyr side om side), hoppes over. `SPECIAL=DECAYING` gir det
    som faller; dager igjen er et grovt anslag fra n-dot med skalahøyde 30 km ned til 120 km.
    Alt havner i `moter.json`, og `kart` sier om objektet finnes i `objekter.json` (steget
    kjører etter byggingen). I `main.js`: `mt`, `meetPanel`, `meetShow` (setter klokka til TCA
    −60 s, og `tickHook` venter på en tick for den tiden før `scene.follow`), `meetLeave`,
    `meetFrame` (to `.meet-mark` og avstanden her og nå, med den minste avstanden vi ser).
    Lenke: `#modus=moter&mote=A-B`. Testet i headless Chrome på begge språk, uten feil.
    Med fire dager gamle lokale baner bommet ICEYE-X7/Starlink med ~300 km; med ferske data
    bør det være noen km.
  Mobil venter, fly og skip venter på proxy-konto, og spill og quiz kommer helt til slutt.

## Neste steg

- **Ombyggingen etter `improvements.md` (besluttet 2026-12-19).** Brukeren skrev en plan i
  `improvements.md` og sa «start implementing improvements.md tasks». Svarene på Claudes spørsmål:
  - **three.js blir** (PixiJS er 2D og ville fjernet all 3D). PixiJS tas bare inn der noe er
    rent 2D og har nytte av det, ellers ikke.
  - **Alt over til Node/TypeScript**, også datajobben (Python-modulene i `orbit/` og pytest
    skrives om til TypeScript med vitest).
  - **Engelske navn overalt:** filer, variabler, funksjoner, datafiler og nøklene i dem.
    Adressene blir engelske, men gamle lenker (`#modus=…`, `#velg=…`, `sol.html` osv.) skal
    fortsatt virke. Teksten på siden er fortsatt norsk og engelsk.
  - **Alt på én gren** (`node`), publisert samlet til slutt. Grenen pushes ofte (det
    publiserer ingenting), og dette notatet oppdateres på `main` underveis.
  - Ellers fra planen: Astro (statiske sider, GitHub Pages kan ikke kjøre SSR), oxlint og
    oxfmt, vitest, ren moderne CSS uten `!important`, mer data lagret lokalt (hentet én gang
    om dagen), og fallow (fallow-rs) mot død kode, duplisering og kompleksitet.
  - Fortsatt gjeldende: three.js 0.183.2 og brukerens Chrome 90. Byggemålet må være
    `chrome90`, og CSS-en må virke der (Lightning CSS kan senke nesting o.l.).
  - Rekkefølgen på grenen: (1) Node-skall med Astro, TS, oxlint/oxfmt, vitest og fallow;
    (2) sidene inn i Astro uendret; (3) JS → TS med engelske navn, fil for fil; (4) datajobben
    → TS; (5) engelske datafiler og nøkler, med aliaser for gamle lenker; (6) CSS-en;
    (7) workflowen bygger med Node og publiserer `dist/`; (8) fallow og opprydding.
  - **Framdrift på grenen `node`:**
    - [x] (1) og (2), `bfe66dc` og `bd1e1d8`. Sidene er Astro-sider med `src/layouts/Layout.astro`.
      Skriptene ligger i `src/scripts` (fortsatt JS med norske navn), CSS-en i
      `src/styles/app.css`, og data, bilder og fonter i `public/`. three, echarts (5.6.0) og
      satellite.js (5.0.0) kommer fra npm, og workeren er en ES-modul. `docs/` har bare
      `okter.md`. Python-jobben skriver til `public/data`, og alle 113 pytest-tester består.
      Alle tolv sidene er testet i Chrome 90 mot `dist/` uten feil.
    - [x] Delte moduler i TypeScript (`193f913`): `src/scripts/shared/*.ts` med engelske navn
      (`language.ts`, `warp.ts`, `tour.ts`, `sound.ts`, `share.ts`, `intro.ts`, `pages.ts` …).
      Sidene har engelske navn (`solar-system.html`, `stars.html` …), og `src/pages/[legacy].astro`
      lager omdirigeringer fra de gamle (`sol.html` → `solar-system.html`, med `?` og `#`).
      Menyen er `src/components/LevelNav.astro` fra `PAGES` i `pages.ts`. Lagringsnøklene heter
      `orbit-language`, `orbit-sound`, `orbit-tour`; de gamle norske leses fortsatt.
    - [x] Område for område, hvert med TS, vitest og engelske nøkler i lenkene (gamle virker):
      teorier (`94413a9`, `#wormholes`, gammel `#ormehull`), kalenderen (`64d74d2`,
      `#event=asteroid`, gammel `#hendelse=asteroiden`), avstandsstigen (`6558a37`,
      `#rung=cepheids`, gammel `#trinn=cefeider`) og størrelser (`3b0f2d6`, `#thing=earth`,
      gammel `#ting=jorda`). Testkrokene heter `window.__theories`, `__calendar`, `__ladder`,
      `__sizes`. vitest: 19 tester. Pytest-testene for disse er fjernet.
    - [x] Hopene og universet (`82e77fc`): sidene i `src/scripts/cosmos/` (TS), og datajobben
      i Node: `node pipeline/cosmos.ts fetch|build` (`make cosmos`). Den ga nøyaktig de samme
      hopene, superhopene, landemerkene og tallene som Python-jobben; bare kvasarutvalget er
      trukket på nytt (annen tilfeldighetsgenerator). Felles for datajobben: `pipeline/shared/`
      (`http.ts` med klientnavnet `orbit-data`, `vizier.ts`, `sky.ts`, `files.ts`, `random.ts`,
      `paths.ts`). Kosmologien er én modul, `src/scripts/cosmos/cosmology.ts`, brukt av både
      sidene og datajobben. Data: `public/data/cosmos/` med engelske nøkler, rådata i
      `data/raw/cosmos/` (flyttet lokalt fra `kosmos`). Lenker: `#select=Coma Cluster`,
      `#mode=superclusters`, `#select=cmb`, `#select=quasar:500`; gamle `#velg=`/`#modus=`
      virker. Node kjører TS selv, men bare «erasable» syntaks (ingen enum, ingen
      parameteregenskaper); `erasableSyntaxOnly` er på i `tsconfig.json`. vitest: 25 tester.
    - [x] Galaksene (`a43669a`): `src/scripts/galaxies/` (TS): `scene.ts`, `charts.ts`,
      `collision.ts` (modellen), `collision-view.ts` (visningen), `words.ts`, `data.ts` (typene
      for filene) og `main.ts`. Datajobben: `node pipeline/galaxies.ts fetch|build`
      (`make galaxies`), som ga nøyaktig de samme tallene som Python. Data:
      `public/data/galaxies/{nearby,survey,clusters,meta}.json` med engelske nøkler (`distance`,
      `diameter`, `velocity`, `group`, `lookback` …); rådata i `data/raw/galaxies/`. Lenker:
      `#select=Andromeda Galaxy`, `#select=cluster:Coma Cluster`, `#mode=survey`,
      `#collision=17`, `#holes=1`; gamle `velg`, `modus=store`, `hop:`, `bh:`, `kollisjon` og
      `svarte` virker. Felles for nivå 4–6: `shared/explorer.ts` (var `cosmos/page.ts`) og
      `shared/linked-charts.ts`. CSS-klassen er `level-galaxies`. Testkroken heter
      `window.__galaxies`. `orbit/svarte_hull.py` henter VizieR-hjelperne fra `orbit/vizier.py`
      til svarte hull flyttes. vitest: 35 tester.
    - [x] Svarte hull (`d5d2942`): `src/scripts/black-holes/` (TS): `physics.ts`, `scene.ts`,
      `charts.ts`, `data.ts` og `main.ts`. Datajobben: `node pipeline/black-holes.ts
      fetch|build|mergers` (`make black-holes`), samme tall som Python (39 stjerner, 34 nære,
      274 galakser, 282 kollisjoner). Data: `public/data/black-holes/{centre,nearby,galaxies,
      mergers,meta}.json`; rådata i `data/raw/black-holes/`. Lenker: `#select=S2`,
      `#select=Sgr A*`, `#mode=mergers&select=GW150914`, `#disk=1`; gamle `modus=kollisjoner`,
      `velg` og `skive` virker. Testkroken heter `window.__blackHoles`. Nivå 4 leser de nye
      filene. `stjerner/main.js` leser dem også, men oversetter til de gamle nøklene til siden
      flyttes. `orbit/svarte_hull.py` og `orbit/vizier.py` er fjernet. I `data.yml` er steget
      for kollisjoner `node pipeline/black-holes.ts mergers`, men workflowen trenger fortsatt
      Node og ny publiseringsmappe (gjøres i workflow-steget). vitest: 44 tester.
    - [x] Stjernene (`a549964` datajobben, `60db77d` siden): `node pipeline/stars.ts
      fetch|build|planets` (`make stars`), filene er byte for byte like Python sine. Data i
      `public/data/stars/` (`stars.bin`, `ids.bin`, `meta.json`, `names.json`,
      `exoplanets.json`, `constellations.json` med lisens, `messages.json`); rådata i
      `data/raw/stars/`, Hipparcos-kartet i `data/stars-hip.json`. Siden: `src/scripts/stars/`
      (`catalogue.ts`, `scene.ts`, `charts.ts`, `sky.ts`, `radio.ts`, `words.ts`, `main.ts`).
      Lenker: `#select=Sirius | Sun | system:TRAPPIST-1 | hole:Gaia BH1 | star:123`,
      `#mode=planets`, `#sky=…`, `#holes=1`, `#radio=1`; gamle `velg`, `modus=planeter`,
      `himmel`, `svarte`, `sys:`, `bh:`, `stjerne:`, `Sola` virker. Testkroken `window.__stars`.
      Nytt delt: `shared/play-clock.ts` (også svarte hull), `binIn` i `shared/linked-charts.ts`,
      `setupPointer({clickable})`. `round` i `pipeline/shared/files.ts` regner nå nøyaktig som
      Python (hopene fikk 86 tall rettet på siste siffer). vitest: 57 tester.
      NB: Chrome 90 har ikke `Array.at()`: bruk `a[a.length - 1]` i nettleserkoden.
    - [x] Solsystemet (`2e46be1` datajobben, `7eb40ea` siden): `node pipeline/solar-system.ts
      fetch|build|near` (`make solar-system`, `make near`) og `node pipeline/jwst.ts`
      (`make jwst`); utdata er sjekket like Python sine. Data i `public/data/solar-system/`
      (`meta`, `planets`, `small-bodies`, `spacecraft`, `moons`, `near-earth`) og
      `public/data/jwst.json` med engelske nøkler; rådata i `data/raw/solar-system/`. Siden:
      `src/scripts/solar-system/` (`main`, `scene`, `charts`, `kepler`, `words`, `globes`,
      `landings`, `dsn`, `stories`, `impact`, `impact-window`, `data`). Lenker: `#select=Earth |
      Moon | Sun | -31 | near:99942 | <SPK-ID>`, `#mode=planets|spacecraft|near`,
      `#story=voyager1&chapter=2`, `#landing=apollo-11`; gamle `velg`, `modus=smaa|planeter|
      sonder|naer`, `historie`, `kapittel`, `naer:` og norske navn (Jorda, Månen, Sola) virker
      og skrives om. Testkroken `window.__solarSystem`. Nytt delt: `shared/chart-style.ts`
      (`nf`, `TEXT`, `axis` …); `charts.js` på nivå 1 importerer derfra. Scenen heter
      `SolScene` i `solar-system/scene.ts`, og underklassene overstyrer `addStars`, `addSun`,
      `addEcliptic`. Jordsiden leser `solar-system/planets.json` (`name === "Earth"`,
      `elements`). Fjernet: `sol/*`, `nedslag.js`, `orbit/sol.py`, `orbit/jwst.py`, testene for
      sol, dsn, landinger, kloder og jwst, og nedslagsdelen av `test_hvaom.py`. vitest: 83
      tester; pytest og ruff grønne. Gamle lenker er testet i Chrome 90.
    - [x] Datajobbene for jorda (`c647986`, `e267963`, `bcf00ff`): hele `orbit/`-pakken er
      borte. `pipeline/earth.ts fetch|build|check` (CelesTrak, Wikidata, Launch Library,
      Natural Earth), `places.ts` og `eclipses.ts` (for hånd: `make places`, `make eclipses`),
      og de daglige `yesterday.ts`, `weather.ts`, `sea.ts`, `encounters.ts`. Alt er sjekket
      likt Python (binærfilene byte for byte). Utdata i `public/data/earth/`: `objects`,
      `meta`, `history`, `launches`, `lines` (kyst/norway/borders), `time-machine.{json,bin}`,
      `places`, `eclipses`, `yesterday`, `weather.{json,bin}`, `sea.{json,bin}`,
      `encounters`; bildet i `public/img/earth/yesterday.jpg`. Rådata i `data/raw/earth/`.
      Nøkler: engelske (f.eks. `owner`, `launch`, `site`, `class`, `height`, `event`; hendelsen
      `kollisjon` heter `collision`; familien `Romstasjoner` heter `Space stations`). Teksten
      om hendelsene, gruppenavnene og de norske eiernavnene skal flyttes til siden
      (`meta.owners` er engelsk). Sjekken før publisering forstår også de gamle norske
      nøklene i `data/meta.json` som er ute nå. `data.yml` kaller Node-jobbene, men har ennå
      ikke Node-oppsett og publiserer fortsatt `docs/` (workflow-steget). CI kjører bare
      pytest/ruff (to JS-tester er igjen der: `test_hvaom.py` og `test_formorkelser.py`).
    - [~] Jordsiden (nivå 1), pågår:
      - [x] `a15c9a8`: siden leser bare `data/earth/*`. De gamle norske filene i
        `public/data/` og `img/jorda/` er slettet; bildene heter `img/earth/day.jpg`,
        `night.jpg`, `yesterday.jpg`. `earth/words.ts` har gruppenavnene, tekstene om de tre
        hendelsene og `OWNER_NO` (norske eiernavn; `ownerNames(meta.owners)`). Hendelsen heter
        `collision` (også i `state.event`), formørkelsene `solar-…`/`lunar-…` i lenken (gamle
        `sol-`/`maane-` virker). LL2-hurtiglageret heter nå `orbit-launches` i localStorage.
        `impact-window.ts` leser `data/earth/lines.json`. `data.yml`: setup-node@v7, `npm ci`,
        `npm run build`, publiserer `dist/`; «Behold dataene» henter `$LIVE/earth/*` og
        bruker repo-kopien hvis den ikke finnes (første kjøring etter merge).
      - [x] `ada2857`: `earth/tonight.ts` og `earth/what-if.ts` med typer; `earth/data.ts`
        re-eksporterer typene fra `pipeline/earth.ts` (`Objects`, `EarthMeta`, `Catalogue` …).
      - [x] `6eb03ae`…`0f81579`: hele jordsiden er TypeScript under `src/scripts/earth/`:
        `scene.ts`, `eclipses.ts` (+ `eclipses.test.ts`, erstatter `tests/`, som er slettet),
        `light.ts`, `places.ts`, `now.ts`, `charts.ts`, `worker.ts` (engelske svarnøkler),
        `main.ts` (fra `main.js`), `format.ts` (`$`, `$$`, `closest`, tallformat),
        `links.ts` (`Mode`, `MODES`, `legacyHash`, `hashGet`, `hashSet`). Modusene og
        lenkenøklene er engelske (`#mode=debris`, `select`, `year`, `height`, `encounter`,
        `eclipse`, `show`); `legacyHash()` skriver om gamle lenker (`#modus=rusk&velg=…`,
        `sol-`/`maane-` …) ved oppstart. localStorage: `orbit-layers` (fra `orbit-lag`),
        `orbit-map` (fra `orbit-kart`), `orbit-launches`.
      - [x] `b2eedb9`: `main.ts` har typer, tsc uten feil. Tre gamle feil rettet: neste
        oppskyting ble sortert på `tid` (finnes ikke), `flag(c)` i stedskortet, `c.en` for
        stedsbildene. Igjen i `main.ts`: 33 oxlint-advarsler `consistent-function-scoping`
        (hjelpere inne i `main()`); de forsvinner når fila deles i moduler (valgfritt).
    - [x] `b33e69e`: hele repoet formatert med oxfmt (også `.astro` og CSS); `data/` er unntatt.
    - [x] `d613e18`: `ci.yml` på Node (`npm run typecheck` = `tsc --noEmit -p .`, `lint`,
      `format:check`, `test`, `build`). `pyproject.toml`, `requirements-dev.txt`, `.venv` er
      borte; Makefile: `make setup|test|lint|typecheck|fmt` kaller npm. Bildene har engelske
      navn: `img/globes/` (fra `kloder`, `moon.jpg`, `mercury.jpg` …) og `img/screens/`
      (skjermbildene til README og Om-siden).
    - [x] `8aacacf`: README skrevet om til Node/Astro, nye stier og engelske lenker. Alle 36
      lenkene i README er åpnet i Chrome; de gamle leder til de nye.
    - [x] `d25d85f`: CSS uten `!important` (redusert bevegelse: `var(--still, …)` på hver
      animation/transition, `--still: none` i `prefers-reduced-motion`), uten `:has()` (body
      får klassene `touring` og `at-edge`), nedtellingen til oppskyting står under klokka (den
      dekket «Aktive»–«Lys» ved 1400 px), venstre kolonne stopper før høyre, `level-sol` →
      `level-space`.
    - [x] `6a2d9f7`: fallow 0 døde eksporter (fra 162), vedlikeholdbarhet 90,0. `.fallowrc.json`
      ignorerer `lightningcss` (brukt av Vite). «health» klager fortsatt på kompleksitet
      (store `frame`/`main`-funksjoner), ikke rettet.
    - [x] `c27189c`: `pipeline/earth-now.ts` (`make earth-now`, steg «Hendelser og EPIC»)
      lagrer `data/earth/events.json` (EONET) og `epic.json`; siden leser dem først
      (`earth/daily-file.ts`) og spør NASA selv hvis de mangler eller er over 2 døgn gamle.
    - [x] **Publisert 2026-12-20: PR #50, merge `f467a27`.** CI grønn (`e1131d0` ga testene
      30 s; vær-testen tok 6,8 s på CI). «Ferske data» kjørte grønt i alle steg med ferske
      banedata. Live sjekket i Chrome 90 uten feil: alle sidene, `#mode=now`/`weather`,
      gamle lenker (`sol.html#velg=Jupiter` → `solar-system.html#select=Jupiter`,
      `#modus=rusk&velg=25544` → ISS).
    - [x] `earth/main.ts` delt i moduler (PR #51, se «Hvor vi slapp»). Igjen, valgfritt: fallow
      «health» (store funksjoner andre steder). `improvements.md` er ferdig (PixiJS valgt bort,
      three.js blir).
    - Sjekk i nettleser: bygg (`npm run build`), `npx astro preview` på 8771, Chrome 90 med
      `?lang=no`. Alle moduser og gamle lenker er sjekket uten feil etter `b2eedb9`.
    - Kjør: `npm install`, `npm run dev` (http://127.0.0.1:8770/orbit/), `npm run build` gir
      `dist/`. `astro preview` i Astro 7 går i bakgrunnen; stopp den med `npx astro preview stop`.
      Telemetrien til Astro er slått av i npm-skriptene.
    - Utgangspunkt: oxlint 9 typer feil og ~300 advarsler, fallow 102 døde ting og
      vedlikeholdbarhet 81,5. Det rettes i (3).

- **Nye idéer for Jorda (lagt fram 2026-12-20; 1, 2 og 4 er bygget 2026-12-21).** Brukeren spurte om flere
  kule idéer for fanen Earth. Det som finnes fra før er tatt bort. Forslagene:
  1. **Platetektonikk og Pangea:** plategrensene (PB2002), pilene for fart i cm/år, og en
     glidebryter 250 millioner år tilbake (GPlates). Jordskjelvene ligger langs grensene.
  2. **Havstrømmer og bølger:** partikkelsystemet fra vinden gjenbrukt for strømmer (OSCAR) og
     bølgehøyde (WaveWatch III), samme ERDDAP som været og havet.
  3. **Årstidene i ekte bilder:** Blue Marble, ett bilde per måned, så snøen og skogen følger
     datoen (i «Lys»).
  4. **Magnetfeltet:** feltlinjer, nordpolens vandring siden 1900 og Den sør-atlantiske
     anomalien, regnet fra IGRF-koeffisientene uten nettjeneste.
  5. **«Potetjorda»:** geoiden fra EGM2008, overdrevet.
  6. **«Slik finner GPS deg»:** GPS- og Galileo-satellittene over horisonten der du klikker,
     fra banedataene vi har.
  7. **Ildkuler** (NASA CNEOS) og en kalender for meteorsvermer med radiant.
  8. **Klimaet:** temperaturavviket 1880–nå som tidslapse, Keeling-kurven og sjøisen.
  9. **«Over meg nå»:** himmelkuppel med alle satellittene over horisonten akkurat nå.
  10. **Solstormer og solflekker** (brukerens notat 2026-12-21, «for senere»): solflekkene
      (svarte flekker) på Sola, solstormer og utbrudd (CME), Kp-indeks og nordlysovalen over
      Jorda. Mulige kilder: NOAA SWPC (Kp, OVATION-nordlys, solflekktall), NASA DONKI (CME,
      flares), SDO-bilder av Sola. Henger sammen med magnetfeltet. Ikke sjekket lisens/CORS.

  Claude anbefalte 1, 2 og 4. Kildene er ikke sjekket ennå; sjekk lisens og CORS før bygging.

- **2026-12-18:** planen E–K er ferdig og publisert (PR #43–#49). Neste økt: sjekk at PR #49
  er live (`curl …/data/moter.json`, og `meetPanel` i `js/main.js`). Be så brukeren teste
  E–K og si hva som skal fram videre. Mobil venter, fly og skip venter på proxy-konto, og
  spill og quiz kommer helt til slutt.

Brukeren sa 2026-12-16 (sen kveld): «vi er langt unna», vi skal gjøre mye mer. Brukeren vil ha
en **introduksjon** og en forklaring på **hvordan det fungerer**, og spurte om **været** og
**trafikk** (fly, tog, båt) kan kobles på. Claude la fram forslag med kilder (se under). Brukeren
har ikke valgt ennå. Spør hva som skal først.

**Besluttet 2026-12-16:** brukeren sa «alt er bra» til forslagene. Vi kjører steg for steg i
den rekkefølgen, i små biter som pushes og publiseres hver for seg (i tilfelle økten faller ut).
**Spill og quiz tas helt til slutt**, når produktet ellers er ferdig, og lages ut fra innholdet
(brukerens idé: quiz, kanskje et romskip som skyter ned romvesener). Punkt 5 under er derfor
flyttet til slutten.

**Svar fra brukeren 2026-12-16:**
- **Norsk og engelsk.** Siden velger språk fra nettleseren (norsk for nb/nn/no, ellers
  engelsk), og en knapp NO/EN bytter og huskes. Wikipedia-tekst hentes på valgt språk.
  Plan: introduksjonen og «Slik virker ORBIT» skrives på begge språk fra start, og så
  oversettes nivåene ett for ett. Knappen vises når alle sidene er oversatt.
- **Fly og skip venter** til brukeren har laget konto for mellomtjener. Vær, nordlys og tog
  trenger ingen.
- **Claude publiserer hvert ferdige steg selv** (PR, grønn CI, merge), uten å vente på
  «publiser».
- **Ny fane for teorier** som har fått oppmerksomhet (multivers og lignende), og hvordan de
  kunne sett ut. Kommer etter stegene under. Må merkes tydelig som teori og illustrasjon, ikke
  data.

Forslagene, i Claudes anbefalte rekkefølge:

1. **Introduksjon ved første besøk** og en side **«Slik virker ORBIT»** (bestilt av brukeren).
   Kort åpning som kan hoppes over og huskes i localStorage, og så hint første gang på hvert
   nivå i stedet for en lang manual. Siden forklarer data, utregning og hva som er pynt.
2. **Vær og trafikk på jorda** (brukerens ønske). Se «Kilder for vær og trafikk» under.
3. **Nordlys og romvær**: Kp-indeks og nordlysovalen fra NOAA SWPC (gratis JSON), sola i dag.
4. **«Over deg i kveld»**: synlige ISS-passeringer, planeter og Starlink-tog fra der du står.
   Bygger på passeringene som allerede finnes på nivå 1.
5. **Spillfølelse**: oppdrag og utforskerlogg (finn Voyager 1, besøk alle nivåene …).
6. **Del og ta opp**: lenke til nøyaktig utsikt, bilde, og opptak av turen som video
   (MediaRecorder) til LinkedIn.
7. **Hva om?**: Kessler-kaskade på nivå 1, nedslag på nivå 2.
8. **Størrelser side om side** og **oppdragshistorier** (Artemis, JWST, Voyager).
9. **Engelsk versjon** for arbeidsgivere utenfor Norge (spørsmål til brukeren, alt er norsk nå).

LinkedIn venter til brukeren mener ORBIT er klar.

### Kilder for vær og trafikk (sjekket 2026-12-16)

ORBIT er statiske filer. Kilder med nøkkel eller uten CORS trenger en liten mellomtjener
(for eksempel Cloudflare Worker, gratis), eller et øyeblikksbilde fra «Ferske data».

- **Vær:** Open-Meteo (ingen nøkkel, CORS, under 10 000 kall i døgnet, ikke-kommersielt,
  CC BY 4.0). MET Norway / Yr krever identifisering og anbefaler proxy for nettlesere.
  Nedbørradar: RainViewer (gratis for personlig og undervisning, kreditering). Skyer: NASA
  GIBS, som vi alt bruker.
- **Fly:** OpenSky (anonymt 400 kreditter i døgnet, ikke-kommersielt) eller airplanes.live
  (1 kall i sekundet, ikke-kommersielt). Begge krever proxy eller hurtigbuffer ved mange besøkende.
- **Tog, buss, ferje i Norge:** Entur Vehicle Positions (GraphQL og WebSocket, NLOD, krever
  bare `ET-Client-Name`).
- **Skip:** BarentsWatch / Kystverket AIS (NLOD, men API-et krever registrert klient med
  hemmelighet, altså proxy).

## Åpne spørsmål

- **Lyden** (romlyden fra PR #6 og «▶ To oktaver opp» på siden om svarte hull) er målt i
  testnettleseren, men ikke hørt av noen. Brukeren må lytte.
- **Claude Code på Mac-minien** er Intel-versjonen (`~/.local/bin/claude` peker på en x86_64-fil)
  og kjører gjennom Rosetta, derfor varselet «CPU lacks AVX support». Bør installeres på nytt
  som arm64. Ikke gjort.

## Beslutninger og hvorfor

- **Formål:** ORBIT er en del av en portefølje som skal imponere arbeidsgivere. Brukeren ville
  ha noe futuristisk og sci-fi med spillfølelse og interaktive grafer, gratis, som kjører på
  den besøkendes skjermkort.
- **three.js og WebGL2, ikke en spillmotor (Unity, Godot) eller WebGPU** (2026-12-16).
  Brukeren spurte om en spillmotor for kulere effekter. Brukerens nettleser er Chrome 90, som
  ikke kan kjøre WebGPU, og WebGL2 gir effektene vi trenger. Brukeren godtok.
- **three.js er låst til 0.183.2.** Nyere versjoner bruker språktrekk Chrome 90 ikke tåler.
- **Fire sider, ikke én** (2026-12-16). Warp-overgangen dekker innlastingen, så det ser ut som
  én zoom. Hvert nivå beholder grafene og lenkene sine, og vi slapp å skrive om rundt 3 500
  linjer.
- **Effektene forandrer aldri dataene.** Det som er pynt og ikke data, står på siden, i «Om
  dataene» og i README.
- **Tidsmaskinen bygges fra katalogen, ikke fra Space-Track** (2026-12-16). Katalogen gir riktig
  antall, høyde og helning, men ikke hvor på banen hvert objekt var, så det spres tilfeldig og
  står på siden. Space-Track ville gitt ekte historiske baner, men krever konto og vilkårene
  begrenser videreformidling.
- **Dataene committes ikke.** Jobben «Ferske data» henter og publiserer to ganger i døgnet
  (03.23 og 15.23 UTC) og ved push til `main`. Ellers ville repoet vokst med hundrevis av MB i
  året. `orbit/check.py` stopper ufullstendige data.
- **Ferske data er viktig** for brukeren.
- **Mobil er ikke viktig nå** (brukeren, 2026-12-14, igjen 2026-12-16). Kjent problem til
  senere: på mobil dekker infopanelet hele skjermen når du trykker på et objekt, og det er
  vanskelig å komme ut igjen.
- **LinkedIn venter** til alt er ferdig. Utkastet fra 2026-12-16 var for tidlig: brukeren sier
  vi er langt unna.
- **Været fra GFS via ERDDAP, ikke Open-Meteo** (2026-12-16). Open-Meteo teller hvert punkt som
  et kall (10 000 i døgnet, 600 i minuttet), så et globalt rutenett blir for grovt eller for dyrt.
  NOMADS gir GRIB2, som krever en tung pakke (eccodes). ERDDAP gir CSV med bare
  standardbiblioteket. Lisensen tillater fri bruk og deling. Skydekke finnes ikke der, men skyene
  har vi fra GIBS. Vindstrømmene går 60 000 ganger fortere enn lufta, og det står på siden.
- **Lyd** (2026-12-16): alt lages i nettleseren (Web Audio), ingen lydfiler. Av til brukeren slår
  den på, og valget huskes i localStorage. Nettlesere starter ikke lyd før et klikk eller en
  tast på siden, så etter warp starter romlyden ved første klikk.
- **Nivå 5 og 6, og menyen** (2026-12-16): brukeren ville ha hopene etter galaksene og før svarte
  hull, og det observerbare universet til slutt. Menyen er derfor `4 Galaksene · 5 Hopene ·
  Svarte hull · 6 Universet`. Svarte hull er et tema, ikke et nivå, og har ikke nummer. Zoomen
  går 4 → 5 → 6 (i `warp.js` er nøklene 6 og 7, fordi 5 var brukt til svarte hull).
- **Kosmologien på nivå 5 og 6 er Planck 2018** (H0 67,66, Ωm 0,3111, flatt). Nivå 4 beholder
  70 og 0,3, fordi det er det vanlige kalkulatorer bruker og tallene der allerede er forklart.
  Galaksene fra 2MRS regnes om på nivå 5 og 6. `orbit/kosmos.py` og `docs/js/kosmos/kosmologi.js`
  regner likt, og `tests/test_kosmos.py` sjekker det.
- **Kvasarene er et utvalg:** 150 000 av 750 369 i DR16Q, pluss alle bortenfor z = 5, 8 byte
  hver (1,2 MB). Alle ville blitt 6 MB og et hvitt slør.
- **Bakgrunnsstrålingen er WMAP, ikke Planck**, fordi WMAP-kartet er offentlig eiendom.
- **Øktnotatet** (2026-12-16): denne filen og regelen i `CLAUDE.md` ble laget fordi en økt ble
  borte. Den var startet i feil mappe og var usynlig for `claude --resume` fra `~/kode/orbit`.
  Bare GitHub følger med overalt. Push som bare endrer `docs/okter.md` eller `CLAUDE.md`,
  starter ikke «Ferske data», så notatene ikke henter fra CelesTrak hver gang.

## Slik virker språket (for alt nytt)

- HTML: norsk tekst, og `data-en="…"` med engelsk innerHTML. `data-en-title`, `-placeholder`,
  `-aria-label`, `-content` og `-alt` gjør det samme for attributtene. Bruk `’`, ikke `'`, inne
  i engelske attributter.
- JS: `tr("norsk", "English")`, `EN`, `LOCALE` (`en-GB` / `nb-NO`), `WIKI`, og `cite()` for
  kilder («mfl.» → «et al.») fra `docs/js/sprak.js`.
- Data har norske navn som nøkler (`#velg=` bruker dem), og engelske i egne felt (`en`,
  `navn_en`, `hva_en`). Vis navn gjennom hjelpere (`nameOf`, `pName`, `gName`, `hName`), aldri
  rått.
- `sprak.js` virker i Node (testene kjører `kosmologi.js`): da er språket norsk.
- Test med `?lang=en` og `?lang=no`. Valget lagres i localStorage `orbit-sprak`.

## Slik jobber vi

- Alt skrives på norsk: kode-kommentarer kan være engelske, men tekst på siden, README,
  commit-meldinger og svar til brukeren er norsk.
- Ny funksjonalitet bygges på en egen gren. Når brukeren sier «publiser», pusher Claude,
  åpner PR, venter på grønn CI og merger (slik PR #3 og #4 ble gjort).
- «One go» fra brukeren betyr: gjør alt i én runde uten å stoppe for spørsmål.
- Brukeren ser på resultatet i nettleseren og sender skjermbilder. Claude tar egne
  skjermbilder før commit.
- Pages-miljøet godtar bare `main`, så endringer i workflowene prøves via PR og merge.

## Tekniske fallgruver

- **CelesTrak:** ikke hent samme gruppe innen to timer, ellers blir du stengt ute en stund
  (403). Bruk en generisk User-Agent.
- **Gaia-arkivet** stopper ved 50 000 rader uten MAXREC. `orbit/stjerner.py` sjekker antallet.
- **JPLs tabell over månebaner** ga feil for Saturn og Uranus, derfor samples månene fra
  Horizons.
- **NASAs gamle bildeadresser** (eoimages) er døde. Bruk assets.science.nasa.gov eller
  Wikimedia Commons.
- **VizieR** har speil som faller ut. Nedlastingen prøver dem etter tur, `vizier.idia.ac.za`
  først (cfa brukte fem minutter per forsøk 2026-12-16). DR16Q er 43 MB og ligger i
  `data/raw/kosmos/`, som ikke er i git.
- **MSCC-kolonnen `memCl` er kuttet** med «...». Medlemmene i superhopene tas derfor fra
  Abell-tabellens MSCC-kolonne.
- **Deploy-pages kan feile med «No artifacts named github-pages»** selv om opplastingen gikk.
  Det er forbigående: `gh run rerun <id>` løste det 2026-12-16.
- **Node-testene** sender skriptet på stdin, fordi Linux tillater maks 128 KB per argument.
- **Skjermbilder:** headless `--screenshot` henger med ekte data. Start Chrome med
  `--remote-debugging-port` og bruk CDP `Page.captureScreenshot`.
- **Warp-animasjonen** hoppes over for roboter. For å teste den må CDP overstyre User-Agent og
  sette `navigator.webdriver` til false.
- **Lokal server:** `make serve` på port 8770.
- **Chrome 90 kan ikke `:has()` i CSS.** Bruk en klasse i stedet (se `html.doc-html`). Eldre
  regler med `body:has(...)` virker bare i nyere nettlesere.
- **Navnebytte med regex treffer også strenger og kommentarer** (da `main.ts` ble delt, ble
  `"#side"` til `"#app.side"` og «the weather» til «the app.wx.weather»). Bruk TypeScripts
  skanner (`ts.createScanner`) og sammenlign strengene med originalen etterpå.
- **Testing av jordsiden i Chrome:** forhåndsvisningen svarer på `localhost:8771`, ikke
  `127.0.0.1`. Tastetrykk må sendes til `document.body` (ikke `window`), ellers kaster
  `closest`. Et klikk på kloden treffer nesten alltid en satellitt; skru av laget
  «Satellitter» for å teste stedskortet. Nære møter fyller avstandslinja først etter noen
  sekunder (workeren regner posisjonene for møtetiden).
- **Introduksjonen vises ikke for roboter** (headless Chrome). Test med `?intro` i adressen.
- **NOAA CoastWatch ERDDAP** tidsavbrøt fra Mac-en 2026-12-18. PacIOOS ERDDAP har de samme
  Coral Reef Watch-dataene (`dhw_5km`) og svarer raskt.
- **SOCRATES** har mange Starlink-par i noen meter med sannsynlighet 1: de flyr side om side
  (lav relativ fart). Filtrer på relativ fart ≥ 1 km/s.
- **Python fra python.org på Mac-en** har ikke sertifikater: bruk `.venv/bin/python` (certifi).
- **BSD `sed` kan ikke `\b`.** Bruk Python for å endre navn.
- **Nye lag på jordsiden må skjules i `enterHistory`** (`modes/history.ts`): Tidsmaskinen går
  utenom de vanlige `setVisible`-kallene i `setMode`.
- **Glød:** fargelag over hele kloden blåses ut av bloom. Visninger med slike lag bør slå på
  `scene.setWeatherLines(true)` (høyere terskel), og fargene dempes.
- **ERDDAP hos PacIOOS** kan gi 503 en kort stund; prøv igjen. CoastWatch videresender
  WaveWatch III dit (302).
- **vitest skjuler `console.log`** i tester som passerer; bruk `--silent=false`. Ikke kjør
  vitest med `--root /` (søker hele disken).

## Hvor øktene har kjørt

- **2026-12-24 (Mac mini, `~/kode/orbit`), nivå 5:** 18 idéer for hopene, «kjør i den rekkefølgen
  du mener er best». Faner først (#217), så alle 18 laget og merget (#218–#235).

| Dato | Maskin | Mappe | Merknad |
| --- | --- | --- | --- |
| 2026-12-14 – 2026-12-16 | Mac mini (Apple M4) | `~/kode/lordbb-journal` | Hele ORBIT fram til `tur` ble bygd i én lang økt som var startet i journalmappen. Samtalefilen (222 MB) ligger under journalprosjektet i `~/.claude/projects/`. |
| 2026-12-16 – 2026-12-17 | Mac mini (Apple M4) | `~/kode/orbit` | Ny økt fra VS Code. Laget dette notatet og `CLAUDE.md`, publiserte PR #5–#41 (nivå 5 og 6, intro, engelsk, vær, tog, nordlys, i kveld, del, hva om, nedslag, historier, størrelser, teorier, kloder, himmelen herfra, radioboblen, strålesporing, Andromeda, kalenderen, formørkelser, Månen, avstandsstigen, DSN, JWST, kloder, grenser, månelista). Arbeidsgrenene er pushet. |

| 2026-12-18 | Mac mini (Apple M4) | `~/kode/orbit` | Planene C–D og E–K: PR #41–#49 (bynavn, utsikt, Lys, Svermer, bilder fra rommet, havet, nære møter). Arbeidsgrenene er pushet. |
| 2026-12-19 – 2026-12-20 | Mac mini (Apple M4) | `~/kode/orbit` | Ombyggingen etter `improvements.md` (PR #50), og jordsiden delt i moduler (PR #51, gren `earth-modules`). |
| 2026-12-21 | Mac mini (Apple M4) | `~/kode/orbit` | Jorda: Platene, havstrømmer/bølger og Magnetfeltet (PR #52–#54, grenene `earth-plates`, `earth-currents`, `earth-magnetic`). |
| 2026-12-21 kveld | Mac mini (Apple M4) | `~/kode/orbit` | Jorda: årstidene, Potetjorda, GPS, ildkuler, Klima, Sola nå og Over meg nå (PR #55–#61). Arbeidsgrenene er pushet. |
| 2026-12-21 natt | Mac mini (Apple M4) | `~/kode/orbit` | Knappeopprydningen steg 1–6: topplinje, dokk, verktøyhjørnet, filterkortet, Ta turen-pillen, delene som knapper og handlingene i dokken (PR #62–#68). Grenene `ui-*` er pushet. |
| 2026-12-21 natt | Mac mini (Apple M4) | `~/kode/orbit` | Brukeren ba om idéer for nivå 2 Solsystemet (bedre bilder, landinger, Curiosity, bilder/video, sola, vær, gravitasjon). Claude la fram ca. 30 forslag i ni grupper med anbefalt rekkefølge; Brukeren svarte «kjør rekkefølgen … one go», så ser vi på det til slutt. **Steg 1 Mars publisert:** PR #69 (11 marslandinger, felles kode `SITES`/`onMars` i `landings.ts`) og PR #70 (`pipeline/mars.ts` → `public/data/mars.json`: REMS-vær siste marsår + rutene fra MMGIS; `solar-system/mars.ts` `MarsNow`: værkort, rutekart, seks rå bilder live fra NASA – NASA blokkerer HeadlessChrome, test med vanlig UA via CDP). **Neste:** 2 levende sol (SDO + solvind), 3 vekt på klodene + Lagrange/trojanere, 4 hvem går i bane hvor + kalender, 5 bilder/video per klode, 6 skarpere kart + Saturns ringer, 7 interstellare + meteorsvermer. Toppforslag: Mars-landinger + rover-ruter + været på Mars + råbilder; levende sol (SDO); vekta di på klodene + Lagrange/trojanere; hvem som går i bane rundt hvor nå; NASA-bilder/video per klode; interstellare besøkende (3I/ATLAS); meteorsvermer ↔ kometer; skarpere kart (Mars-relieff, Saturns ringer). |
| 2026-12-22 natt | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 2-planen kjørt ferdig i ett strekk: sola (#71), vekt + Lagrange (#72), hvem er hvor + kalender (#73), NASA-galleri (#74), 4k-kart + Saturns ringskygger (#75), interstellare besøkende + meteorsvermer (#76). Banesondestatus sjekket med nettsøk (MAVEN tapt, Odyssey slått av, BepiColombo ved Merkur, Juno i drift). Alle grener merget og pushet. Venter på brukerens gjennomgang. |
| 2026-12-22 | Mac mini (Apple M4) | `~/kode/orbit` | Fanene zoomer ut (#77). Runde 2 med nivå 2-idéer i ett strekk: tiden der, baklengsløkka, reis dit, stå der, gjennom kloden, stup mot sola + Apophis, kometer nå (ny pipeline), skygger/formørkelser, ytterst ute, lyden der (PR #78–#87). Alle grener merget og pushet. |
| 2026-12-22 kveld | Mac mini (Apple M4) | `~/kode/orbit` | Runde 3 på nivå 2 («kjør 1,4,8,9. deretter resten»): planetmøter, sola vugger, Ptolemaios/Kopernikus/Kepler, oppdagelsene, opposisjon, passasjer foran sola, Keplers lover, lysstråle, Roche-grensen, hva om jorda gikk fortere, solas framtid, hvordan solsystemet ble til (PR #88–#100). Alle grener merget og pushet. |

| 2026-12-22 – 2026-12-23 natt | Mac mini (Apple M4) | `~/kode/orbit` | Runde 4 på nivå 2 og grupperte deler, Småplaneter, lås først (PR #101–#113). Nivå 3 runde 1, alle tolv idéer (PR #114–#125). Alle grener merget og pushet. |

| 2026-12-23 | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 4–6 og svarte hull, runde 1: alle 15 idéer (PR #126–#140). Runde 2 med 24 idéer: 18 laget (PR #141–#158), 6 hoppet over fordi de fantes. Alle grener merget og pushet. |

| 2026-12-23 kveld | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 4 (galaksene): alle 21 idéer (PR #159–#180). Alle grener merget og pushet. |
| 2026-12-23 sent | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 4 runde 2: 16 idéer (PR #181–#197). Alle grener merget og pushet. |

| 2026-12-24 | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 4 runde 3: alle 18 idéer (PR #198–#216, #211 er en rettelse). Alle grener merget og pushet. |
| 2026-12-24 – 2026-12-25 | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 5 runde 1 (PR #217–#235) og svarte hull runde 2: faner + alle 18 idéer (PR #236–#255, #246 er en rettelse). Alle grener merget og pushet. |
| 2026-12-25 kveld | Mac mini (Apple M4) | `~/kode/orbit` | Nivå 6 runde 2: faner + 17 av 18 idéer (PR #256–#273). Idé 1 utsatt fordi VizieR var nede. Alle grener merget og pushet. |
| 2026-12-30 | MacBook | `~/kode/orbit` | Kalenderen #296–#306, så ekte bilder bak månedene (PR #307, flettet inn etter fire timer i kø på CI). |

Neste økt skal startes fra `~/kode/orbit`.

## Logg

Nyeste først. Én linje eller to per økt: hva som ble gjort og besluttet.

- **2027-01-01 kveld (MacBook, `~/kode/orbit`), Teorier:** 13 idéer + axe, «gjør det». Faner
  (fem), «Hva kan avgjøre det?» og 9 nye kort/knapper laget og merget (#334–#346).

- **2026-12-25 kveld (Mac mini, `~/kode/orbit`), nivå 6 runde 2:** 18 idéer, «kjør i den
  rekkefølgen du mener er best». Faner (#256) og 17 idéer laget og merget (#257–#273). Nye data:
  Pantheon+ (supernovaer) i røret for nivå 5–6. Idé 1 (kvasarene var flere før) venter på VizieR.

- **2026-12-25 (Mac mini, `~/kode/orbit`), svarte hull runde 2:** 18 idéer, «kjør i den
  rekkefølgen du mener er best». Faner (#236) og alle 18 laget og merget (#237–#255). Røret for
  svarte hull henter nå også σ (`logsigma`).

- **2026-12-23 kveld (Mac mini, `~/kode/orbit`), nivå 4 runde 2:** 20 nye idéer, «kjør i egen
  rekkefølge. one go». 16 laget (#181–#197, #183 er en rettelse). Hoppet over 1, 7 og 19 (fantes),
  utsatte 9 Galaxy Zoo til quizrunden.

- **2026-12-23 (Mac mini, `~/kode/orbit`), nivå 4:** 21 idéer for galaksene, «kjør alle sammen i
  den rekkefølgen som du mener er best». Alle 21 laget og merget (#159–#180).

- **2026-12-23 (Mac mini, `~/kode/orbit`), runde 2:** 24 nye idéer, «kjør i den rekkefølge, deretteer
  resten». Laget 13, 15, 18, 21, så 1–8, 11, 12, 17, 19 (#141–#158). Hoppet over 9, 10, 14, 16, 20,
  22, 23, 24 fordi de fantes fra før.

- **2026-12-23 (Mac mini, `~/kode/orbit`):** nye idéer for nivå 4–6 og svarte hull. «Start med
  1,5,8,12 deretter resten»: alle 15 publisert (#126–#140), idé 12 ble «Lag din egen kollisjon»
  fordi lyden fantes fra før.

- **2026-12-22 – 2026-12-23 natt (Mac mini, `~/kode/orbit`):** nivå 2 runde 4, grupperte deler,
  Småplaneter og «lås først» (#101–#113). Så nivå 3: brukeren sa «start 1,2,5,6 og 9, deretter
  resten», og alle tolv ble publisert (#114–#125). Neste: brukeren tester nivå 3.

- **2026-12-21 kveld (Mac mini, `~/kode/orbit`):** «fortsett med de neste stegene». Bygget og
  publisert resten av Jord-idéene, hver sjekket i Chrome 90 uten konsollfeil: årstidene i Lys
  (#55), Potetjorda (#56), GPS i Svermer (#57), ildkuler i Jorda nå (#58), Klima (#59), Sola nå i
  Vær (#60) og Over meg nå i stedskortet (#61). Plasseringen bestemte Claude (se «Hvor vi
  slapp»). Neste: brukeren tester.
- **2026-12-21 (Mac mini, `~/kode/orbit`):** brukeren valgte idé 1, 2 og 4 («kjør 1,2,4 hvis
  alt går greit, bare fortsett videre»). Bygget og publisert Platene (PR #52), havstrømmer og
  bølger (PR #53) og Magnetfeltet (PR #54), hver sjekket i Chrome 90 uten konsollfeil.

- **2026-12-20 kveld (Mac mini, `~/kode/orbit`):** brukeren ba om flere idéer for Jorda og så
  «kjør del 1». Ni idéer lagt fram (se «Neste steg»), ikke valgt. `earth/main.ts` delt i
  moduler, to eldre feil rettet (`$` kastet, nedtellingen dekket panelet), publisert som
  PR #51 og sjekket i Chrome 90. Neste: brukeren velger blant idéene og tester.
- **2026-12-20 (Mac mini, `~/kode/orbit`):** ombyggingen på grenen `node`: svarte hull,
  stjernene og solsystemet er flyttet til TypeScript, og alle datajobbene er i Node (Python er
  borte fra `orbit/`). Så jordsiden: alt i TypeScript med engelske lenker, CI på Node, Python
  helt borte, bildene med engelske navn, README, CSS, fallow, EONET/EPIC daglig. Publisert
  som PR #50 og sjekket live. Neste: brukeren tester; valgfritt å dele `earth/main.ts`.

- **2026-12-18 (Mac mini, `~/kode/orbit`):** brukeren sa «kjør planC og D», så «kjør alle neste
  stegene». PR #41–#49 er publisert: kloden tydeligere, «Sitt på» og bakkespor, bynavn,
  utsikt, «Lys», «Svermer», bilder fra rommet, havet og nære møter. F–J er sjekket live.
  K deployes ved slutten av økten. Neste: brukeren tester og velger hva som er neste.

- **2026-12-17 (Mac mini, `~/kode/orbit`, ettermiddag):** brukeren testet og ba om saktere
  planeter, tydeligere klode og roligere mus nær bakken. Alt er gjort i PR #31 og #32 (steg 21)
  og sjekket live. Så ba brukeren om kraftigere grenser, særlig i været: PR #33 (steg 22),
  sjekket live. Neste: vent på mer tilbakemelding fra brukeren.

- **2026-12-17 (Mac mini, `~/kode/orbit`, ettermiddag):** DSN akkurat nå (PR #29) og James Webb
  akkurat nå (PR #30) publisert. 104 tester. PR #27–#30 er sjekket live
  (Apollo 11 på Månen, Cepheide-trinnet, seks DSN-forbindelser, Webb på M33).
- **2026-12-17 (Mac mini, `~/kode/orbit`, ettermiddag):** avstandsstigen publisert (PR #28).
  97 tester. Idélista med ti punkter er ferdig.
- **2026-12-17 (Mac mini, `~/kode/orbit`, ettermiddag):** landingsstedene på Månen publisert
  (PR #27). 95 tester. Neste er avstandsstigen.
- **2026-12-17 (Mac mini, `~/kode/orbit`, middag):** den kosmiske kalenderen (PR #25) og
  formørkelser med meteorsvermer (PR #26) publisert. 92 tester. Neste er Månen.

- **2026-12-17 (Mac mini, `~/kode/orbit`, formiddag):** Andromeda-kollisjonen publisert
  (PR #24). 81 tester.

- **2026-12-17 (Mac mini, `~/kode/orbit`, formiddag):** eksakt strålesporing og glødende skive
  ved Sgr A\* publisert (PR #23). Deployen hang 15 min på værsteget, men gikk gjennom.

- **2026-12-17 (Mac mini, `~/kode/orbit`, formiddag):** «Hvem har hørt oss?» publisert
  (PR #22). 76 tester.

- **2026-12-17 (Mac mini, `~/kode/orbit`, formiddag):** «Himmelen herfra» publisert (PR #21),
  med 8 887 nye synlige stjerner og stjernebildene fra d3-celestial. 74 tester.

- **2026-12-17 (Mac mini, `~/kode/orbit`, natt):** Størrelser publisert (PR #18).
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** historiene om romsondene publisert (PR #17).
  Deployen feilet med «No artifacts» og ble kjørt på nytt.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** «Hva om den traff?» publisert (PR #16).
  62 tester.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** «Hva om?» med kollisjon i bane publisert
  (PR #15). 60 tester.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** «Del» publisert (PR #14): lenke, bilde og
  video fra alle nivåene. Sjekket live på alle sju sidene uten feil.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** «På himmelen i kveld» publisert (PR #13).
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** nordlys og romvær publisert (PR #12).
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** tog og ferjer fra Entur publisert (PR #11).
  Deployen feilet med «No artifacts», og `gh run rerun` løste det.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** været på nivå 1 publisert (PR #10). 56 tester.
- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** engelsk på alle sider og språkknappen
  publisert (PR #9). Hele turen (22 steg) testet på engelsk. Neste er vær og tog.

- **2026-12-16 (Mac mini, `~/kode/orbit`, natt):** introduksjon, tips per nivå og «Slik virker
  ORBIT» publisert (PR #8). Brukeren valgte norsk og engelsk, at Claude publiserer hvert steg,
  at fly og skip venter, at spill og quiz kommer til slutt, og ønsket en fane for teorier.

- **2026-12-16 (Mac mini, `~/kode/orbit`, sen kveld):** publiserte nivå 5 Hopene og nivå 6
  Universet (PR #7): 6 689 hoper, 601 superhoper, 150 000 kvasarer, landemerker og
  bakgrunnsstrålingen. Turen har 22 stopp. 51 tester. LinkedIn-utkast gitt i svaret.

- **2026-12-16 (Mac mini, `~/kode/orbit`, forts.):** publiserte `tur` (PR #5), lyd og to småfeil
  (PR #6: «år 2027» på nivå 3, navneklump på nivå 2). Startet nivå 5 og 6.
- **2026-12-16 (Mac mini, `~/kode/orbit`):** laget `docs/okter.md` og `CLAUDE.md` med regelen om
  øktnotat. «Ferske data» hopper nå over push som bare endrer notatene. Pushet grenen `tur`
  som sikkerhetskopi uten PR.
- **2026-12-16 (Mac mini, journalmappen):** warp-zoom og Svarte hull publisert (PR #4). Deretter
  tidsmaskin, jorda og sola og guidet tur på grenen `tur`.
- **2026-12-15:** nivå 2–4 publisert (PR #3).
- **2026-12-14:** nivå 1 publisert, og jobben «Ferske data» satt opp (PR #1 og #2).

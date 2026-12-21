/* The constellations: who has what in orbit, and how high. */

import * as THREE from "three";
import { tr } from "../../shared/language.ts";
import { esc, find, nf, nf1 } from "../format.ts";
import { NavSky, NAV_SYSTEMS, MASK_DEG, type SkyCount } from "../gnss.ts";
import { FAMS, GEO_COLOR } from "../words.ts";
import type { App } from "../app.ts";

type FamRow = [k: number, name: string, color: string, owner: string, what: string];

const pdopWord = (p: number) =>
  p < 2
    ? tr("utmerket", "excellent")
    : p < 4
      ? tr("god", "good")
      : p < 6
        ? tr("middels", "moderate")
        : tr("dårlig", "poor");

export function createConstellations(app: App) {
  const { scene, D, n, panel, state } = app;
  // Which constellation each object belongs to: an index in FAMS, FAMS.length for the rest of
  // the geostationary belt, or -1.
  const famOf = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const k = FAMS.findIndex((f) => f[0] === D.family[i]);
    famOf[i] = k >= 0 ? k : D.class[i] === "GEO" ? FAMS.length : -1;
  }
  const famHidden = new Set<number>();
  // ---------- constellations ----------
  const famCount: number[] = Array.from({ length: FAMS.length + 1 }, () => 0),
    famHeights: number[][] = Array.from({ length: FAMS.length + 1 }, () => []);
  for (let i = 0; i < n; i++) {
    if (famOf[i] < 0 || D.event[i]) continue;
    famCount[famOf[i]]++;
    famHeights[famOf[i]].push(D.height[i]);
  }
  const famHeight = famHeights.map(
    (h) => (h.sort((a, b) => a - b), h.length ? h[h.length >> 1] : 0),
  );
  function famPanel() {
    panel.hidden = false;
    const rows = [
      ...FAMS.map(([name, color, owner, what], k): FamRow => [k, name, color, owner, tr(...what)]),
      [
        FAMS.length,
        tr("Det geostasjonære beltet", "The geostationary belt"),
        GEO_COLOR,
        tr("mange land", "many countries"),
        tr(
          "35 786 km over ekvator går de rundt like fort som jorda snurrer og står stille på himmelen: TV, vær og kommunikasjon.",
          "At 35,786 km above the equator they go round as fast as the Earth turns and stand still in the sky: TV, weather and communications.",
        ),
      ] as FamRow,
    ];
    panel.innerHTML = `<div class="kicker">${tr("Svermer i bane", "Constellations in orbit")}</div><h2>${tr("Hvem som har hva, og hvor høyt", "Who has what, and how high")}</h2>
      <p class="muted">${tr("Hver sverm har sin farge, resten er dempet. Klikk en for å vise bare den, klikk igjen for alle. Navigasjonssatellittene går rundt 20 000 km opp, så kloden er langt unna.", "Each constellation has its colour, the rest are dimmed. Click one to show only it, again for all. The navigation satellites go round some 20,000 km up, so the globe is far away.")}</p>
      <div id="gnss"></div>
      <div class="fams">${rows
        .map(
          ([
            k,
            name,
            color,
            owner,
            what,
          ]) => `<button type="button" class="fam${famHidden.has(k) ? " off" : ""}" data-fam-solo="${k}">
        <i style="background:${color}"></i><b>${esc(name)}</b><span class="mono">${nf.format(famCount[k])}</span>
        <small>${esc(owner)} · ${tr("rundt", "about")} ${nf.format(Math.round(famHeight[k] / 10) * 10)} km</small><small class="muted">${esc(what)}</small></button>`,
        )
        .join("")}</div>
      <p class="note">${tr("Antallet er aktive satellitter i katalogen fra CelesTrak nå. Høyden er midtverdien for svermen.", "The counts are active satellites in the CelesTrak catalogue now. The height is the median for the constellation.")}</p>`;
    gnssDraw();
  }

  /* How satellite navigation finds you: a line from where you are to each navigation satellite
     above your horizon, how many of each system, and how good their spread is. */
  const navOf = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++)
    if (!D.event[i]) navOf[i] = NAV_SYSTEMS.indexOf(D.family[i] as (typeof NAV_SYSTEMS)[number]);
  const navFam = NAV_SYSTEMS.map((s) => FAMS.findIndex((f) => f[0] === s));
  const navSky = new NavSky(
    scene,
    navFam.map((k) => FAMS[k][1]),
  );
  let sky: SkyCount | null = null;
  function gnssDraw() {
    const box = find("#gnss");
    if (!box || !sky) return;
    const o = state.observer,
      you = o.name === tr("deg", "you"),
      who = you ? tr("der du er", "where you are") : esc(o.name),
      where = you ? who : `${tr("i", "in")} ${esc(o.name)}`,
      total = sky.per.reduce((a, b) => a + b, 0),
      p = sky.pdop;
    const fix = Number.isFinite(p)
      ? tr(
          `Spredningen gir PDOP <b>${nf1.format(p)}</b> (${pdopWord(p)}): med rundt 3 m feil i hver avstand blir posisjonen nøyaktig til omtrent ${nf.format(Math.max(1, Math.round(p * 3)))} m.`,
          `Their spread gives a PDOP of <b>${nf1.format(p)}</b> (${pdopWord(p)}): with about 3 m of error in each range, the position is good to some ${nf.format(Math.max(1, Math.round(p * 3)))} m.`,
        )
      : tr(
          "For få synlige satellitter til å finne posisjonen.",
          "Too few satellites in sight to find the position.",
        );
    box.innerHTML = `<div class="kicker" style="margin-top:14px">${tr("Slik finner GPS deg", "How GPS finds you")} · ${who}</div>
      <div class="live">${NAV_SYSTEMS.map((s, k) => `<div><span><i class="lkey" style="background:${FAMS[navFam[k]][1]}"></i>${s}</span><b>${sky?.per[k] ?? 0}</b></div>`).join("")}</div>
      <p>${tr(
        `<b>${total}</b> navigasjonssatellitter står mer enn ${MASK_DEG}° over horisonten ${where} nå; linjene går fra deg til hver av dem. Telefonen måler hvor lenge signalet har vært på vei fra hver (en milliondels sekund er 300 m), og med fire avstander finner den både hvor du er og hva klokka er.`,
        `<b>${total}</b> navigation satellites are more than ${MASK_DEG}° above the horizon ${where} now; the lines go from you to each. Your phone measures how long the signal took from each (a millionth of a second is 300 m), and with four ranges it finds both where you are and what the time is.`,
      )} ${fix}</p>
      <p class="note">${tr(
        "Jo mer spredt satellittene er over himmelen, desto skarpere krysser avstandene hverandre. Klokkene om bord går 38 milliondels sekund raskere i døgnet enn på bakken (relativitetsteorien), og det rettes for; ellers ville posisjonen drevet over 10 km om dagen. Velg et annet sted i stedskortet for å se himmelen der.",
        "The more spread the satellites are across the sky, the more sharply the ranges cross. The clocks on board run 38 millionths of a second a day faster than on the ground (relativity), and that is corrected for; otherwise the position would drift more than 10 km a day. Pick another place in the place card to see the sky there.",
      )}</p>`;
  }
  window.setInterval(
    () => state.mode === "constellations" && state.selected < 0 && !document.hidden && gnssDraw(),
    2000,
  );
  function famSolo(k: number) {
    // Showing only one hides the others and the satellites outside the constellations (-1).
    const all = FAMS.length + 1,
      solo = famHidden.size === all && !famHidden.has(k);
    famHidden.clear();
    if (!solo) for (let j = -1; j < all; j++) if (j !== k) famHidden.add(j);
    famPanel();
    app.filters.apply();
  }
  // The geostationary belt as a faint ring, 6.62 Earth radii out in the plane of the equator.
  const geoRing = (() => {
    const pts = [];
    for (let k = 0; k <= 256; k++) {
      const f = (k / 256) * 2 * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(f) * 6.618, 0, Math.sin(f) * 6.618));
    }
    const l = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: GEO_COLOR,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    l.visible = false;
    scene.scene.add(l);
    return l;
  })();
  return {
    /** Which constellation each object belongs to (see above). */
    of: famOf,
    hidden: famHidden,
    count: famCount,
    panel: famPanel,
    solo: famSolo,
    setVisible(on: boolean) {
      geoRing.visible = on;
      navSky.setVisible(on);
    },
    // The lines follow the satellites; the systems hidden in the list are left out.
    frame() {
      if (state.mode !== "constellations") return;
      sky = navSky.update(
        state.observer.lon,
        state.observer.lat,
        navOf,
        (k) => !famHidden.has(navFam[k]),
      );
      if (!find("#gnss")?.firstChild) gnssDraw();
    },
  };
}

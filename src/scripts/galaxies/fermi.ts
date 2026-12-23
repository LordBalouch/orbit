/* ORBIT level 4: «Fermi-boblene». In 2010 Meng Su, Tracy Slatyer and Douglas Finkbeiner found two
   huge bubbles of gamma rays in the data from NASA's Fermi telescope, one above and one below
   the centre of the Milky Way, each about 25,000 light-years tall. Hubble measured the gas in
   them moving out at about 1000 km/s (Fox et al. 2015), so they were blown 6–9 million years ago,
   most likely when the black hole in the centre swallowed a big meal and flared up. In 2020 the
   eROSITA X-ray telescope found a pair of bubbles around them twice as big. The slider sets the
   speed, and the age follows from the height. The picture is NASA's. */

import { LOCALE, tr } from "../shared/language.ts";
import { eventAt } from "./words.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const ID = "GSFC_20171208_Archive_e001990";
const HEIGHT_PC = 25_000 / 3.26156;
const PC_PER_MYR_PER_KMS = 1.0227;
export const MEASURED = 1000;

/** How long ago the bubbles were blown, million years, if they grew at this speed (km/s). */
export const bubbleAge = (kms: number): number => HEIGHT_PC / (kms * PC_PER_MYR_PER_KMS);

/** The part that changes with the slider. */
export function fermiOut(kms: number): string {
  const age = bubbleAge(kms);
  const earth = eventAt(age);
  return `<table class="travel">
    <tr><td>${tr("Farten utover", "Speed outwards")}</td><td>${fmt.format(kms)} km/s</td></tr>
    <tr><td>${tr("Boblene ble blåst", "The bubbles were blown")}</td><td>${tr(`for ${fmt.format(age)} millioner år siden`, `${fmt.format(age)} million years ago`)}</td></tr></table>
    ${earth ? `<p class="note">${tr("På jorda:", "On Earth:")} ${earth}.</p>` : ""}`;
}

/** The box. */
export function fermiHtml(kms: number): string {
  return `<div class="kicker spaced">${tr("Fermi-boblene", "The Fermi bubbles")}</div>
    <p class="muted">${tr(
      "Over og under sentrum av Melkeveien står to enorme bobler av gammastråler, hver 25 000 lysår høy. De ble funnet i 2010 i dataene fra NASAs Fermi-teleskop. Ingen hadde sett dem før, for de er usynlige for øyet.",
      "Above and below the centre of the Milky Way stand two huge bubbles of gamma rays, each 25,000 light-years tall. They were found in 2010 in the data from NASA's Fermi telescope. Nobody had seen them before, for they are invisible to the eye.",
    )}</p>
    <div class="ir-strip"><img src="https://images-assets.nasa.gov/image/${ID}/${ID}~medium.jpg" alt="${tr("Fermi-boblene over og under Melkeveiens sentrum", "The Fermi bubbles above and below the centre of the Milky Way")}" loading="lazy"></div>
    <label class="roche-slider"><span>${tr(`Hvor fort vokste de? Målt: rundt ${MEASURED} km/s`, `How fast did they grow? Measured: about ${MEASURED} km/s`)}</span><input type="range" min="200" max="3000" step="50" value="${kms}" data-fermi/></label>
    <div data-fermi-out>${fermiOut(kms)}</div>
    <p class="note">${tr(
      "Mest trolig slukte det svarte hullet i sentrum en stor sky av gass og lyste opp som en liten kvasar. Røntgenteleskopet eROSITA fant i 2020 et par bobler rundt dem som er dobbelt så store. Bilde",
      "Most likely the black hole in the centre swallowed a big cloud of gas and flared up like a small quasar. The X-ray telescope eROSITA found a pair of bubbles around them twice as big in 2020. Picture",
    )}: <a href="https://images.nasa.gov/details/${ID}" target="_blank" rel="noopener">NASA/Goddard</a></p>`;
}

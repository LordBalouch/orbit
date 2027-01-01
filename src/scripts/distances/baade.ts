/* ORBIT, theme: the distance ladder, «Baade's button» in the tab «History». In 1952 Walter
   Baade showed that there are two kinds of Cepheid, and that the ones in other galaxies are about
   1.5 magnitudes brighter than the ones the law had been set by. Every distance beyond the Milky
   Way doubled overnight, and with it the age of the universe, which until then had been younger
   than the Earth. The sums, with no page. */

/** How much brighter the classical Cepheids are than thought (magnitudes). */
export const BRIGHTER = 1.5;
/** How much longer every distance becomes when the stars are that much brighter. */
export const baadeFactor = (magnitudes = BRIGHTER): number => 10 ** (0.2 * magnitudes);

/** What was believed before Baade, in 1952: the distance to Andromeda (ly), the expansion rate
    (km/s per Mpc, Hubble and Humason) and the age of the Earth from rocks (billion years). */
export const BEFORE = { andromedaLy: 750e3, h0: 540, earthGyr: 3.3 } as const;
/** And what we know today. */
export const TODAY = { andromedaLy: 2.5e6, ageGyr: 13.8, earthGyr: 4.54 } as const;

/** The age of the universe from the expansion rate, 1 / H0 (billion years). */
export const hubbleAgeGyr = (h0: number): number => 977.8 / h0;

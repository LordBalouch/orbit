import {
  cosmicFate,
  darkMatterSpeed,
  flammHeight,
  HUBBLE_MEASUREMENTS,
  MOND_A0,
  mondSpeed,
  newtonianSpeed,
} from "./physics.ts";

const PLANCK_MATTER = { omega: 0.3111, w: 0 };

describe("the fate of the universe", () => {
  it("is 13.8 billion years old today and never ends with Planck's numbers", () => {
    const fate = cosmicFate({
      components: [PLANCK_MATTER, { omega: 0.6889, w: -1 }],
      from: -16,
      until: 60,
    });
    // Planck 2018 gives 13.787 ± 0.020 billion years.
    expect(Math.abs(fate.age! - 13.79)).toBeLessThan(0.05);
    expect(fate.ending).toBeNull();
  });

  it("ends in a Big Rip with phantom energy", () => {
    const fate = cosmicFate({ components: [PLANCK_MATTER, { omega: 0.6889, w: -1.5 }], until: 60 });
    // Caldwell et al. 2003: t_rip ≈ 2/(3|1+w| H0 √(1−Ωm)) ≈ 23 Gyr. The scale factor reaches
    // 1000 a little before the singularity.
    expect(fate.ending).toBe("rip");
    expect(fate.endsIn).toBeGreaterThan(21);
    expect(fate.endsIn).toBeLessThan(23.5);
  });

  it("falls back when it is closed", () => {
    const fate = cosmicFate({ components: [{ omega: 3, w: 0 }], until: 80 });
    expect(fate.ending).toBe("crunch");
    expect(fate.endsIn).toBeGreaterThan(35);
    expect(fate.endsIn).toBeLessThan(50);
    // Matter only with Ω = 3: a_max = Ω/(Ω−1) = 1.5.
    const top = Math.max(...fate.points.map(([, a]) => a));
    expect(Math.abs(top - 1.5)).toBeLessThan(0.01);
  });
});

describe("rotation curves", () => {
  it("flattens far out with MOND at (G M a0)^(1/4)", () => {
    const flat = (4.30091e-6 * 6e10 * MOND_A0) ** 0.25;
    expect(Math.abs(mondSpeed(2000) / flat - 1)).toBeLessThan(0.01);
    expect(Math.abs(flat - 176)).toBeLessThan(1);
  });

  it("falls without dark matter or MOND, and stays high with either", () => {
    expect(newtonianSpeed(40)).toBeLessThan(90);
    expect(mondSpeed(40)).toBeGreaterThan(170);
    expect(darkMatterSpeed(40)).toBeGreaterThan(150);
  });
});

describe("Flamm's paraboloid and the Hubble tension", () => {
  it("is flat inside the horizon and rises outside", () => {
    expect([flammHeight(0.5), flammHeight(1), flammHeight(2)]).toEqual([0, 0, 2]);
  });

  it("has SH0ES more than 4 σ above Planck", () => {
    const planck = HUBBLE_MEASUREMENTS.find((m) => m.key === "planck")!;
    const shoes = HUBBLE_MEASUREMENTS.find((m) => m.key === "shoes")!;
    expect(planck.early).toBe(true);
    expect(shoes.early).toBe(false);
    const gap = (shoes.value - planck.value) / Math.hypot(planck.error, shoes.error);
    expect(gap).toBeGreaterThan(4);
  });
});

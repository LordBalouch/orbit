import {
  chirpMass,
  criticalAngle,
  fIsco,
  lightPath,
  lookbackMyr,
  radiated,
  ringdown,
  separation,
  separationAt,
  tauOf,
} from "./physics.ts";

const expectClose = (value: number, want: number, within: number) =>
  expect(Math.abs(value - want)).toBeLessThan(within);

test("the chirp of GW150914", () => {
  const mc = chirpMass(34.6, 30);
  const z = 0.09;
  expectClose(mc, 28, 0.1);
  // From 35 Hz to the merger takes about 0.2 s (Abbott et al. 2016: "0.2 s").
  const tau35 = tauOf(35, mc * (1 + z));
  expect(tau35).toBeGreaterThan(0.12);
  expect(tau35).toBeLessThan(0.25);
  // The innermost stable orbit is six times G M / c^2, both ways of working it out.
  const isco = separationAt(fIsco(64.6), 64.6);
  expectClose(isco / (6 * 64.6 * 1.476625), 1, 1e-6);
  expectClose(separation(tauOf(fIsco(64.6), mc), 34.6, 30) / isco, 1, 1e-6);
  // It rang at about 250 Hz.
  const ring = ringdown(61.5 * (1 + z)).f;
  expect(ring).toBeGreaterThan(230);
  expect(ring).toBeLessThan(280);
  expectClose(lookbackMyr(0.1), 1301, 3);
  expectClose(radiated(34.6, 30, 61.5)?.dm ?? 0, 3.1, 1e-9);
});

test("exact light paths round the hole", () => {
  const r0 = 1e6;
  // Far from the hole the bending is 2 Rs / b plus 15 pi / 16 (Rs / b)^2 (the second order).
  for (const b of [20, 100, 1000]) {
    const psi = Math.asin((b * Math.sqrt(1 - 1 / r0)) / r0);
    const bend = lightPath(r0, psi).end - (Math.PI - psi);
    expectClose(bend / (2 / b + (15 * Math.PI) / 16 / b ** 2), 1, 0.01);
  }
  // Just inside the critical angle the ray falls in; just outside it winds round and escapes,
  // the more turns the closer it is.
  const critical = criticalAngle(20);
  const inside = lightPath(20, critical * 0.99).end;
  const outside = lightPath(20, critical * 1.01).end;
  const closer = lightPath(20, critical + 1e-6).end;
  expect(inside).toBeLessThan(0);
  expect(outside).toBeGreaterThan(0);
  expect(closer).toBeGreaterThan(outside);
  expect(closer).toBeGreaterThan(2 * Math.PI);
  // The shadow's edge seen from 20 Rs: sin(psi) = 27^0.5 / 2 * (1 - 1/20)^0.5 / 20.
  expectClose(Math.sin(critical), ((Math.sqrt(27) / 2) * Math.sqrt(1 - 1 / 20)) / 20, 1e-12);
});

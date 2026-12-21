import { ejections } from "./space-weather.ts";

const analysis = (over = {}) => ({
  isMostAccurate: true,
  speed: 612.4,
  halfAngle: 40,
  latitude: -12,
  longitude: 25,
  enlilList: [
    {
      estimatedShockArrivalTime: "2026-12-24T09:00Z",
      isEarthGB: true,
      impactList: [
        { location: "Mars", arrivalTime: "2026-12-26T03:00Z", isGlancingBlow: false },
        { location: "Psyche", arrivalTime: "2026-12-25T01:00Z", isGlancingBlow: false },
      ],
    },
  ],
  ...over,
});

test("an ejection: the most accurate analysis, the last model run, oldest first", () => {
  const out = ejections([
    {
      activityID: "b",
      startTime: "2026-12-21T05:24Z",
      sourceLocation: "N25W45",
      cmeAnalyses: [analysis({ isMostAccurate: false, speed: 300 }), analysis()],
    },
    {
      activityID: "a",
      startTime: "2026-12-01T00:00Z",
      sourceLocation: "",
      cmeAnalyses: [analysis({ enlilList: null })],
    },
  ]);
  expect(out.map((c) => c.start)).toEqual(["2026-12-01T00:00:00Z", "2026-12-21T05:24:00Z"]);
  const c = out[1];
  expect(c.speed).toBe(612);
  expect([c.half, c.lat, c.lon, c.source]).toEqual([40, -12, 25, "N25W45"]);
  expect(c.earth).toBe("2026-12-24T09:00:00Z");
  expect(c.glancing).toBe(true);
  // Sorted by arrival.
  expect(c.impacts.map((i) => i[0])).toEqual(["Psyche", "Mars"]);
  expect(out[0].earth).toBeNull();
  expect(out[0].source).toBeNull();
});

test("an ejection without a speed or a direction is left out", () => {
  const rows = [
    { activityID: "x", startTime: "2026-12-02T00:00Z", sourceLocation: "", cmeAnalyses: null },
    {
      activityID: "y",
      startTime: "2026-12-03T00:00Z",
      sourceLocation: "",
      cmeAnalyses: [analysis({ speed: null })],
    },
  ];
  expect(ejections(rows)).toEqual([]);
});

import { expect, test } from "vitest";
import { alertHeadline, flareClass, latestAlerts } from "./sun.ts";

test("flare classes from the peak X-ray flux", () => {
  expect(flareClass(5.51e-7)).toBe("B5.5");
  expect(flareClass(1e-6)).toBe("C1.0");
  expect(flareClass(2.3e-5)).toBe("M2.3");
  // X goes on past 10: the largest measured was about X28.
  expect(flareClass(2.8e-3)).toBe("X28.0");
  expect(flareClass(3e-9)).toBe("A0.3");
});

test("the headline of a NOAA alert", () => {
  const msg =
    "Space Weather Message Code: WARK04\r\nSerial Number: 5\r\nIssue Time: 2026 Dec 20 2357 UTC\r\n\r\nWARNING: Geomagnetic K-index of 4 expected\r\nValid From: ...";
  expect(alertHeadline(msg)).toBe("WARNING: Geomagnetic K-index of 4 expected");
  expect(alertHeadline("nothing here")).toBeNull();
});

const row = (t: string, h: string) => ({ issue_datetime: t, message: `x\n${h}\ny` });

test("the latest alerts: recent, one of each, newest first", () => {
  const now = Date.UTC(2026, 11, 21, 12);
  const out = latestAlerts(
    [
      row("2026-12-20 23:51:31.303", "WARNING: Geomagnetic K-index of 4 expected"),
      row("2026-12-20 23:57:14.543", "WARNING: Geomagnetic K-index of 4 expected"),
      row("2026-12-19 10:00:00.000", "ALERT: Type II Radio Emission"),
      row("2026-12-10 10:00:00.000", "WATCH: Geomagnetic Storm Category G1 Predicted"),
    ],
    now,
  );
  expect(out.map((a) => a.text)).toEqual([
    "WARNING: Geomagnetic K-index of 4 expected",
    "ALERT: Type II Radio Emission",
  ]);
  expect(out[0].t).toBe(Date.UTC(2026, 11, 20, 23, 57, 14, 543));
});

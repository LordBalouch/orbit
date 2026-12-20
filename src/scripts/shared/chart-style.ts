/* ORBIT: the look all the charts share (ECharts options). */

import { LOCALE } from "./language.ts";

export const nf = new Intl.NumberFormat(LOCALE);
export const TEXT = "#9fb3c8";
export const LINE = "rgba(148,180,220,0.14)";
export const MONO = "JetBrains Mono, ui-monospace, monospace";

/** The options every chart starts from. */
export function base() {
  return {
    animation: false,
    textStyle: { fontFamily: "Inter, system-ui, sans-serif", color: TEXT, fontSize: 11 },
    grid: { left: 44, right: 12, top: 10, bottom: 26 },
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(6,12,24,0.94)",
      borderColor: "rgba(34,211,238,0.35)",
      textStyle: { color: "#e2ecf7", fontSize: 12 },
      extraCssText: "border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.5);",
    },
  };
}

/** An axis in the shared look, with extra options on top. */
export const axis = (extra: Record<string, unknown> = {}) => ({
  axisLine: { lineStyle: { color: LINE } },
  axisTick: { show: false },
  axisLabel: { color: TEXT, fontSize: 10, fontFamily: MONO },
  splitLine: { lineStyle: { color: LINE } },
  ...extra,
});

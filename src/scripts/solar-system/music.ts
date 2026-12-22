/* ORBIT, level 2: the music of the solar system. A line runs out from the Sun; each time a
   planet crosses it, the planet strikes its note. The inner planets are high and quick, the
   outer ones deep and slow, so the orbits play as a rhythm: Mercury four beats for each of
   the Earth's, Jupiter one every twelve years. Kepler heard the planets as music in 1619 (Harmonices Mundi);
   this is the same idea with a clock. The notes are a pentatonic scale, so they always fit. */

import { tr } from "../shared/language.ts";

/** A note for each planet (Hz), high for the inner and low for the outer. */
export const NOTES: Readonly<Record<string, number>> = {
  Mercury: 1046.5,
  Venus: 880,
  Earth: 784,
  Mars: 659.3,
  Jupiter: 523.3,
  Saturn: 440,
  Uranus: 392,
  Neptune: 329.6,
};

/** Whether a planet whose angle round the Sun went from `before` to `now` (radians, −π to π)
    crossed the line at angle 0, going the way the planets go. */
export const crossed = (before: number, now: number): boolean =>
  before < 0 && now >= 0 && now - before < Math.PI;

/** A soft bell: a sine and a quieter overtone that ring out over a second and a half. */
export function strike(ctx: AudioContext, out: AudioNode, hz: number): void {
  const t = ctx.currentTime;
  for (const [mult, level] of [
    [1, 0.22],
    [2.76, 0.05],
  ] as const) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = hz * mult;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 1.7);
  }
}

/** The section «Solsystemets musikk». */
export function musicHtml(on: boolean): string {
  return `<div class="kicker" style="margin-top:16px">${tr("Solsystemets musikk", "The music of the solar system")}</div>
    <p>${tr(
      "En linje går ut fra sola. Hver gang en planet krysser den, slår planeten an tonen sin: de indre lyst og ofte, de ytre dypt og sjelden. Merkur slår fire ganger for hver gang jorda slår én, og Jupiter én gang hvert tolvte år. Kepler hørte planetene som musikk alt i 1619.",
      "A line runs out from the Sun. Each time a planet crosses it, the planet strikes its note: the inner ones high and often, the outer ones deep and seldom. Mercury strikes four times for each of the Earth's, and Jupiter once every twelve years. Kepler heard the planets as music as early as 1619.",
    )}</p>
    <button type="button" class="btn" data-act="music" aria-pressed="${on}">${on ? tr("Stopp musikken", "Stop the music") : tr("Spill solsystemet", "Play the solar system")}</button>
    ${on ? `<p class="note">${tr("Skru opp farten for å høre de ytre planetene oftere.", "Turn up the speed to hear the outer planets more often.")}</p>` : ""}`;
}

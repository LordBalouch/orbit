/* ORBIT, theme: the distance ladder, the tab «How far?»: the quiz. One question at a time in a
   random order, a logarithmic slider for the guess, and the answer marked on the same slider. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { LIGHT_YEAR_KM } from "./ladder.ts";
import { fmt, shortLightYears } from "./format.ts";
import { LOG_KM_MAX, LOG_KM_MIN, QUESTIONS, points } from "./quiz.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];

function distance(km: number): string {
  if (km < 1e6) return `${fmt.format(km)} km`;
  if (km < 1e9) return tr(`${fmt.format(km / 1e6)} mill. km`, `${fmt.format(km / 1e6)} million km`);
  if (km < 0.05 * LIGHT_YEAR_KM)
    return tr(`${fmt.format(km / 1e9)} mrd. km`, `${fmt.format(km / 1e9)} billion km`);
  return shortLightYears(km / LIGHT_YEAR_KM);
}

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A factor in words: plain up to ten thousand, a power of ten beyond. */
function factorText(f: number): string {
  if (f < 1e4) return fmt.format(f);
  const power = Math.round(Math.log10(f));
  return tr("rundt 10", "about 10") + [...String(power)].map((d) => SUPER[Number(d)]).join("");
}

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupQuiz(): void {
  const ask = element("#quiz-ask");
  const slider = element<HTMLInputElement>("#quiz-guess");
  const guessOut = element("#quiz-guess-out");
  const mark = element("#quiz-true");
  const answer = element<HTMLButtonElement>("#quiz-answer");
  const next = element<HTMLButtonElement>("#quiz-next");
  const out = element("#quiz-out");
  slider.min = String(LOG_KM_MIN);
  slider.max = String(LOG_KM_MAX);
  let order: number[] = [];
  let at = 0;
  let score = 0;
  let answered = false;

  const guessKm = () => 10 ** Number(slider.value);
  const showGuess = () => {
    const text = distance(guessKm());
    guessOut.textContent = tr(`Ditt gjett: ${text}`, `Your guess: ${text}`);
    slider.setAttribute("aria-valuetext", text);
  };

  function start(): void {
    order = QUESTIONS.map((_, k) => k).sort(() => Math.random() - 0.5);
    at = 0;
    score = 0;
    showQuestion();
  }

  function showQuestion(): void {
    const q = QUESTIONS[order[at]];
    answered = false;
    ask.textContent = tr(
      `${at + 1} av ${QUESTIONS.length}: ${pick(q.name)}. Hvor langt unna?`,
      `${at + 1} of ${QUESTIONS.length}: ${pick(q.name)}. How far away?`,
    );
    slider.value = String((LOG_KM_MIN + LOG_KM_MAX) / 2);
    slider.disabled = false;
    mark.hidden = true;
    answer.disabled = false;
    next.hidden = true;
    out.textContent = "";
    showGuess();
  }

  answer.addEventListener("click", () => {
    if (answered) return;
    answered = true;
    const q = QUESTIONS[order[at]];
    const got = points(guessKm(), q.km);
    score += got;
    const factor = guessKm() / q.km;
    const off =
      factor >= 1
        ? tr(`${factorText(factor)} ganger for langt`, `${factorText(factor)} times too far`)
        : tr(
            `${factorText(1 / factor)} ganger for kort`,
            `${factorText(1 / factor)} times too near`,
          );
    mark.style.left = `${((Math.log10(q.km) - LOG_KM_MIN) / (LOG_KM_MAX - LOG_KM_MIN)) * 100}%`;
    mark.hidden = false;
    slider.disabled = true;
    answer.disabled = true;
    const last = at === QUESTIONS.length - 1;
    out.textContent =
      tr(
        `Riktig er ${distance(q.km)}. Du bommet med ${off}, og fikk ${got} poeng. ${pick(q.fact)}`,
        `The answer is ${distance(q.km)}. You were ${off}, and got ${got} points. ${pick(q.fact)}`,
      ) +
      (last
        ? tr(
            ` Til sammen ${score} av ${QUESTIONS.length * 100} poeng.`,
            ` In all ${score} of ${QUESTIONS.length * 100} points.`,
          )
        : "");
    next.textContent = last ? tr("Spill igjen", "Play again") : tr("Neste", "Next");
    next.hidden = false;
    next.focus();
  });
  next.addEventListener("click", () => {
    if (at === QUESTIONS.length - 1) start();
    else {
      at += 1;
      showQuestion();
    }
    slider.focus();
  });
  slider.addEventListener("input", showGuess);
  start();
}

/* ORBIT, theme: the cosmic calendar. A quiz: where in the year does it go? Ten events, each placed
   by choosing its month; one in December then asks which part of December, and one on New Year's
   Eve which part of the day. Three points for all the way right, two for the right month, one
   for a month next to it. The questions mix the year: four from before December, three from
   December, three from its last day. */

import { tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import type { EventKind } from "./timeline.ts";
import { calendarDate } from "./timeline.ts";
import { momentOf } from "./sheets.ts";
import { KINDS, MONTHS, relationText, whenText } from "./words.ts";
import { iconSvg } from "./icons.ts";

interface QuizEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
  text: string;
}

const DAY = 86400;
const LAST_DAY = 364 * DAY;

/** Which part of December (0 to 3: the 1st to 10th, 11th to 20th, 21st to 30th, the 31st). */
export function decemberPart(age: number): number {
  const day = calendarDate(age).day;
  return day === 31 ? 3 : Math.min(2, Math.floor((day - 1) / 10));
}

/** Which part of New Year's Eve (0 to 3: before noon, the afternoon until 23:00, the last hour
    but its last minute, the last minute). */
export function evePart(age: number): number {
  const t = momentOf(age) - LAST_DAY;
  if (t < 12 * 3600) return 0;
  if (t < 23 * 3600) return 1;
  return t < DAY - 60 ? 2 : 3;
}

/** Ten events: four from before December, three from December, three from its last day. */
export function pickQuestions(events: readonly QuizEvent[], random = Math.random): number[] {
  const groups: number[][] = [[], [], []];
  events.forEach((e, i) => {
    if (e.age < 0) return;
    const date = calendarDate(e.age);
    groups[date.month < 11 ? 0 : date.day < 31 ? 1 : 2].push(i);
  });
  const take = (list: number[], n: number) => {
    const pool = [...list];
    const out: number[] = [];
    while (out.length < n && pool.length)
      out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    return out;
  };
  const chosen = [...take(groups[0], 4), ...take(groups[1], 3), ...take(groups[2], 3)];
  return take(chosen, chosen.length);
}

const DECEMBER = () => [
  tr("1.–10. desember", "1–10 December"),
  tr("11.–20. desember", "11–20 December"),
  tr("21.–30. desember", "21–30 December"),
  tr("31. desember", "31 December"),
];
const EVE = () => [
  tr("Før kl. 12", "Before noon"),
  tr("Kl. 12–23", "12:00 to 23:00"),
  tr("Den siste timen", "The last hour"),
  tr("Det siste minuttet", "The last minute"),
];

export function setupQuiz(
  overlay: HTMLElement,
  events: readonly QuizEvent[],
  show: (index: number) => void,
): { open: () => void } {
  const dialog = overlay.querySelector<HTMLElement>("[role=dialog]");
  if (!dialog) return { open: () => undefined };
  const body = document.createElement("div");
  body.className = "quiz";
  dialog.append(body);

  let questions: number[] = [];
  let at = 0;
  let score = 0;
  /** 0: the month, 1: the part of December, 2: the part of the day; -1 when answered. */
  let level = 0;
  let feedback = "";
  let gained = 0;

  function choices(): string[] {
    if (level === 0) return MONTHS.map((m) => m.charAt(0).toUpperCase() + m.slice(1));
    return level === 1 ? DECEMBER() : EVE();
  }
  const rightChoice = (index: number) => {
    const age = events[index].age;
    return level === 0 ? calendarDate(age).month : level === 1 ? decemberPart(age) : evePart(age);
  };

  function render(): void {
    if (at >= questions.length) {
      body.innerHTML = `<p class="quiz-progress">${tr("Ferdig!", "Done!")}</p>
        <p class="quiz-score">${tr(`${score} av ${questions.length * 3} poeng`, `${score} of ${questions.length * 3} points`)}</p>
        <p class="note">${score >= 24 ? tr("Du har kalenderen i hodet.", "You have the calendar in your head.") : score >= 15 ? tr("Godt! Det meste skjer sent, og nesten alt vi kaller historie, skjer det siste minuttet.", "Good! Most of it happens late, and nearly all we call history in the last minute.") : tr("Det er vanskelig: nesten alt som angår oss, skjer i desember, og mye av det den siste dagen.", "It is hard: nearly everything that concerns us happens in December, and much of it on the last day.")}</p>
        <button type="button" class="btn primary" data-quiz="again">${tr("Prøv igjen", "Try again")}</button>`;
      body.querySelector<HTMLElement>("[data-quiz=again]")?.focus();
      return;
    }
    const index = questions[at];
    const event = events[index];
    const answered = level < 0;
    body.innerHTML = `<p class="quiz-progress">${tr(`Spørsmål ${at + 1} av ${questions.length}`, `Question ${at + 1} of ${questions.length}`)} · ${tr(`${score} poeng`, `${score} points`)}</p>
      <h3 class="quiz-event" style="--kind:${KINDS[event.kind].color}">${iconSvg(event.key)}${escapeHtml(event.name)}</h3>
      <p class="quiz-ask">${answered ? escapeHtml(event.text) : level === 0 ? tr("Hvilken måned skjer dette i den kosmiske kalenderen?", "In which month of the cosmic calendar does this happen?") : level === 1 ? tr("Riktig, desember! Men når i desember?", "Right, December! But when in December?") : tr("Riktig, nyttårsaften! Men når på dagen?", "Right, New Year's Eve! But when in the day?")}</p>
      ${
        answered
          ? ""
          : `<div class="quiz-choices${level === 0 ? " months" : ""}">${choices()
              .map(
                (c, i) =>
                  `<button type="button" class="btn" data-choice="${i}">${escapeHtml(c)}</button>`,
              )
              .join("")}</div>`
      }
      <p class="quiz-feedback" aria-live="polite">${feedback}</p>
      ${answered ? `<div class="quiz-next"><button type="button" class="btn primary" data-quiz="next">${at + 1 < questions.length ? tr("Neste →", "Next →") : tr("Se poengene", "See the points")}</button> <button type="button" class="link" data-quiz="show">${tr("Vis i kalenderen", "Show in the calendar")}</button></div>` : ""}`;
    body.querySelector<HTMLElement>(answered ? "[data-quiz=next]" : "[data-choice]")?.focus();
  }

  function answer(choice: number): void {
    const index = questions[at];
    const event = events[index];
    const right = rightChoice(index);
    const correct = choice === right;
    const where = `${whenText(event.age)}. ${relationText(event.age)}`;
    if (level === 0) {
      if (correct && right === 11) {
        level = 1;
        gained = 2;
        feedback = "";
        render();
        return;
      }
      gained = correct ? 3 : Math.abs(choice - right) === 1 ? 1 : 0;
      feedback = correct
        ? tr(`Riktig! ${where}`, `Right! ${where}`)
        : tr(
            `Det er ${MONTHS[right]}${gained ? ", like ved" : ""}: ${where}`,
            `It is ${MONTHS[right]}${gained ? ", close" : ""}: ${where}`,
          );
    } else if (level === 1 && correct && right === 3) {
      level = 2;
      feedback = "";
      render();
      return;
    } else {
      if (correct) gained = 3;
      feedback = correct
        ? tr(`Helt riktig! ${where}`, `Exactly right! ${where}`)
        : tr(`Nesten: ${where}`, `Nearly: ${where}`);
    }
    score += gained;
    level = -1;
    render();
  }

  body.addEventListener("click", (e) => {
    const from = e.target as Element;
    const choice = from.closest<HTMLElement>("[data-choice]");
    const act = from.closest<HTMLElement>("[data-quiz]")?.dataset.quiz;
    if (choice) answer(Number(choice.dataset.choice));
    else if (act === "next") {
      at++;
      level = 0;
      feedback = "";
      render();
    } else if (act === "again") start();
    else if (act === "show") {
      overlay.hidden = true;
      show(questions[at]);
    }
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || (e.target as Element).closest("[data-close]"))
      overlay.hidden = true;
  });

  function start(): void {
    questions = pickQuestions(events);
    at = 0;
    score = 0;
    level = 0;
    feedback = "";
    render();
  }
  return {
    open() {
      overlay.hidden = false;
      // Go on where it was left, or start a new round.
      if (!questions.length || at >= questions.length) start();
      else render();
    },
  };
}

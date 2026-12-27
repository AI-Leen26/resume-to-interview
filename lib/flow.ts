import { describeSales, SALES_STYLE } from "./config/salesStyle";
import type { Answer, Fact, Saved } from "./types";

export const answerText = (a: Answer) =>
  [a.question.topic === SALES_STYLE ? describeSales(a.choices, a.shares ?? {}) : a.choices.join(", "), a.text.trim()].filter(Boolean).join(". ");

/** Answers become facts of their own. Skipped questions never do. */
export function withAnswerFacts(facts: Fact[], answers: Answer[]): Fact[] {
  const before = new Map(facts.filter((f) => f.questionId).map((f) => [f.questionId, f]));
  const added = answers.filter((a) => a.skipped === false && answerText(a)).map((a): Fact => {
    const text = answerText(a);
    const old = before.get(a.question.id);
    return old && old.text === text ? old : {
      id: `a${a.question.id}`, roleId: a.question.roleId, text, source: "answer", confirmed: true, questionId: a.question.id,
    };
  });
  return [...facts.filter((f) => !f.questionId), ...added];
}

/** The only shape in which evidence is sent for drafting: confirmed facts. */
export const forDrafting = (s: Saved) => ({
  roles: s.roles.map(({ id, title, employer, years }) => ({ id, title, employer, years })),
  facts: s.facts.filter((f) => f.confirmed).map((f) => ({
    id: f.id, roleId: f.roleId, text: f.text,
    context: f.questionId ? s.answers.find((a) => a.question.id === f.questionId)?.question.question ?? null : null,
  })),
});

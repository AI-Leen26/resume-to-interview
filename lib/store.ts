import { currentChoices, withFixedOptions } from "./config/fixedQuestions";
import { withAnswerFacts } from "./flow";
import type { Saved } from "./types";

const KEY = "resume-to-interview";
const INVITE = "resume-to-interview-invite";

export const fresh = (): Saved => ({
  version: 1, screen: "welcome", questionIndex: 0, roles: [], facts: [], answers: [], valueProposition: null, cv: null, interviewPrep: null, jobSearch: null,
});

export function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s?.version === 1 && Array.isArray(s.roles) && Array.isArray(s.facts) && Array.isArray(s.answers)) {
      // Work saved before the choices changed picks up the current ones.
      const answers = (s as Saved).answers.map((a) => {
        const question = withFixedOptions(a.question);
        return question === a.question ? a : { ...a, question, choices: currentChoices(a.choices, question.options) };
      });
      return { ...fresh(), ...s, answers, facts: s.facts.some((f: { questionId?: string }) => f.questionId) ? withAnswerFacts(s.facts, answers) : s.facts };
    }
  } catch { /* unreadable: begin again */ }
  return fresh();
}

export function save(s: Saved): boolean {
  try {
    // Nothing worth keeping yet, or everything was just deleted: leave no trace.
    if (s.screen === "welcome" && !s.facts.length && !s.answers.length) { localStorage.removeItem(KEY); return true; }
    localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

/** Removes all of the candidate's work. The invite code is kept, so they can start again without the link. */
export function clearAll() {
  try { localStorage.removeItem(KEY); } catch { /* storage is blocked, so nothing was saved */ }
}

/** The invite code comes from the shared link: https://.../?invite=CODE */
export function readInvite(): string {
  const fromLink = new URLSearchParams(location.search).get("invite")?.trim();
  try {
    if (fromLink) localStorage.setItem(INVITE, fromLink);
    return fromLink || localStorage.getItem(INVITE) || "";
  } catch { return fromLink ?? ""; }
}

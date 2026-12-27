import type { z } from "zod";
import { limits } from "./config/ai";
import { withFixedOptions } from "./config/fixedQuestions";
import { isVagueAchievement, unsupportedNumbers } from "./evidence";
import type { CvResult, cvOut, ExtractResult, extractOut, InterviewResult, interviewOut, PropositionResult, propositionOut } from "./schemas";

/** Checks made in code on everything the AI returns, before the browser sees it. */

export function tidyExtract(raw: z.infer<typeof extractOut>, source: string): ExtractResult {
  const roleIds = new Map(raw.roles.map((r, i) => [r.id, `r${i + 1}`]));
  const factIds = new Map(raw.facts.map((f, i) => [f.id, `f${i + 1}`]));
  // A detail containing a number that is not in the CV is blanked, not repeated.
  const safe = (s: string) => (unsupportedNumbers(s, source).length ? "" : s.trim());
  const roles = raw.roles.map((r, i) => ({
    id: `r${i + 1}`, title: safe(r.title), employer: safe(r.employer), years: safe(r.years), scope: safe(r.scope),
  }));
  const facts = raw.facts.filter((f) => f.text.trim()).map((f) => ({
    id: factIds.get(f.id)!,
    roleId: roleIds.get(f.roleId ?? "") ?? null,
    text: f.text.trim(),
    unsupported: unsupportedNumbers(f.text, source),
  }));

  const asked = raw.questions
    // A figure in a question that the candidate never gave would put words in their mouth.
    .filter((q) => q.question.trim() && unsupportedNumbers(q.question, source).length === 0)
    .map((q) => {
      const options = [...new Set(q.options.map((o) => o.trim()).filter(Boolean))].slice(0, 6);
      const kind = q.kind === "options" && options.length >= 2 ? "options" as const : "text" as const;
      return withFixedOptions({
        ...q, kind, options: kind === "options" ? options : [],
        roleId: roleIds.get(q.roleId ?? "") ?? null,
        factId: factIds.get(q.factId ?? "") ?? null,
      });
    });

  // Safety net: a vague achievement always gets a question, even if the AI missed it.
  const covered = new Set(asked.map((q) => q.factId));
  // It also covers a vague line in the CV that the AI left out of its facts altogether.
  const missed = source.split(/\n+/).map((l) => l.replace(/^[\s\-•*]+/, "").trim())
    .filter((l) => l.length <= 300 && isVagueAchievement(l) &&
      !facts.some((f) => unsupportedNumbers(l, f.text).length === 0) && !asked.some((q) => unsupportedNumbers(l, q.question).length === 0))
    .map((text) => ({ id: null, roleId: null, text, unsupported: [] as string[] }));
  const extra = [...facts, ...missed]
    .filter((f) => !f.unsupported.length && !(f.id && covered.has(f.id)) && isVagueAchievement(f.text))
    .slice(0, 3)
    .map((f) => ({
      topic: "Achievement" as const,
      question: `You wrote “${f.text.replace(/\.$/, "")}”. What did that look like in real figures?`,
      why: "Boards want to see its size. Include the start figure, end figure, timescale, sector, type of client and what you personally did.",
      roleId: f.roleId, factId: f.id, kind: "text" as const, options: [], multiple: false,
    }));

  const challenges = asked.filter((q) => q.factId && q.topic === "Achievement");
  const rest = asked.filter((q) => !challenges.includes(q));
  const questions = [...challenges, ...extra, ...rest].slice(0, limits.questions).map((q, i) => ({ ...q, id: `q${i + 1}` }));
  return { roles, facts, questions };
}

type Known = { id: string; text: string }[];
const cite = (known: Known) => (c: { text: string; factIds: string[] }) => ({
  text: c.text.trim(),
  factIds: [...new Set(c.factIds)].filter((id) => known.some((f) => f.id === id)),
});

export function tidyProposition(raw: z.infer<typeof propositionOut>, facts: Known): PropositionResult {
  const fix = cite(facts);
  return {
    headline: fix(raw.headline),
    statement: fix({ text: raw.statement.sentences.slice(0, 3).map((s) => s.trim()).join(" "), factIds: raw.statement.factIds }),
    proofPoints: raw.proofPoints.map(fix).filter((p) => p.text).slice(0, 3),
  };
}

export function tidyCv(raw: z.infer<typeof cvOut>, facts: Known, roles: { id: string }[]): CvResult {
  const fix = cite(facts);
  const lines = (cs: { text: string; factIds: string[] }[], max: number) => cs.map(fix).filter((c) => c.text).slice(0, max);
  return {
    profile: fix(raw.profile),
    achievements: lines(raw.achievements, 5),
    history: roles.map((r) => ({
      roleId: r.id,
      bullets: lines(raw.history.filter((h) => h.roleId === r.id).flatMap((h) => h.bullets), 5),
    })),
    education: lines(raw.education, 8),
    needsInput: raw.needsInput
      .filter((n) => n.prompt.trim() && !unsupportedNumbers(n.prompt, facts.map((f) => f.text).join("\n")).length).slice(0, 6)
      .map((n) => ({ prompt: n.prompt.trim(), roleId: roles.some((r) => r.id === n.roleId) ? n.roleId : null })),
  };
}

export function tidyInterview(raw: z.infer<typeof interviewOut>, facts: Known): InterviewResult {
  const fix = cite(facts);
  return {
    requirements: raw.requirements.map(fix).filter((r) => r.text).slice(0, 10),
    questions: raw.questions.filter((q) => q.question.trim()).slice(0, 8).map((q) => ({
      question: q.question.trim(), why: q.why.trim(), prepare: q.prepare.trim(), thread: fix(q.thread),
      talkingPoints: q.talkingPoints.map(fix).filter((t) => t.text).slice(0, 4),
    })),
  };
}

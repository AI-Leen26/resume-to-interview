"use client";
import { useState } from "react";
import { forDrafting } from "@/lib/flow";
import type { PropositionResult } from "@/lib/schemas";
import type { Fact, Saved } from "@/lib/types";
import { useApp } from "../state";
import { Button, Card, Frame, Notice, Working } from "../ui";

export const toProposition = (r: PropositionResult): Saved["valueProposition"] => ({
  headline: { id: "headline", ...r.headline },
  statement: { id: "statement", ...r.statement },
  proofPoints: r.proofPoints.map((p, i) => ({ id: `p${i + 1}`, ...p })),
  approved: false,
});

export function Facts() {
  const { saved, update, go, call } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { facts, roles, answers } = saved;
  const count = facts.filter((f) => f.confirmed).length;

  const draft = async () => {
    if (!count) return setError("Tick at least one fact so there is evidence to work from.");
    if (saved.valueProposition) return go("proposition");
    setBusy(true); setError("");
    const res = await call<PropositionResult>("/api/proposition", { ...forDrafting(saved), previousHeadline: null });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    update({ valueProposition: toProposition(res.data), screen: "proposition" });
  };

  const groups: { key: string; title: string; facts: Fact[] }[] = [
    ...roles.map((r) => ({ key: r.id, title: [r.title, r.employer].filter(Boolean).join(", "), facts: facts.filter((f) => f.roleId === r.id) })),
    { key: "other", title: "Education and general", facts: facts.filter((f) => !roles.some((r) => r.id === f.roleId)) },
  ].filter((g) => g.facts.length);

  if (!facts.length) {
    return <Frame step={1} title="There is nothing here yet" intro="Add your track record first, then we can find your evidence."
      action={<Button onClick={() => go("start")}>Add my track record</Button>} />;
  }
  return (
    <Frame step={1} error={error} title="Is this right?" intro="Your proposition will use only the facts ticked here. Untick anything that is wrong or that you could not back up in an interview."
      onBack={() => (answers.length ? update({ screen: "questions", questionIndex: answers.length - 1 }) : go("start"))}
      action={busy ? <Working label="Drafting your value proposition" /> :
        <Button onClick={draft}>{error && count ? "Try again" : saved.valueProposition ? "Continue to my value proposition" : "Draft my value proposition"}</Button>}>
      {groups.map((g) => (
        <Card key={g.key}>
          <h2 className="text-lg font-semibold">{g.title}</h2>
          <ul className="mt-2 divide-y divide-line">
            {g.facts.map((f) => (
              <li key={f.id}>
                <label className="flex min-h-12 items-start gap-3.5 py-3">
                  <input type="checkbox" checked={f.confirmed} className="mt-1 size-5 shrink-0 accent-teal"
                    onChange={(e) => { const on = e.target.checked; update((s) => ({ facts: s.facts.map((x) => (x.id === f.id ? { ...x, confirmed: on } : x)) })); }} />
                  <span className="min-w-0">
                    {f.questionId && <span className="block text-muted">Your answer: {answers.find((a) => a.question.id === f.questionId)?.question.topic}</span>}
                    <span className={f.confirmed ? "" : "text-muted"}>{f.text}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </Frame>
  );
}

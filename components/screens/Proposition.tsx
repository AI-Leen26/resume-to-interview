"use client";
import { useEffect, useState } from "react";
import { market } from "@/lib/config/market";
import { checkClaim } from "@/lib/evidence";
import { forDrafting } from "@/lib/flow";
import type { CvResult, PropositionResult } from "@/lib/schemas";
import type { Claim, Cv, ValueProposition } from "@/lib/types";
import { useApp } from "../state";
import { Button, Card, ClaimEditor, Frame, NamesToHide, Notice, TextButton, Working } from "../ui";
import { toProposition } from "./Facts";

export const toCv = (r: CvResult): Cv => {
  let n = 0;
  const line = (c: { text: string; factIds: string[] }): Claim => ({ id: `c${++n}`, ...c });
  return {
    profile: line(r.profile), achievements: r.achievements.map(line),
    history: r.history.map((h) => ({ roleId: h.roleId, bullets: h.bullets.map(line) })),
    education: r.education.map(line), needsInput: r.needsInput, confirmed: false,
  };
};
export const cvRequest = (saved: Parameters<typeof forDrafting>[0], vp: ValueProposition) => {
  const plain = ({ text, factIds }: Claim) => ({ text, factIds });
  return {
    ...forDrafting(saved),
    proposition: { headline: plain(vp.headline), statement: plain(vp.statement), proofPoints: vp.proofPoints.map(plain) },
    skippedQuestions: saved.answers.filter((a) => a.skipped).map((a) => a.question.question),
  };
};

export function Proposition() {
  const { saved, update, go, call } = useApp();
  const vp = saved.valueProposition!;
  const facts = saved.facts;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<"" | "again" | "cv">("");
  const [error, setError] = useState("");
  const [failed, setFailed] = useState<"" | "again" | "cv">("");

  useEffect(() => { setError(""); setFailed(""); }, [vp]); // a fixed line clears the old message

  const change = (id: string, edit: (c: Claim) => Claim | null) => update((s) => {
    const v = s.valueProposition!;
    const one = (c: Claim) => (c.id === id ? edit(c) ?? c : c);
    return { valueProposition: { ...v, headline: one(v.headline), statement: one(v.statement),
      proofPoints: v.proofPoints.flatMap((p) => { const r = p.id === id ? edit(p) : p; return r ? [r] : []; }), approved: false } };
  });
  /** The candidate vouches for a line, so it becomes evidence in its own right. */
  const vouch = (c: Claim) => update((s) => {
    const fact = { id: `v${s.facts.length + 1}-${c.id}`, roleId: null, text: c.text, source: "answer" as const, confirmed: true };
    const v = s.valueProposition!;
    const one = (x: Claim) => (x.id === c.id ? { ...x, factIds: [...x.factIds, fact.id] } : x);
    return { facts: [...s.facts, fact], valueProposition: { ...v, headline: one(v.headline), statement: one(v.statement), proofPoints: v.proofPoints.map(one) } };
  });

  const again = async () => {
    setBusy("again"); setError(""); setFailed("");
    const res = await call<PropositionResult>("/api/proposition", { ...forDrafting(saved), previousHeadline: vp.headline.text });
    setBusy("");
    if (!res.ok) { setFailed("again"); return setError(res.message); }
    setEditing(false); update({ valueProposition: toProposition(res.data) });
  };

  const open = [checkClaim(vp.headline, facts, "all"), checkClaim(vp.statement, facts, "all"), ...vp.proofPoints.map((p) => checkClaim(p, facts))].filter((f) => f.length).length;
  const approve = async () => {
    setError(""); setFailed("");
    if (!vp.headline.text.trim() || !vp.statement.text.trim()) return setError("Your headline and statement both need some text.");
    if (open) return setError(`Please check the ${open === 1 ? "line" : `${open} lines`} marked “Check this line” first.`);
    const approved = { ...vp, approved: true };
    if (saved.cv) return update({ valueProposition: approved, screen: "cv" });
    setBusy("cv");
    const res = await call<CvResult>("/api/cv", cvRequest(saved, approved));
    setBusy("");
    if (!res.ok) { setFailed("cv"); return setError(res.message); }
    update({ valueProposition: approved, cv: toCv(res.data), screen: "cv" });
  };

  const props = (c: Claim) => ({ claim: c, facts, editing, onChange: (text: string) => change(c.id, (x) => ({ ...x, text })), onEvidence: () => vouch(c) });
  return (
    <Frame step={2} error={error} title="Your value proposition" intro={`This runs through your ${market.cv} and your interview. Make sure it sounds like you and that you would say it out loud.`} onBack={() => go("facts")}
      action={busy ? <Working label={busy === "cv" ? `Drafting your ${market.cv}` : "Finding a different angle"} /> :
        <Button onClick={failed === "again" ? again : approve}>{failed ? "Try again" : saved.cv ? `Approve and return to my ${market.cv}` : `Approve and draft my ${market.cv}`}</Button>}>
      {editing && <NamesToHide />}
      <Card className="border-ink">
        <ClaimEditor {...props(vp.headline)} label="Headline" scope="all" rows={2} className="font-display text-2xl leading-snug font-semibold text-teal sm:text-3xl" />
        <div className="mt-3"><ClaimEditor {...props(vp.statement)} label="Statement" scope="all" rows={7} className="text-lg" /></div>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Proof points</h2>
        <ol className="mt-3 space-y-5">
          {vp.proofPoints.map((p, i) => (
            <li key={p.id}><ClaimEditor {...props(p)} label={`Proof point ${i + 1}`} className="font-medium" onRemove={() => change(p.id, () => null)} /></li>
          ))}
          {Array.from({ length: Math.max(0, 3 - vp.proofPoints.length) }, (_, i) => (
            <li key={`gap${i}`}><Notice tone="warn"><strong>Needs your input.</strong> There is not enough evidence for this proof point yet. Go back and answer a question you skipped, or continue without it.</Notice></li>
          ))}
        </ol>
      </Card>
      {!busy && <div className="flex flex-wrap gap-3">
        <Button look="quiet" onClick={() => setEditing(!editing)}>{editing ? "Finish editing" : "Edit the wording"}</Button>
        <Button look="quiet" onClick={again}>Suggest a different angle</Button>
      </div>}
      {editing && !busy && <p className="text-muted">A different angle replaces the wording above, including your edits.</p>}
      {failed && !busy && <TextButton onClick={() => { setFailed(""); setError(""); }}>Keep what I have</TextButton>}
    </Frame>
  );
}

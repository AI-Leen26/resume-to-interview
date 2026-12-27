"use client";
import { useState } from "react";
import { checkClaim, unsupportedNumbers } from "@/lib/evidence";
import type { Claim, InterviewPrep } from "@/lib/types";
import { useApp } from "../state";
import { Button, Card, ClaimEditor, Frame, Notice, Working } from "../ui";
import { prepareInterview } from "./JobDescription";

const Gap = () => <span className="inline-block rounded-full bg-amber-bg px-3 font-medium text-amber-ink">Prepare for this gap</span>;

export function Interview() {
  const app = useApp();
  const { saved, update, go } = app;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const prep = saved.interviewPrep!, vp = saved.valueProposition!, facts = saved.facts;
  const known = [prep.jobDescription, ...facts.filter((f) => f.confirmed).map((f) => f.text)].join("\n");
  const evidenced = (ids: string[]) => facts.some((f) => f.confirmed && ids.includes(f.id));

  const stale = prep.headline !== vp.headline.text;
  const refresh = async () => {
    setBusy(true); setError("");
    const problem = await prepareInterview(app, prep.jobDescription);
    setBusy(false);
    if (problem) setError(problem);
  };

  const setQuestion = (id: string, fn: (q: InterviewPrep["questions"][number]) => InterviewPrep["questions"][number]) =>
    update((s) => ({ interviewPrep: { ...s.interviewPrep!, questions: s.interviewPrep!.questions.map((q) => (q.id === id ? fn(q) : q)) } }));
  /** The candidate vouches for a line, so it becomes evidence in its own right. */
  const vouch = (qid: string, c: Claim) => {
    const id = `v${facts.length + 1}-${c.id}`;
    const add = (x: Claim) => (x.id === c.id ? { ...x, factIds: [...x.factIds, id] } : x);
    update((s) => ({ facts: [...s.facts, { id, roleId: null, text: c.text, source: "answer", confirmed: true }] }));
    setQuestion(qid, (q) => ({ ...q, thread: add(q.thread), talkingPoints: q.talkingPoints.map(add) }));
  };

  const met = prep.requirements.filter((r) => evidenced(r.factIds)), gaps = prep.requirements.filter((r) => !evidenced(r.factIds));
  return (
    <Frame step={4} error={error} title="Prepare for your interview" onBack={() => go("cv")}
      intro="Eight questions you are likely to face, with talking points from your own evidence. Practise saying them in your own words."
      action={busy ? <Working label="Updating your interview questions" />
        : stale ? <Button onClick={refresh}>{error ? "Try again" : "Update my questions"}</Button>
          : <Button onClick={() => go("jobs")}>Search for jobs</Button>}>
      {stale && !busy && <Notice tone="warn">Your value proposition has changed since we prepared these. Update your questions so your answers match it.</Notice>}
      <Card className="border-ink">
        <h2 className="text-lg font-semibold">The thread through every answer</h2>
        <p className="mt-2 font-display text-xl leading-snug font-semibold text-teal">{vp.headline.text}</p>
      </Card>

      {prep.requirements.length > 0 && (
        <Card>
          <h2 className="text-xl font-semibold">What this role asks for</h2>
          {gaps.length > 0 && <>
            <h3 className="mt-4"><Gap /></h3>
            <p className="mt-1 text-muted">You have not confirmed any evidence for these.</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">{gaps.map((r, i) => <li key={i}>{r.text}</li>)}</ul>
          </>}
          {met.length > 0 && <>
            <h3 className="mt-5 font-semibold">You have evidence for</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">{met.map((r, i) => <li key={i}>{r.text}</li>)}</ul>
          </>}
        </Card>
      )}

      <h2 className="pt-3 text-2xl font-semibold">Likely questions</h2>
      <div className="space-y-3">
        {prep.questions.map((q, i) => {
          const gap = !q.talkingPoints.some((t) => evidenced(t.factIds));
          const check = q.talkingPoints.some((t) => checkClaim(t, facts).length) || checkClaim(q.thread, facts, "all").length > 0;
          const strange = unsupportedNumbers(`${q.question} ${q.why} ${q.prepare}`, known);
          const line = (c: Claim, label: string, scope: "cited" | "all", remove: () => void) => (
            <ClaimEditor claim={c} label={label} scope={scope} facts={facts} editing={false} onChange={() => {}} onEvidence={() => vouch(q.id, c)} onRemove={remove} />);
          return (
            <details key={q.id} open={i === 0} className="group rounded-lg border border-line bg-white">
              <summary className="flex list-none items-start gap-3 p-5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <h3 className="text-lg leading-snug font-semibold">{i + 1}. {q.question}</h3>
                  {(gap || check) && <span className="mt-2 flex flex-wrap gap-2">
                    {gap && <Gap />}
                    {check && !gap && <span className="rounded-full bg-amber-bg px-3 font-medium text-amber-ink">Has a line to check</span>}
                  </span>}
                </span>
                <span aria-hidden className="mt-1 text-teal transition-transform group-open:rotate-180">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 8l5 5 5-5" /></svg>
                </span>
              </summary>
              <div className="space-y-5 border-t border-line p-5">
                {strange.length > 0 && <Notice tone="warn">Check this question. It mentions {strange.join(", ")}, which is not in the job description or your evidence.</Notice>}
                {q.why && <div><h4 className="font-semibold">Why they may ask</h4><p className="mt-1 text-muted">{q.why}</p></div>}
                {q.talkingPoints.length > 0 && <div>
                  <h4 className="font-semibold">Talking points</h4>
                  <ul className="mt-2 space-y-3">{q.talkingPoints.map((t, n) => (
                    <li key={t.id}>{line(t, `Talking point ${n + 1}`, "cited", () => setQuestion(q.id, (x) => ({ ...x, talkingPoints: x.talkingPoints.filter((y) => y.id !== t.id) })))}</li>))}</ul>
                </div>}
                {(gap || q.prepare) && <div>
                  <h4 className="font-semibold">{gap ? "Prepare for this gap" : "Before the interview"}</h4>
                  <p className="mt-1">{q.prepare || "You have not confirmed any evidence for this yet. Think of a real example before the interview, and be straightforward if you do not have one."}</p>
                </div>}
                {q.thread.text && <div className="border-l-2 border-teal pl-4">
                  <h4 className="font-semibold">Bring it back to your proposition</h4>
                  <div className="mt-1">{line(q.thread, "Link to your proposition", "all", () => setQuestion(q.id, (x) => ({ ...x, thread: { ...x.thread, text: "" } })))}</div>
                </div>}
              </div>
            </details>
          );
        })}
      </div>
      <Button look="quiet" className="w-full sm:w-auto" onClick={() => go("job")}>Use a different job description</Button>
    </Frame>
  );
}

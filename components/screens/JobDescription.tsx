"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { redact } from "@/lib/anonymise";
import { limits } from "@/lib/config/ai";
import { market } from "@/lib/config/market";
import { forDrafting } from "@/lib/flow";
import { FileProblem, readFile } from "@/lib/readFile";
import type { InterviewResult } from "@/lib/schemas";
import { useApp } from "../state";
import { TextCheck } from "../TextCheck";
import { Button, Card, Field, Frame, NamesToHide, Working } from "../ui";
import { cvRequest } from "./Proposition";

type App = ReturnType<typeof useApp>;

/** Asks for the questions and saves them. Returns a message if it fails. The text must already be checked. */
export async function prepareInterview({ saved, call, update }: App, jobDescription: string): Promise<string | null> {
  const { proposition } = cvRequest(saved, saved.valueProposition!);
  const res = await call<InterviewResult>("/api/interview", { ...forDrafting(saved), proposition, jobDescription });
  if (!res.ok) return res.message;
  if (!res.data.questions.length) return "We could not prepare questions from that text. Check that it describes a job, then try again.";
  update({
    screen: "interview",
    interviewPrep: { jobDescription, headline: saved.valueProposition!.headline.text, requirements: res.data.requirements, questions: res.data.questions.map((q, i) => ({
      ...q, id: `i${i + 1}`, thread: { ...q.thread, id: `i${i + 1}t` }, talkingPoints: q.talkingPoints.map((t, n) => ({ ...t, id: `i${i + 1}p${n + 1}` })) })) },
  });
  return null;
}

/** The unchecked text lives in this screen's memory only, so a refresh clears it. */
export function JobDescription() {
  const app = useApp();
  const { saved, go, redactor, setRedactor } = app;
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const live = useDeferredValue(redactor);
  const result = useMemo(() => (checking ? redact(text, live) : ""), [checking, text, live]);
  useEffect(() => { setError(""); setFailed(false); }, [redactor, text]);

  const choose = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try { setText(await readFile(f)); setChecking(true); }
    catch (e) { setError(e instanceof FileProblem ? e.message : "We could not read that file. Please paste the text instead."); }
    setReading(false);
  };
  const back = () => go(saved.interviewPrep ? "interview" : "cv");

  if (!checking) {
    return (
      <Frame key="add" step={4} error={error} title="Add the job description" onBack={back}
        intro="We use it to work out the questions you are likely to face. Paste the full text or choose a file. It is read on your device, and you check it before anything is sent."
        action={<Button disabled={reading} onClick={() => {
          if (text.replace(/\s/g, "").length < 40) return setError("Please paste the full job description, or choose a file.");
          setChecking(true);
        }}>Check for identifying details</Button>}>
        <Field label="Job description" rows={12} value={text} onChange={setText} />
        <input ref={file} type="file" className="hidden" tabIndex={-1} aria-hidden accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        <Button look="quiet" className="w-full sm:w-auto" disabled={reading} onClick={() => file.current?.click()}>{reading ? "Reading your file" : "Choose a PDF or Word file"}</Button>
      </Frame>
    );
  }

  const send = async () => {
    const jobDescription = redact(text, redactor);
    setError(""); setFailed(false);
    if (jobDescription.length > limits.jobChars) return setError("That is longer than this test version can handle. Go back and keep only the role, responsibilities and requirements.");
    setBusy(true);
    const problem = await prepareInterview(app, jobDescription);
    setBusy(false);
    if (problem) { setFailed(true); setError(problem); }
  };

  return (
    <Frame key="check" step={4} error={error} title="Check the job description" onBack={() => setChecking(false)}
      intro="We have already replaced emails, phone numbers, web links, street addresses and postcodes. Nothing leaves your device until you press the button below."
      action={busy ? <Working label="Preparing your interview questions" /> : <Button onClick={send}>{failed ? "Try again" : "I’ve checked this"}</Button>}>
      <Card>
        <Field label="Hiring company (optional)" hint={`Add it to hide it. Like your own details, it is never saved or sent. Leave it blank if the job does not reveal who you or your clients are.`}
          value={redactor.hiring ?? ""} onChange={(hiring) => setRedactor({ ...redactor, hiring })} />
      </Card>
      <NamesToHide />
      <TextCheck result={result} dates={false} />
      <p className="text-muted">We send this with the evidence you confirmed and your approved value proposition. Your {market.cv} file is not sent.</p>
    </Frame>
  );
}

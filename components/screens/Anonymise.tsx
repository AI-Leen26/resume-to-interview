"use client";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { redact } from "@/lib/anonymise";
import { market } from "@/lib/config/market";
import { tooLong } from "@/lib/readFile";
import type { ExtractResult } from "@/lib/schemas";
import { useApp } from "../state";
import { TextCheck } from "../TextCheck";
import { Button, Card, Field, Frame, Notice, TextButton, Working } from "../ui";

export function Anonymise() {
  const { draft, setDraft, redactor, setRedactor, go, call, update } = useApp();
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const [tried, setTried] = useState(false);
  const raw = draft?.text ?? "";
  const live = useDeferredValue(redactor);
  const result = useMemo(() => redact(raw, live), [raw, live]);

  useEffect(() => { setError(""); setFailed(false); }, [redactor]);

  if (!raw) {
    return (
      <Frame key="paste" step={0} title={`Paste your ${market.cv} text`} onBack={() => { setDraft(null); go("start"); }}
        intro={`Open your ${market.cv}, select all the text, copy it, then paste it here. It stays on your device until you have checked it.`}
        action={<Button onClick={() => {
          if (paste.replace(/\s/g, "").length < 40) return setError(`Please paste the full text of your ${market.cv} first.`);
          setError(""); setDraft({ text: paste, origin: "cv" });
        }}>Check for identifying details</Button>}>
        {draft?.problem && <Notice tone="warn" live>{draft.problem}</Notice>}
        <Field label={`Your ${market.cv} text`} rows={12} value={paste} onChange={setPaste} error={error} />
      </Frame>
    );
  }

  const scratch = draft?.origin === "scratch";
  const needName = !scratch && redactor.name.trim().length < 2;
  const needEmployer = !scratch && !redactor.employers.some((e) => e.trim().length > 1);
  const nameMissing = !needName && redactor.name.trim() !== "" && !scratch && !result.includes("[Name]");
  const lost = redactor.employers.filter((e, i) => e.trim().length > 1 && !scratch && !result.includes(`[Employer ${i + 1}]`));

  const send = async () => {
    setTried(true); setError(""); setFailed(false);
    if (needName || needEmployer) return setError("Please add your name and at least one employer above, so we can remove them.");
    const text = redact(raw, redactor);
    const long = tooLong(text);
    if (long) return setError(long);
    setBusy(true);
    const res = await call<ExtractResult>("/api/extract", { text });
    setBusy(false);
    if (!res.ok) { setFailed(true); return setError(res.message); }
    const { roles, facts, questions } = res.data;
    if (!facts.length) return setError("We could not find any career facts in that text. Go back and add a little more detail.");
    update({
      roles, questionIndex: 0, valueProposition: null, cv: null, interviewPrep: null, jobSearch: null,
      facts: facts.map(({ unsupported, ...f }) => ({ ...f, source: "cv" as const, confirmed: unsupported.length === 0 })),
      answers: questions.map((question) => ({ question, choices: [], text: "", skipped: null })),
      screen: questions.length ? "questions" : "facts",
    });
    setDraft(null);
  };

  return (
    <Frame key="check" step={0} error={error} title="Remove identifying details" onBack={() => { setDraft(scratch ? draft : null); go("start"); }}
      intro="We have already replaced emails, phone numbers, web links, street addresses and postcodes. Nothing leaves your device until you press the button below."
      action={busy ? <Working label="Finding your evidence and the gaps" /> : <Button onClick={send}>{failed ? "Try again" : "I’ve checked this"}</Button>}>
      <Card className="space-y-5">
        <Field label={scratch ? "Your name (optional)" : "Your full name"} value={redactor.name} onChange={(name) => setRedactor({ ...redactor, name })}
          error={tried && needName ? "Enter your name so we can remove it." : undefined} />
        {nameMissing && <p className="text-amber-ink">We could not find that name in the text. Check the spelling.</p>}
        <fieldset className="space-y-4">
          <legend className="font-semibold">Employer names{scratch ? " (optional)" : ""}</legend>
          <p className="mt-0 text-muted">Add short forms or former names after a comma, such as “Example Group, EGL”.</p>
          {redactor.employers.map((e, i) => (
            <Field key={i} label={`Employer ${i + 1}`} value={e} error={tried && needEmployer && i === 0 ? "Enter at least one employer." : undefined}
              onChange={(v) => setRedactor({ ...redactor, employers: redactor.employers.map((x, n) => (n === i ? v : x)) })} />
          ))}
          <TextButton onClick={() => setRedactor({ ...redactor, employers: [...redactor.employers, ""] })}>Add another employer</TextButton>
        </fieldset>
        {lost.length > 0 && <p className="text-amber-ink">Not found in the text: {lost.join("; ")}. Check the spelling.</p>}
        <p className="text-muted">These names stay in this page’s memory only. They are never saved or sent.</p>
      </Card>

      <TextCheck result={result} />
    </Frame>
  );
}

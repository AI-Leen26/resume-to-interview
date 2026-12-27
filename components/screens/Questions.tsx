"use client";
import { useEffect, useId, useState } from "react";
import { meaningOf } from "@/lib/config/businessContext";
import { SALES_STYLE, shareProblem } from "@/lib/config/salesStyle";
import { withAnswerFacts } from "@/lib/flow";
import type { Answer } from "@/lib/types";
import { SalesStyles } from "../SalesStyles";
import { useApp } from "../state";
import { Button, Field, Frame, NamesToHide } from "../ui";

/** What makes a strong answer, so the question itself can stay short. */
const INCLUDE: Record<string, string[]> = {
  Achievement: ["Start figure and end figure", "How long it took", "Sector and type of client", "What you did personally"],
  Leadership: ["Where things stood at the start", "Who resisted, and why", "What you did", "What changed as a result"],
};

export function Questions() {
  const { saved, update, go, clean } = useApp();
  const index = Math.min(saved.questionIndex, saved.answers.length - 1);
  const answer = saved.answers[index];
  const q = answer.question;
  const [choices, setChoices] = useState(answer.choices);
  const [shares, setShares] = useState(answer.shares ?? {});
  const [text, setText] = useState(answer.text);
  const sales = q.topic === SALES_STYLE;
  const [error, setError] = useState("");
  const group = useId();
  useEffect(() => { setChoices(answer.choices); setShares(answer.shares ?? {}); setText(answer.text); setError(""); }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const role = saved.roles.find((r) => r.id === q.roleId);
  const last = index === saved.answers.length - 1;

  // Every typed answer is cleaned before it is saved or sent.
  const store = (change: Partial<Answer>, to: number) => update((s) => {
    const answers = s.answers.map((a, i) => (i === index ? { ...a, choices, text: clean(text).trim(), ...(sales ? { shares: Object.fromEntries(choices.map((c) => [c, shares[c] ?? ""])) } : {}), ...change } : a));
    return to >= answers.length
      ? { answers, facts: withAnswerFacts(s.facts, answers), screen: "facts" as const }
      : { answers, questionIndex: Math.max(0, to) };
  });
  const next = () => {
    if (!choices.length && !text.trim()) return setError(q.kind === "options" ? "Choose an option, add some detail, or skip this question." : "Type an answer, or skip this question.");
    const wrong = sales && shareProblem(choices, shares);
    if (wrong) return setError(wrong);
    store({ skipped: false }, index + 1);
  };
  const skip = () => store({ skipped: true, choices: [], text: "", ...(sales ? { shares: {} } : {}) }, index + 1);
  const back = () => {
    if (index === 0) return go("start");
    if (sales && shareProblem(choices, shares)) return store({ skipped: null }, index - 1);
    store({ skipped: choices.length || text.trim() ? false : answer.skipped }, index - 1);
  };

  const progress = (
      <div>
        <p className="font-medium" id={`${group}p`}>Question {index + 1} of {saved.answers.length}{role?.title ? `, about your role as ${role.title}` : ""}</p>
        <div role="progressbar" aria-labelledby={`${group}p`} aria-valuemin={0} aria-valuemax={saved.answers.length} aria-valuenow={index + 1} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-teal" style={{ width: `${((index + 1) / saved.answers.length) * 100}%` }} />
        </div>
      </div>
  );
  const include = q.kind === "text" ? INCLUDE[q.topic] : undefined;
  return (
    <Frame key={index} step={1} error={error} title={q.question} intro={q.why} onBack={back} above={progress} action={<>
      <Button onClick={next}>{last ? "Save and check my evidence" : "Save and continue"}</Button>
      <Button look="quiet" onClick={skip}>Skip</Button></>}>
      {sales && <SalesStyles choices={choices} shares={shares} onChange={(c, s) => { setChoices(c); setShares(s); setError(""); }} />}
      {q.kind === "options" && !sales && (
        <fieldset>
          <legend className="font-semibold">{q.multiple ? "Choose all that apply" : "Choose one"}</legend>
          <div className="mt-2 space-y-2.5">
            {q.options.map((o) => {
              const on = choices.includes(o);
              const meaning = meaningOf(q.topic, o);
              return (
                <label key={o} className={`flex min-h-14 items-center gap-3.5 rounded-lg border bg-white px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal ${on ? "border-teal ring-1 ring-teal" : "border-field"}`}>
                  <input type={q.multiple ? "checkbox" : "radio"} name={group} checked={on} className="size-5 shrink-0 accent-teal"
                    onChange={() => setChoices(q.multiple ? (on ? choices.filter((c) => c !== o) : [...choices, o]) : [o])} />
                  <span className="min-w-0">
                    <span className={meaning ? "block font-semibold" : ""}>{o}</span>
                    {meaning && <span className="block text-muted">{meaning}</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {include && (
        <div>
          <h2 className="font-semibold">Include what you can</h2>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">{include.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <Field label={q.kind === "options" ? "Add detail (optional)" : "Your answer"} rows={q.kind === "options" ? 3 : 7} value={text} onChange={setText}
        hint={q.kind === "options" ? "Use this if none of the options fit." : "Rough notes are fine. Leave out names, and only give figures you can stand behind."} />
      <NamesToHide />
    </Frame>
  );
}

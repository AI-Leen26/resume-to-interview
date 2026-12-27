"use client";
import { useRef, useState } from "react";
import { emptyRedactor } from "@/lib/anonymise";
import { market } from "@/lib/config/market";
import { FileProblem, readFile } from "@/lib/readFile";
import { sample } from "@/lib/sample";
import { blankRole, useApp } from "../state";
import { Button, Card, Field, Frame, Notice, TextButton } from "../ui";

export function Start() {
  const { go, setDraft, setRedactor, scratch, setScratch, draft } = useApp();
  const [mode, setMode] = useState<"choose" | "scratch">(draft?.origin === "scratch" ? "scratch" : "choose");
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const begin = (text: string, origin: "cv" | "scratch" | "sample", issue?: string) => {
    setRedactor(origin === "sample" ? { ...emptyRedactor(), name: sample.name, employers: [...sample.employers] } : emptyRedactor());
    setDraft({ text, origin, problem: issue });
    go("anonymise");
  };

  const choose = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try { begin(await readFile(f), "cv"); }
    catch (e) { begin("", "cv", e instanceof FileProblem ? e.message : "We could not read that file. Please paste the text instead."); }
  };

  if (mode === "scratch") {
    const set = (i: number, k: "title" | "employer" | "years" | "scope") => (v: string) =>
      setScratch(scratch.map((r, n) => (n === i ? { ...r, [k]: v } : r)));
    const submit = () => {
      const used = scratch.filter((r) => Object.values(r).some((v) => v.trim()));
      if (!used.length || used.some((r) => !r.title.trim() || !r.scope.trim())) {
        return setProblem("Please give each role a job title and one line on scope.");
      }
      begin(used.map((r, i) => [
        `Role ${i + 1}: ${r.title.trim()}`, `Employer: ${r.employer.trim() || "not given"}`,
        `Years: ${r.years.trim() || "not given"}`, `Scope: ${r.scope.trim()}`].join("\n")).join("\n\n"), "scratch");
    };
    return (
      <Frame key="scratch" step={0} error={problem} title="Your recent roles" intro="Start with your current or latest role. Add up to three. Describe the employer rather than naming them."
        onBack={() => { setMode("choose"); setProblem(""); }} action={<Button onClick={submit}>Check for identifying details</Button>}>
        {scratch.map((r, i) => (
          <Card key={i} aria-label={`Role ${i + 1}`} className="space-y-4">
            <h2 className="text-lg font-semibold">{i === 0 ? "Latest role" : `Role ${i + 1}`}</h2>
            <Field label="Job title" value={r.title} onChange={set(i, "title")} />
            <Field label="Type of employer" hint="For example: a private equity-backed software firm" value={r.employer} onChange={set(i, "employer")} />
            <Field label="Years" hint="For example: 2019 to present" value={r.years} onChange={set(i, "years")} />
            <Field label="Scope, in one line" hint="What you were responsible for, with any figures you know" rows={3} value={r.scope} onChange={set(i, "scope")} />
            {scratch.length > 1 && <TextButton onClick={() => setScratch(scratch.filter((_, n) => n !== i))}>Remove this role</TextButton>}
          </Card>
        ))}
        {scratch.length < 3 && <Button look="quiet" className="w-full sm:w-auto" onClick={() => setScratch([...scratch, blankRole()])}>Add another role</Button>}
      </Frame>
    );
  }

  const choice = "block w-full rounded-lg border border-line bg-white p-6 text-left transition-colors hover:border-teal disabled:opacity-60";
  return (
    <Frame key="choose" step={0} title="Where would you like to start?" onBack={() => go("welcome")}>
      <input ref={file} type="file" className="hidden" tabIndex={-1} aria-hidden accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" className={choice} disabled={reading} onClick={() => file.current?.click()}>
        <span className="block font-display text-xl font-semibold text-teal">{reading ? "Reading your file" : `Upload my ${market.cv}`}</span>
        <span className="mt-1 block text-muted">PDF or Word, up to 4 MB. The file is read on your device and is never uploaded.</span>
      </button>
      <button type="button" className={choice} disabled={reading} onClick={() => setMode("scratch")}>
        <span className="block font-display text-xl font-semibold text-teal">Start from scratch</span>
        <span className="mt-1 block text-muted">Tell us about up to three recent roles.</span>
      </button>
      <TextButton disabled={reading} onClick={() => begin(sample.text, "sample")}>Try a sample candidate</TextButton>
      <p role="status" className="sr-only">{reading ? "Reading your file" : ""}</p>
    </Frame>
  );
}

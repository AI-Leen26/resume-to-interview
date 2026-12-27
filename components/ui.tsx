"use client";
import { useEffect, useId, useRef, useState } from "react";
import { redactDeep } from "@/lib/anonymise";
import { checkClaim } from "@/lib/evidence";
import type { Claim, Fact } from "@/lib/types";
import { useApp } from "./state";

const base = "inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-center font-semibold transition-colors disabled:opacity-60";
const looks = {
  main: "bg-teal text-white hover:bg-teal-dark",
  quiet: "border border-field bg-white text-ink hover:border-teal hover:text-teal",
  danger: "bg-danger text-white hover:brightness-90",
  mint: "bg-mint text-ink hover:bg-white",
};
export const buttonClass = (look: keyof typeof looks = "main") => `${base} ${looks[look]}`;
export function Button({ look = "main", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return <button type="button" className={`${buttonClass(look)} ${className}`} {...p} />;
}
export const TextButton = ({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button type="button" className={`inline-flex min-h-11 items-center font-semibold text-teal underline decoration-1 underline-offset-4 hover:text-teal-dark ${className}`} {...p} />;

export const Card = ({ className = "", ...p }: React.HTMLAttributes<HTMLElement>) =>
  <section className={`rounded-lg border border-line bg-white p-5 sm:p-6 ${className}`} {...p} />;

const input = "mt-1.5 block w-full rounded-md border border-field bg-white px-3.5 py-3 text-base placeholder:text-field";
type FieldProps = { label: string; hint?: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; hideLabel?: boolean; autoComplete?: string; error?: string };
export function Field({ label, hint, value, onChange, rows, placeholder, hideLabel, autoComplete = "off", error }: FieldProps) {
  const id = useId();
  const about = [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined;
  const props = { id, value, placeholder, autoComplete, "aria-describedby": about, "aria-invalid": error ? true : undefined, className: input,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) };
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "font-semibold"}>{label}</label>
      {hint && <p id={`${id}h`} className="text-muted">{hint}</p>}
      {rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />}
      {error && <p id={`${id}e`} className="mt-1.5 font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Notice({ tone = "info", children, live }: { tone?: "info" | "warn" | "error"; children: React.ReactNode; live?: boolean }) {
  const tones = { info: "border-teal bg-white", warn: "border-amber-ink bg-amber-bg text-amber-ink", error: "border-danger bg-white" };
  return <div role={live ? "alert" : undefined} className={`rounded-md border-l-4 px-4 py-3 ${tones[tone]}`}>{children}</div>;
}

const STEPS = ["Your record", "Questions", "Proposition", "CV", "Interview", "Jobs"];

/** The frame for every working screen: header, thread, content, and one main button in thumb reach. */
export function Frame({ step, title, intro, children, action, onBack, wide, error, above }: {
  step: number; title: string; intro?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; onBack?: () => void; wide?: boolean; error?: string;
  /** Shown before the title. Its presence also gives a smaller title and buttons side by side. */
  above?: React.ReactNode;
}) {
  const { canSave } = useApp();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }, [title]);
  const width = wide ? "max-w-[860px]" : "max-w-[720px]";
  return (
    <div className="screen-only flex min-h-dvh flex-col">
      <header className="on-dark bg-ink text-white">
        <div className={`mx-auto w-full px-5 ${width}`}>
          <div className="flex min-h-16 items-center justify-between gap-3"><Logo /></div>
          <ol className="flex gap-1.5 pb-4" aria-label="Your progress">
            {STEPS.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined} className="flex-1">
                <span className={`block h-1 rounded-full ${i <= step ? "bg-mint" : "bg-white/25"}`} />
                <span className={i === step ? "mt-1.5 block whitespace-nowrap text-sm font-medium text-mint" : "sr-only"}>{s}{i < step ? " (done)" : ""}</span>
              </li>
            ))}
          </ol>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-5 pt-6 pb-10 ${width}`}>
        {onBack && <TextButton onClick={onBack} className="mb-2">Back</TextButton>}
        {above && <div className="mb-5">{above}</div>}
        <h1 ref={heading} tabIndex={-1} className={`font-semibold ${above ? "text-2xl leading-snug sm:text-3xl" : "text-[1.75rem] leading-tight sm:text-4xl"}`}>{title}</h1>
        {intro && <p className="mt-3 max-w-[60ch] text-muted">{intro}</p>}
        {!canSave && <div className="mt-5"><Notice tone="warn">This browser is blocking saved data, so your work will be lost if you close or refresh this page.</Notice></div>}
        <div className="mt-6 space-y-5">{children}</div>
        <DeleteData />
      </main>
      {action && (
        <div className="sticky bottom-0 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]">
          {error && <div className={`mx-auto w-full px-5 pt-3 ${width}`}><Notice tone="error" live>{error}</Notice></div>}
          <div className={`mx-auto flex w-full gap-2 px-5 py-3 sm:flex-row-reverse sm:justify-start sm:gap-3 ${above ? "flex-row-reverse [&>button:first-child]:flex-1 sm:[&>button:first-child]:flex-none" : "flex-col"} ${width}`}>{action}</div>
        </div>
      )}
    </div>
  );
}

export const Logo = () => (
  <>
    <span className="font-display text-lg font-semibold">AG <span className="text-mint">Hackathon</span></span>
    <span className="rounded-full border border-mint/60 px-3 py-0.5 text-sm text-mint">Test version</span>
  </>
);

export function DeleteData() {
  const { deleteEverything } = useApp();
  const [asking, setAsking] = useState(false);
  return (
    <div className="mt-12 border-t border-line pt-4">
      {!asking ? <TextButton onClick={() => setAsking(true)}>Delete my data</TextButton> : (
        <div role="group" aria-label="Delete my data">
          <p className="font-semibold">Delete your CV details, answers and everything made from them? This cannot be undone. Only your invite code stays saved in this browser.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button look="danger" onClick={deleteEverything}>Yes, delete my data</Button>
            <Button look="quiet" autoFocus onClick={() => setAsking(false)}>Keep my data</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Shown in place of the button while the AI works. */
export function Working({ label }: { label: string }) {
  return (
    <div role="status" className="flex-1 py-1.5">
      <p className="font-semibold">{label}</p>
      <p className="text-muted">This can take a minute. Please keep this page open.</p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line"><div className="drawing h-full bg-teal" /></div>
    </div>
  );
}

/** An editable line with its evidence and any warnings. */
export function ClaimEditor({ claim, label, scope = "cited", facts, editing, onChange, onEvidence, onRemove, className = "", rows = 3 }: {
  claim: Claim; label: string; scope?: "cited" | "all"; facts: Fact[]; editing: boolean;
  onChange: (text: string) => void; onEvidence: () => void; onRemove?: () => void; className?: string; rows?: number;
}) {
  const { clean } = useApp();
  const [text, setText] = useState(claim.text);
  const base = useRef(claim.text);
  const now = useRef({ text, claim, clean, onChange });
  now.current = { text, claim, clean, onChange };
  useEffect(() => { base.current = claim.text; setText(claim.text); }, [claim.text]);
  const commit = () => {
    const n = now.current;
    const cleaned = n.clean(n.text);
    // If the line was replaced meanwhile (a new draft), the old typing must not overwrite it.
    if (n.claim.text === base.current && cleaned !== n.claim.text) n.onChange(cleaned);
  };
  // Leaving the box saves it; so does closing the editor or moving to another screen.
  useEffect(() => (editing ? commit : undefined), [editing]);
  const flags = checkClaim(claim, facts, scope);
  const cited = facts.filter((f) => f.confirmed && claim.factIds.includes(f.id));
  return (
    <div>
      {editing ? (
        <div onBlur={() => { commit(); setText(clean(text)); }}>
          <Field label={label} value={text} onChange={setText} rows={rows} />
        </div>
      ) : <p className={className}>{claim.text}</p>}
      {flags.length > 0 && (
        <div className="mt-2"><Notice tone="warn">
          <p className="font-semibold">Check this line</p>
          {flags.map((f) => <p key={f.message}>{f.message}</p>)}
          <div className="mt-1 flex flex-wrap gap-x-5">
            <button type="button" onClick={onEvidence} className="min-h-11 font-semibold underline underline-offset-4">It’s accurate, I can evidence it</button>
            {onRemove && <button type="button" onClick={onRemove} className="min-h-11 font-semibold underline underline-offset-4">Remove this line</button>}
          </div>
        </Notice></div>
      )}
      <div className="flex flex-wrap items-start gap-x-5">
        {cited.length > 0 && (
          <details className="min-w-0 flex-1">
            <summary className="min-h-11 py-2 text-teal underline decoration-1 underline-offset-4">Evidence behind this</summary>
            <ul className="mb-2 space-y-2 border-l-2 border-teal pl-3.5">
              {cited.map((f) => <li key={f.id} className="text-muted"><span className="font-medium text-ink">{f.source === "cv" ? "From your record" : "From your answer"}:</span> {f.text}</li>)}
            </ul>
          </details>
        )}
        {editing && onRemove && flags.length === 0 && <TextButton onClick={onRemove}>Remove</TextButton>}
      </div>
    </div>
  );
}

/** Real names are never saved, so after a refresh we ask for them again before any more typing. */
export function NamesToHide() {
  const { redactor, setRedactor, update } = useApp();
  const [name, setName] = useState("");
  const [employers, setEmployers] = useState("");
  if (redactor.name.trim() || redactor.employers.some((e) => e.trim())) return null;
  const apply = () => {
    const next = { ...redactor, name, employers: employers.split("\n") };
    setRedactor(next);
    update((s) => redactDeep(s, next)); // also cleans anything typed since the refresh
  };
  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-semibold">Names we should hide</h2>
      <p className="text-muted">We never save real names, so a refresh clears them. Add them again so we can remove them if you type them here.</p>
      <Field label="Your full name" value={name} onChange={setName} />
      <Field label="Employer names" hint="One per line, latest first" rows={3} value={employers} onChange={setEmployers} />
      <Button look="quiet" disabled={!name.trim() && !employers.trim()} onClick={apply}>Hide these names</Button>
    </Card>
  );
}

"use client";
import { useId } from "react";
import { RANKS, salesStyles } from "@/lib/config/salesStyle";
import { TextButton } from "./ui";

/** Choose a primary then a secondary source of results, each with a rough share of revenue. */
export function SalesStyles({ choices, shares, onChange }: {
  choices: string[]; shares: Record<string, string>; onChange: (choices: string[], shares: Record<string, string>) => void;
}) {
  const id = useId();
  const full = choices.length === RANKS.length;
  return (
    <fieldset>
      <legend className="font-semibold">Choose your primary source, then your secondary</legend>
      <p className="text-muted" role="status">
        {full ? "You have chosen both. Untick one to change it." : choices.length ? "Now choose your secondary source, or continue with one." : "The first one you tap is your primary source."}
      </p>
      {full && <TextButton onClick={() => onChange([...choices].reverse(), shares)}>Swap primary and secondary</TextButton>}
      <div className="mt-2 space-y-2.5">
        {salesStyles.map((s, i) => {
          const rank = choices.indexOf(s.label);
          const on = rank >= 0, off = full && !on;
          return (
            <div key={s.label} className={`rounded-lg border bg-white has-[input[type=checkbox]:focus-visible]:outline-3 has-[input[type=checkbox]:focus-visible]:outline-offset-2 has-[input[type=checkbox]:focus-visible]:outline-teal ${on ? "border-teal ring-1 ring-teal" : off ? "border-line" : "border-field"}`}>
              <label className={`flex items-start gap-3.5 px-4 py-3 ${off ? "cursor-not-allowed" : ""}`}>
                <input type="checkbox" checked={on} disabled={off} className="mt-1 size-5 shrink-0 accent-teal"
                  onChange={() => onChange(on ? choices.filter((c) => c !== s.label) : [...choices, s.label], shares)} />
                <span className="min-w-0">
                  {on && <span className="mb-1 inline-block rounded-full bg-teal px-3 text-white">{RANKS[rank]}</span>}
                  <span className="block font-semibold">{s.label}</span>
                  <span className="block"><span className="font-medium text-teal">{s.profile}</span>{s.inShort && `: ${s.inShort}`}</span>
                  <span className="block text-muted">{s.focus}</span>
                </span>
              </label>
              {on && (
                <div className="border-t border-line px-4 py-3">
                  <label htmlFor={`${id}${i}`} className="font-medium">Roughly what share of your revenue came from this?</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input id={`${id}${i}`} type="text" inputMode="numeric" autoComplete="off" maxLength={3} value={shares[s.label] ?? ""} aria-describedby={`${id}${i}h`}
                      onChange={(e) => onChange(choices, { ...shares, [s.label]: e.target.value.replace(/\D/g, "") })}
                      className="w-24 rounded-md border border-field bg-white px-3.5 py-3 text-base" />
                    <span aria-hidden>%</span>
                  </div>
                  <p id={`${id}${i}h`} className="mt-1 text-muted">An approximate percentage is fine. Leave it blank if you don’t know.</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

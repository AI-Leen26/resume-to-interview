"use client";
import { useId, useMemo, useRef, useState } from "react";
import { countExactDates, isPlaceholder, possibleNames, redact } from "@/lib/anonymise";
import { useApp } from "./state";
import { Button, Card, Notice, TextButton } from "./ui";

const DESCRIPTIONS = ["a tier 1 automotive manufacturer", "a FTSE 100 retailer", "a global bank", "a public sector body",
  "a private equity-backed software firm", "a national logistics provider", "a senior colleague"];

/** Suggestions, the text exactly as it will be sent, and the warning. Used before anything is sent. */
export function TextCheck({ result, dates: checkDates = true }: { result: string; dates?: boolean }) {
  const { redactor, setRedactor } = useApp();
  const [kept, setKept] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const listId = useId();
  const names = useMemo(() => possibleNames(result).filter((n) => !kept.includes(n)), [result, kept]);
  const dates = useMemo(() => (checkDates ? countExactDates(result) : 0), [result, checkDates]);

  const hide = (word: string) => {
    const id = Math.max(0, ...redactor.hidden.map((h) => h.id)) + 1;
    setRedactor({ ...redactor, hidden: [...redactor.hidden, { id, word }] });
  };
  const swap = (from: string) => {
    const to = redact(description.trim(), redactor);
    if (!to || to.toLowerCase().includes(from.toLowerCase())) return;
    setRedactor({ ...redactor, swaps: [...redactor.swaps, { from, to }] });
    setOpen(null); setDescription("");
  };

  return (
    <>
      {(dates > 0 || names.length > 0) && (
        <Card className="space-y-5">
          <h2 className="text-xl font-semibold">Suggestions</h2>
          {dates > 0 && (
            <div>
              <p>{dates === 1 ? "There is 1 exact date." : `There are ${dates} exact dates.`} Years alone make you harder to identify.</p>
              <Button look="quiet" className="mt-2" onClick={() => setRedactor({ ...redactor, yearsOnly: true })}>Show years only</Button>
            </div>
          )}
          {names.length > 0 && (
            <div>
              <p>These may be people, clients or companies. Tap each one that could identify you or a client, then choose what to do with it. Nothing changes until you choose.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {names.map((n) => (
                  <li key={n}><button type="button" aria-expanded={open === n} onClick={() => { setOpen(open === n ? null : n); setDescription(""); }}
                    className={`min-h-11 rounded-full border px-4 ${open === n ? "border-teal bg-teal text-white" : "border-field bg-white hover:border-teal"}`}>{n}</button></li>
                ))}
              </ul>
              {open && names.includes(open) && (
                <div className="mt-4 space-y-3 border-l-2 border-teal pl-4">
                  <div>
                    <label htmlFor={`${listId}i`} className="font-semibold">Describe {open} instead</label>
                    <input id={`${listId}i`} list={listId} value={description} onChange={(e) => setDescription(e.target.value)} autoComplete="off"
                      placeholder="a tier 1 automotive manufacturer" className="mt-1.5 block w-full rounded-md border border-field px-3.5 py-3 placeholder:text-field" />
                    <datalist id={listId}>{DESCRIPTIONS.map((d) => <option key={d} value={d} />)}</datalist>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button look="quiet" disabled={!description.trim()} onClick={() => swap(open)}>Use description</Button>
                    <Button look="quiet" onClick={() => { hide(open); setOpen(null); }}>Hide it</Button>
                    <Button look="quiet" onClick={() => { setKept([...kept, open]); setOpen(null); }}>Leave it in</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <Card>
        <h2 className="text-xl font-semibold">This is what will be sent</h2>
        <p className="mt-1 text-muted">Tap any other word to hide it. Tap a hidden word to bring it back.</p>
        <Words text={result} onHide={hide} onShow={(id) => setRedactor({ ...redactor, hidden: redactor.hidden.filter((h) => h.id !== id) })} />
        {redactor.swaps.length > 0 && (
          <TextButton className="mt-3" onClick={() => setRedactor({ ...redactor, swaps: redactor.swaps.slice(0, -1) })}>Undo last description</TextButton>
        )}
      </Card>
      <Notice tone="warn"><strong>Automatic removal can miss things.</strong> Read the text through before you continue, looking for people, clients, products and places that could identify you.</Notice>
    </>
  );
}

/** The text as tappable words. One Tab stop; arrow keys move between words. */
function Words({ text, onHide, onShow }: { text: string; onHide: (w: string) => void; onShow: (id: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const tokens = useMemo(() => text.split(/(\[[^\]]+\]|\s+)/).filter(Boolean), [text]);
  let n = -1;
  const move = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 10, ArrowLeft: -1, ArrowUp: -10 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = box.current!.querySelectorAll<HTMLButtonElement>("button");
    const next = Math.min(all.length - 1, Math.max(0, active + step));
    setActive(next); all[next]?.focus();
  };
  return (
    <div ref={box} onKeyDown={move} role="group" aria-label="Your text, word by word. Use the arrow keys to move and Enter to hide or show a word."
      className="mt-4 leading-[2] break-words whitespace-pre-wrap">
      {tokens.map((t, i) => {
        if (/^\s+$/.test(t)) return <span key={i}>{t}</span>;
        const hidden = /^\[Hidden (\d+)\]$/.exec(t);
        const word = t.replace(/^[^\p{L}\p{N}£$€]+|[^\p{L}\p{N}%]+$/gu, "");
        if (isPlaceholder(t) && !hidden) return <mark key={i} className="rounded bg-mint px-1 font-medium text-ink">{t}</mark>;
        if (word.length < 2) return <span key={i}>{t}</span>;
        n++;
        const at = n;
        return (
          <button key={i} type="button" tabIndex={at === active ? 0 : -1} onFocus={() => setActive(at)}
            aria-label={hidden ? `Hidden word ${hidden[1]}. Show it` : `${word}. Hide it`}
            onClick={() => (hidden ? onShow(Number(hidden[1])) : onHide(word))}
            className={hidden ? "rounded bg-ink px-1 font-medium text-mint" : "max-w-full rounded text-left hover:bg-mint"}>{t}</button>
        );
      })}
    </div>
  );
}

"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { emptyRedactor, redact, redactDeep, type Redactor } from "@/lib/anonymise";
import { clearAll, fresh, load, readInvite, save } from "@/lib/store";
import type { Saved, Screen } from "@/lib/types";

/** Text that has not been checked yet. Held in memory only, lost on refresh by design. */
export type Draft = { text: string; origin: "cv" | "scratch" | "sample"; problem?: string };
export type ScratchRole = { title: string; employer: string; years: string; scope: string };
export const blankRole = (): ScratchRole => ({ title: "", employer: "", years: "", scope: "" });

type Ctx = {
  saved: Saved;
  update: (change: Partial<Saved> | ((s: Saved) => Partial<Saved>)) => void;
  go: (screen: Screen) => void;
  draft: Draft | null; setDraft: (d: Draft | null) => void;
  scratch: ScratchRole[]; setScratch: (r: ScratchRole[]) => void;
  redactor: Redactor; setRedactor: (r: Redactor) => void;
  clean: (text: string) => string;
  /** Sends anonymised data to this app's own server. Returns an error message on failure. */
  call: <T>(path: string, body: unknown) => Promise<{ ok: true; data: T } | { ok: false; message: string }>;
  deleteEverything: () => void;
  canSave: boolean;
};

const Context = createContext<Ctx | null>(null);
export const useApp = () => useContext(Context)!;

export function AppState({ children, loading }: { children: React.ReactNode; loading: React.ReactNode }) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [scratch, setScratch] = useState<ScratchRole[]>([blankRole()]);
  const [redactor, setRedactor] = useState<Redactor>(emptyRedactor);
  const [canSave, setCanSave] = useState(true);
  const invite = useRef("");

  useEffect(() => {
    invite.current = readInvite();
    const s = load();
    // Unchecked text is never saved, so a refresh on that screen returns to the start.
    setSaved(s.screen === "anonymise" ? { ...s, screen: "start" } : s);
  }, []);

  useEffect(() => { if (saved) setCanSave(save(saved)); }, [saved]);

  const update = useCallback<Ctx["update"]>((change) =>
    setSaved((s) => s && { ...s, ...(typeof change === "function" ? change(s) : change) }), []);
  const go = useCallback((screen: Screen) => update({ screen }), [update]);
  const clean = useCallback((t: string) => redact(t, redactor), [redactor]);

  const call = useCallback<Ctx["call"]>(async (path, body) => {
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-invite-code": encodeURIComponent(invite.current) },
        body: JSON.stringify(redactDeep(body, redactor)),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) return { ok: false, message: json?.error?.message ?? "We could not finish that step. Your work is safe. Please try again." };
      return { ok: true, data: json };
    } catch {
      return { ok: false, message: "We could not connect. Check your internet connection and try again. Your work is safe." };
    }
  }, [redactor]);

  const deleteEverything = useCallback(() => {
    clearAll();
    setDraft(null); setScratch([blankRole()]); setRedactor(emptyRedactor()); setSaved(fresh());
  }, []);

  const value = useMemo(() => saved && ({
    saved, update, go, draft, setDraft, scratch, setScratch, redactor, setRedactor, clean, call, deleteEverything, canSave,
  }), [saved, update, go, draft, scratch, redactor, clean, call, deleteEverything, canSave]);

  return value ? <Context.Provider value={value}>{children}</Context.Provider> : <>{loading}</>;
}

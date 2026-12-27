"use client";
import { market } from "@/lib/config/market";
import { useApp } from "../state";
import { Button, Logo } from "../ui";

const THREAD = ["Your track record", "Your value proposition", `Your ${market.cv} and interview`];

export function Welcome() {
  const { go } = useApp();
  return (
    <div className="on-dark flex min-h-dvh flex-col bg-ink text-white">
      <header className="mx-auto flex min-h-16 w-full max-w-[720px] items-center justify-between px-5"><Logo /></header>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-5 py-8">
        <h1 className="text-[2.1rem] leading-[1.15] font-semibold tracking-tight sm:text-[3.4rem]">
          Turn your track record into your <span className="text-mint">next executive role.</span>
        </h1>
        <p className="mt-5 max-w-[46ch] text-lg text-white/85">
          Find the evidence that sets you apart, and carry it through your {market.cv} and your interview.
        </p>
        <ol className="mt-9 border-l-2 border-mint">
          {THREAD.map((t) => (
            <li key={t} className="relative py-2 pl-6 font-display font-medium">
              <span aria-hidden className="absolute top-1/2 -left-[7px] size-3 -translate-y-1/2 rounded-full border-2 border-mint bg-ink" />{t}
            </li>
          ))}
        </ol>
        <p className="mt-9 max-w-[60ch] text-white/80">
          <span className="font-semibold text-white">Your privacy.</span> You remove identifying details first. Your work is
          saved in this browser. The remaining text is sent to an AI provider for processing.
        </p>
      </main>
      <div className="sticky bottom-0 border-t border-white/15 bg-ink pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto w-full max-w-[720px] px-5 py-3"><Button look="mint" className="w-full sm:w-auto sm:min-w-52" onClick={() => go("start")}>Start</Button></div>
      </div>
    </div>
  );
}

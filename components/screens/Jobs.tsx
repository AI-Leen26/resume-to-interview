"use client";
import { useEffect, useRef, useState } from "react";
import { contact, emailChoices } from "@/lib/config/contact";
import { market } from "@/lib/config/market";
import { jobSearchUrl, suggestedTitle } from "@/lib/jobSearch";
import { useApp } from "../state";
import { Button, buttonClass, Card, Field, Frame, TextButton } from "../ui";

export function Jobs() {
  const { saved, update, go, clean } = useApp();
  const board = market.jobBoard.name;
  const [title, setTitle] = useState(saved.jobSearch?.title ?? suggestedTitle(saved.roles[0]?.title ?? ""));
  const [location, setLocation] = useState(saved.jobSearch?.location ?? "");
  const [error, setError] = useState("");
  const [emailing, setEmailing] = useState(false);
  const [copied, setCopied] = useState("");
  const emailHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (emailing) emailHeading.current?.focus(); }, [emailing]);
  const leaving = useRef<HTMLDialogElement>(null);
  const url = jobSearchUrl(clean(title), clean(location));
  const keep = () => update({ jobSearch: { title: clean(title), location: clean(location) } });

  const search = () => {
    if (!url) return setError("Enter a job title to search for.");
    keep();
    setEmailing(false); setCopied("");
    leaving.current?.showModal();
  };
  const close = () => leaving.current?.close();
  const copy = async () => {
    try { await navigator.clipboard.writeText(contact.email); setCopied("Address copied. Paste it into a new email."); }
    catch { setCopied("We could not copy it. Please select the address above and copy it."); }
  };

  return (
    <>
    <Frame step={5} title="Search for your next role" onBack={() => { keep(); go(saved.interviewPrep ? "interview" : "cv"); }}
      intro={`Enter a job title and location. We open the results on ${board} in a new tab, so your work here stays open.`}
      action={<Button onClick={search} aria-haspopup="dialog">Search on {board}</Button>}>
      <Card>
        <div className="space-y-5" onBlur={keep} onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) { e.preventDefault(); search(); } }}>
          <Field label="Job title" value={title} error={error} onChange={(v) => { setTitle(v); setError(""); }} />
          <Field label="Location (optional)" hint="A town, city, region or “remote”." value={location} onChange={setLocation} />
        </div>
      </Card>
      <p className="text-muted">We pass only this job title and location to {board}. Your {market.cv} and answers are not shared. {board} has its own privacy and cookie settings.</p>
      <p className="text-muted">Found a role you like? Copy its job description and bring it back here to prepare for the interview.</p>
    </Frame>
    <dialog ref={leaving} aria-labelledby="leaving-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg bg-white p-0 text-ink backdrop:bg-ink/60">
      {emailing ? (
        <div className="space-y-4 p-6">
          <h2 id="leaving-title" tabIndex={-1} ref={emailHeading} className="text-xl font-semibold outline-none">Email the team</h2>
          <p>Write to <strong className="break-words select-all">{contact.email}</strong>. How do you send email?</p>
          <div className="flex flex-col gap-3 pt-1">
            {emailChoices(contact).map((c) => (
              <a key={c.label} href={c.href} className={buttonClass("quiet")} {...(c.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {c.label}{c.newTab && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
            ))}
            <Button look="quiet" onClick={copy}>Copy the address</Button>
          </div>
          <p role="status" className={copied ? "font-medium" : "sr-only"}>{copied}</p>
          <TextButton onClick={() => setEmailing(false)}>Back</TextButton>
        </div>
      ) : (
        <div className="space-y-4 p-6">
          <h2 id="leaving-title" className="text-xl font-semibold">You are leaving Resume to Interview</h2>
          <p>We hope you have found it useful. {board} opens in a new tab, and your work stays saved here.</p>
          {contact.email && <p>You can connect with the team at <strong className="break-words select-all">{contact.email}</strong>.</p>}
          <div className="flex flex-col gap-3 pt-1">
            <a href={url ?? market.jobBoard.searchUrl} target="_blank" rel="noopener noreferrer" className={buttonClass()} onClick={close}>
              Continue to {board}<span className="sr-only"> (opens in a new tab)</span>
            </a>
            {contact.email && <Button look="quiet" onClick={() => setEmailing(true)}>Email the team</Button>}
            <Button look="quiet" onClick={close}>Stay here</Button>
          </div>
        </div>
      )}
    </dialog>
    </>
  );
}

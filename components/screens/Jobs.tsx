"use client";
import { useRef, useState } from "react";
import { market } from "@/lib/config/market";
import { jobSearchUrl, suggestedTitle } from "@/lib/jobSearch";
import { useApp } from "../state";
import { buttonClass, Card, Field, Frame } from "../ui";

export function Jobs() {
  const { saved, update, go, clean } = useApp();
  const board = market.jobBoard.name;
  const [title, setTitle] = useState(saved.jobSearch?.title ?? suggestedTitle(saved.roles[0]?.title ?? ""));
  const [location, setLocation] = useState(saved.jobSearch?.location ?? "");
  const [error, setError] = useState("");
  const link = useRef<HTMLAnchorElement>(null);
  const url = jobSearchUrl(clean(title), clean(location));
  const keep = () => update({ jobSearch: { title: clean(title), location: clean(location) } });

  return (
    <Frame step={5} title="Search for your next role" onBack={() => { keep(); go(saved.interviewPrep ? "interview" : "cv"); }}
      intro={`Enter a job title and location. We open the results on ${board} in a new tab, so your work here stays open.`}
      action={
        <a ref={link} href={url ?? market.jobBoard.searchUrl} target="_blank" rel="noopener noreferrer" className={buttonClass()}
          onClick={(e) => { if (!url) { e.preventDefault(); setError("Enter a job title to search for."); } else keep(); }}>
          Search on {board}<span className="sr-only"> (opens in a new tab)</span>
        </a>}>
      <Card>
        <div className="space-y-5" onBlur={keep} onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) link.current?.click(); }}>
          <Field label="Job title" value={title} error={error} onChange={(v) => { setTitle(v); setError(""); }} />
          <Field label="Location (optional)" hint="A town, city, region or “remote”." value={location} onChange={setLocation} />
        </div>
      </Card>
      <p className="text-muted">We pass only this job title and location to {board}. Your {market.cv} and answers are not shared. {board} has its own privacy and cookie settings.</p>
      <p className="text-muted">Found a role you like? Copy its job description and bring it back here to prepare for the interview.</p>
    </Frame>
  );
}

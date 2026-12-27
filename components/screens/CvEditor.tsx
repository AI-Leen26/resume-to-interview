"use client";
import { useEffect, useRef, useState } from "react";
import { market } from "@/lib/config/market";
import { checkClaim } from "@/lib/evidence";
import type { CvResult } from "@/lib/schemas";
import type { Claim, Cv, Role } from "@/lib/types";
import { downloadWord } from "@/lib/word";
import { useApp } from "../state";
import { Button, Card, ClaimEditor, Field, Frame, NamesToHide, Notice, TextButton, Working } from "../ui";
import { cvRequest, toCv } from "./Proposition";

const allLines = (cv: Cv) => [cv.profile, ...cv.achievements, ...cv.history.flatMap((h) => h.bullets), ...cv.education];

export function CvEditor() {
  const { saved, update, go, call } = useApp();
  const cv = saved.cv!;
  const { facts, roles } = saved;
  const [section, setSection] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Until the CV is downloaded, that is the main button. Afterwards the next step is.
  const [downloaded, setDownloaded] = useState(!!saved.interviewPrep);

  useEffect(() => setError(""), [cv]); // a fixed line clears the old message

  // Any edit withdraws the confirmation, so a changed CV is always re-confirmed.
  const setCv = (fn: (c: Cv) => Cv) => update((s) => ({ cv: { ...fn(s.cv!), confirmed: false } }));
  const mapLines = (c: Cv, fn: (l: Claim) => Claim[]): Cv => ({
    ...c, profile: fn(c.profile)[0] ?? { ...c.profile, text: "" }, achievements: c.achievements.flatMap(fn),
    history: c.history.map((h) => ({ ...h, bullets: h.bullets.flatMap(fn) })), education: c.education.flatMap(fn),
  });
  const edit = (id: string, text: string) => setCv((c) => mapLines(c, (l) => [l.id === id ? { ...l, text } : l]));
  const remove = (id: string) => setCv((c) => mapLines(c, (l) => (l.id === id ? [] : [l])));
  const vouch = (line: Claim, roleId: string | null) => update((s) => {
    const fact = { id: `v${s.facts.length + 1}-${line.id}`, roleId, text: line.text, source: "answer" as const, confirmed: true };
    return { facts: [...s.facts, fact], cv: { ...mapLines(s.cv!, (l) => [l.id === line.id ? { ...l, factIds: [...l.factIds, fact.id] } : l]), confirmed: false } };
  });
  const blank = (): Claim => ({ id: `n${Date.now().toString(36)}`, text: "", factIds: [] });
  const setRole = (id: string, change: Partial<Role>) => update((s) => ({
    roles: s.roles.map((r) => (r.id === id ? { ...r, ...change } : r)), cv: { ...s.cv!, confirmed: false } }));

  const flagged = allLines(cv).filter((l) => checkClaim(l, facts).length).length;
  const words = allLines(cv).reduce((n, l) => n + l.text.split(/\s+/).filter(Boolean).length, 0);

  const redraft = async () => {
    setAsking(false); setBusy(true); setError("");
    const res = await call<CvResult>("/api/cv", cvRequest(saved, saved.valueProposition!));
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setSection(""); update({ cv: toCv(res.data) });
  };
  const word = async () => {
    setError("");
    try { await downloadWord(cv, roles); setDownloaded(true); } catch { setError("We could not create the Word file. Please try again."); }
  };

  const lines = (list: Claim[], key: string, label: string, roleId: string | null) => (
    <ul className="space-y-4">
      {list.map((l, i) => (
        <li key={l.id}><ClaimEditor claim={l} label={`${label} ${i + 1}`} facts={facts} editing={section === key} onChange={(t) => edit(l.id, t)}
          onEvidence={() => vouch(l, roleId)} onRemove={() => remove(l.id)} /></li>
      ))}
    </ul>
  );
  const part = (key: string, title: string, body: React.ReactNode, add?: () => void, empty?: boolean) => (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-2 text-xl font-semibold">{title}</h2>
        <TextButton aria-label={`${section === key ? "Finish editing" : "Edit"} ${title}`} onClick={() => setSection(section === key ? "" : key)}>{section === key ? "Done" : "Edit"}</TextButton>
      </div>
      <div className="mt-2">{body}</div>
      {empty && section !== key && <p className="text-muted"><strong>Needs your input.</strong> There is no confirmed evidence here yet.</p>}
      {section === key && add && <Button look="quiet" className="mt-4" onClick={add}>Add a line</Button>}
    </Card>
  );

  return (
    <>
      <Frame error={error} step={3} wide title={`Your executive ${market.cv}`} onBack={() => go("proposition")}
        intro="Read every line as if a board member will ask you about it. Edit one section at a time."
        action={busy ? <Working label={`Redrafting your ${market.cv}`} /> : cv.confirmed ? <>
          <Button key="next" look={downloaded ? "main" : "quiet"} onClick={() => go(saved.interviewPrep ? "interview" : "job")}>{saved.interviewPrep ? "Next: my interview questions" : "Next: prepare for interview"}</Button>
          <Button key="download" look={downloaded ? "quiet" : "main"} onClick={word}>{downloaded ? "Download again" : "Download for Word"}</Button></> :
          <Button key="confirm" onClick={() => {
            if (flagged) return setError(`Please check the ${flagged === 1 ? "line" : `${flagged} lines`} marked “Check this line” first.`);
            setError(""); setSection(""); setDownloaded(false); update((s) => ({ cv: { ...s.cv!, confirmed: true } }));
          }}>Confirm this is accurate</Button>}>
        {cv.confirmed && <Notice live><p className="font-semibold">Your {market.cv} is ready.</p>
          <p>It still contains placeholders such as [Name] and [Employer 1]. Download it, open it in Word and replace them with your real details. To send a PDF, save one from Word once you have done that.</p>
          <TextButton onClick={() => window.print()}>Print or save as PDF with placeholders</TextButton></Notice>}
        {cv.confirmed && <Card>
          <h2 className="text-xl font-semibold">Next, prepare for an interview</h2>
          <p className="mt-1 text-muted">Add a job description to see likely questions, with talking points from your own evidence. Use the Next button at the bottom of the screen.</p>
          <p className="mt-4 text-muted">No role in mind yet?</p>
          <TextButton onClick={() => go("jobs")}>Search for jobs</TextButton>
        </Card>}
        {flagged > 0 && <Notice tone="warn">{flagged === 1 ? "1 line needs" : `${flagged} lines need`} checking against your evidence.</Notice>}
        {words > 850 && <Notice tone="warn">This is about {words} words and may run past two pages. Consider cutting your older roles.</Notice>}

        {section && <NamesToHide />}
        {part("profile", "Profile", <ClaimEditor claim={cv.profile} label="Profile" rows={7} facts={facts} editing={section === "profile"} onChange={(t) => edit(cv.profile.id, t)} onEvidence={() => vouch(cv.profile, null)} />, undefined, !cv.profile.text)}
        {part("achievements", "Key achievements", lines(cv.achievements, "achievements", "Achievement", null),
          () => setCv((c) => ({ ...c, achievements: [...c.achievements, blank()] })), !cv.achievements.length)}
        <h2 className="pt-3 text-2xl font-semibold">Career history</h2>
        {cv.history.map((h) => {
          const r = roles.find((x) => x.id === h.roleId);
          if (!r) return null;
          return <div key={h.roleId}>{part(h.roleId, r.title || "Job title needed", <>
            {section === h.roleId ? (
              <RoleFields role={r} onSave={(change) => setRole(r.id, change)} />
            ) : <p className="mb-3 text-muted">{[r.employer, r.years].filter(Boolean).join(", ")}</p>}
            {lines(h.bullets, h.roleId, "Line", h.roleId)}
          </>, () => setCv((c) => ({ ...c, history: c.history.map((x) => (x.roleId === h.roleId ? { ...x, bullets: [...x.bullets, blank()] } : x)) })), !h.bullets.length)}</div>;
        })}
        {part("education", "Education", lines(cv.education, "education", "Entry", null),
          () => setCv((c) => ({ ...c, education: [...c.education, blank()] })), !cv.education.length)}

        {cv.needsInput.length > 0 && (
          <Card className="border-amber-ink">
            <h2 className="text-xl font-semibold">Needs your input</h2>
            <p className="mt-1 text-muted">A board may ask about these. They are not in your download. Add them by editing the section, if you can.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">{cv.needsInput.map((n, i) => {
              const r = roles.find((x) => x.id === n.roleId);
              return <li key={i}>{r?.title && <span className="font-semibold">{r.title}: </span>}{n.prompt}</li>;
            })}</ul>
          </Card>
        )}
        {!busy && (asking ? (
          <div role="group" aria-label="Redraft"><p className="font-semibold">Redraft every section? This replaces your edits.</p>
            <div className="mt-3 flex flex-wrap gap-3"><Button look="quiet" onClick={redraft}>Yes, redraft it</Button><Button look="quiet" onClick={() => setAsking(false)}>Keep my edits</Button></div></div>
        ) : <TextButton onClick={() => setAsking(true)}>Redraft from my evidence</TextButton>)}
      </Frame>
      {cv.confirmed && <PrintCv cv={cv} roles={roles} />}
    </>
  );
}

/** Typing stays in memory until it has been cleaned, because saved data must be anonymised. */
function RoleFields({ role, onSave }: { role: Role; onSave: (change: Partial<Role>) => void }) {
  const { clean } = useApp();
  const [r, setR] = useState({ title: role.title, employer: role.employer, years: role.years });
  const now = useRef({ r, role, clean, onSave });
  now.current = { r, role, clean, onSave };
  const save = () => {
    const n = now.current;
    const c = { title: n.clean(n.r.title), employer: n.clean(n.r.employer), years: n.clean(n.r.years) };
    if (c.title !== n.role.title || c.employer !== n.role.employer || c.years !== n.role.years) n.onSave(c);
    return c;
  };
  useEffect(() => () => { save(); }, []); // closing the section also saves
  return (
    <div className="mb-5 space-y-4" onBlur={() => setR(save())}>
      <Field label="Job title" value={r.title} onChange={(title) => setR({ ...r, title })} />
      <Field label="Employer" hint="Keep the placeholder here. Add the real name later in Word." value={r.employer} onChange={(employer) => setR({ ...r, employer })} />
      <Field label="Years" value={r.years} onChange={(years) => setR({ ...r, years })} />
    </div>
  );
}

function PrintCv({ cv, roles }: { cv: Cv; roles: Role[] }) {
  const filled = (l: Claim[]) => l.filter((c) => c.text.trim());
  const list = (l: Claim[]) => <ul>{filled(l).map((c) => <li key={c.id}>{c.text}</li>)}</ul>;
  return (
    <article className="print-cv" aria-hidden>
      <h1>[Name]</h1><p>[Location] | [Phone] | [Email]</p>
      {cv.profile.text && <><h2>Profile</h2><p>{cv.profile.text}</p></>}
      {filled(cv.achievements).length > 0 && <><h2>Key achievements</h2>{list(cv.achievements)}</>}
      <h2>Career history</h2>
      {cv.history.map((h) => { const r = roles.find((x) => x.id === h.roleId); return r && (
        <section key={h.roleId}><h3>{r.title || "[Job title]"}</h3><p>{[r.employer, r.years].filter(Boolean).join(" | ")}</p>{list(h.bullets)}</section>); })}
      {filled(cv.education).length > 0 && <><h2>Education</h2>{filled(cv.education).map((c) => <p key={c.id}>{c.text}</p>)}</>}
    </article>
  );
}

"use client";
import { AppState, useApp } from "./state";
import { Anonymise } from "./screens/Anonymise";
import { CvEditor } from "./screens/CvEditor";
import { Interview } from "./screens/Interview";
import { JobDescription } from "./screens/JobDescription";
import { Jobs } from "./screens/Jobs";
import { Facts } from "./screens/Facts";
import { Proposition } from "./screens/Proposition";
import { Questions } from "./screens/Questions";
import { Start } from "./screens/Start";
import { Welcome } from "./screens/Welcome";

function Current() {
  const { saved, draft } = useApp();
  switch (saved.screen) {
    case "start": return <Start />;
    case "anonymise": return draft ? <Anonymise /> : <Start />;
    case "questions": return saved.answers.length ? <Questions /> : <Facts />;
    case "facts": return <Facts />;
    case "proposition": return saved.valueProposition ? <Proposition /> : <Facts />;
    case "cv": return saved.cv && saved.valueProposition?.approved ? <CvEditor /> : <Facts />;
    case "job": return saved.valueProposition?.approved ? <JobDescription /> : <Facts />;
    case "interview": return !saved.valueProposition?.approved ? <Facts /> : saved.interviewPrep ? <Interview /> : <JobDescription />;
    case "jobs": return saved.valueProposition?.approved ? <Jobs /> : <Facts />;
    default: return <Welcome />;
  }
}

export default function App() {
  return (
    <AppState loading={<div className="min-h-dvh bg-ink p-5 text-white" role="status">Loading</div>}>
      <Current />
    </AppState>
  );
}

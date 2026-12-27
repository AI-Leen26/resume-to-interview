export type Role = { id: string; title: string; employer: string; years: string; scope: string };

export type Fact = {
  id: string;
  roleId: string | null;
  text: string;
  source: "cv" | "answer";
  confirmed: boolean;
  /** For facts that came from an answer: which question gave it context. */
  questionId?: string;
};

export type Question = {
  id: string;
  topic: string;
  question: string;
  why: string;
  roleId: string | null;
  factId: string | null;
  kind: "options" | "text";
  options: string[];
  multiple: boolean;
};

export type Answer = {
  question: Question;
  /** For sales style, in order: primary, then secondary. */
  choices: string[];
  text: string;
  /** Sales style only: rough share of revenue for each choice, as typed. */
  shares?: Record<string, string>;
  /** null until the candidate has answered or skipped it. */
  skipped: boolean | null;
};

export type Claim = { id: string; text: string; factIds: string[] };

export type ValueProposition = {
  headline: Claim;
  statement: Claim;
  proofPoints: Claim[];
  approved: boolean;
};

export type Cv = {
  profile: Claim;
  achievements: Claim[];
  history: { roleId: string; bullets: Claim[] }[];
  education: Claim[];
  needsInput: { roleId: string | null; prompt: string }[];
  confirmed: boolean;
};

export type InterviewPrep = {
  jobDescription: string;
  /** The approved headline these were written for, to spot when it has since changed. */
  headline: string;
  /** What the role asks for. No confirmed fact ids means a gap to prepare for. */
  requirements: { text: string; factIds: string[] }[];
  questions: {
    id: string; question: string; why: string; talkingPoints: Claim[];
    /** How the answer leads back to the approved value proposition. */
    thread: Claim;
    /** How to prepare honestly where evidence is thin. */
    prepare: string;
  }[];
};

export type Screen = "welcome" | "start" | "anonymise" | "questions" | "facts" | "proposition" | "cv" | "job" | "interview" | "jobs";

/** Exactly what is kept in the browser. Anonymised text only. */
export type Saved = {
  version: 1;
  screen: Screen;
  questionIndex: number;
  roles: Role[];
  facts: Fact[];
  answers: Answer[];
  valueProposition: ValueProposition | null;
  cv: Cv | null;
  interviewPrep: InterviewPrep | null;
  /** Last job search typed. */
  jobSearch: { title: string; location: string } | null;
};

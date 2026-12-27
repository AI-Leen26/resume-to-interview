import { z } from "zod";

/* ---------- What the browser may send ---------- */
const id = z.string().min(1).max(40);
const short = z.string().max(400);
const long = z.string().max(4000);

export const roleIn = z.object({ id, title: short, employer: short, years: short, scope: long });
/** Drafting never sees "scope": its figures would have no fact to cite. */
const roleForDraft = roleIn.omit({ scope: true });
export const factIn = z.object({ id, roleId: id.nullable(), text: long, context: long.nullable() });
const claimIn = z.object({ text: long, factIds: z.array(id).max(60) });

export const extractIn = z.object({ text: z.string().min(40).max(40_000) });
export const propositionIn = z.object({
  roles: z.array(roleForDraft).max(30),
  facts: z.array(factIn).min(1).max(200),
  previousHeadline: short.nullable(),
});
export const cvIn = z.object({
  roles: z.array(roleForDraft).max(30),
  facts: z.array(factIn).min(1).max(200),
  proposition: z.object({ headline: claimIn, statement: claimIn, proofPoints: z.array(claimIn).max(6) }),
  skippedQuestions: z.array(long).max(20),
});

export const interviewIn = z.object({
  roles: z.array(roleForDraft).max(30),
  facts: z.array(factIn).min(1).max(200),
  proposition: z.object({ headline: claimIn, statement: claimIn, proofPoints: z.array(claimIn).max(6) }),
  jobDescription: z.string().min(40).max(20_000),
});

/* ---------- What the AI must return ---------- */
export const extractOut = z.object({
  roles: z.array(z.object({
    id: z.string().describe("r1, r2, ... most recent role first"),
    title: z.string(),
    employer: z.string().describe("The placeholder or description exactly as written, or an empty string"),
    years: z.string().describe("Years exactly as written, or an empty string"),
    scope: z.string().describe("One line on scope using only the source, or an empty string"),
  })),
  facts: z.array(z.object({
    id: z.string().describe("f1, f2, ..."),
    roleId: z.string().nullable().describe("The role this belongs to, or null for education and general facts"),
    text: z.string().describe("One self-contained fact, close to the source wording"),
  })),
  questions: z.array(z.object({
    topic: z.enum(["P&L", "Business context", "Sales style", "Sales scope", "Leadership", "Positioning", "Achievement"]),
    question: z.string(),
    why: z.string().describe("One short sentence on why a headhunter would want to know"),
    roleId: z.string().nullable(),
    factId: z.string().nullable().describe("The vague fact this question challenges, or null"),
    kind: z.enum(["options", "text"]),
    options: z.array(z.string()).describe("2 to 6 short options when kind is options, otherwise empty"),
    multiple: z.boolean().describe("Whether several options can be true together"),
  })),
});

const claimOut = z.object({ text: z.string(), factIds: z.array(z.string()) });
export const propositionOut = z.object({
  headline: claimOut,
  statement: z.object({
    sentences: z.array(z.string()).describe("Exactly three sentences"),
    factIds: z.array(z.string()),
  }),
  proofPoints: z.array(claimOut).describe("Three, or fewer if the evidence does not support three"),
});
export const cvOut = z.object({
  profile: claimOut,
  achievements: z.array(claimOut),
  history: z.array(z.object({ roleId: z.string(), bullets: z.array(claimOut) })),
  education: z.array(claimOut),
  needsInput: z.array(z.object({ roleId: z.string().nullable(), prompt: z.string() })),
});
export const interviewOut = z.object({
  requirements: z.array(claimOut).describe("Up to ten requirements from the job description, each with the ids of facts that evidence it, or an empty list if none do"),
  questions: z.array(z.object({
    question: z.string(),
    why: z.string().describe("One or two sentences on why this interviewer may ask it"),
    talkingPoints: z.array(claimOut).describe("Two to four, or an empty list if there is no evidence"),
    thread: claimOut.describe("One sentence linking the answer back to the approved value proposition"),
    prepare: z.string().describe("If evidence is missing or thin, how to prepare honestly. Otherwise an empty string"),
  })).describe("Exactly eight questions"),
});

export type ExtractResult = {
  roles: z.infer<typeof roleIn>[];
  facts: { id: string; roleId: string | null; text: string; unsupported: string[] }[];
  questions: (z.infer<typeof extractOut>["questions"][number] & { id: string })[];
};
export type PropositionResult = {
  headline: z.infer<typeof claimOut>;
  statement: z.infer<typeof claimOut>;
  proofPoints: z.infer<typeof claimOut>[];
};
export type CvResult = z.infer<typeof cvOut>;
export type InterviewResult = z.infer<typeof interviewOut>;

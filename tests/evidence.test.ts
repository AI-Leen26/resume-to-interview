import { describe, expect, it } from "vitest";
import { checkClaim, isVagueAchievement, unsupportedNumbers as u } from "@/lib/evidence";
import { shareProblem } from "@/lib/config/salesStyle";
import { withAnswerFacts } from "@/lib/flow";
import { tidyCv, tidyExtract, tidyInterview } from "@/lib/tidy";
import type { Answer, Fact } from "@/lib/types";

const q0 = { id: "q", topic: "", question: "", why: "", roleId: null, factId: null, kind: "options" as const, options: [], multiple: true };

describe("number check", () => {
  it.each([["Grew to £2 million", "grew to £2m"], ["Led three teams", "led 3 teams"], ["Up 20 per cent", "up 20%"], ["£2,000,000", "£2m"], ["Kept [Employer 4]", "none"], ["B2B sales", "none"], ["Won 2m", "won £2m"]])(
    "accepts %s from %s", (a, b) => expect(u(a, b)).toEqual([]));
  it.each([["Grew by £4m", "grew 20%"], ["Doubled revenue", "grew £2m to £4m"], ["20 people", "20%"], ["15 years", "2008 to 2023"], ["$2m", "£2m"], ["£12", "£12m"], ["Twenty-five staff", "24 staff"]])(
    "flags %s from %s", (a, b) => expect(u(a, b).length).toBe(1));
});

const fact = (id: string, text: string, confirmed = true): Fact => ({ id, text, confirmed, roleId: "r1", source: "cv" });
describe("claims", () => {
  const facts = [fact("f1", "Grew an account by 20%"), fact("f2", "Won £4m", false), fact("f3", "Led 24 people")];
  const kinds = (text: string, factIds: string[]) => checkClaim({ id: "c", text, factIds }, facts).map((f) => f.kind);
  it("only accepts numbers from the facts a line cites", () => {
    expect(kinds("Grew an account by 20%", ["f1"])).toEqual([]);
    expect(kinds("Led 24 people", ["f1"])).toEqual(["number"]);
  });
  it("ignores unconfirmed facts", () => expect(kinds("Won £4m", ["f2"])).toEqual(["evidence"]));
  it("flags unsupplied AI claims and unknown placeholders", () => {
    expect(kinds("Used AI to forecast", ["f1"])).toEqual(["ai"]);
    expect(kinds("Sold to [Client X]", ["f1"])).toEqual(["placeholder"]);
  });
});

describe("AI output", () => {
  const q = { topic: "P&L" as const, why: "", roleId: null, factId: null, kind: "text" as const, options: [], multiple: false };
  const src = "Sales Director at [Employer 1]. Grew an account by 20%.";
  const f = { id: "x", roleId: null, text: "Grew an account by 20%." };
  it("always questions a vague percentage, even if the AI does not", () => {
    const out = tidyExtract({ roles: [], facts: [f], questions: [] }, src);
    expect(out.questions).toHaveLength(1);
    expect(out.questions[0].question).toContain("20%");
    expect(out.questions[0].why).toMatch(/start figure, end figure, timescale, sector, type of client/);
  });
  it("questions a vague line the AI left out completely", () => {
    const out = tidyExtract({ roles: [], facts: [], questions: [] }, "Sales Director\n- Grew an account by 20%.");
    expect(out.questions.map((x) => x.question).join()).toContain("20%");
  });
  it("always offers the fixed business situations, whatever the AI returns", () => {
    const out = tidyExtract({ roles: [], facts: [], questions: [{ ...q, topic: "Business context", question: "What situation was the business in?" }] }, "Sales Director");
    expect(out.questions[0]).toMatchObject({ kind: "options", multiple: true });
    expect(out.questions[0].options).toHaveLength(10);
  });
  it("keeps to eight questions with the vague claim first", () => {
    const out = tidyExtract({ roles: [], facts: [f], questions: Array.from({ length: 12 }, () => ({ ...q, question: "Did you own a P&L?" })) }, src);
    expect(out.questions).toHaveLength(8);
    expect(out.questions[0].factId).toBe("f1");
  });
  it("drops questions and blanks roles that contain invented figures", () => {
    const out = tidyExtract({ roles: [{ id: "r1", title: "Sales Director", employer: "[Employer 1]", years: "2019", scope: "" }], facts: [], questions: [{ ...q, question: "Did it go from £2m to £10m?" }] }, src);
    expect(JSON.stringify(out.questions)).not.toContain("£");
    expect(out.roles[0].years).toBe("");
  });
  it("removes citations that do not exist", () => {
    const c = { text: "Led", factIds: ["f1", "nope"] };
    expect(tidyCv({ profile: c, achievements: [], history: [], education: [], needsInput: [{ roleId: null, prompt: "Was it £9m?" }] }, [{ id: "f1", text: "Led" }], []))
      .toMatchObject({ profile: { factIds: ["f1"] }, needsInput: [] });
  });
  it("leaves an unevidenced requirement without facts, so it shows as a gap", () => {
    const c = (factIds: string[]) => ({ text: "Lead a team", factIds });
    const out = tidyInterview({ requirements: [c(["f1"]), c(["made-up"])], questions: Array.from({ length: 10 }, () => ({ question: "Why?", why: "", talkingPoints: [c(["made-up"])], thread: c([]), prepare: "" })) }, [{ id: "f1", text: "Led" }]);
    expect(out.requirements.map((r) => r.factIds)).toEqual([["f1"], []]);
    expect(out.questions).toHaveLength(8);
    expect(out.questions[0].talkingPoints[0].factIds).toEqual([]);
  });
  it("knows vague from specific", () => {
    expect(isVagueAchievement("Grew an account by 20%")).toBe(true);
    expect(isVagueAchievement("Grew revenue from £11m to £19m, up 73%")).toBe(false);
  });
});

describe("sales style", () => {
  const [hunter, farmer] = ["Winning new customer logos", "Growing existing customer accounts"];
  const answer: Answer = { skipped: false, choices: [hunter, farmer], text: "", shares: { [hunter]: "60", [farmer]: "" }, question: { ...q0, id: "q3", topic: "Sales style" } };
  it("records primary, secondary and only the shares given", () => {
    expect(withAnswerFacts([], [answer])[0].text).toBe(`Primary source of results: ${hunter} (Hunter), about 60% of revenue. Secondary source of results: ${farmer} (Farmer)`);
  });
  it("lets a claim use the share given, but not a remainder worked out from it", () => {
    const facts = withAnswerFacts([], [answer]);
    const kinds = (text: string) => checkClaim({ id: "c", text, factIds: [facts[0].id] }, facts).length;
    expect(kinds("About 60% of revenue came from new customers")).toBe(0);
    expect(kinds("About 40% came from existing accounts")).toBe(1);
  });
  it("checks the percentages", () => {
    expect(shareProblem([hunter, farmer], { [hunter]: "60", [farmer]: "30" })).toBeNull();
    expect(shareProblem([hunter], {})).toBeNull();
    expect(shareProblem([hunter, farmer], { [hunter]: "60", [farmer]: "50" })).toMatch(/more than 100/);
    expect(shareProblem([hunter], { [hunter]: "0" })).toMatch(/1 to 100/);
  });
});

it("skipped questions never become facts", () => {
  const a = (skipped: boolean): Answer => ({ skipped, choices: [], text: "£5m", question: { id: "q1", topic: "", question: "", why: "", roleId: null, factId: null, kind: "text", options: [], multiple: false } });
  expect(withAnswerFacts([], [a(true)])).toEqual([]);
  expect(withAnswerFacts([], [a(false)])[0].text).toBe("£5m");
});

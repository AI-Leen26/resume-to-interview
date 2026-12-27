/**
 * Practice mode: runs the whole app with a stand-in for the AI, so the screens
 * can be tried without an API key or any cost. The wording it returns is basic
 * and it deliberately includes one invented figure, to prove the app flags it.
 * Nothing sent is recorded unless PRACTICE_LOG=1 is set, for testing only.
 */
import { spawn } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const log = path.join(root, "practice-log.json");
const appPort = process.env.PORT || "3000", aiPort = 4010;
const logging = process.env.PRACTICE_LOG === "1";
writeFileSync(log, ""); // also clears any earlier log

const material = (body) => body.messages[0].content.replace(/^<material>\n|\n<\/material>$/g, "");

function extract(text) {
  const roles = [], facts = [];
  const add = (t, roleId) => facts.push({ id: `f${facts.length + 1}`, roleId, text: t });
  let role = null, education = false;
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  lines.forEach((l, i) => {
    let m;
    if ((m = /^Role \d+: (.+)/.exec(l))) { role = { id: `r${roles.length + 1}`, title: m[1], employer: "", years: "", scope: "" }; roles.push(role); }
    else if ((m = /^Employer: (.+)/.exec(l)) && role) role.employer = m[1];
    else if ((m = /^Years: (.+)/.exec(l)) && role) role.years = m[1];
    else if ((m = /^Scope: (.+)/.exec(l)) && role) { role.scope = m[1]; add(m[1], role.id); }
    else if ((m = /^(.+), (\[Employer \d+\])$/.exec(l))) { role = { id: `r${roles.length + 1}`, title: m[1], employer: m[2], years: lines[i + 1] ?? "", scope: "" }; roles.push(role); }
    else if (/^EDUCATION/i.test(l)) { education = true; role = null; }
    else if (education) add(l, null);
    else if (role && /^[-•]/.test(l)) add(l.replace(/^[-•]\s*/, ""), role.id);
  });
  if (!facts.length) lines.filter((l) => l.length > 25).forEach((l) => add(l, null));
  const r = roles[0]?.id ?? null;
  const q = (topic, question, why, options = [], multiple = false) => ({ topic, question, why, roleId: r, factId: null, kind: options.length ? "options" : "text", options, multiple });
  // It does not ask about vague percentages, which tests the app's own safety net.
  return { roles, facts, questions: [
    q("P&L", "Which best describes your P&L responsibility in this role?", "Boards look first for the kind of commercial ownership you have held.", ["Full P&L", "Revenue and margin", "Revenue only", "No P&L"]),
    q("Business context", "What situation was the business in when you joined?", "It shows where you do your best work.", ["Growth", "Turnaround or rescue", "Steady state"]),
    q("Sales style", "Where did most of your results come from?", "Hiring boards separate builders from account growers.", ["Winning new business", "Growing existing accounts"], true),
    q("Leadership", "Think of a change you led. Where did the team start, who resisted, what did you do, and what was the result?", "This is the story a board will ask you to tell."),
  ] };
}

function proposition({ facts, rejectedHeadline }) {
  const strong = [...facts].sort((a, b) => (/£/.test(b.text) ? 1 : 0) - (/£/.test(a.text) ? 1 : 0)).slice(0, 3);
  const ids = strong.map((f) => f.id);
  return {
    headline: { text: rejectedHeadline ? "A commercial leader who builds teams that keep and grow major accounts" : "Commercial leader who turns key accounts into lasting growth", factIds: ids },
    statement: { sentences: ["A commercial leader at their best where large accounts matter most.", "They align sales, account and bid teams around how customers buy.", "Boards get a team with a clear plan for every major customer."], factIds: ids },
    proofPoints: strong.map((f) => ({ text: f.text, factIds: [f.id] })),
  };
}

function cv({ roles, facts, skippedQuestions }) {
  const line = (f) => ({ text: f.text, factIds: [f.id] });
  const achievements = facts.filter((f) => /\d/.test(f.text) && f.roleId).slice(0, 4).map(line);
  if (achievements[0]) achievements.push({ text: "Increased margin by 37% through disciplined pricing.", factIds: achievements[0].factIds });
  return {
    profile: { text: "Commercial leader who aligns sales, account and bid teams around how major customers buy. Works with boards on forecast, focus and growth.", factIds: facts.slice(0, 2).map((f) => f.id) },
    achievements,
    history: roles.map((r) => ({ roleId: r.id, bullets: facts.filter((f) => f.roleId === r.id).map(line) })),
    education: facts.filter((f) => !f.roleId).map(line),
    needsInput: skippedQuestions.slice(0, 4).map((s) => ({ roleId: null, prompt: `You skipped: ${s}` })),
  };
}

function interview({ facts, proposition, jobDescription }) {
  const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) ?? []);
  const match = (t) => { const w = words(t); return facts.filter((f) => [...words(f.text)].filter((x) => w.has(x)).length >= 2).slice(0, 2); };
  const asks = jobDescription.split("\n").map((l) => l.trim()).filter((l) => /^[-•]/.test(l)).map((l) => l.replace(/^[-•]\s*/, "")).slice(0, 10);
  const requirements = asks.map((text) => ({ text, factIds: match(text).map((f) => f.id) }));
  const topics = [...asks, "your biggest commercial result", "leading a team through change", "how you forecast", "your first ninety days", "a deal you lost", "how you work with a board", "why this role", "how you hire"].slice(0, 8);
  return { requirements, questions: topics.map((t, i) => {
    const found = match(t);
    const points = found.map((f) => ({ text: f.text, factIds: [f.id] }));
    if (i === 0) points.push({ text: "Cut the cost of sale by 15%.", factIds: [facts[0].id] });
    return { question: `Tell us about ${t.replace(/\.$/, "").replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}.`, why: "The panel wants a real example, not a general view.", talkingPoints: points,
      thread: { text: `This is the same story: ${proposition.headline.text.toLowerCase().replace(/\[(\w)/g, (x) => x.toUpperCase())}.`, factIds: proposition.headline.factIds },
      prepare: found.length ? "" : "Think of one real example beforehand. If you have not done this, say so and explain how you would approach it." };
  }) };
}

createServer((req, res) => {
  let raw = "";
  req.on("data", (d) => (raw += d)).on("end", async () => {
    const body = JSON.parse(raw);
    if (logging) appendFileSync(log, JSON.stringify(body) + "\n");
    await new Promise((r) => setTimeout(r, 1200));
    if (process.env.PRACTICE_FAIL) { res.writeHead(500, { "content-type": "application/json" }); return res.end('{"type":"error","error":{"type":"api_error","message":"practice failure"}}'); }
    const m = material(body);
    const out = body.system.includes("Your task: prepare this candidate") ? interview(JSON.parse(m)) : body.system.includes("return roles, facts and follow-up") ? extract(m)
      : body.system.includes("Your task: draft this candidate's") ? proposition(JSON.parse(m)) : cv(JSON.parse(m));
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "msg_practice", type: "message", role: "assistant", model: body.model, stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: JSON.stringify(out) }] }));
  });
}).listen(aiPort, "127.0.0.1", () => {
  console.log(`Practice mode: open http://localhost:${appPort}/?invite=practice`);
  const app = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), process.env.PRACTICE_BUILT ? "start" : "dev", "-p", appPort], {
    cwd: root, stdio: "inherit",
    env: { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}`, NEXT_TELEMETRY_DISABLED: "1",
      ANTHROPIC_BASE_URL: `http://127.0.0.1:${aiPort}`, ANTHROPIC_API_KEY: "practice", INVITE_CODE: "practice" },
  });
  app.on("exit", (c) => process.exit(c ?? 0));
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => app.kill(s));
});

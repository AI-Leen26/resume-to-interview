import type { Claim, Fact } from "./types";

/**
 * Checks AI wording against evidence, in code. It never trusts the AI's word:
 * every number in a claim must appear in the facts that claim cites.
 */
type Num = { raw: string; value: number; kind: "percent" | "times" | "number"; currency: string };

const WORDS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const TIMES: Record<string, number> = { double: 2, triple: 3, treble: 3, quadruple: 4, halve: 0.5, half: 0.5 };
const SCALE: Record<string, number> = {
  k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, mln: 1e6, million: 1e6, bn: 1e9, b: 1e9, billion: 1e9, hundred: 100,
};

const NUMBER = /(?<![\p{L}\d.])([£$€])?\s?(\d[\d,]*(?:\.\d+)?)(?:[\s-]?(bn|billion|mln|million|mn|m|thousand|k|b)(?![\p{L}]))?\s?(%|per\s?cent(?![\p{L}])|x(?![\p{L}\d])|-?\s?fold(?![\p{L}]))?/giu;
const WORD_NUMBER = new RegExp(
  `(?<![\\p{L}])(?:(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\\s-](two|three|four|five|six|seven|eight|nine|one)|(${Object.keys(WORDS).join("|")}))(?:[\\s-](hundred|thousand|million|billion))?(\\s?per\\s?cent|-?fold)?(?![\\p{L}])`, "giu");
const TIMES_WORD = /(?<![\p{L}])(double|triple|treble|quadruple|halve|half)(?:d|s|ing)?(?![\p{L}])/giu;

export function numbersIn(text: string): Num[] {
  const t = text.replace(/\[[^\]]*\]/g, " ");
  const out: Num[] = [];
  for (const m of t.matchAll(NUMBER)) {
    const suffix = (m[4] ?? "").toLowerCase();
    out.push({
      raw: m[0].trim(),
      value: Number(m[2].replace(/,/g, "")) * (m[3] ? SCALE[m[3].toLowerCase()] : 1),
      kind: /%|per/.test(suffix) ? "percent" : suffix ? "times" : "number",
      currency: m[1] ?? "",
    });
  }
  for (const m of t.matchAll(WORD_NUMBER)) {
    const base = m[1] ? WORDS[m[1].toLowerCase()] + (WORDS[m[2].toLowerCase()] ?? 1) : WORDS[m[3].toLowerCase()];
    const suffix = (m[5] ?? "").toLowerCase();
    out.push({
      raw: m[0].trim(),
      value: base * (m[4] ? SCALE[m[4].toLowerCase()] : 1),
      kind: /per/.test(suffix) ? "percent" : suffix ? "times" : "number",
      currency: "",
    });
  }
  for (const m of t.matchAll(TIMES_WORD)) {
    out.push({ raw: m[0], value: TIMES[m[1].toLowerCase()], kind: "times", currency: "" });
  }
  return out;
}

function supports(claim: Num, fact: Num) {
  if (Math.abs(claim.value - fact.value) > Math.abs(claim.value) * 1e-9) return false;
  if (claim.kind !== fact.kind) return false;
  if (claim.currency && fact.currency) return claim.currency === fact.currency;
  if (claim.currency && !fact.currency) return fact.value >= 1000; // "2m" typed without its pound sign
  return true;
}

/** Numbers in the text that do not appear in the evidence. */
export function unsupportedNumbers(text: string, evidence: string): string[] {
  const known = numbersIn(evidence);
  return [...new Set(numbersIn(text).filter((n) => !known.some((k) => supports(n, k))).map((n) => n.raw))];
}

const AI_CLAIM = /(?<![\p{L}])(AI|artificial intelligence|machine learning|generative)(?![\p{L}])/u;

export type Flag = { kind: "number" | "evidence" | "placeholder" | "ai"; message: string };

/**
 * scope "cited": numbers must be in the facts this claim cites.
 * scope "all": used for the headline and statement, which sum up everything.
 */
export function checkClaim(claim: Claim, facts: Fact[], scope: "cited" | "all" = "cited"): Flag[] {
  if (!claim.text.trim()) return [];
  const confirmed = facts.filter((f) => f.confirmed);
  const cited = confirmed.filter((f) => claim.factIds.includes(f.id));
  const evidence = (scope === "all" ? confirmed : cited).map((f) => f.text).join("\n");
  const flags: Flag[] = [];
  if (scope === "cited" && cited.length === 0) {
    flags.push({ kind: "evidence", message: "No confirmed evidence is linked to this line." });
  } else {
    const missing = unsupportedNumbers(claim.text, evidence);
    if (missing.length) {
      flags.push({ kind: "number", message: `Not found in your evidence: ${missing.join(", ")}.` });
    }
  }
  const strange = (claim.text.match(/\[[^\]]+\]/g) ?? []).filter((p) =>
    !confirmed.some((f) => f.text.includes(p)) && !/^\[(Name|Employer \d+|Hiring company)\]$/.test(p));
  if (strange.length) flags.push({ kind: "placeholder", message: `Unknown placeholder: ${strange.join(", ")}.` });
  if (AI_CLAIM.test(claim.text) && !AI_CLAIM.test(evidence)) {
    flags.push({ kind: "ai", message: "Mentions AI, which is not in your evidence." });
  }
  return flags;
}

/** A growth or saving claim with a percentage but no money figure behind it. */
export function isVagueAchievement(text: string): boolean {
  const nums = numbersIn(text);
  const hasPercent = nums.some((n) => n.kind === "percent" || n.kind === "times");
  const amounts = nums.filter((n) => n.kind === "number" && (n.currency || n.value >= 10_000));
  return hasPercent && amounts.length < 2 &&
    /(grew|grow|increas|improv|rais|boost|expand|reduc|cut|sav|lift|exceed|up by|doubl|tripl|deliver)/i.test(text);
}

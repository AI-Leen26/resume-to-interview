/**
 * Removes identifying details. Runs only in the browser.
 * A Redactor holds real names, so it must only ever live in memory:
 * never save it and never send it.
 */
export type Redactor = {
  name: string;
  /** One entry per employer. Commas separate other names for the same employer. */
  employers: string[];
  hidden: { id: number; word: string }[];
  swaps: { from: string; to: string }[];
  yearsOnly: boolean;
  /** The company in a job description, if the candidate wants it hidden. */
  hiring?: string;
};

export const emptyRedactor = (): Redactor => ({
  name: "", employers: [""], hidden: [], swaps: [], yearsOnly: false,
});

const PLACEHOLDER = /\[(?:Name|Email|Phone|Link|Address|Postcode|Employer \d+|Hidden \d+|Hiring company)\]/;
const SPLIT = new RegExp(`(${PLACEHOLDER.source})`);
export const isPlaceholder = (s: string) => new RegExp(`^${PLACEHOLDER.source}$`).test(s);

/** Applies a change everywhere except inside placeholders. */
const outside = (text: string, fn: (s: string) => string) =>
  text.split(SPLIT).map((part) => (isPlaceholder(part) ? part : fn(part))).join("");

const FOLD: Record<string, string> = {
  a: "aàáâãäåā", c: "cçćč", e: "eèéêëēę", i: "iìíîïī", l: "lł", n: "nñń",
  o: "oòóôõöøō", s: "sśš", u: "uùúûüū", y: "yýÿ", z: "zźżž",
};

function wordPattern(phrase: string): string {
  return phrase.trim().split(/[\s-]+/).map((w) =>
    [...w].map((ch) => {
      const base = ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      if (FOLD[base]) return `[${FOLD[base]}${FOLD[base].toUpperCase()}]`;
      if (/['’]/.test(ch)) return "['’]?";
      if (/\p{L}/u.test(ch)) return `[${ch.toLowerCase()}${ch.toUpperCase()}]`;
      return ch.replace(/[.*+?^${}()|[\]\\/&]/g, "\\$&");
    }).join(""),
  ).join("[\\s\\-]+");
}

const EDGE_L = "(?<![\\p{L}\\p{N}])";
const EDGE_R = "(?![\\p{L}\\p{N}])";

function replacePhrase(text: string, phrase: string, to: string, capitalisedOnly = false) {
  if (phrase.trim().length < 2) return text;
  const re = new RegExp(EDGE_L + wordPattern(phrase) + EDGE_R, "gu");
  return outside(text, (s) =>
    s.replace(re, (m) => (capitalisedOnly && !/^\p{Lu}/u.test(m) ? m : to)));
}

// Names that are also everyday words are only replaced when capitalised.
const EVERYDAY = new Set(("mark grant will may rose bill rob frank grace hope joy dean chase price banks young long " +
  "best good king white black brown green field lane bell hall wood west north page reed cook baker hunt ward day " +
  "case art drew pat sue gene miles rich sterling faith june april august summer major marshall carter mason butler " +
  "power strong sharp bright small little rice cross stone bond cash penny gray grey read park wells holder").split(" "));

// Names that are also the vocabulary of every sales CV. Alone they are left as they are; with a first name, initial or title they are hidden.
const JOB_WORDS = new Set("sales account accounts business commercial manager director".split(" "));

const LEGAL = /[\s,]+(?:ltd|limited|plc|llp|inc|llc|gmbh|corp|corporation|co|company|holdings|group|uk)\.?$/i;
const GENERIC = new Set(("the a an first national british global general united royal international european american " +
  "advanced new north south east west northern southern eastern western great premier direct digital smart prime " +
  "business sales commercial executive senior head group bank data cloud health energy power water media london uk " +
  "strategic integrated professional central metro city capital universal modern standard total just one bright " +
  "clear blue red green black white silver gold high open").split(" "));

const EMAIL = /[\p{L}\p{N}._%+'-]+\s?@\s?[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}@.])(?:[a-z0-9-]+\.)+(?:com|co\.uk|org\.uk|org|net|io|uk|eu|biz|info|me|dev|app|ai)(?![\p{L}\p{N}])(?:\/\S*)?/giu;
const PHONE = /(?<![\p{L}\p{N}£$€.,])(?:\+|\(|00)?\(?\d[\d \t().\-–/]{8,}\d(?![\p{L}\p{N}])/gu;
const POSTCODE = /(?<![\p{L}\p{N}])(?:GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? {0,2}\d[A-Z]{2})(?![\p{L}\p{N}])/giu;

const ADDRESS = /(?<![\p{L}\p{N}£$€])(?:(?:Flat|Apartment|Unit) \w+,? )?\d{1,4}[A-Za-z]?,? (?:\p{Lu}[\p{L}'’-]+ ){1,3}(?:Street|St|Road|Rd|Close|Avenue|Ave|Lane|Drive|Way|Court|Gardens|Place|Crescent|Terrace|Grove|Square|Mews|Walk|Row)(?![\p{L}\p{N}])/gu;

function looksLikePhone(s: string) {
  const digits = s.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return false;
  if (/(?:0?[1-9]|1[0-2])[./-](?:19|20)\d\d/.test(s)) return false; // a date range
  return /^\(?(?:\+|0|44)/.test(s.trim());
}

function automatic(text: string) {
  let t = outside(text, (s) => s.replace(EMAIL, "[Email]"));
  t = outside(t, (s) => s.replace(LINK, "[Link]"));
  t = outside(t, (s) => s.replace(PHONE, (m) => (looksLikePhone(m) ? "[Phone]" : m)));
  t = outside(t, (s) => s.replace(ADDRESS, "[Address]"));
  return outside(t, (s) =>
    s.replace(POSTCODE, (m) => (/\d(?:st|nd|rd|th)$/i.test(m) ? m : "[Postcode]")));
}

/** All the ways an employer is likely to be written, longest first. */
export function employerForms(entry: string): { form: string; capitalisedOnly: boolean }[] {
  const out: { form: string; capitalisedOnly: boolean }[] = [];
  entry.split(",").map((s) => s.trim()).filter((s) => s.length > 1).forEach((full) => {
    // "Acme, Ltd" is a legal ending, not another name.
    if (LEGAL.test(` ${full}`) && full.split(/\s/).length === 1) return;
    out.push({ form: full, capitalisedOnly: false });
    let short = full;
    while (LEGAL.test(short)) short = short.replace(LEGAL, "");
    if (short !== full && short.length > 1) out.push({ form: short, capitalisedOnly: short.split(/\s/).length === 1 });
    const words = short.split(/\s+/).filter((w) => /^\p{L}/u.test(w));
    if (words.length >= 2) {
      const lead = words[0].toLowerCase() === "the" ? words.slice(1) : words;
      if (lead.length > 2) out.push({ form: lead.slice(0, 2).join(" "), capitalisedOnly: true });
      if (lead[0]?.length >= 4 && !GENERIC.has(lead[0].toLowerCase())) out.push({ form: lead[0], capitalisedOnly: true });
      const initials = lead.filter((w) => !/^(and|of|the|for)$/i.test(w)).map((w) => w[0]).join("").toUpperCase();
      if (initials.length >= 3) out.push({ form: initials, capitalisedOnly: true });
    }
  });
  return out.sort((a, b) => b.form.length - a.form.length);
}

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:(?:\\d{1,2}(?:st|nd|rd|th)?\\s+)?${MONTH}\\.?,?\\s+((?:19|20)\\d\\d)|(?:\\d{1,2}[./-])?\\d{1,2}[./-]((?:19|20)\\d\\d))(?!\\d)`, "giu");

export const countExactDates = (text: string) => [...text.matchAll(DATE)].length;

export function redact(input: string, r: Redactor): string {
  let t = input.normalize("NFKC").replace(/[\u200b-\u200d\ufeff\u00ad]/g, "");
  // Square brackets are reserved for placeholders, so nothing can hide inside them.
  t = outside(t, (s) => s.replace(/\[/g, "(").replace(/\]/g, ")"));
  t = automatic(t);

  [...r.swaps].sort((a, b) => b.from.length - a.from.length)
    .forEach(({ from, to }) => { t = replacePhrase(t, from, to); });

  const employers = r.employers.flatMap((entry, i) =>
    employerForms(entry).map((f) => ({ ...f, to: `[Employer ${i + 1}]` })));
  employers.push(...employerForms(r.hiring ?? "").map((f) => ({ ...f, to: "[Hiring company]" })));
  employers.sort((a, b) => b.form.length - a.form.length)
    .forEach((f) => { t = replacePhrase(t, f.form, f.to, f.capitalisedOnly); });
  // "Ltd" and similar go with the name.
  t = t.replace(/(\[(?:Employer \d+|Hiring company)\])(?:,? (?:ltd|limited|plc|llp|inc|llc|gmbh)(?![\p{L}\p{N}])\.?)+/giu, "$1");

  const parts = r.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length) {
    t = replacePhrase(t, parts.join(" "), "[Name]");
    if (parts.length > 1) {
      const last = parts[parts.length - 1];
      t = replacePhrase(t, `${parts[0]} ${last}`, "[Name]");
      t = replacePhrase(t, `${last}, ${parts[0]}`, "[Name]");
      t = replacePhrase(t, `${parts[0][0]}. ${last}`, "[Name]", true);
      t = replacePhrase(t, `${parts[0][0]} ${last}`, "[Name]", true);
    }
    parts.filter((p) => JOB_WORDS.has(p.toLowerCase())).forEach((p) =>
      ["Mr", "Mrs", "Ms", "Miss", "Mx", "Dr"].forEach((title) => { t = replacePhrase(t, `${title} ${p}`, "[Name]", true); t = replacePhrase(t, `${title}. ${p}`, "[Name]", true); }));
    parts.filter((p) => !JOB_WORDS.has(p.toLowerCase())).forEach((p) => { t = replacePhrase(t, p, "[Name]", EVERYDAY.has(p.toLowerCase())); });
    t = t.replace(/\[Name\](?:[ \t]+\[Name\])+/g, "[Name]");
  }

  r.hidden.forEach(({ id, word }) => { t = replacePhrase(t, word, `[Hidden ${id}]`); });
  if (r.yearsOnly) t = outside(t, (s) => s.replace(DATE, (_m, a, b) => a ?? b));
  return t;
}

/** Cleans every piece of text in a request, as a last check before sending. */
export function redactDeep<T>(value: T, r: Redactor): T {
  if (typeof value === "string") return redact(value, r) as T;
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, r)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) =>
      [k, /^(id|.*Ids?|kind|source)$/.test(k) ? v : redactDeep(v, r)])) as T;
  }
  return value;
}

const ORDINARY = new Set(("january february march april may june july august september october november december " +
  "jan feb mar apr jun jul aug sep sept oct nov dec monday tuesday wednesday thursday friday " +
  "ai it hr pr ceo cro cco cfo coo cto smes sme b2b saas crm erp kpi kpis ipo " +
  "uk usa us eu emea apac dach europe european england scotland wales ireland britain british london manchester birmingham " +
  "leeds bristol north south east west midlands america asia africa germany france spain italy global nordics benelux " +
  "sales director head chief officer manager managing commercial business development revenue marketing account accounts " +
  "executive senior vice president board ceo cfo cro cco coo cto svp vp md p&l ebitda crm saas b2b b2c kpi roi arr mrr nps " +
  "salesforce hubspot excel powerpoint microsoft office meddic meddpicc challenger spin mba ba bsc msc hons university " +
  "college school key client clients customer led built grew won managed responsible reporting i a the and of in to " +
  "profile career history education achievements experience employment skills interests references summary personal " +
  "title employer type years scope role present current ftse nhs area regional studies leadership team national field new").split(" "));

/** Capitalised words in mid-sentence: possible people, clients or companies. */
export function possibleNames(text: string): string[] {
  const found = new Map<string, number>();
  const re = /(?<=[\p{Ll},&][ \t])(\p{Lu}[\p{L}&'’-]+(?:[ \t]+(?:&[ \t]+)?\p{Lu}[\p{L}&'’-]+){0,3})/gu;
  text.split(SPLIT).filter((p) => !isPlaceholder(p)).forEach((part) => {
    for (const [m] of part.matchAll(re)) {
      if (m.split(/\s+/).every((w) => ORDINARY.has(w.toLowerCase().replace(/['’]s$/, "")))) continue;
      const key = m.replace(/['’]s$/, "");
      found.set(key, (found.get(key) ?? 0) + 1);
    }
  });
  return [...found.keys()].slice(0, 12);
}

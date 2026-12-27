import { describe, expect, it } from "vitest";
import { countExactDates, emptyRedactor, possibleNames, redact, redactDeep } from "@/lib/anonymise";
import { sample } from "@/lib/sample";

const r = { ...emptyRedactor(), name: sample.name, employers: [...sample.employers] };
const LEAKS = /rowan|ashdown|kestrelway|bramforth|\bBIS\b|tallowmere|example\.com|07700|LS99|linkedin|fennimore/i;

describe("automatic removal", () => {
  it("removes every identifying detail from the sample CV", () => {
    const out = redact(sample.text, r);
    expect(out).not.toMatch(LEAKS);
    for (const p of ["[Name]", "[Email]", "[Phone]", "[Link]", "[Address]", "[Postcode]", "[Employer 1]", "[Employer 2]", "[Employer 3]"]) expect(out).toContain(p);
  });
  it("gives the same result when run twice", () => {
    const once = redact(sample.text, r);
    expect(redact(once, r)).toBe(once);
  });
  it.each(["+44 7700 900123", "(0113) 496 0000", "07700900123", "0044 20 7946 0000", "+44 (0)20 7946 0999"])("hides the phone number %s", (p) => {
    expect(redact(`Call ${p} today`, emptyRedactor())).toBe("Call [Phone] today");
  });
  it.each(["2019 - 2023", "£10,000,000", "01/2019 - 03/2023", "01.2019 - 03.2023", "£2m to £10m", "Q3 2nd half"])("leaves %s alone", (t) => {
    expect(redact(t, emptyRedactor())).toBe(t);
  });
  it("catches initials, possessives, accents, line breaks and brackets", () => {
    const x = { ...emptyRedactor(), name: "José Mercer", employers: ["Halden Fleet Solutions Ltd"] };
    expect(redact("J. Mercer, Jose MERCER's team, [Halden Fleet\nSolutions], HFS, Halden", x)).not.toMatch(/mercer|jos|halden|HFS/i);
  });
  it("takes the company ending with the name", () => {
    expect(redact("Director, Halden Fleet Ltd, 2019", { ...emptyRedactor(), employers: ["Halden Fleet"] })).toBe("Director, [Employer 1], 2019");
  });
  it("hides the hiring company in a job description", () => {
    expect(redact("Marlowe Freight Ltd seeks a CRO. Marlowe is growing.", { ...emptyRedactor(), hiring: "Marlowe Freight" })).toBe("[Hiring company] seeks a CRO. [Hiring company] is growing.");
  });
  it("does not remove everyday words that match a name", () => {
    expect(redact("Mark will grant a price", { ...emptyRedactor(), name: "Mark Grant" })).toBe("[Name] will grant a price");
  });
  it("keeps job words that match a surname, but hides the person", () => {
    const sami = { ...emptyRedactor(), name: "Sami Sales" };
    expect(redact("Sami Sales\nSenior Sales Lead, 214% of sales quota. Sami won. S. Sales signed. Ms Sales agreed.", sami))
      .toBe("[Name]\nSenior Sales Lead, 214% of sales quota. [Name] won. [Name] signed. [Name] agreed.");
  });
  it("cleans whole requests but not ids", () => {
    expect(redactDeep({ id: "f1", factIds: ["f1"], text: "Rowan at Kestrelway" }, r)).toEqual({ id: "f1", factIds: ["f1"], text: "[Name] at [Employer 1]" });
  });
  it("suggests years and client names", () => {
    const out = redact(sample.text, r);
    expect(countExactDates(out)).toBe(5);
    expect(redact(sample.text, { ...r, yearsOnly: true })).toContain("2013 - 2019");
    expect(possibleNames(out)).toContain("Orrinvale Motors");
    expect(redact(sample.text, { ...r, swaps: [{ from: "Orrinvale Motors", to: "a tier 1 automotive manufacturer" }] })).not.toMatch(/orrinvale/i);
  });
});

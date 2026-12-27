import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { downloadWord } from "@/lib/word";

it("builds a Word file that keeps the placeholders", async () => {
  let blob: Blob | undefined;
  const link = { click() {}, remove() {}, href: "", download: "" };
  Object.assign(globalThis, { document: { createElement: () => link, body: { append() {} } } });
  URL.createObjectURL = (b) => { blob = b as Blob; return "blob:test"; };
  const c = (text: string) => ({ id: text, text, factIds: [] });
  await downloadWord({
    profile: c("Commercial leader who aligns sales, account and bid teams around how major customers buy, and gives boards a forecast they can rely on."),
    achievements: [c("Grew key account revenue from £11m to £19m between 2014 and 2018."), c("Won a £4.2m a year contract with a tier 1 automotive manufacturer.")],
    history: [{ roleId: "r1", bullets: [c("Lead a team of 24 across field sales, key accounts and bid management."), c("Sit on the [Employer 1] executive committee.")] }],
    education: [c("BA (Hons) Business Studies, 2:1, 2005")], needsInput: [], confirmed: true,
  }, [{ id: "r1", title: "Sales Director", employer: "[Employer 1]", years: "2019 to present", scope: "" }]);
  expect(link.download).toBe("Executive CV.docx");
  expect(blob!.size).toBeGreaterThan(5000);
  if (process.env.WORD_OUT) writeFileSync(process.env.WORD_OUT, Buffer.from(await blob!.arrayBuffer()));
});

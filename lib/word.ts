import { market } from "./config/market";
import type { Cv, Role } from "./types";

const FONT = "Calibri";

/** Builds the Word file in the browser. One column, no tables or graphics. */
export async function downloadWord(cv: Cv, roles: Role[]) {
  const { AlignmentType, BorderStyle, Document, HeadingLevel, LevelFormat, Packer, Paragraph, TextRun } = await import("docx");
  const heading = (text: string) => new Paragraph({
    heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 240, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "0B7A6C", space: 3 } },
    children: [new TextRun({ text })],
  });
  const para = (text: string, after = 80) => new Paragraph({ spacing: { after }, children: [new TextRun({ text })] });
  const bullet = (text: string) => new Paragraph({ numbering: { reference: "dots", level: 0 }, spacing: { after: 50 }, children: [new TextRun({ text })] });
  const filled = (cs: { text: string }[]) => cs.filter((c) => c.text.trim());

  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 20 }, children: [new TextRun({ text: "[Name]" })] }),
    para("[Location] | [Phone] | [Email]", 120),
    ...(cv.profile.text.trim() ? [heading("Profile"), para(cv.profile.text)] : []),
    ...(filled(cv.achievements).length ? [heading("Key achievements"), ...filled(cv.achievements).map((c) => bullet(c.text))] : []),
    ...(cv.history.length ? [heading("Career history")] : []),
    ...cv.history.flatMap((h) => {
      const r = roles.find((x) => x.id === h.roleId);
      if (!r) return [];
      return [
        new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 140, after: 0 }, children: [new TextRun({ text: r.title || "[Job title]" })] }),
        new Paragraph({ keepNext: true, spacing: { after: 60 }, children: [new TextRun({ text: [r.employer, r.years].filter(Boolean).join(" | "), color: "4A5856" })] }),
        ...filled(h.bullets).map((c) => bullet(c.text)),
      ];
    }),
    ...(filled(cv.education).length ? [heading("Education"), ...filled(cv.education).map((c) => para(c.text, 40))] : []),
  ];

  const doc = new Document({
    title: `Executive ${market.cv}`, creator: "", description: "",
    styles: {
      default: {
        document: { run: { font: FONT, size: 21 }, paragraph: { spacing: { line: 259 } } },
        title: { run: { font: FONT, size: 40, bold: true, color: "0C1514" } },
        heading1: { run: { font: FONT, size: 25, bold: true, color: "0C1514" } },
        heading2: { run: { font: FONT, size: 22, bold: true, color: "0C1514" } },
      },
    },
    numbering: { config: [{ reference: "dots", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1080, right: 1080 } } }, children }],
  });
  const url = URL.createObjectURL(await Packer.toBlob(doc));
  const a = document.createElement("a");
  a.href = url; a.download = `Executive ${market.cv}.docx`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

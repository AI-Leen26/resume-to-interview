import { limits } from "./config/ai";
import { market } from "./config/market";

/** A problem worth explaining to the candidate. canPaste: pasting would solve it. */
export class FileProblem extends Error {
  constructor(message: string, public canPaste = true) { super(message); }
}

/** Reads a PDF or Word file inside the browser. The file is never uploaded. */
export async function readFile(file: File): Promise<string> {
  if (file.size > limits.fileBytes) throw new FileProblem("That file is over 4 MB. Choose a smaller version, or paste the text instead.");
  const name = file.name.toLowerCase();
  if (name.endsWith(".doc")) throw new FileProblem("That is an older Word format. Open it in Word and save it as .docx, or paste the text instead.");
  if (!name.endsWith(".pdf") && !name.endsWith(".docx")) throw new FileProblem("Please choose a PDF or a Word file (.docx), or paste the text instead.");
  let text = "";
  try {
    const data = await file.arrayBuffer();
    text = name.endsWith(".pdf") ? await readPdf(data) : await readWord(data);
  } catch {
    throw new FileProblem("We could not open that file. It may be damaged or password-protected. You can paste the text instead.");
  }
  text = tidy(text);
  if (text.replace(/\s/g, "").length < 40) throw new FileProblem("We could not find any text in that file. It may be a scan or a picture. Please paste the text instead.");
  return text;
}

export function tooLong(text: string) {
  return text.length > limits.cvChars
    ? `That is longer than this test version can handle. Please shorten your ${market.cv} to its most relevant roles.` : null;
}

const tidy = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

async function readWord(data: ArrayBuffer) {
  const mammoth = await import("mammoth");
  return (await mammoth.extractRawText({ arrayBuffer: data })).value;
}

async function readPdf(data: ArrayBuffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data, isEvalSupported: false } as Parameters<typeof pdfjs.getDocument>[0]);
  const doc = await task.promise;
  try {
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      let page = "", lastY: number | null = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = item.transform[5] as number;
        if (lastY !== null && Math.abs(y - lastY) > 2 && !page.endsWith("\n")) page += "\n";
        page += item.str + (item.hasEOL ? "\n" : "");
        if (item.str.trim()) lastY = y;
      }
      pages.push(page);
    }
    return pages.join("\n\n");
  } finally { await task.destroy(); }
}

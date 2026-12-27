// Makes fictional PDF, Word and "scanned" test files from the sample candidate.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { Document, Packer, Paragraph } from "docx";
import { sample } from "../lib/sample.ts";
const doc = new Document({ sections: [{ children: sample.text.split("\n").map((t) => new Paragraph(t)) }] });
writeFileSync("tests/fixtures/sample-cv.docx", await Packer.toBuffer(doc));
writeFileSync("tests/fixtures/sample.txt", sample.text);
writeFileSync("tests/fixtures/sample-cv.pdf", execFileSync("/usr/sbin/cupsfilter", ["-i", "text/plain", "tests/fixtures/sample.txt"], { stdio: ["ignore", "pipe", "ignore"] }));
const empty = new Document({ sections: [{ children: [new Paragraph("")] }] });
writeFileSync("tests/fixtures/no-text.docx", await Packer.toBuffer(empty));

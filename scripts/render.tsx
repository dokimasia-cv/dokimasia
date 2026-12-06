/**
 * @file Renders a resume to PDF with the site's template, from a PDF (parsed first) or
 * a JSON Resume file.
 *
 * Usage: bun scripts/render.tsx <resume.pdf|resume.json> <out.pdf>
 * @author David @dvhsh (https://dvh.sh)
 * @created 2026-12-06
 * @modified 2026-12-06
 */

import { readFileSync, writeFileSync } from "node:fs";
import { ResumePdf } from "@dokimasia/render";
import { renderToBuffer } from "@react-pdf/renderer";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { Resume } from "../src/lib/resume/types";
import { readPdf } from "./lib/pdf";

const [input, out] = process.argv.slice(2);
if (!input || !out) {
  console.error("usage: bun scripts/render.tsx <resume.pdf|resume.json> <out.pdf>");
  process.exit(1);
}
const resume: Resume = input.endsWith(".json")
  ? JSON.parse(readFileSync(input, "utf8"))
  : pdfToResume(await readPdf(input));
writeFileSync(out, await renderToBuffer(<ResumePdf resume={resume} />));
console.log(`wrote ${out}`);

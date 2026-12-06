// Dev helper: bun scripts/render-pdf.tsx <resume.pdf|resume.json> <out.pdf>
import { readFileSync, writeFileSync } from "node:fs";
import { ResumePdf } from "@dokimasia/render";
import { renderToBuffer } from "@react-pdf/renderer";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { pdfToResume } from "../src/lib/parse/to-resume";
import { extractWith } from "../src/lib/pdf/extract";
import type { Resume } from "../src/lib/resume/types";

const [input, out] = process.argv.slice(2);
let resume: Resume;
if (input.endsWith(".json")) resume = JSON.parse(readFileSync(input, "utf8"));
else {
  const buf = readFileSync(input);
  const doc = await extractWith(
    pdfjs as never,
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    "node_modules/pdfjs-dist/standard_fonts/",
  );
  resume = pdfToResume(doc);
}
writeFileSync(out, await renderToBuffer(<ResumePdf resume={resume} />));
console.log(`wrote ${out}`);

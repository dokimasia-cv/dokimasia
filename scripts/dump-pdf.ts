// Dev helper: bun scripts/dump-pdf.ts <file.pdf> [lines|resume|grade|path|ats]
import { readFileSync } from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractWith } from "../src/lib/pdf/extract";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).href;

const [file, mode = "items"] = process.argv.slice(2);
const buf = readFileSync(file);
const doc = await extractWith(
  pdfjs as never,
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
  "node_modules/pdfjs-dist/standard_fonts/",
);

if (mode === "items") {
  console.log(JSON.stringify({ ...doc, items: doc.items.slice(0, 40) }, null, 1));
} else {
  const mod = await import(`./dump-${mode}`);
  mod.default(doc);
}

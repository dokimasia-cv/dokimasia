import { readingOrder } from "../src/lib/parse/ats-view";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";
// Prints the PDF's lines in reading order; "-" marks text the parser dropped.
export default (doc: PdfDoc) => {
  for (const l of readingOrder(doc, pdfToResume(doc)))
    console.log(`${l.kept ? " " : "-"} ${l.text}`);
};

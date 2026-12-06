import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";
export default (doc: PdfDoc) => console.log(JSON.stringify(pdfToResume(doc), null, 1));

import type { PdfDoc } from "../src/lib/pdf/types";
import { pdfToResume } from "../src/lib/parse/to-resume";
export default (doc: PdfDoc) => console.log(JSON.stringify(pdfToResume(doc), null, 1));

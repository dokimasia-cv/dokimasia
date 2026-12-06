import { toLines } from "../src/lib/parse/lines";
import type { PdfDoc } from "../src/lib/pdf/types";
// Prints parsed lines with size, bold and cells: the parser's view of a PDF.
export default (doc: PdfDoc) => {
  for (const l of toLines(doc))
    console.log(
      `${l.size.toFixed(1)}${l.bold ? "B" : " "} x${l.x.toFixed(0).padStart(3)} ${l.cells.map((c) => (c.bold ? `*${c.text}*` : c.text)).join(" ║ ")}`,
    );
};

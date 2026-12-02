import type { PdfDoc } from "../src/lib/pdf/types";
export default (doc: PdfDoc) => {
  for (const i of doc.items) console.log(`${i.page} ${i.y.toFixed(1)} ${i.x.toFixed(1)} ${i.size.toFixed(1)}${i.bold ? "B" : " "} ${JSON.stringify(i.str)}`);
};

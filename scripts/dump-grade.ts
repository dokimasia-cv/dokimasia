import type { PdfDoc } from "../src/lib/pdf/types";
import { grade, layoutFacts } from "../src/lib/grade";
import { pdfToResume } from "../src/lib/parse/to-resume";
export default (doc: PdfDoc) => {
  const r = grade(pdfToResume(doc), { region: (process.env.REGION as never) ?? "us", docType: (process.env.DOC as never) ?? "resume", layout: layoutFacts(doc) });
  for (const [k, v] of Object.entries(r)) {
    if (!v) continue;
    if (Array.isArray(v)) { console.log(`flags:`); v.forEach((f) => console.log(`   ! ${f.message} ${f.evidence ? `[${f.evidence}]` : ""}`)); continue; }
    console.log(`${k}: ${v.score}`);
    v.findings.forEach((f) => console.log(`   ${f.delta > 0 ? "+" : ""}${f.delta} ${f.message} ${f.evidence ? `[${f.evidence.slice(0, 120)}]` : ""}`));
  }
};

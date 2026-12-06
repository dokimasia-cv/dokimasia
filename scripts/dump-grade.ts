import { readFileSync } from "node:fs";
import nspell from "nspell";
import { grade, layoutFacts } from "../src/lib/grade";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";

const KEYS = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

export default (doc: PdfDoc) => {
  const spell = nspell({
    aff: readFileSync("public/dict/en-US.aff"),
    dic: readFileSync("public/dict/en-US.dic"),
  });
  const r = grade(pdfToResume(doc), {
    region: (process.env.REGION as never) ?? "us",
    docType: (process.env.DOC as never) ?? "resume",
    layout: layoutFacts(doc),
    spell: (w) => spell.correct(w),
  });
  console.log(`stage: ${r.stage}`);
  for (const k of KEYS) {
    const s = r[k];
    if (!s) continue;
    console.log(`${k}: ${s.score}`);
    for (const f of s.findings)
      console.log(
        `   ${f.delta > 0 ? "+" : ""}${f.delta} ${f.message} ${f.evidence ? `[${f.evidence.slice(0, 120)}]` : ""}`,
      );
  }
  console.log("flags:");
  for (const f of r.flags) console.log(`   ! ${f.message} ${f.evidence ? `[${f.evidence}]` : ""}`);
};

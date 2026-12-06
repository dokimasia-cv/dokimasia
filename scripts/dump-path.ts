import { readFileSync } from "node:fs";
import nspell from "nspell";
import { grade, layoutFacts } from "../src/lib/grade";
import { pathTo100 } from "../src/lib/grade/path";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";

export default (doc: PdfDoc) => {
  const spell = nspell({
    aff: readFileSync("public/dict/en-US.aff"),
    dic: readFileSync("public/dict/en-US.dic"),
  });
  const docType = (process.env.DOC as never) ?? "resume";
  const r = grade(pdfToResume(doc), {
    region: (process.env.REGION as never) ?? "us",
    docType,
    layout: layoutFacts(doc),
    spell: (w) => spell.correct(w),
  });
  for (const p of pathTo100(r, docType)) {
    console.log(`${p.key} ${p.score} -> ${p.target}`);
    for (const s of p.steps)
      console.log(`  +${s.gain} ${s.text}${s.evidence ? ` [${s.evidence}]` : ""}`);
  }
};

import { readFileSync } from "node:fs";
import nspell from "nspell";
import { grade, layoutFacts } from "../src/lib/grade";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";

// One line per resume: scores, then the parse summary.
export default (doc: PdfDoc) => {
  const spell = nspell({
    aff: readFileSync("public/dict/en-US.aff"),
    dic: readFileSync("public/dict/en-US.dic"),
  });
  const resume = pdfToResume(doc);
  const layout = layoutFacts(doc);
  const r = grade(resume, {
    region: "us",
    docType: "resume",
    layout,
    spell: (w) => spell.correct(w),
  });
  const s = (k: "ats" | "professionalism" | "personality" | "hirability" | "larp") =>
    String(r[k]?.score ?? "-").padStart(3);
  console.log(
    `ats${s("ats")} pro${s("professionalism")} per${s("personality")} hire${s("hirability")} larp${s("larp")}  ${r.stage.padEnd(11)} work=${resume.work?.length ?? 0} proj=${resume.projects?.length ?? 0} skills=${resume.skills?.reduce((n, x) => n + (x.keywords?.length ?? 0), 0) ?? 0} edu=${resume.education?.length ?? 0} cols=${layout.columns} name=${resume.basics.name}`,
  );
};

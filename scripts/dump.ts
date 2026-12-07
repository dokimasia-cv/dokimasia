/**
 * @file Prints what the parser and grader make of a PDF. One kind per run.
 *
 * Usage:
 *   bun scripts/dump.ts -t <kind> [--region us] [--doc resume] <file.pdf>...
 *
 * Kinds:
 *   items    raw text items from pdf.js (first 40)
 *   lines    parsed lines with size, bold and cells
 *   ats      lines in reading order; "-" marks text the parser dropped
 *   resume   the JSON Resume the PDF becomes
 *   grade    every score with its findings, then the flags
 *   path     the steps that raise each score toward 100
 *   summary  one line per file: scores and what was parsed
 * @author David @dvhsh (https://dvh.sh)
 * @created 2026-12-06
 * @modified 2026-12-06
 */

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import nspell from "nspell";
import { english } from "../src/i18n/english";
import { grade, layoutFacts } from "../src/lib/grade";
import { pathTo100 } from "../src/lib/grade/path";
import { isRegion } from "../src/lib/grade/region";
import { readingOrder } from "../src/lib/parse/ats-view";
import { toLines } from "../src/lib/parse/lines";
import { pdfToResume } from "../src/lib/parse/to-resume";
import type { PdfDoc } from "../src/lib/pdf/types";
import type { DocType, Region } from "../src/lib/resume/types";
import { readPdf } from "./lib/pdf";

/** Grade options the command line can set. */
type Opts = { region: Region; docType: DocType };

/** The scores in the order the site shows them. */
const KEYS = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

/** Lazily built US English speller, shared by every file in the run. */
let speller: ReturnType<typeof nspell> | undefined;

/**
 * Grades a document the way the site does, with the bundled US dictionary.
 * @param doc Extracted PDF.
 * @param opts Region and document type.
 * @returns The grade and the inputs it was built from.
 */
const gradeDoc = (doc: PdfDoc, opts: Opts) => {
  speller ??= nspell({
    aff: readFileSync("public/dict/en-US.aff"),
    dic: readFileSync("public/dict/en-US.dic"),
  });
  const resume = pdfToResume(doc);
  const layout = layoutFacts(doc);
  const result = grade(resume, {
    region: opts.region,
    docType: opts.docType,
    layout,
    spell: (w) => speller?.correct(w) ?? true,
  });
  return { resume, layout, result };
};

/** One printer per kind. */
const KINDS: Record<string, (doc: PdfDoc, opts: Opts) => void> = {
  items: (doc) => console.log(JSON.stringify({ ...doc, items: doc.items.slice(0, 40) }, null, 1)),
  lines: (doc) => {
    for (const l of toLines(doc))
      console.log(
        `${l.size.toFixed(1)}${l.bold ? "B" : " "} x${l.x.toFixed(0).padStart(3)} ${l.cells.map((c) => (c.bold ? `*${c.text}*` : c.text)).join(" ║ ")}`,
      );
  },
  ats: (doc) => {
    for (const l of readingOrder(doc, pdfToResume(doc)))
      console.log(`${l.kept ? " " : "-"} ${l.text}`);
  },
  resume: (doc) => console.log(JSON.stringify(pdfToResume(doc), null, 1)),
  grade: (doc, opts) => {
    const { result: r } = gradeDoc(doc, opts);
    console.log(`stage: ${r.stage}`);
    for (const k of KEYS) {
      const s = r[k];
      if (!s) continue;
      console.log(`${k}: ${s.score}`);
      for (const f of s.findings)
        console.log(
          `   ${f.delta > 0 ? "+" : ""}${f.delta} ${english(f.message)} ${f.evidence ? `[${english(f.evidence).slice(0, 120)}]` : ""}`,
        );
    }
    console.log("flags:");
    for (const f of r.flags)
      console.log(`   ! ${f.message} ${f.evidence ? `[${f.evidence}]` : ""}`);
  },
  path: (doc, opts) => {
    const { result } = gradeDoc(doc, opts);
    for (const p of pathTo100(result, opts.docType)) {
      console.log(`${p.key} ${p.score} -> ${p.target}`);
      for (const s of p.steps)
        console.log(
          `  +${s.gain} ${english(s.text)}${s.evidence ? ` [${english(s.evidence).slice(0, 160)}]` : ""}`,
        );
    }
  },
  summary: (doc, opts) => {
    const { resume, layout, result: r } = gradeDoc(doc, opts);
    const s = (k: (typeof KEYS)[number]) => String(r[k]?.score ?? "-").padStart(3);
    const skills = resume.skills?.reduce((n, x) => n + (x.keywords?.length ?? 0), 0) ?? 0;
    console.log(
      `ats${s("ats")} pro${s("professionalism")} per${s("personality")} hire${s("hirability")} larp${s("larp")}  ${r.stage.padEnd(11)} work=${resume.work?.length ?? 0} proj=${resume.projects?.length ?? 0} skills=${skills} edu=${resume.education?.length ?? 0} cols=${layout.columns} name=${resume.basics.name}`,
    );
  },
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    type: { type: "string", short: "t", default: "items" },
    region: { type: "string", default: "us" },
    doc: { type: "string", default: "resume" },
  },
});
const print = KINDS[values.type];
const docType = values.doc;
if (
  !print ||
  positionals.length === 0 ||
  !isRegion(values.region) ||
  (docType !== "resume" && docType !== "cv")
) {
  console.error(
    `usage: bun scripts/dump.ts -t <${Object.keys(KINDS).join("|")}> [--region us] [--doc resume] <file.pdf>...`,
  );
  process.exit(1);
}
for (const file of positionals) {
  if (positionals.length > 1 && values.type !== "summary") console.log(`== ${file}`);
  print(await readPdf(file), { region: values.region, docType });
}

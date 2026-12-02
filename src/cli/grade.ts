// Command-line grader, bundled into the offerready/skills plugin.
// Usage: node grade.mjs resume.json [--region us] [--type resume|cv] [--stage early] [--json] [--fix out.json]
import { readFileSync, writeFileSync } from "node:fs";
import { previewFixes } from "../lib/edit/fixes";
import { grade } from "../lib/grade";
import { REGIONS, isRegion } from "../lib/grade/region";
import { STAGES } from "../lib/grade/stage";
import type { DocType, Stage } from "../lib/resume/types";
import { parseResumeJson } from "../lib/resume/validate";

const SCORES = ["professionalism", "personality", "hirability", "larp"] as const;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

const file = process.argv[2];
if (!file || file.startsWith("--")) {
  console.error("usage: grade.mjs resume.json [--region us] [--type resume|cv] [--stage early] [--json] [--fix out.json]");
  process.exit(2);
}
const parsed = parseResumeJson(readFileSync(file, "utf8"));
if (!parsed.ok) {
  console.error(`not a JSON Resume: ${parsed.error}`);
  process.exit(1);
}
const meta = parsed.resume.meta?.offerready ?? {};
const regionArg = arg("region") ?? meta.region;
const region = isRegion(regionArg) ? regionArg : "us";
const docType: DocType = (arg("type") ?? meta.docType) === "cv" ? "cv" : "resume";
const stageArg = (arg("stage") ?? meta.stage) as Stage | undefined;
const stage = stageArg && stageArg in STAGES ? stageArg : undefined;

// --fix: apply the mechanical fixes (dates, casing, punctuation, order, links), write the result, grade that.
const fixTo = arg("fix");
let resume = parsed.resume;
const fixed: string[] = [];
if (fixTo) {
  for (const { fix, changes } of previewFixes(resume)) {
    resume = fix.run(resume).resume;
    for (const c of changes) fixed.push(`${fix.id}  ${c.path}: ${c.before} -> ${c.after || "(removed)"}`);
  }
  writeFileSync(fixTo, `${JSON.stringify(resume, null, 2)}\n`);
}

const result = grade(resume, { region, docType, stage });

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ region, docType, ...result, ...(fixTo ? { fixed } : {}) }, null, 2));
} else {
  const out = [`OfferReady grade · ${REGIONS[region].label} · ${docType} · stage: ${STAGES[result.stage]}`, ""];
  out.push(SCORES.map((s) => `${s} ${result[s].score}`).join("  ") + "   (larp: lower is better; ATS needs the PDF, use the web app)");
  for (const s of SCORES) {
    const fs = [...result[s].findings].filter((f) => f.delta !== 0).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    if (!fs.length) continue;
    out.push("", `## ${s}`);
    for (const f of fs) out.push(`${f.delta > 0 ? "+" : ""}${f.delta}  ${f.message}${f.evidence ? `  [${f.evidence}]` : ""}${f.path ? `  @ ${f.path}` : ""}${f.fix ? `  (fixable: ${f.fix})` : ""}`);
  }
  const tips = SCORES.flatMap((s) => result[s].findings).filter((f) => f.delta === 0 && f.path);
  if (tips.length) {
    out.push("", "## tips (no score change)");
    for (const f of tips) out.push(`·  ${f.message}${f.evidence ? `  [${f.evidence}]` : ""}  @ ${f.path}`);
  }
  if (result.flags.length) {
    out.push("", "## flags (no score change)");
    for (const f of result.flags) out.push(`·  ${f.message}${f.evidence ? `  [${f.evidence}]` : ""}`);
  }
  if (fixTo) out.push("", `## fixed (${fixed.length} changes written to ${fixTo})`, ...fixed);
  console.log(out.join("\n"));
}

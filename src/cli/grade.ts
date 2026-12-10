/**
 * @file src/cli/grade.ts
 * @desc Command-line grader, bundled into the dokimasia-cv/skills plugin as grade.mjs.
 *       Usage: node grade.mjs [match|fits|letter|skim|stories|answer] file [flags],
 *       where the subcommands live in tools.ts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { readFileSync, writeFileSync } from "node:fs";
import { english } from "../i18n/english";
import { previewFixes } from "../lib/edit/fixes";
import { grade } from "../lib/grade";
import { isField } from "../lib/grade/field";
import { isRegion, REGIONS } from "../lib/grade/region";
import { STAGES } from "../lib/grade/stage";
import type { DocType, Stage } from "../lib/resume/types";
import { parseResumeJson } from "../lib/resume/validate";
import { answer, fits, letter, match, readJob, skimView, stories } from "./tools";

const SCORES = ["match", "professionalism", "personality", "hirability", "larp"] as const;

/**
 * Read the value that follows a `--name` flag on the command line.
 * @param name - flag name without the dashes
 * @returns the flag's value, or undefined when the flag is absent
 */
const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

const COMMANDS = ["match", "fits", "letter", "skim", "stories", "answer"];
const command = COMMANDS.includes(process.argv[2]) ? process.argv.splice(2, 1)[0] : "grade";
const file = process.argv[2];
if (!file || file.startsWith("--")) {
  console.error(
    "usage: grade.mjs [match|fits|letter|skim|stories] resume.json | grade.mjs answer answer.txt --theme <id>; [--region us] [--type resume|cv] [--stage early] [--field software|design|general] [--job job.txt] [--json]",
  );
  process.exit(2);
}
if (command === "answer") {
  answer(file, arg("theme"), arg("level"), process.argv.includes("--json"));
  process.exit(0);
}
const parsed = parseResumeJson(readFileSync(file, "utf8"));
if (!parsed.ok) {
  console.error(`not a JSON Resume: ${english(parsed.error)}`);
  process.exit(1);
}
const meta = parsed.resume.meta?.dokimasia ?? {};
const regionArg = arg("region") ?? meta.region;
const region = isRegion(regionArg) ? regionArg : "us";
const docType: DocType = (arg("type") ?? meta.docType) === "cv" ? "cv" : "resume";
const stageArg = (arg("stage") ?? meta.stage) as Stage | undefined;
const stage = stageArg && stageArg in STAGES ? stageArg : undefined;
const fieldArg = arg("field") ?? meta.field;
const field = isField(fieldArg) ? fieldArg : undefined;

const asJson = process.argv.includes("--json");
const jobPath = arg("job");
const job = jobPath ? readJob(jobPath, arg("title"), arg("company")) : undefined;
const opts = { region, docType, stage };
/**
 * Return the job given with --job, or exit with a usage error when the subcommand needs one and none was passed.
 * @returns the parsed job
 */
const needJob = () => {
  if (job) return job;
  console.error(
    `${command} needs --job <file>: a job description as text, or a JSON Resume job file`,
  );
  process.exit(2);
};
if (command === "match") {
  match(parsed.resume, needJob(), opts, asJson);
  process.exit(0);
}
if (command === "fits") {
  await fits(parsed.resume, opts, arg("listings"), Number(arg("n") ?? 10), asJson);
  process.exit(0);
}
if (command === "letter") {
  letter(
    parsed.resume,
    needJob(),
    process.argv.includes("--draft") ? undefined : arg("letter"),
    arg("manager"),
    asJson,
  );
  process.exit(0);
}
if (command === "skim") {
  skimView(parsed.resume, asJson);
  process.exit(0);
}
if (command === "stories") {
  stories(parsed.resume, asJson);
  process.exit(0);
}

// --fix: apply the mechanical fixes (dates, casing, punctuation, order, links), write the result, grade that.
const fixTo = arg("fix");
let resume = parsed.resume;
const fixed: string[] = [];
if (fixTo) {
  for (const { fix, changes } of previewFixes(resume)) {
    resume = fix.run(resume).resume;
    for (const c of changes)
      fixed.push(`${fix.id}  ${c.path}: ${c.before} -> ${c.after || "(removed)"}`);
  }
  writeFileSync(fixTo, `${JSON.stringify(resume, null, 2)}\n`);
}

const result = grade(resume, { region, docType, stage, field, job });

if (asJson) {
  console.log(JSON.stringify({ region, docType, ...result, ...(fixTo ? { fixed } : {}) }, null, 2));
} else {
  const out = [
    `Dokimasia grade · ${REGIONS[region].label} · ${docType} · stage: ${STAGES[result.stage]} · field: ${result.field}`,
    "",
  ];
  out.push(
    SCORES.flatMap((s) => (result[s] ? [`${s} ${result[s].score}`] : [])).join("  ") +
      "   (larp: lower is better; ATS needs the PDF, use the web app)",
  );
  for (const s of SCORES) {
    const score = result[s];
    if (!score) continue;
    const fs = [...score.findings]
      .filter((f) => f.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    if (!fs.length) continue;
    out.push("", `## ${s}`);
    for (const f of fs)
      out.push(
        `${f.delta > 0 ? "+" : ""}${f.delta}  ${english(f.message)}${f.evidence ? `  [${english(f.evidence)}]` : ""}${f.path ? `  @ ${f.path}` : ""}${f.fix ? `  (fixable: ${f.fix})` : ""}`,
      );
  }
  const tips = SCORES.flatMap((s) => result[s]?.findings ?? []).filter(
    (f) => f.delta === 0 && f.path,
  );
  if (tips.length) {
    out.push("", "## tips (no score change)");
    for (const f of tips)
      out.push(
        `·  ${english(f.message)}${f.evidence ? `  [${english(f.evidence)}]` : ""}  @ ${f.path}`,
      );
  }
  if (result.flags.length) {
    out.push("", "## flags (no score change)");
    for (const f of result.flags)
      out.push(`·  ${english(f.message)}${f.evidence ? `  [${english(f.evidence)}]` : ""}`);
  }
  if (fixTo) out.push("", `## fixed (${fixed.length} changes written to ${fixTo})`, ...fixed);
  console.log(out.join("\n"));
}

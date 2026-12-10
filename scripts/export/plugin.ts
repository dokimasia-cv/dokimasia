/**
 * @file scripts/export/plugin.ts
 * @desc Builds the dokimasia-cv/skills plugin's generated files from this repo:
 *       scripts/grade.mjs (the grader as one Node script), and references/grading-rules.md,
 *       regions.md and research.md (the rule list with point values, the region table, and
 *       the peer-reviewed studies behind the weights). Usage: bun scripts/export/plugin.ts
 *       ../skills
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STUDIES } from "../../src/data/studies";
import { english } from "../../src/i18n/english";
import { msg } from "../../src/i18n/msg";
import { RULES } from "../../src/lib/grade";
import { FIELD_KEYS, OFF, PROFILE_MAX, PROFILE_NETWORKS } from "../../src/lib/grade/field";
import { REGIONS } from "../../src/lib/grade/region";
import { STAGES } from "../../src/lib/grade/stage";
import { W } from "../../src/lib/grade/weights";

const dest = process.argv[2];
if (!dest) throw new Error("usage: bun scripts/export/plugin.ts <plugin dir>");
mkdirSync(join(dest, "scripts"), { recursive: true });
mkdirSync(join(dest, "references"), { recursive: true });

const built = await Bun.build({
  entrypoints: ["src/cli/grade.ts"],
  target: "node",
  format: "esm",
  minify: true,
});
if (!built.success) throw new Error(built.logs.join("\n"));
writeFileSync(
  join(dest, "scripts/grade.mjs"),
  `#!/usr/bin/env node\n// Generated from dokimasia-cv/dokimasia src/cli/grade.ts. Do not edit.\n${await built.outputs[0].text()}`,
);

const weights = W as Record<string, number>;
const byScore = new Map<string, typeof RULES>();
for (const r of RULES) byScore.set(r.meta.score, [...(byScore.get(r.meta.score) ?? []), r]);
const rules = [
  "# Dokimasia grading rules",
  "",
  "Generated from dokimasia-cv/dokimasia. Point values are starting weights; findings in the app quote the line that caused them.",
  "",
  "Bases: ATS 100, professionalism 60, personality 40, hirability 40, LARP 0 (lower is better). Scores clamp to 0..100. Flags never change a score.",
  "",
];
for (const [score, list] of byScore) {
  rules.push(`## ${score}`, "");
  for (const r of list) {
    const pts = Object.entries(weights)
      .filter(([k]) => k === r.meta.id || k.startsWith(`${r.meta.id}-`))
      .map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`);
    rules.push(
      `- **${english(msg(`rules.${r.meta.id}.title`))}** (\`${r.meta.id}\`): ${english(msg(`rules.${r.meta.id}.why`))}${pts.length ? ` Points: ${pts.join(", ")}.` : ""}${r.meta.source ? ` Source: ${r.meta.source}.` : ""}`,
    );
  }
  rules.push("");
}
rules.push(
  "## Career stages",
  "",
  ...Object.entries(STAGES).map(([k, v]) => `- \`${k}\`: ${v}`),
  "",
  "## Fields",
  "",
  "The grader guesses the field from the headline and job titles; `--field` overrides it. A field only turns software-only wins off (they stay listed at 0) and stretches each score so 100 is still reachable. Software is the grader unchanged.",
  "",
  ...FIELD_KEYS.map((f) => {
    const off = [...OFF[f]];
    const nets = PROFILE_NETWORKS[f].source
      .replace(/^\/|\/i$/g, "")
      .split("|")
      .join(", ");
    return `- \`${f}\`: profiles that count: ${nets} (up to ${PROFILE_MAX[f]}).${off.length ? ` Off: ${off.map((o) => `\`${o}\``).join(", ")}.` : ""}`;
  }),
  `- In \`general\`, a volunteer role with its organization (\`volunteer-role\`, +${W["volunteer-role"]}) and a leadership role in a title or bullet (\`leadership-role\`, +${W["leadership-role"]}) take the place of projects and links.`,
  "",
  "## Student route",
  "",
  `Students and new grads in \`software\` and \`design\`: up to 3 volunteer, club or activity roles (+${W.project} each) and a leadership role (+${W.links}) are a second route to the projects-and-links points (\`student-roles\`). The better route counts, so it never lowers a score. Informal work with no employer (babysitting, lawn care) counts as work.`,
  "",
);
writeFileSync(join(dest, "references/grading-rules.md"), rules.join("\n"));

const regions = [
  "# Regions",
  "",
  "Generated from dokimasia-cv/dokimasia.",
  "",
  "| key | region | term | photo (resume / cv) | personal data hurts | pages (early / experienced / cv) | dates | spelling |",
  "|---|---|---|---|---|---|---|---|",
];
for (const [k, r] of Object.entries(REGIONS))
  regions.push(
    `| \`${k}\` | ${r.label} | ${r.term} | ${r.photo.resume} / ${r.photo.cv} | ${r.personalDataHurts ? "yes" : "no"} | ${r.pages.early} / ${r.pages.experienced} / ${r.pages.cv} | ${r.dates} | en-${r.spelling.toUpperCase()} |`,
  );
writeFileSync(join(dest, "references/regions.md"), `${regions.join("\n")}\n`);
const research = [
  "# Research behind the grader",
  "",
  "Generated from dokimasia-cv/dokimasia. Every study was checked by DOI. Cite these when you explain a finding; don't claim more than the finding says.",
  "",
  "The 7-second skim: Ladders' 2018 eye-tracking study found recruiters spend about 7.4 seconds on a first pass, on name, current and previous titles and companies, dates, and education. It is an industry study, not peer-reviewed.",
  "",
];
for (const st of [...STUDIES].sort((a, b) => b.year - a.year))
  research.push(
    `## ${st.authors[0]?.split(",")[0]}${st.authors.length > 1 ? " et al." : ""} ${st.year}: ${st.title}`,
    "",
    `- ${st.venue}. https://doi.org/${st.doi}`,
    `- Who: ${english(msg(`sources.studies.${st.id}.population`))}`,
    `- Found: ${english(msg(`sources.studies.${st.id}.finding`))}`,
    `- For the grader: ${st.direction}. Rules: ${st.rules.map((r) => `\`${r}\``).join(", ")}`,
    "",
  );
writeFileSync(join(dest, "references/research.md"), research.join("\n"));
console.log(`wrote plugin files to ${dest}`);

import { buildContext } from "../grade/context";
import { QUANTIFIED } from "../grade/text";
import { mentions } from "../grade/skills";
import { skillCredit } from "../jobs/match";
import type { JobTarget } from "../jobs/types";
import type { Resume } from "../resume/types";

/** A gap the writer must fill. The grader flags any left in. */
export const BLANK = /\[[^\]\n]*\]/g;

export function greeting(job: JobTarget, manager?: string): string {
  const name = manager?.trim();
  return name ? `Dear ${name},` : `Hello ${job.company ? `${job.company} team` : "hiring team"},`;
}

// The best bullet that shows a skill: with a number first, then the shortest.
function proof(resume: Resume, skill: string): { line: string; where: string } | undefined {
  const hits: { line: string; where: string }[] = [];
  for (const w of resume.work ?? [])
    for (const h of w.highlights ?? []) if (mentions(h, skill)) hits.push({ line: h, where: w.name ?? "" });
  for (const p of resume.projects ?? [])
    for (const h of p.highlights ?? []) if (mentions(h, skill)) hits.push({ line: h, where: p.name ?? "" });
  return hits.sort((a, b) => Number(QUANTIFIED.test(b.line)) - Number(QUANTIFIED.test(a.line)) || a.line.length - b.line.length)[0];
}

// Bullets start with a verb ("Cut settlement time..."): lower-case it to follow "I".
const asClause = (s: string) => s.replace(/\*\*/g, "").replace(/[.;]\s*$/, "").replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase());

/**
 * A three-paragraph skeleton from the resume and the job: opening, two or three
 * required skills with the bullet that proves each, and a close. No text is made up:
 * what only the writer knows is left as a [blank].
 */
export function draftLetter(resume: Resume, job: JobTarget, manager?: string): string {
  const ctx = buildContext(resume, { region: "us", docType: "resume" });
  const role = job.title || "[role]";
  const company = job.company || "[company]";
  const who = resume.basics.label ? `I am a ${resume.basics.label.split(/[|,]/)[0].trim().replace(/^(?:a|an)\s+/i, "")}` : "I [what you do]";
  const open = `${who}, and I would like to apply for the ${role} role at ${company}. [One line on why this team or product.]`;

  const shown = job.req.required.filter((s) => skillCredit(ctx, s).inBody);
  const lines: string[] = [];
  const used = new Set<string>();
  for (const skill of shown) {
    const p = proof(resume, skill);
    if (!p || used.has(p.line)) continue;
    used.add(p.line);
    lines.push(`At ${p.where || "[where]"} I worked with ${skill} and ${asClause(p.line)}.`);
    if (lines.length === 3) break;
  }
  const middle = lines.length
    ? `You are asking for ${shown.slice(0, 3).join(", ")}. ${lines.join(" ")}`
    : "[Two or three things you have done that match what the post asks for, with numbers.]";

  const close = `I would welcome the chance to talk about how I could help ${company}. [Anything else they should know.]\n\nThank you,\n${resume.basics.name || "[your name]"}`;
  return [greeting(job, manager), open, middle, close].join("\n\n");
}

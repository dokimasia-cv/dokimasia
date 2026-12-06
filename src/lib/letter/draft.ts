/**
 * @file src/lib/letter/draft.ts
 * @desc Builds a cover letter skeleton from a resume and a job, and holds the pattern
 *       for blanks the writer must fill.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { buildContext } from "../grade/context";
import { covers } from "../grade/skills";
import { QUANTIFIED } from "../grade/text";
import { skillCredit } from "../jobs/match";
import type { JobTarget } from "../jobs/types";
import type { Resume } from "../resume/types";

const ROLE =
  /\b(?:engineer|developer|designer|scientist|analyst|architect|manager|lead|consultant|administrator|researcher|programmer|specialist|technician|intern|student|founder|director)s?$/i;
/**
 * Join items as a sentence list: "a and b", or "a, b and c".
 * @param xs - the items
 * @returns the joined text
 */
const list = (xs: string[]) =>
  xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

/** A gap the writer must fill. The grader flags any left in. */
export const BLANK = /\[[^\]\n]*\]/g;

/**
 * Write the salutation: the hiring manager by name when known, otherwise the company team.
 * @param job - the job applied to
 * @param manager - hiring manager's name, if known
 * @returns the greeting line
 */
export const greeting = (job: JobTarget, manager?: string): string => {
  const name = manager?.trim();
  return name ? `Dear ${name},` : `Hello ${job.company ? `${job.company} team` : "hiring team"},`;
};

/**
 * Find the best bullet that shows a skill: one with a number first, then the shortest. A relative counts ("Bun" for Node.js), and says so.
 * @param resume - the resume to search
 * @param skill - the skill to prove
 * @returns the bullet, where it is from and the related skill used, or undefined when nothing shows it
 */
const proof = (
  resume: Resume,
  skill: string,
): { line: string; where: string; via?: string } | undefined => {
  const hits: { line: string; where: string; via?: string }[] = [];
  const add = (h: string, where = "") => {
    const c = covers(h, skill);
    if (c.hit) hits.push({ line: h, where, via: c.via });
  };
  for (const w of resume.work ?? [])
    for (const h of [...(w.highlights ?? []), ...(w.summary ? [w.summary] : [])]) add(h, w.name);
  for (const p of resume.projects ?? []) for (const h of p.highlights ?? []) add(h, p.name);
  return hits.sort(
    (a, b) =>
      Number(QUANTIFIED.test(b.line)) - Number(QUANTIFIED.test(a.line)) ||
      a.line.length - b.line.length,
  )[0];
};

/**
 * Turn a bullet into a clause that follows "I": no bold markers or end punctuation, and the leading verb lowercased.
 * @param s - the bullet
 * @returns the clause
 */
const asClause = (s: string) =>
  s
    .replace(/\*\*/g, "")
    .replace(/[.;]\s*$/, "")
    .replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase());

/**
 * A three-paragraph skeleton from the resume and the job: opening, two or three
 * required skills with the bullet that proves each, and a close. No text is made up:
 * what only the writer knows is left as a [blank].
 */
export const draftLetter = (resume: Resume, job: JobTarget, manager?: string): string => {
  const ctx = buildContext(resume, { region: "us", docType: "resume" });
  const role = job.title || "[role]";
  const company = job.company || "[company]";
  // Only a label that reads as a job ("Backend Engineer") makes "I am a ..."; "Software Architecture | ..." does not.
  const head = (resume.basics.label ?? "")
    .split(/[|,@·–]/)[0]
    .trim()
    .replace(/^(?:a|an)\s+/i, "");
  const who = ROLE.test(head)
    ? `I am ${/^[aeiou]/i.test(head) ? "an" : "a"} ${head}`
    : "I am [what you do, in a few words]";
  const open = `${who}, and I would like to apply for the ${role} role at ${company}. [One line on why this team or product.]`;

  const shown = job.req.required.filter((s) => skillCredit(ctx, s).credit > 0);
  const lines: string[] = [];
  const used = new Set<string>();
  for (const skill of shown) {
    const p = proof(resume, skill);
    if (!p || used.has(p.line)) continue;
    used.add(p.line);
    lines.push(
      `At ${p.where || "[where]"}, I ${asClause(p.line)}${p.via ? ` (${p.via}, which carries over to ${skill})` : ""}.`,
    );
    if (lines.length === 3) break;
  }
  const middle = lines.length
    ? `The post asks for ${list(shown.slice(0, 4))}, and that is the work I do. ${lines.join(" ")}`
    : "[Two or three things you have done that match what the post asks for, with numbers.]";

  const close = `I would welcome the chance to talk about how I could help ${company}. [Anything else they should know.]\n\nThank you,\n${resume.basics.name || "[your name]"}`;
  return [greeting(job, manager), open, middle, close].join("\n\n");
};

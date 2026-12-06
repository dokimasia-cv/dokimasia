/**
 * @file src/lib/parse/issues.ts
 * @desc Spots signs that a PDF was parsed wrongly, so the grade page can warn before anyone
 *       trusts a score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../resume/types";

/**
 * List signs a PDF was read wrongly. Shown above the grade so nobody trusts a score built on a bad parse.
 * @param resume - the parsed resume
 * @returns warning messages, empty when the parse looks sound
 */
export const parseIssues = (resume: Resume): string[] => {
  const out: string[] = [];
  const name = resume.basics.name?.trim() ?? "";
  if (!name) out.push("No name was found at the top.");
  else if (/\d{3}|@|\b(?:tel(?:ephone)?|phone|mobile|email)\b/i.test(name))
    out.push(`The name was read as "${name}", which looks like contact details.`);
  const work = resume.work ?? [];
  if (!work.length && !resume.education?.length && !resume.skills?.length)
    out.push("No work, education or skills sections were found.");
  else if (work.length && !work.some((w) => w.startDate)) out.push("None of the jobs has a date.");
  const words = resume.basics.summary?.trim().split(/\s+/).length ?? 0;
  if (words > 250)
    out.push(`The summary is ${words} words long, so other sections probably ended up in it.`);
  return out;
};

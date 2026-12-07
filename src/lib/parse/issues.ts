/**
 * @file src/lib/parse/issues.ts
 * @desc Spots signs that a PDF was parsed wrongly, so the grade page can warn before anyone
 *       trusts a score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import type { Resume } from "../resume/types";

/**
 * List signs a PDF was read wrongly. Shown above the grade so nobody trusts a score built on a bad parse.
 * @param resume - the parsed resume
 * @returns warnings (keys under "issues" in workspace.json), empty when the parse looks sound
 */
export const parseIssues = (resume: Resume): Msg[] => {
  const out: Msg[] = [];
  const name = resume.basics.name?.trim() ?? "";
  if (!name) out.push(msg("workspace.issues.noName"));
  else if (/\d{3}|@|\b(?:tel(?:ephone)?|phone|mobile|email)\b/i.test(name))
    out.push(msg("workspace.issues.nameContact", { name }));
  const work = resume.work ?? [];
  if (!work.length && !resume.education?.length && !resume.skills?.length)
    out.push(msg("workspace.issues.noSections"));
  else if (work.length && !work.some((w) => w.startDate)) out.push(msg("workspace.issues.noDates"));
  const words = resume.basics.summary?.trim().split(/\s+/).length ?? 0;
  if (words > 250) out.push(msg("workspace.issues.longSummary", { words }));
  return out;
};

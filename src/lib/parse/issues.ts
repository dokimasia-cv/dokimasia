import type { Resume } from "../resume/types";

// Signs a PDF was read wrongly. Shown above the grade so nobody trusts a score built on a bad parse.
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

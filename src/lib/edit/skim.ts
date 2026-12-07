/**
 * @file src/lib/edit/skim.ts
 * @desc Models what a recruiter takes in on a first skim of a resume and what that skim
 *       skips.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { dateWordsFor, resumeLanguage } from "../lang";
import { showRange } from "../render/dates";
import type { Resume } from "../resume/types";

// What a recruiter takes in on a first skim. Ladders' 2018 eye-tracking study found
// about 7.4 seconds per resume, spent on the name, current and previous titles and
// companies with their dates, and education. Everything else is what that skim skips.
export type Skim = {
  name?: string;
  roles: { title: string; company?: string; dates: string }[];
  education?: string;
  skipped: { bullets: number; summary: boolean; skills: number; projects: number };
  /** Keys under "skim" in grade.json. */
  gaps: Msg[];
};

/**
 * Work out what a recruiter sees on a first skim: the name, the two latest roles with dates, and education. It also counts what the skim skips and lists gaps in what it would need.
 * @param r - the resume
 * @returns the skim summary
 */
export const skim = (r: Resume): Skim => {
  const work = r.work ?? [];
  const words = dateWordsFor(resumeLanguage(r));
  const roles = work.slice(0, 2).map((w) => ({
    title: w.position ?? "",
    company: w.name,
    dates: showRange(w.startDate, w.endDate, words),
  }));
  const gaps: Msg[] = [];
  if (!r.basics.name) gaps.push(msg("grade.skim.noName"));
  if (!work.length) gaps.push(msg("grade.skim.noTitles"));
  roles.forEach((x, i) => {
    const which = i === 0 ? "current" : "previous";
    if (!x.title) gaps.push(msg("grade.skim.roleNoTitle", { which }));
    if (!x.dates) gaps.push(msg("grade.skim.roleNoDates", { which }));
  });
  const e = r.education?.[0];
  return {
    name: r.basics.name,
    roles,
    education: e ? [e.studyType, e.area, e.institution].filter(Boolean).join(", ") : undefined,
    skipped: {
      bullets: work.reduce((n, w) => n + (w.highlights?.length ?? 0), 0),
      summary: !!r.basics.summary,
      skills: (r.skills ?? []).reduce(
        (n, s) => n + (s.keywords?.length ?? 0) + (s.name ? 1 : 0),
        0,
      ),
      projects: r.projects?.length ?? 0,
    },
    gaps,
  };
};

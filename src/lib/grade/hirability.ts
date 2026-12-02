import { yearOf } from "../parse/dates";
import type { Resume } from "../resume/types";
import { careerYears, isEarlyCareer, splitSkills } from "./context";
import { ACTION_VERBS, MONEY, QUANTIFIED, SCALE, bullets } from "./text";
import { Tally, type GradeOptions, type Score } from "./types";

const SENIOR = /\b(?:senior|sr\.?|lead|principal|staff|head of|director|vp|chief)\b/i;

export function hirability(resume: Resume, opts: GradeOptions): Score {
  const t = new Tally(40);
  const now = opts.now ?? new Date().getFullYear();
  const lines = bullets(resume);
  const work = resume.work ?? [];

  if (!work.length) t.add("no-work", -10, "No work experience found.");

  const quantified = lines.filter((l) => QUANTIFIED.test(l));
  if (quantified.length) t.add("quantified", Math.min(quantified.length * 3, 15), "Bullets with numbers.", `${quantified.length} of ${lines.length}`);
  else if (lines.length >= 3) t.add("no-numbers", -5, "No numbers anywhere. Add users, %, $, time saved.");

  const figures = [...new Set(lines.flatMap((l) => [l.match(MONEY)?.[0], l.match(SCALE)?.[0]]).filter((f): f is string => !!f))];
  if (figures.length) {
    const early = isEarlyCareer(resume, now);
    const bonus = Math.min(figures.length * 5, 15) * (early ? 1.5 : 1);
    t.add("real-figures", bonus, early ? "Real revenue/user figures this early in a career stand out." : "Real revenue/user figures.", figures.slice(0, 4).join(", "));
  }

  const highlights = work.flatMap((w) => w.highlights ?? []);
  if (highlights.length >= 3) {
    const verbs = highlights.filter((h) => ACTION_VERBS.has(h.split(/\s+/)[0].toLowerCase().replace(/[^a-z-]/g, "")));
    const ratio = verbs.length / highlights.length;
    if (ratio >= 0.6) t.add("action-verbs", 5, "Bullets start with action verbs.");
    else if (ratio < 0.3) t.add("weak-verbs", -5, "Few bullets start with an action verb.", highlights.find((h) => !verbs.includes(h)));
  }

  const live = [...work, ...(resume.projects ?? [])].filter((e) => e.url);
  if (live.length) t.add("live-links", 5, "Shipped work with live links.");

  const { hard, soft } = splitSkills(resume);
  if (hard.length) t.add("hard-skills", Math.min(hard.length, 20) * 0.5, "Hard skills listed.", `${hard.length}`);
  if (soft.length) t.add("soft-skills", Math.min(soft.length, 6) * 0.17, "Soft skills count for about a third of hard skills.", soft.join(", "));

  const title = [resume.basics.label, work[0]?.position].filter(Boolean).join(" ");
  const years = careerYears(resume, now);
  const firstJob = Math.min(...work.map((w) => yearOf(w.startDate) ?? now));
  if (SENIOR.test(title) && now - firstJob < 3 && !/founder/i.test(title)) {
    t.add("seniority", -10, `Senior title with under 3 years of experience.`, title);
  }
  if (years === undefined && work.length) t.add("no-dates", -5, "Work entries have no dates.");
  return t.result();
}

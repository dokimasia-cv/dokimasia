import { yearOf } from "../parse/dates";
import type { Resume } from "../resume/types";
import { findSkill } from "./skills";
import { skillTerms } from "./text";

// Years since the earliest dated job or course; students count as early career.
export function careerYears(resume: Resume, now: number): number | undefined {
  const starts = [...(resume.work ?? []), ...(resume.education ?? [])]
    .map((e) => yearOf(e.startDate))
    .filter((y): y is number => y !== undefined);
  return starts.length ? now - Math.min(...starts) : undefined;
}

export function isStudent(resume: Resume, now: number): boolean {
  return (resume.education ?? []).some((e) => (yearOf(e.endDate) ?? 0) >= now || (!e.endDate && e.startDate));
}

export function isEarlyCareer(resume: Resume, now: number): boolean {
  const years = careerYears(resume, now);
  return isStudent(resume, now) || (years !== undefined && years <= 4);
}

export function splitSkills(resume: Resume) {
  const terms = skillTerms(resume);
  const hard: string[] = [];
  const soft: string[] = [];
  for (const t of terms) (findSkill(t)?.kind === "soft" ? soft : hard).push(t);
  return { terms, hard, soft };
}

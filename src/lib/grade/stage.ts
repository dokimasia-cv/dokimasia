/**
 * @file src/lib/grade/stage.ts
 * @desc Career stage labels and detection from education and work dates.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { yearOf } from "../parse/dates";
import type { Resume, Stage } from "../resume/types";

const FOUNDER = /\b(?:founder|co-founder|ceo|owner|self-employed|freelance)\b/i;

export const STAGES: Record<Stage, string> = {
  student: "Student",
  "new-grad": "New grad",
  early: "Early career",
  changer: "Career changer",
  founder: "Founder / self-employed",
  experienced: "Experienced (8+ years)",
};

/** Stage keys in display order. */
export const STAGE_KEYS = Object.keys(STAGES) as Stage[];

/**
 * Narrow an unknown value to a Stage.
 * @param v - value from saved resume meta
 */
export const isStage = (v: unknown): v is Stage => STAGE_KEYS.includes(v as Stage);

/**
 * Guess the career stage from education and work dates. Career changer is not detected; users
 * pick it.
 * @param resume - resume to inspect
 * @param now - current year
 * @returns the stage
 */
export const detectStage = (resume: Resume, now: number): Stage => {
  const work = resume.work ?? [];
  const education = resume.education ?? [];
  const studying = education.some(
    (e) => (yearOf(e.endDate) ?? 0) >= now || (e.startDate && !e.endDate),
  );
  const firstJob = Math.min(...work.map((w) => yearOf(w.startDate) ?? now), now);
  const years = now - firstJob;
  if (years >= 8) return "experienced";
  if (work.some((w) => !w.endDate && FOUNDER.test(`${w.position ?? ""}`)))
    return studying ? "student" : "founder";
  if (studying) return "student";
  const graduated = Math.max(...education.map((e) => yearOf(e.endDate) ?? 0), 0);
  if (graduated && now - graduated <= 1 && years <= 2) return "new-grad";
  return "early";
};

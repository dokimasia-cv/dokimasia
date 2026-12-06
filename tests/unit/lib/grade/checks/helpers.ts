/**
 * @file tests/unit/lib/grade/checks/helpers.ts
 * @desc Builders and lookups shared by the grading check tests.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { grade } from "@/lib/grade";
import type { Finding, GradeOptions, GradeResult } from "@/lib/grade/types";
import type { Resume, Work } from "@/lib/resume/types";

export const US: GradeOptions = { region: "us", docType: "resume", now: 2026, today: "2026-06" };

/**
 * Build a work entry at a made-up company with the given bullets.
 * @param highlights - the bullets
 * @param extra - fields that override the defaults
 * @returns a Work entry
 */
export const job = (highlights: string[], extra: Partial<Work> = {}): Work => ({
  name: "Acme",
  position: "Engineer",
  startDate: "2022-01",
  endDate: "2024-01",
  highlights,
  ...extra,
});
/**
 * Build a minimal resume with only a name and email.
 * @param extra - fields merged over the defaults
 * @returns a Resume
 */
export const resume = (extra: Partial<Resume> = {}): Resume => ({
  basics: { name: "Jane", email: "jane@gmail.com" },
  ...extra,
});
/**
 * Collect every finding from each score and the flags of a grade result.
 * @param r - grade result
 * @returns all findings in one list
 */
export const all = (r: GradeResult): Finding[] =>
  [r.ats, r.professionalism, r.personality, r.hirability, r.larp]
    .flatMap((s) => s?.findings ?? [])
    .concat(r.flags);
/**
 * Grade a resume and return the finding with the given id, if any.
 * @param r - resume to grade
 * @param id - finding id to look for
 * @param o - grade options, US by default
 * @returns the matching finding or undefined
 */
export const find = (r: Resume, id: string, o: GradeOptions = US) =>
  all(grade(r, o)).find((f) => f.id === id);

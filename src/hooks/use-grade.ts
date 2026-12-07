/**
 * @file src/hooks/use-grade.ts
 * @desc Grades a resume with the grader loaded on demand, so pages that open empty do not ship
 *       the rule tables and research data in their first load.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { useEffect, useMemo, useState } from "react";
import type { GradeOptions, GradeResult } from "@/lib/grade";
import type { Resume } from "@/lib/resume/types";

type Grader = typeof import("@/lib/grade");

/** Shared across components, so the module loads once per page. */
let loaded: Grader | undefined;

/**
 * Grade a resume. The grader starts loading after hydration, when the first paint is done, and is
 * usually in place before anyone has picked a file.
 * @param resume - the resume to grade, or nothing while none is open
 * @param opts - grading options; each field is a memo dependency
 * @returns the result, or null while there is no resume or the grader is still loading
 */
export const useGrade = (
  resume: Resume | null | undefined,
  opts: GradeOptions,
): GradeResult | null => {
  const [grader, setGrader] = useState(loaded);
  useEffect(() => {
    if (grader) return;
    let live = true;
    import("@/lib/grade").then((m) => {
      loaded = m;
      if (live) setGrader(m);
    });
    return () => {
      live = false;
    };
  }, [grader]);
  const { region, docType, stage, language, layout, spell, job } = opts;
  return useMemo(
    () =>
      resume && grader
        ? grader.grade(resume, { region, docType, stage, language, layout, spell, job })
        : null,
    [grader, resume, region, docType, stage, language, layout, spell, job],
  );
};

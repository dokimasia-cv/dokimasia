import type { Resume } from "../resume/types";
import { ats } from "./ats";
import { flags } from "./flags";
import { hirability } from "./hirability";
import { larp } from "./larp";
import { personality } from "./personality";
import { professionalism } from "./professionalism";
import type { GradeOptions, GradeResult } from "./types";

export function grade(resume: Resume, opts: GradeOptions): GradeResult {
  return {
    ats: opts.layout ? ats(resume, opts.layout, opts) : undefined,
    professionalism: professionalism(resume, opts),
    personality: personality(resume),
    hirability: hirability(resume, opts),
    larp: larp(resume, opts),
    flags: flags(resume, opts),
  };
}

export type { Finding, GradeOptions, GradeResult, LayoutFacts, Score } from "./types";
export { layoutFacts } from "./layout";

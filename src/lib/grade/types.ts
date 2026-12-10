/**
 * @file src/lib/grade/types.ts
 * @desc Public types for grading: findings, scores, options, layout facts and results, plus the

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Msg } from "@/i18n/msg";
import type { ResumeLanguage } from "../lang";
import type { DocType, Region, Stage } from "../resume/types";

export type Finding = {
  id: string;
  delta: number;
  /** What the finding says, as a message reference. Plain strings are left from producers that
   *  are not translated yet. */
  message: Msg;
  evidence?: Msg | string;
  /** The most this finding could have earned, for findings that are a share of a total (job match parts). */
  max?: number;
  /** Where in the resume it applies, e.g. "work[1].highlights[2]". First of `paths`. */
  path?: string;
  paths?: string[];
  /** Id of a mechanical fix in src/lib/edit/fixes that resolves it. */
  fix?: string;
};
// `start` is the score before any finding: the base, stretched when the score is scaled.
export type Score = { score: number; findings: Finding[]; start?: number };

export type LayoutFacts = {
  pages: number;
  columns: boolean;
  contactInMargin: boolean;
  imageOnly: boolean;
  hasPhoto: boolean;
  tinyText?: number;
  skillGraphics?: boolean;
  /** Private-use or unmapped glyphs (icon fonts) in the text layer. */
  glyphs?: number;
  /** Lines styled like section headings that are not standard section names. */
  oddHeadings?: string[];
};

// Returns true when a word is spelled correctly. Loaded lazily in the browser.
export type SpellCheck = (word: string) => boolean;

export type JobTarget = import("../jobs/types").JobTarget;

export type GradeOptions = {
  region: Region;
  docType: DocType;
  stage?: Stage;
  /** Field profile. Guessed from titles and skills when left out. */
  field?: import("./field").Field;
  layout?: LayoutFacts;
  now?: number;
  /** Current month as YYYY-MM, for future-date checks. Defaults to the real date, or December of `now`. */
  today?: string;
  spell?: SpellCheck;
  job?: JobTarget;
  /** The resume's language. Guessed from its text when left out. */
  language?: ResumeLanguage;
};

export type ScoreKey = "ats" | "professionalism" | "personality" | "hirability" | "larp";

export type GradeResult = {
  stage: Stage;
  /** The field the resume was graded as. */
  field: import("./field").Field;
  /** Early career: real figures count for more. */
  early?: boolean;
  ats?: Score;
  professionalism: Score;
  personality: Score;
  hirability: Score;
  larp: Score;
  match?: Score;
  /** The language the resume was graded as. */
  language: ResumeLanguage;
  flags: Finding[];
};

export const BASE: Record<ScoreKey, number> = {
  ats: 100,
  professionalism: 60,
  personality: 40,
  hirability: 40,
  larp: 0,
};

import type { DocType, Region, Stage } from "../resume/types";

export type Finding = { id: string; delta: number; message: string; evidence?: string };
export type Score = { score: number; findings: Finding[] };

export type LayoutFacts = {
  pages: number;
  columns: boolean;
  contactInMargin: boolean;
  imageOnly: boolean;
  hasPhoto: boolean;
  tinyText?: number;
  skillGraphics?: boolean;
};

// Returns true when a word is spelled correctly. Loaded lazily in the browser.
export type SpellCheck = (word: string) => boolean;

export type JobTarget = { title: string; req: import("../jobs/types").JobRequirements };

export type GradeOptions = {
  region: Region;
  docType: DocType;
  stage?: Stage;
  layout?: LayoutFacts;
  now?: number;
  spell?: SpellCheck;
  job?: JobTarget;
};

export type ScoreKey = "ats" | "professionalism" | "personality" | "hirability" | "larp";

export type GradeResult = {
  stage: Stage;
  ats?: Score;
  professionalism: Score;
  personality: Score;
  hirability: Score;
  larp: Score;
  match?: Score;
  flags: Finding[];
};

export const BASE: Record<ScoreKey, number> = { ats: 100, professionalism: 60, personality: 40, hirability: 40, larp: 0 };

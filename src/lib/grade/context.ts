import type { Resume, Stage } from "../resume/types";
import { REGIONS, type RegionRules } from "./region";
import { findSkill } from "./skills";
import { detectStage } from "./stage";
import { allWork, bullets, corpus, skillTerms } from "./text";
import type { GradeOptions, LayoutFacts, SpellCheck } from "./types";

export type GradeContext = {
  resume: Resume;
  opts: GradeOptions;
  layout?: LayoutFacts;
  region: RegionRules;
  stage: Stage;
  now: number;
  /** All prose including job titles. */
  corpus: string;
  /** All prose except job titles, so a title cannot back up itself. */
  body: string;
  /** Work and project summaries plus highlights. */
  bullets: string[];
  /** Work highlights with the role they belong to. */
  highlights: { text: string; current: boolean }[];
  skills: { terms: string[]; hard: string[]; soft: string[] };
  early: boolean;
  spell?: SpellCheck;
};

// Bold markers (**x**) are presentation; grading reads plain text.
function plain(resume: Resume): Resume {
  return JSON.parse(JSON.stringify(resume), (_, v) => (typeof v === "string" ? v.replace(/\*\*(.+?)\*\*/g, "$1") : v));
}

export function buildContext(raw: Resume, opts: GradeOptions): GradeContext {
  const resume = plain(raw);
  const now = opts.now ?? new Date().getFullYear();
  const stage = opts.stage ?? detectStage(resume, now);
  const terms = skillTerms(resume);
  const hard: string[] = [];
  const soft: string[] = [];
  for (const t of terms) (findSkill(t)?.kind === "soft" ? soft : hard).push(t);
  const firstJob = Math.min(...(resume.work ?? []).map((w) => Number(w.startDate?.slice(0, 4)) || now), now);
  return {
    resume,
    opts,
    layout: opts.layout,
    region: REGIONS[opts.region] ?? REGIONS.us,
    stage,
    now,
    corpus: corpus(resume),
    body: corpus(resume, false),
    bullets: bullets(resume),
    highlights: allWork(resume).flatMap((w) => (w.highlights ?? []).map((text) => ({ text, current: !w.endDate }))),
    skills: { terms, hard, soft },
    early: ["student", "new-grad", "founder"].includes(stage) || now - firstJob <= 4,
    spell: opts.spell,
  };
}

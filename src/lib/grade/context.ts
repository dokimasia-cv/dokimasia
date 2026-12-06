import type { Resume, Stage } from "../resume/types";
import { REGIONS, type RegionRules } from "./region";
import { findSkill } from "./skills";
import { detectStage } from "./stage";
import { corpus, type Located, located, skillTerms } from "./text";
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
  /** Every summary, description and bullet with its path. `bullets` is the same list as plain text. */
  lines: Located[];
  /** Work highlights with the role they belong to. */
  highlights: Located[];
  /** All bullets: work, project and volunteer highlights. */
  points: Located[];
  /** Current month as a month index (year * 12 + month). */
  month: number;
  skills: { terms: string[]; hard: string[]; soft: string[] };
  early: boolean;
  spell?: SpellCheck;
};

// Bold markers (**x**) are presentation; grading reads plain text.
const plain = (resume: Resume): Resume => {
  return JSON.parse(JSON.stringify(resume), (_, v) =>
    typeof v === "string" ? v.replace(/\*\*(.+?)\*\*/g, "$1") : v,
  );
};

export const buildContext = (raw: Resume, opts: GradeOptions): GradeContext => {
  const resume = plain(raw);
  const now = opts.now ?? new Date().getFullYear();
  const stage = opts.stage ?? detectStage(resume, now);
  const terms = skillTerms(resume);
  const hard: string[] = [];
  const soft: string[] = [];
  for (const t of terms) (findSkill(t)?.kind === "soft" ? soft : hard).push(t);
  const lines = located(resume);
  const today = opts.today?.match(/^(\d{4})-(\d{2})/);
  const real = new Date();
  const month = today
    ? Number(today[1]) * 12 + Number(today[2]) - 1
    : opts.now
      ? opts.now * 12 + 11
      : real.getFullYear() * 12 + real.getMonth();
  const firstJob = Math.min(
    ...(resume.work ?? []).map((w) => Number(w.startDate?.slice(0, 4)) || now),
    now,
  );
  return {
    resume,
    opts,
    layout: opts.layout,
    region: REGIONS[opts.region] ?? REGIONS.us,
    stage,
    now,
    corpus: corpus(resume),
    body: corpus(resume, false),
    bullets: lines.map((l) => l.text),
    lines,
    highlights: lines.filter((l) => l.bullet && l.kind === "work"),
    points: lines.filter((l) => l.bullet),
    month,
    skills: { terms, hard, soft },
    early: ["student", "new-grad", "founder"].includes(stage) || now - firstJob <= 4,
    spell: opts.spell,
  };
};

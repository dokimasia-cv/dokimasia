/**
 * @file src/lib/grade/context.ts
 * @desc Builds the GradeContext every rule reads: the resume with markup stripped, the region

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Region } from "@/lib/resume/types";
import { detectLanguage, type ResumeLanguage, type Words, wordsFor } from "../lang";
import type { Resume, Stage } from "../resume/types";
import { detectField, type Field } from "./field";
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
  /** The region's key, for its translated name. */
  regionId: Region;
  stage: Stage;
  /** Field profile: which software-only wins count. */
  field: Field;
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
  /** The resume's language; checks that read English wording skip other languages. */
  language: ResumeLanguage;
  /** The grading words of that language, from lexicon/<language>.json. */
  words: Words;
};

/**
 * Strip bold markers (**x**) from every string in a resume, since they are presentation and
 * grading reads plain text.
 * @param resume - resume as the user wrote it
 * @returns a deep copy with the markers removed
 */
const plain = (resume: Resume): Resume => {
  return JSON.parse(JSON.stringify(resume), (_, v) =>
    typeof v === "string" ? v.replace(/\*\*(.+?)\*\*/g, "$1") : v,
  );
};

/**
 * Derive everything the rules need from a resume: the cleaned copy, region, stage, current
 * month, prose views and skill lists.
 * @param raw - resume as saved
 * @param opts - grading options
 * @returns the context handed to each rule
 */
export const buildContext = (raw: Resume, opts: GradeOptions): GradeContext => {
  const resume = plain(raw);
  const now = opts.now ?? new Date().getFullYear();
  const stage = opts.stage ?? detectStage(resume, now);
  const terms = skillTerms(resume);
  const hard: string[] = [];
  const soft: string[] = [];
  for (const t of terms) (findSkill(t)?.kind === "soft" ? soft : hard).push(t);
  // Software skills only: hard counts every listed skill, a nurse's included.
  const known = hard.filter((h) => findSkill(h)?.kind === "hard").length;
  const field = opts.field ?? detectField(resume, known);
  const lines = located(resume);
  const text = corpus(resume);
  const language = opts.language ?? detectLanguage(text);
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
    regionId: opts.region in REGIONS ? opts.region : "us",
    stage,
    field,
    now,
    corpus: text,
    body: corpus(resume, false),
    bullets: lines.map((l) => l.text),
    lines,
    highlights: lines.filter((l) => l.bullet && l.kind === "work"),
    points: lines.filter((l) => l.bullet),
    month,
    skills: { terms, hard, soft },
    early: ["student", "new-grad", "founder"].includes(stage) || now - firstJob <= 4,
    spell: opts.spell,
    language,
    words: wordsFor(language),
  };
};

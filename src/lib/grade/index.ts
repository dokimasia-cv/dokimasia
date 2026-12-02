import type { Resume } from "../resume/types";
import { matchScore } from "../jobs/match";
import { buildContext } from "./context";
import { RULES } from "./rules";
import { BASE, type Finding, type GradeOptions, type GradeResult, type Score, type ScoreKey } from "./types";

function total(key: ScoreKey, findings: Finding[]): Score {
  const sum = findings.reduce((n, f) => n + f.delta, BASE[key]);
  return { score: Math.max(0, Math.min(100, Math.round(sum))), findings };
}

export function grade(resume: Resume, opts: GradeOptions): GradeResult {
  const ctx = buildContext(resume, opts);
  const by: Record<ScoreKey | "flag", Finding[]> = { ats: [], professionalism: [], personality: [], hirability: [], larp: [], flag: [] };
  for (const r of RULES) {
    if (r.meta.score === "ats" && !ctx.layout) continue;
    by[r.meta.score].push(...r.run(ctx));
  }
  return {
    stage: ctx.stage,
    ats: ctx.layout ? total("ats", by.ats) : undefined,
    professionalism: total("professionalism", by.professionalism),
    personality: total("personality", by.personality),
    hirability: total("hirability", by.hirability),
    larp: total("larp", by.larp),
    match: opts.job ? matchScore(ctx, opts.job) : undefined,
    flags: by.flag.map((f) => ({ ...f, delta: 0 })),
  };
}

export type { Finding, GradeOptions, GradeResult, JobTarget, LayoutFacts, Score, ScoreKey, SpellCheck } from "./types";
export { layoutFacts } from "./layout";
export { RULES } from "./rules";

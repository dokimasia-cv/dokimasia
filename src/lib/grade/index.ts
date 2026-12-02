import type { Resume } from "../resume/types";
import { matchScore } from "../jobs/match";
import { buildContext } from "./context";
import { RULES } from "./rules";
import { personalityCeiling } from "./rules/summary";
import { BASE, type Finding, type GradeOptions, type GradeResult, type Score, type ScoreKey } from "./types";

// `scale` stretches the base and every finding alike, so the points shown still add up to the score.
function total(key: ScoreKey, findings: Finding[], scale = 1): Score {
  const scaled = scale === 1 ? findings : findings.map((f) => ({ ...f, delta: Math.round(f.delta * scale * 10) / 10 }));
  const sum = scaled.reduce((n, f) => n + f.delta, BASE[key] * scale);
  return { score: Math.max(0, Math.min(100, Math.round(sum))), findings: scaled };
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
    personality: total("personality", by.personality, 100 / personalityCeiling(opts.docType, ctx.stage)),
    hirability: total("hirability", by.hirability),
    larp: total("larp", by.larp),
    match: opts.job ? matchScore(ctx, opts.job) : undefined,
    flags: by.flag.map((f) => ({ ...f, delta: 0 })),
  };
}

export type { Finding, GradeOptions, GradeResult, JobTarget, LayoutFacts, Score, ScoreKey, SpellCheck } from "./types";
export { layoutFacts } from "./layout";
export { RULES } from "./rules";

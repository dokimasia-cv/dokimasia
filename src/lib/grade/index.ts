/**
 * @file src/lib/grade/index.ts
 * @desc Entry point for grading. Runs every rule against a resume, sums the findings into the

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { msg } from "@/i18n/msg";
import { matchScore } from "../jobs/match";
import type { Resume } from "../resume/types";
import { buildContext } from "./context";
import { RULES } from "./rules";
import { hirabilityCeiling } from "./rules/impact";
import { personalityCeiling } from "./rules/summary";
import {
  BASE,
  type Finding,
  type GradeOptions,
  type GradeResult,
  type Score,
  type ScoreKey,
} from "./types";
import { W } from "./weights";

/**
 * Sum a base score and its findings into a clamped 0 to 100 score. `scale` stretches the base
 * and every finding alike, so the points shown still add up to the score. Points lost to the
 * clamp get their own "capped" line; rounding alone does not (96.5 shown as 97).
 * @param key - which score this is
 * @param findings - findings that apply to it
 * @param scale - multiplier applied to the base and each delta
 * @returns the score with its findings and starting value
 */
const total = (key: ScoreKey, findings: Finding[], scale = 1): Score => {
  const scaled =
    scale === 1
      ? findings
      : findings.map((f) => ({ ...f, delta: Math.round(f.delta * scale * 10) / 10 }));
  const start = Math.round(BASE[key] * scale * 10) / 10;
  const sum = scaled.reduce((n, f) => n + f.delta, start);
  const score = Math.max(0, Math.min(100, Math.round(sum)));
  // Points past the 0 to 100 range get their own line, so the list always adds up.
  // Only a real clamp, not rounding (96.5 shown as 97).
  const over = Math.round((score - Math.round(sum)) * 10) / 10;
  if (over !== 0)
    scaled.push({
      id: "capped",
      delta: over,
      message: msg("rules.capped.message", { score, sum: Math.round(sum) }),
    });
  return { score, findings: scaled, start };
};

/**
 * Run every rule against a resume and build the full grade. A rule that throws is skipped and
 * reported as a flag, so one broken check cannot take down the grade. A resume with no writing
 * or format slips gets a clean bonus, since most checks only subtract points.
 * @param resume - resume to grade
 * @param opts - region, document type and optional layout, stage, job and spell checker
 * @param rules - rules to run, defaulting to the full set
 * @returns the five scores, the optional job match and the flags
 */
export const grade = (resume: Resume, opts: GradeOptions, rules = RULES): GradeResult => {
  const ctx = buildContext(resume, opts);
  const by: Record<ScoreKey | "flag", Finding[]> = {
    ats: [],
    professionalism: [],
    personality: [],
    hirability: [],
    larp: [],
    flag: [],
  };
  let skipped = 0;
  for (const r of rules) {
    if (r.meta.score === "ats" && !ctx.layout) continue;
    if ((r.meta.english && ctx.language !== "en") || r.meta.words?.some((k) => !ctx.words.has(k))) {
      skipped++;
      continue;
    }
    // One broken check must not take down the grade: skip it and say so.
    try {
      by[r.meta.score].push(...r.run(ctx));
    } catch {
      by.flag.push({
        id: "check-failed",
        delta: 0,
        message: msg("rules.check-failed.message", { title: msg(`rules.${r.meta.id}.title`) }),
        evidence: r.meta.id,
      });
    }
  }
  if (skipped)
    by.flag.push({
      id: "language",
      delta: 0,
      message: msg("rules.language.message", {
        language: msg(`rules.language.names.${ctx.language}`),
        n: skipped,
      }),
    });
  // Most writing checks only take points away, so a clean resume needs a win for being clean
  // or it can never reach 100.
  if (!by.professionalism.some((f) => f.delta < 0))
    by.professionalism.push({
      id: "clean",
      delta: W.clean,
      message: msg("rules.clean.message"),
    });
  let match: GradeResult["match"];
  try {
    match = opts.job ? matchScore(ctx, opts.job) : undefined;
  } catch {
    by.flag.push({
      id: "check-failed",
      delta: 0,
      message: msg("rules.check-failed.match"),
    });
  }
  return {
    stage: ctx.stage,
    early: ctx.early,
    ats: ctx.layout ? total("ats", by.ats) : undefined,
    professionalism: total("professionalism", by.professionalism),
    personality: total(
      "personality",
      by.personality,
      100 / personalityCeiling(opts.docType, ctx.stage),
    ),
    hirability: total("hirability", by.hirability, 100 / hirabilityCeiling(ctx.early)),
    larp: total("larp", by.larp),
    match,
    language: ctx.language,
    flags: by.flag.map((f) => ({ ...f, delta: 0 })),
  };
};

export { layoutFacts } from "./layout";
export { RULES } from "./rules";
export type {
  Finding,
  GradeOptions,
  GradeResult,
  JobTarget,
  LayoutFacts,
  Score,
  ScoreKey,
  SpellCheck,
} from "./types";

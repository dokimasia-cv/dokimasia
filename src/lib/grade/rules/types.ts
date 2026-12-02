import type { GradeContext } from "../context";
import type { Finding, ScoreKey } from "../types";

export type RuleMeta = {
  id: string;
  score: ScoreKey | "flag";
  title: string;
  why: string;
  source?: string;
};

export type Rule = { meta: RuleMeta; run: (ctx: GradeContext) => Finding[] };

// Helper so rule files stay short: rule(meta, ctx => findings).
export function rule(meta: RuleMeta, run: Rule["run"]): Rule {
  return { meta, run };
}

export function finding(id: string, delta: number, message: string, evidence?: string): Finding {
  return { id, delta: Math.round(delta * 10) / 10, message, evidence };
}

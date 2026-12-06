import type { GradeContext } from "../context";
import type { Finding, ScoreKey } from "../types";

export type RuleGroup =
  | "ats"
  | "contact"
  | "dates"
  | "bullets"
  | "skills"
  | "structure"
  | "consistency"
  | "honesty"
  | "summary"
  | "region"
  | "certs";

export type RuleMeta = {
  id: string;
  /** Topic, for grouping in the UI. Set by the registry. */
  group?: RuleGroup;
  score: ScoreKey | "flag";
  title: string;
  why: string;
  source?: string;
};

export type Rule = { meta: RuleMeta; run: (ctx: GradeContext) => Finding[] };

// Helper so rule files stay short: rule(meta, ctx => findings).
export const rule = (meta: RuleMeta, run: Rule["run"]): Rule => {
  return { meta, run };
};

export const finding = (
  id: string,
  delta: number,
  message: string,
  evidence?: string,
  at?: { paths?: string[]; fix?: string },
): Finding => {
  const f: Finding = { id, delta: Math.round(delta * 10) / 10, message, evidence };
  if (at?.paths?.length) {
    f.path = at.paths[0];
    f.paths = at.paths;
  }
  if (at?.fix) f.fix = at.fix;
  return f;
};

// Points per hit up to a cap; works for penalties and for LARP points alike.
export const capped = (n: number, each: number, cap: number): number => {
  return each < 0 ? Math.max(n * each, cap) : Math.min(n * each, cap);
};

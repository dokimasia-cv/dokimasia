/**
 * @file src/lib/grade/rules/types.ts
 * @desc Types and small constructors shared by every rule file: Rule, RuleMeta, rule(),

 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Msg } from "@/i18n/msg";
import type { GradeWords } from "../../lang";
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
  source?: string;
  /** Reads English grammar, so it only runs on English resumes. Set by the registry. */
  english?: boolean;
  /** Word lists it matches; it is skipped when the resume's language lacks one. Set by the registry. */
  words?: (keyof GradeWords)[];
};

export type Rule = { meta: RuleMeta; run: (ctx: GradeContext) => Finding[] };

/**
 * Build a Rule from its metadata and check function, so rule files stay short.
 * @param meta - id, score, title and explanation
 * @param run - check that turns the context into findings
 * @returns the rule
 */
export const rule = (meta: RuleMeta, run: Rule["run"]): Rule => {
  return { meta, run };
};

/**
 * Build a Finding, rounding the delta to one decimal and attaching paths and a fix id when
 * given.
 * @param id - rule id
 * @param delta - points gained or lost
 * @param message - text shown to the user
 * @param evidence - quoted proof from the resume
 * @param at - paths where it applies and an optional fix id
 * @returns the finding
 */
export const finding = (
  id: string,
  delta: number,
  message: Msg,
  evidence?: Msg | string,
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

/**
 * Total points per hit up to a cap. Works for penalties and for LARP points alike.
 * @param n - number of hits
 * @param each - points per hit, negative for a penalty
 * @param cap - the limit on the total
 * @returns n * each, held within the cap
 */
export const capped = (n: number, each: number, cap: number): number => {
  return each < 0 ? Math.max(n * each, cap) : Math.min(n * each, cap);
};

/**
 * @file src/lib/oa/score.ts
 * @desc Scoring helpers for practice attempts: rubric readiness, scope totals against the
 *       time budget, and session progress.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Brief, RubricItem, ScopeChoice, ScopeItem, Tier } from "./types";

/**
 * Work out how much of the rubric weight the user has ticked.
 * @param rubric - rubric items with weights
 * @param ticks - ticked state by item id
 * @returns a percentage from 0 to 100
 */
export const readiness = (rubric: RubricItem[], ticks: Record<string, boolean>): number => {
  const total = rubric.reduce((s, r) => s + r.weight, 0);
  if (!total) return 0;
  return Math.round((rubric.reduce((s, r) => s + (ticks[r.id] ? r.weight : 0), 0) / total) * 100);
};

/**
 * List the rubric items still unticked, heaviest first.
 * @param rubric - rubric items with weights
 * @param ticks - ticked state by item id
 * @returns the open items
 */
export const gaps = (rubric: RubricItem[], ticks: Record<string, boolean>): RubricItem[] => {
  return rubric.filter((r) => !ticks[r.id]).sort((a, b) => b.weight - a.weight);
};

export type ScopeTotals = Record<Tier, number> & { unsorted: number; budget: number; over: number };

/**
 * Convert a time limit to working hours: all of it for short tests, about 6 focused hours a day for multi-day ones.
 * @param minutes - the limit in minutes
 * @returns working hours
 */
export const budgetHours = (minutes: number): number => {
  return minutes <= 720 ? minutes / 60 : Math.round((minutes / 1440) * 6);
};

/**
 * Add up scope hours per tier and compare the must tier with the budget.
 * @param items - the brief's scope items
 * @param choices - the user's tier per item id
 * @param minutes - the time limit in minutes
 * @returns hours per tier, the budget and the overrun
 */
export const scopeTotals = (
  items: ScopeItem[],
  choices: Record<string, ScopeChoice>,
  minutes: number,
): ScopeTotals => {
  const t: ScopeTotals = {
    must: 0,
    should: 0,
    cut: 0,
    unsorted: 0,
    budget: budgetHours(minutes),
    over: 0,
  };
  for (const item of items) t[choices[item.id]?.tier ?? "unsorted"] += item.hours;
  t.over = Math.max(0, +(t.must - t.budget).toFixed(2));
  return t;
};

export type ScopeDiff = { item: ScopeItem; yours: Tier; ours: Tier };

/**
 * Find items where the user's tier differs from the reference tier, largest effort first.
 * @param items - the brief's scope items
 * @param choices - the user's tier per item id
 * @returns one entry per disagreement
 */
export const scopeDiff = (
  items: ScopeItem[],
  choices: Record<string, ScopeChoice>,
): ScopeDiff[] => {
  return items
    .flatMap((item) => {
      const yours = choices[item.id]?.tier;
      return yours && yours !== item.tier ? [{ item, yours, ours: item.tier }] : [];
    })
    .sort((a, b) => b.item.hours - a.item.hours);
};

export const MIN_JUSTIFICATION = 80;
/**
 * Decide whether the reference answer may be shown: a pick and a long enough justification are required.
 * @param pick - the chosen option id
 * @param why - the user's written reason
 * @returns true when the answer can be revealed
 */
export const canReveal = (pick: string | undefined, why: string) =>
  Boolean(pick) && why.trim().length >= MIN_JUSTIFICATION;

/**
 * Estimate how far through a session the user is, for the attempt list.
 * @param brief - the brief being practised
 * @param a - the parts of the attempt that track progress
 * @returns a fraction from 0 to 1
 */
export const progress = (
  brief: Brief,
  a: {
    assumptionsRevealed: boolean;
    scopeRevealed: boolean;
    decisions: Record<string, { revealed: boolean }>;
    explain: Record<string, { revealed: boolean }>;
    rubric: Record<string, boolean>;
  },
): number => {
  const parts = [
    a.assumptionsRevealed ? 1 : 0,
    a.scopeRevealed ? 1 : 0,
    brief.decisions.length
      ? brief.decisions.filter((d) => a.decisions[d.id]?.revealed).length / brief.decisions.length
      : 1,
    brief.rubric.some((r) => a.rubric[r.id]) ? 1 : 0,
    brief.explain.length
      ? brief.explain.filter((q) => a.explain[q.id]?.revealed).length / brief.explain.length
      : 1,
  ];
  return parts.reduce((s, p) => s + p, 0) / parts.length;
};

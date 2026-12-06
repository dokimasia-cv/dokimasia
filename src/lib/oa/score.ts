import type { Brief, RubricItem, ScopeChoice, ScopeItem, Tier } from "./types";

// Share of rubric weight ticked, 0 to 100.
export const readiness = (rubric: RubricItem[], ticks: Record<string, boolean>): number => {
  const total = rubric.reduce((s, r) => s + r.weight, 0);
  if (!total) return 0;
  return Math.round((rubric.reduce((s, r) => s + (ticks[r.id] ? r.weight : 0), 0) / total) * 100);
};

// Unticked rubric items, heaviest first.
export const gaps = (rubric: RubricItem[], ticks: Record<string, boolean>): RubricItem[] => {
  return rubric.filter((r) => !ticks[r.id]).sort((a, b) => b.weight - a.weight);
};

export type ScopeTotals = Record<Tier, number> & { unsorted: number; budget: number; over: number };

// Working hours in a limit: all of it for short tests, about 6 focused hours a day for multi-day ones.
export const budgetHours = (minutes: number): number => {
  return minutes <= 720 ? minutes / 60 : Math.round((minutes / 1440) * 6);
};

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

// Items where the user's tier differs from ours, largest effort first.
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
export const canReveal = (pick: string | undefined, why: string) =>
  Boolean(pick) && why.trim().length >= MIN_JUSTIFICATION;

// Rough progress through a session, 0 to 1, for the attempt list.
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

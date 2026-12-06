import { readiness } from "./score";
import { defaultPhases, idleTimer } from "./timer";
import type { Attempt, Brief } from "./types";

export const STAGES = [
  "brief",
  "clarify",
  "scope",
  "decisions",
  "build",
  "review",
  "explain",
] as const;
export type Stage = (typeof STAGES)[number];

export const newAttempt = (
  briefId: string,
  limitMinutes: number,
  custom?: Attempt["custom"],
  now = Date.now(),
): Attempt => {
  return {
    id: crypto.randomUUID(),
    briefId,
    createdAt: now,
    updatedAt: now,
    stage: 0,
    custom,
    customScope: [],
    assumptions: "",
    assumptionsRevealed: false,
    spotted: {},
    scope: {},
    scopeRevealed: false,
    decisions: {},
    built: {},
    traps: {},
    rubric: {},
    explain: {},
    timer: idleTimer(),
    phases: defaultPhases(limitMinutes),
    readiness: 0,
  };
};

export const touch = (a: Attempt, brief: Brief, now = Date.now()): Attempt => {
  return { ...a, updatedAt: now, readiness: readiness(brief.rubric, a.rubric) };
};

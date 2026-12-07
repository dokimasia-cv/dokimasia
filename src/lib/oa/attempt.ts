/**
 * @file src/lib/oa/attempt.ts
 * @desc Creates and updates a take-home attempt: the stage list, a fresh attempt
 *       record, and the readiness refresh on each change.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Msg } from "@/i18n/msg";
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

/**
 * Create a blank attempt at the first stage with an idle timer and default phases.
 * @param briefId - id of the brief being attempted
 * @param limitMinutes - time limit for the phases
 * @param name - turns the default phase names into text in the page's language
 * @param custom - the user's own brief, when not a built-in one
 * @param now - timestamp for creation, now by default
 * @returns the new attempt
 */
export const newAttempt = (
  briefId: string,
  limitMinutes: number,
  name: (m: Msg) => string,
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
    phases: defaultPhases(limitMinutes, name),
    readiness: 0,
  };
};

/**
 * Mark an attempt as changed: set its update time and recompute readiness from the rubric.
 * @param a - the attempt
 * @param brief - the brief it belongs to
 * @param now - timestamp, now by default
 * @returns the updated attempt
 */
export const touch = (a: Attempt, brief: Brief, now = Date.now()): Attempt => {
  return { ...a, updatedAt: now, readiness: readiness(brief.rubric, a.rubric) };
};

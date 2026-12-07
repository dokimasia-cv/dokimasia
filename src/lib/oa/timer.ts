/**
 * @file src/lib/oa/timer.ts
 * @desc Pure timer and phase-plan helpers for practice sessions: elapsed and remaining
 *       time, clock text, and how phases lay out along the limit.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import type { Phase, TimerState } from "./types";

/** Minutes; above this the timer is a day planner. */
const MULTI_DAY = 720;

/**
 * Say whether a limit is long enough that the timer acts as a day planner.
 * @param minutes - the limit in minutes
 * @returns true above the multi-day threshold
 */
export const isMultiDay = (minutes: number) => minutes > MULTI_DAY;

/**
 * Make a timer that has not started.
 * @returns a stopped timer with nothing elapsed
 */
export const idleTimer = (): TimerState => ({ running: false, startedAt: null, elapsed: 0 });

/**
 * Work out how long the timer has run, including the current running stretch.
 * @param t - timer state
 * @param now - current time in ms
 * @returns elapsed milliseconds
 */
export const elapsedMs = (t: TimerState, now: number): number => {
  return t.elapsed + (t.running && t.startedAt !== null ? Math.max(0, now - t.startedAt) : 0);
};

/**
 * Start the timer. Does nothing if it is already running.
 * @param t - timer state
 * @param now - current time in ms
 * @returns the new state
 */
export const start = (t: TimerState, now: number): TimerState => {
  return t.running ? t : { ...t, running: true, startedAt: now };
};

/**
 * Stop the timer and bank the time so far. Does nothing if it is already stopped.
 * @param t - timer state
 * @param now - current time in ms
 * @returns the new state
 */
export const pause = (t: TimerState, now: number): TimerState => {
  return t.running ? { running: false, startedAt: null, elapsed: elapsedMs(t, now) } : t;
};

/**
 * Work out how much of the limit is left. Negative when over the limit.
 * @param t - timer state
 * @param limitMinutes - the limit in minutes
 * @param now - current time in ms
 * @returns remaining milliseconds
 */
export const remainingMs = (t: TimerState, limitMinutes: number, now: number): number => {
  return limitMinutes * 60_000 - elapsedMs(t, now);
};

/**
 * Format milliseconds as a clock such as 1:05:09, -0:02:10, or 3d 04h past a day.
 * @param ms - duration, negative when over
 * @returns the clock text
 */
export const formatClock = (ms: number): string => {
  const neg = ms < 0;
  const s = Math.floor(Math.abs(ms) / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  const body = d ? `${d}d ${pad(h)}h` : `${h}:${pad(m)}:${pad(s % 60)}`;
  return `${neg ? "-" : ""}${body}`;
};

/**
 * Text for the live region. It changes every 15 minutes, every 5 in the last 15, then once when time is up.
 * @param ms - time remaining
 * @returns the spoken label
 */
export const coarseLabel = (ms: number): Msg => {
  if (ms <= 0) return msg("oa.clock.up");
  const min = ms / 60_000;
  if (min > 1440) return msg("oa.clock.days", { n: Math.ceil(min / 1440) });
  if (min > 120) return msg("oa.clock.hours", { n: Math.ceil(min / 60) });
  const step = min <= 15 ? 5 : 15;
  return msg("oa.clock.minutes", { n: Math.ceil(min / step) * step });
};

/**
 * Give a starting phase plan, one for short tests and another for multi-day ones.
 * @param limitMinutes - the limit in minutes
 * @param name - turns a phase name message into text in the page's language
 * @returns phases with relative shares
 */
export const defaultPhases = (limitMinutes: number, name: (m: Msg) => string): Phase[] => {
  const multi = isMultiDay(limitMinutes);
  const shares = multi ? [15, 30, 30, 10, 15] : [10, 45, 25, 10, 10];
  return shares.map((share, i) => ({
    id: `p${i}`,
    name: name(msg(`oa.phases.${multi ? "multi" : "short"}.${i}`)),
    share,
  }));
};

export type PhaseSpan = Phase & { startMin: number; endMin: number };

/**
 * Lay phases along the limit by share. Shares are relative and need not sum to 100.
 * @param phases - the phases in order
 * @param limitMinutes - the limit in minutes
 * @returns each phase with start and end minutes
 */
export const phaseSpans = (phases: Phase[], limitMinutes: number): PhaseSpan[] => {
  const total = phases.reduce((s, p) => s + Math.max(0, p.share), 0) || 1;
  let at = 0;
  return phases.map((p) => {
    const len = (Math.max(0, p.share) / total) * limitMinutes;
    const span = { ...p, startMin: at, endMin: at + len };
    at += len;
    return span;
  });
};

/**
 * Find the phase the elapsed time falls in, or the last one once over.
 * @param spans - phases laid out by phaseSpans
 * @param elapsedMin - elapsed minutes
 * @returns the phase index
 */
export const currentPhase = (spans: PhaseSpan[], elapsedMin: number): number => {
  const i = spans.findIndex((s) => elapsedMin < s.endMin);
  return i === -1 ? spans.length - 1 : i;
};

/**
 * Format a minute offset as day 2 +14h style text for multi-day plans, or 0:45 for short ones.
 * @param min - offset in minutes
 * @param limitMinutes - the limit in minutes
 * @returns the offset text
 */
export const formatOffset = (min: number, limitMinutes: number): Msg | string => {
  if (!isMultiDay(limitMinutes))
    return `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, "0")}`;
  return msg("oa.clock.day", { day: Math.floor(min / 1440) + 1, h: Math.round((min % 1440) / 60) });
};

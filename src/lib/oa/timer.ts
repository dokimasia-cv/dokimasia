import type { Phase, TimerState } from "./types";

export const MULTI_DAY = 720; // minutes; above this the timer is a day planner
export const isMultiDay = (minutes: number) => minutes > MULTI_DAY;

export const idleTimer = (): TimerState => ({ running: false, startedAt: null, elapsed: 0 });

export const elapsedMs = (t: TimerState, now: number): number => {
  return t.elapsed + (t.running && t.startedAt !== null ? Math.max(0, now - t.startedAt) : 0);
};

export const start = (t: TimerState, now: number): TimerState => {
  return t.running ? t : { ...t, running: true, startedAt: now };
};

export const pause = (t: TimerState, now: number): TimerState => {
  return t.running ? { running: false, startedAt: null, elapsed: elapsedMs(t, now) } : t;
};

// Negative when over the limit.
export const remainingMs = (t: TimerState, limitMinutes: number, now: number): number => {
  return limitMinutes * 60_000 - elapsedMs(t, now);
};

// "1:05:09", "-0:02:10", or "3d 04h" past a day.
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

// Text for the live region. Changes every 15 minutes, every 5 in the last 15, then once when time is up.
export const coarseLabel = (ms: number): string => {
  if (ms <= 0) return "time is up";
  const min = ms / 60_000;
  if (min > 1440) return `${Math.ceil(min / 1440)} days left`;
  if (min > 120) return `${Math.ceil(min / 60)} hours left`;
  const step = min <= 15 ? 5 : 15;
  return `${Math.ceil(min / step) * step} minutes left`;
};

export const defaultPhases = (limitMinutes: number): Phase[] => {
  const rows: [string, number][] = isMultiDay(limitMinutes)
    ? [
        ["read, clarify, scope, deploy an empty app", 15],
        ["data model and main flow, thin", 30],
        ["depth on the chosen features", 30],
        ["tests, states, edge cases", 10],
        ["readme, deliverables, fresh-clone check", 15],
      ]
    : [
        ["read and plan", 10],
        ["core requirement working", 45],
        ["states, edge cases, cleanup", 25],
        ["tests", 10],
        ["readme and submit", 10],
      ];
  return rows.map(([name, share], i) => ({ id: `p${i}`, name, share }));
};

export type PhaseSpan = Phase & { startMin: number; endMin: number };

// Lays phases along the limit by share. Shares are relative, they need not sum to 100.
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

// Index of the phase the elapsed time falls in; the last one once over.
export const currentPhase = (spans: PhaseSpan[], elapsedMin: number): number => {
  const i = spans.findIndex((s) => elapsedMin < s.endMin);
  return i === -1 ? spans.length - 1 : i;
};

// "day 2, 14:00" style offsets for multi-day plans, "0:45" for short ones.
export const formatOffset = (min: number, limitMinutes: number): string => {
  if (!isMultiDay(limitMinutes))
    return `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, "0")}`;
  return `day ${Math.floor(min / 1440) + 1} +${Math.round((min % 1440) / 60)}h`;
};

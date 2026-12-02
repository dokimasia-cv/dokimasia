"use client";

import { useEffect, useState } from "react";
import { coarseLabel, currentPhase, elapsedMs, formatClock, formatOffset, idleTimer, isMultiDay, pause, phaseSpans, remainingMs, start } from "@/lib/oa/timer";
import type { Phase, TimerState } from "@/lib/oa/types";
import { BUTTON, INPUT } from "./ui";

// Re-renders once a second while the timer runs. State lives in the attempt, so it survives a reload.
function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return now;
}

export function Timer({ timer, limit, onChange }: { timer: TimerState; limit: number; onChange: (t: TimerState) => void }) {
  const ticking = useNow(timer.running);
  const [confirmReset, setConfirmReset] = useState(false);
  // While paused the clock does not depend on the current time.
  const now = timer.running ? Math.max(ticking, timer.startedAt ?? 0) : 0;
  const left = remainingMs(timer, limit, now);
  const fresh = !timer.running && timer.elapsed === 0;
  const cls = left < 0 ? "text-bad" : left < limit * 60_000 * 0.15 ? "text-warn" : "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted">{isMultiDay(limit) ? "time left" : "countdown"}</span>
      <span role="timer" aria-live="off" className={`min-w-[5.5rem] text-base tabular-nums ${cls}`}>{formatClock(left)}</span>
      <span className="sr-only" aria-live="polite">{fresh ? "" : coarseLabel(left)}</span>
      {timer.running ? (
        <button type="button" className={BUTTON} onClick={() => onChange(pause(timer, Date.now()))}>pause</button>
      ) : (
        <button type="button" className={BUTTON} onClick={() => onChange(start(timer, Date.now()))}>{fresh ? "start" : "resume"}</button>
      )}
      {!fresh &&
        (confirmReset ? (
          <button type="button" className={`${BUTTON} text-bad`} onClick={() => { onChange(idleTimer()); setConfirmReset(false); }} onBlur={() => setConfirmReset(false)}>really reset?</button>
        ) : (
          <button type="button" className={BUTTON} onClick={() => setConfirmReset(true)}>reset</button>
        ))}
      {!timer.running && !fresh && <span className="text-xs text-muted">paused</span>}
    </div>
  );
}

// Splits the limit into phases by relative share. Editable.
export function Planner({ phases, timer, limit, onChange }: { phases: Phase[]; timer: TimerState; limit: number; onChange: (p: Phase[]) => void }) {
  const ticking = useNow(timer.running);
  const now = timer.running ? Math.max(ticking, timer.startedAt ?? 0) : 0;
  const spans = phaseSpans(phases, limit);
  const started = timer.running || timer.elapsed > 0;
  const active = started ? currentPhase(spans, elapsedMs(timer, now) / 60_000) : -1;
  const set = (id: string, patch: Partial<Phase>) => onChange(phases.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  return (
    <div>
      <ol className="space-y-2">
        {spans.map((s, i) => (
          <li key={s.id} className="grid grid-cols-[1rem_1fr] gap-2 sm:grid-cols-[1rem_1fr_5rem_13rem_auto] sm:items-center">
            <span className={i === active ? "text-accent" : "text-muted"} aria-hidden="true">{i === active ? "▶" : "·"}</span>
            <input aria-label={`Phase ${i + 1} name`} className={`${INPUT} min-w-0`} value={s.name} onChange={(e) => set(s.id, { name: e.target.value })} />
            <label className="col-start-2 flex items-center gap-1 sm:col-start-auto">
              <input aria-label={`Phase ${i + 1} share`} type="number" min={0} max={999} className={`${INPUT} w-16 tabular-nums`} value={s.share} onChange={(e) => set(s.id, { share: Math.max(0, Number(e.target.value) || 0) })} />
              <span className="text-muted">%</span>
            </label>
            <span className="col-start-2 text-xs text-muted tabular-nums sm:col-start-auto">
              {formatOffset(s.startMin, limit)} → {formatOffset(s.endMin, limit)}
              {i === active && <span className="text-accent"> · now</span>}
            </span>
            <button type="button" className={`${BUTTON} col-start-2 justify-self-start sm:col-start-auto`} aria-label={`Remove phase ${i + 1}`} disabled={phases.length <= 1} onClick={() => onChange(phases.filter((p) => p.id !== s.id))}>×</button>
          </li>
        ))}
      </ol>
      <button type="button" className={`${BUTTON} mt-3`} onClick={() => onChange([...phases, { id: crypto.randomUUID(), name: "new phase", share: 10 }])}>add phase</button>
      <p className="mt-2 text-xs text-muted">Shares are relative: they are scaled to fill the limit. {isMultiDay(limit) ? "Offsets count from the moment you start the timer, in calendar time." : "Offsets are hours:minutes from the start."}</p>
    </div>
  );
}

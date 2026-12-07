/**
 * @file src/components/features/oa/timer.tsx
 * @desc The take-home timer and the planner that splits the time limit into phases.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useState } from "react";
import { Button, HINT, Input, LABEL } from "@/components/ui";
import { useT } from "@/i18n/client";
import {
  coarseLabel,
  currentPhase,
  elapsedMs,
  formatClock,
  formatOffset,
  idleTimer,
  isMultiDay,
  pause,
  phaseSpans,
  remainingMs,
  start,
} from "@/lib/oa/timer";
import type { Phase, TimerState } from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";

/**
 * Re-render once a second while the timer runs. State lives in the attempt, so it survives a
 * reload.
 * @param running - whether the timer is running
 * @returns the current time in milliseconds
 */
const useNow = (running: boolean) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return now;
};

/**
 * Renders the countdown with pause, start or resume, and reset (after a confirm) buttons.
 * @param props - the timer state, the limit, the change handler and a class name
 */
export const Timer = ({
  timer,
  limit,
  onChange,
  className,
}: {
  timer: TimerState;
  limit: number;
  onChange: (t: TimerState) => void;
  className?: string;
}) => {
  const t = useT("oa", "timer");
  const ticking = useNow(timer.running);
  const [confirmReset, setConfirmReset] = useState(false);
  // While paused the clock does not depend on the current time.
  const now = timer.running ? Math.max(ticking, timer.startedAt ?? 0) : 0;
  const left = remainingMs(timer, limit, now);
  const fresh = !timer.running && timer.elapsed === 0;
  const over = left < 0;
  const low = !over && left < limit * 60_000 * 0.15;
  const state = t(
    `states.${over ? "over" : timer.running ? (low ? "low" : "left") : fresh ? "limit" : "paused"}`,
  );

  return (
    <fieldset aria-label={t("timer")} className={cx("flex min-w-0 items-center gap-g2", className)}>
      <span className={cx(LABEL, "mr-auto md:mr-0", over ? "text-bad!" : low && "text-warn!")}>
        {state}
      </span>
      <span
        role="timer"
        aria-live="off"
        className={cx(
          "text-base tabular-nums",
          over ? "text-bad" : low && "text-warn",
          !timer.running && !fresh && "text-muted",
        )}
      >
        {formatClock(Math.abs(left))}
      </span>
      {/* The clock ticks every second, so screen readers get this coarse line instead. */}
      <span className="sr-only" aria-live="polite">
        {fresh ? "" : t.msg(coarseLabel(left))}
      </span>
      {timer.running ? (
        <Button onClick={() => onChange(pause(timer, Date.now()))}>{t("pause")}</Button>
      ) : (
        <Button onClick={() => onChange(start(timer, Date.now()))}>
          {fresh ? t("start") : t("resume")}
        </Button>
      )}
      {!fresh &&
        (confirmReset ? (
          <Button
            variant="danger"
            autoFocus
            onClick={() => {
              onChange(idleTimer());
              setConfirmReset(false);
            }}
            onBlur={() => setConfirmReset(false)}
            onKeyDown={(e) => e.key === "Escape" && setConfirmReset(false)}
          >
            {t("reset")}
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            {t("reset2")}
          </Button>
        ))}
    </fieldset>
  );
};

/**
 * Renders the split of the limit into phases by relative share, editable.
 * @param props - the phases, the timer state, the limit and the phase change handler
 */
export const Planner = ({
  phases,
  timer,
  limit,
  onChange,
}: {
  phases: Phase[];
  timer: TimerState;
  limit: number;
  onChange: (p: Phase[]) => void;
}) => {
  const t = useT("oa", "timer");
  const to = useT("oa");
  const ticking = useNow(timer.running);
  const now = timer.running ? Math.max(ticking, timer.startedAt ?? 0) : 0;
  const spans = phaseSpans(phases, limit);
  const started = timer.running || timer.elapsed > 0;
  const active = started ? currentPhase(spans, elapsedMs(timer, now) / 60_000) : -1;
  const set = (id: string, patch: Partial<Phase>) =>
    onChange(phases.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  return (
    <div>
      <ol className="divide-y divide-line sm:space-y-g2 sm:divide-y-0">
        {spans.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === active ? "step" : undefined}
            className="grid grid-cols-[2ch_minmax(0,1fr)_auto_auto] items-center gap-x-g2 gap-y-g2 py-g3 first:pt-0 sm:grid-cols-[2ch_minmax(0,1fr)_7rem_13rem_auto] sm:py-0"
          >
            <span className={i === active ? "text-accent" : "text-muted"} aria-hidden="true">
              {i === active ? "▶" : "·"}
            </span>
            <Input
              aria-label={t("phaseName", { n: i + 1 })}
              className="col-span-3 sm:col-span-1"
              value={s.name}
              onChange={(e) => set(s.id, { name: e.target.value })}
            />
            <span className="col-start-2 text-muted text-xs tabular-nums sm:order-last sm:col-start-auto">
              {t.msg(formatOffset(s.startMin, limit))} → {t.msg(formatOffset(s.endMin, limit))}
              {i === active && <span className="text-accent"> {t("now")}</span>}
            </span>
            <label className="flex items-center gap-g1 sm:col-start-3 sm:row-start-1">
              <Input
                aria-label={t("phaseShare", { n: i + 1 })}
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                className="w-16! tabular-nums"
                value={s.share}
                onChange={(e) => set(s.id, { share: Math.max(0, Number(e.target.value) || 0) })}
              />
              <span className="text-muted">%</span>
            </label>
            <Button
              variant="ghost"
              className="sm:col-start-5 sm:row-start-1"
              aria-label={t("removePhase", { n: i + 1, name: s.name })}
              disabled={phases.length <= 1}
              onClick={() => onChange(phases.filter((p) => p.id !== s.id))}
            >
              <span aria-hidden="true">✕</span>
            </Button>
          </li>
        ))}
      </ol>
      <Button
        className="mt-g4"
        onClick={() =>
          onChange([...phases, { id: crypto.randomUUID(), name: to("phases.new"), share: 10 }])
        }
      >
        {t("addPhase")}
      </Button>
      <p className={cx(HINT, "mt-g3")}>
        {t("sharesAreRelativeThey")}{" "}
        {isMultiDay(limit) ? t("offsetsCountFromThe") : t("offsetsAreHoursMinutes")}
      </p>
    </div>
  );
};

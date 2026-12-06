/**
 * @file src/components/features/editor/use-history.ts
 * @desc Undo and redo for the editor, with keystrokes in one field grouped into a single step.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { echoOf, sameResume } from "@/lib/edit/echo";
import type { Resume } from "@/lib/resume/types";

const LIMIT = 100;
// Keystrokes in one field closer together than this share one undo step, up to BURST_MAX in a row.
const BURST = 800;
const BURST_MAX = 5000;

/** `step` makes the edit its own undo step (add, remove, reorder, fix). Without it the edit counts as typing. */
export type Update = (fn: (r: Resume) => Resume, step?: boolean) => void;

type History = {
  past: Resume[];
  future: Resume[];
  current: Resume;
  /** The last value of the prop this hook has looked at. */
  seen: Resume;
  /** Edits handed to the owner that have not come back as the prop yet. */
  sent: Resume[];
};

/**
 * Start a history with no past or future around a resume.
 * @param resume - the resume to start from
 * @returns a new history state
 */
const fresh = (resume: Resume): History => ({
  past: [],
  future: [],
  current: resume,
  seen: resume,
  sent: [],
});

/**
 * Undo and redo for the editor. The editor draws from `current` at once and hands each edit to the
 * owner in a transition, so the owner's slower work (grading, saving) never holds up a keystroke. A
 * resume that arrives from outside (another saved resume, an upload) starts a fresh history.
 * @param resume - the resume the owner holds
 * @param onChange - called with each new resume
 * @returns the current resume, update and replace functions, undo and redo, and the step counts
 */
export const useHistory = (resume: Resume, onChange: (r: Resume) => void) => {
  const [hist, setHist] = useState<History>(() => fresh(resume));
  if (resume !== hist.seen) {
    const echo = echoOf(hist.sent, resume);
    if (echo >= 0) setHist({ ...hist, seen: resume, sent: hist.sent.slice(echo + 1) });
    // A new copy of what is already on screen changes nothing: keep the history.
    else if (!hist.sent.length && sameResume(resume, hist.current))
      setHist({ ...hist, seen: resume });
    else setHist(fresh(resume));
  }

  const latest = useRef(hist.current);
  const emit = useRef(onChange);
  const burst = useRef<{ at: number; from: number; el: Element | null }>({
    at: 0,
    from: 0,
    el: null,
  });
  useEffect(() => {
    latest.current = hist.current;
    emit.current = onChange;
  }, [hist, onChange]);

  const send = useCallback((next: Resume) => {
    latest.current = next;
    startTransition(() => emit.current(next));
  }, []);

  const update = useCallback<Update>(
    (fn, step = false) => {
      const prev = latest.current;
      const next = fn(prev);
      if (next === prev) return;
      const now = Date.now();
      const b = burst.current;
      const el = document.activeElement;
      const fold = !step && el === b.el && now - b.at < BURST && now - b.from < BURST_MAX;
      burst.current = step
        ? { at: 0, from: 0, el: null }
        : { at: now, from: fold ? b.from : now, el };
      setHist((h) => ({
        ...h,
        past: fold && h.past.length ? h.past : [...h.past, prev].slice(-LIMIT),
        future: [],
        current: next,
        sent: [...h.sent, next],
      }));
      send(next);
    },
    [send],
  );

  const replace = useCallback((next: Resume) => update(() => next, true), [update]);

  const move = (back: boolean): boolean => {
    const from = back ? hist.past : hist.future;
    if (!from.length) return false;
    const next = back ? from[from.length - 1] : from[0];
    burst.current = { at: 0, from: 0, el: null };
    setHist(
      back
        ? {
            ...hist,
            past: from.slice(0, -1),
            future: [hist.current, ...hist.future],
            current: next,
            sent: [...hist.sent, next],
          }
        : {
            ...hist,
            past: [...hist.past, hist.current],
            future: from.slice(1),
            current: next,
            sent: [...hist.sent, next],
          },
    );
    send(next);
    return true;
  };

  return {
    current: hist.current,
    update,
    replace,
    undo: () => move(true),
    redo: () => move(false),
    undoSteps: hist.past.length,
    redoSteps: hist.future.length,
  };
};

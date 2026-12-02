"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Resume } from "@/lib/resume/types";

const LIMIT = 100;
// Keystrokes closer together than this share one undo step.
const BURST = 800;

type History = { past: Resume[]; future: Resume[]; current: Resume };

// Undo and redo for the editor, kept in component state. A resume that arrives from outside
// (another saved resume, a regrade from JSON) starts a fresh history.
export function useHistory(resume: Resume, onChange: (r: Resume) => void) {
  const [hist, setHist] = useState<History>({ past: [], future: [], current: resume });
  if (resume !== hist.current) setHist({ past: [], future: [], current: resume });

  const latest = useRef(resume);
  const emit = useRef(onChange);
  const stamp = useRef(0);
  useEffect(() => {
    latest.current = resume;
    emit.current = onChange;
  }, [resume, onChange]);

  // `merge` folds the edit into the previous undo step when it follows closely (typing).
  const commit = useCallback((next: Resume, merge: boolean) => {
    const prev = latest.current;
    if (next === prev) return;
    const now = Date.now();
    const fold = merge && now - stamp.current < BURST;
    stamp.current = merge ? now : 0;
    latest.current = next;
    setHist((h) => ({ past: fold && h.past.length ? h.past : [...h.past, prev].slice(-LIMIT), future: [], current: next }));
    emit.current(next);
  }, []);

  const update = useCallback((fn: (r: Resume) => Resume, merge = true) => commit(fn(latest.current), merge), [commit]);
  const replace = useCallback((next: Resume) => commit(next, false), [commit]);

  const step = (back: boolean) => {
    const from = back ? hist.past : hist.future;
    if (!from.length) return;
    const next = back ? from[from.length - 1] : from[0];
    stamp.current = 0;
    latest.current = next;
    setHist(back ? { past: from.slice(0, -1), future: [hist.current, ...hist.future], current: next } : { past: [...hist.past, hist.current], future: from.slice(1), current: next });
    emit.current(next);
  };

  return { update, replace, undo: () => step(true), redo: () => step(false), canUndo: hist.past.length > 0, canRedo: hist.future.length > 0 };
}

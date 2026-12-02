"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deleteAttempt, listAttempts, putAttempt } from "./store";
import type { Attempt } from "./types";

const key = (briefId: string) => `offerready-oa:current:${briefId}`;

function readCurrent(briefId: string): string | null {
  try {
    return localStorage.getItem(key(briefId));
  } catch {
    return null;
  }
}

function writeCurrent(briefId: string, id: string | null) {
  try {
    if (id) localStorage.setItem(key(briefId), id);
    else localStorage.removeItem(key(briefId));
  } catch {
    // Private mode: attempts still work for this session.
  }
}

// Attempts for one brief in IndexedDB plus which one is open. Edits save after a short pause.
export function useAttempts(briefId: string) {
  const [items, setItems] = useState<Attempt[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<Attempt | null>(null);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current) putAttempt(pending.current).catch(() => {});
    pending.current = null;
  }, []);

  useEffect(() => {
    listAttempts(briefId)
      .then((all) => {
        setItems(all);
        const saved = readCurrent(briefId);
        setCurrentId(all.some((a) => a.id === saved) ? saved : null);
      })
      .catch(() => {})
      .finally(() => setReady(true));
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [briefId, flush]);

  const current = items.find((a) => a.id === currentId) ?? null;

  const select = useCallback(
    (id: string | null) => {
      setCurrentId(id);
      writeCurrent(briefId, id);
    },
    [briefId],
  );

  const save = useCallback(
    (a: Attempt, immediate = false) => {
      setItems((prev) => prev.map((x) => (x.id === a.id ? a : x)));
      if (pending.current && pending.current.id !== a.id) flush();
      pending.current = a;
      clearTimeout(timer.current);
      if (immediate) flush();
      else timer.current = setTimeout(flush, 400);
    },
    [flush],
  );

  const create = useCallback(
    (a: Attempt) => {
      flush();
      setItems((prev) => [a, ...prev]);
      putAttempt(a).catch(() => {});
      select(a.id);
    },
    [flush, select],
  );

  const remove = useCallback(
    (id: string) => {
      if (pending.current?.id === id) {
        clearTimeout(timer.current);
        pending.current = null;
      }
      deleteAttempt(id).catch(() => {});
      setItems((prev) => prev.filter((a) => a.id !== id));
      if (id === currentId) select(null);
    },
    [currentId, select],
  );

  return { items, current, ready, select, save, create, remove };
}

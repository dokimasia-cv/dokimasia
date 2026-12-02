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

// Which attempt a brief's page opens. Also used by the list page before it links there.
export function setCurrentAttempt(briefId: string, id: string | null) {
  try {
    if (id) localStorage.setItem(key(briefId), id);
    else localStorage.removeItem(key(briefId));
  } catch {
    // Private mode: attempts still work for this session.
  }
}

export const STORAGE_ERROR = {
  load: "Could not open this browser's storage (IndexedDB), so saved attempts are not available. The steps still work, but nothing is kept once this tab closes.",
  save: "Could not save to this browser's storage. Your latest changes are only in this tab: export the decision log before you close it.",
} as const;

// Attempts for one brief in IndexedDB plus which one is open. Edits save after a short pause.
// `error` says whether loading or the latest write failed; the session keeps working in memory.
export function useAttempts(briefId: string) {
  const [items, setItems] = useState<Attempt[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<keyof typeof STORAGE_ERROR | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<Attempt | null>(null);

  const write = useCallback((a: Attempt) => {
    putAttempt(a).then(
      () => setError((e) => (e === "save" ? null : e)),
      () => setError((e) => e ?? "save"),
    );
  }, []);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current) write(pending.current);
    pending.current = null;
  }, [write]);

  useEffect(() => {
    let live = true;
    listAttempts(briefId)
      .then((all) => {
        if (!live) return;
        setItems(all);
        const saved = readCurrent(briefId);
        setCurrentId(all.some((a) => a.id === saved) ? saved : null);
      })
      .catch(() => live && setError("load"))
      .finally(() => live && setReady(true));
    window.addEventListener("pagehide", flush);
    return () => {
      live = false;
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [briefId, flush]);

  const current = items.find((a) => a.id === currentId) ?? null;

  const select = useCallback(
    (id: string | null) => {
      flush();
      setCurrentId(id);
      setCurrentAttempt(briefId, id);
    },
    [briefId, flush],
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
      write(a);
      select(a.id);
    },
    [flush, select, write],
  );

  const remove = useCallback(
    (id: string) => {
      if (pending.current?.id === id) {
        clearTimeout(timer.current);
        pending.current = null;
      }
      deleteAttempt(id).catch(() => setError((e) => e ?? "save"));
      setItems((prev) => prev.filter((a) => a.id !== id));
      if (id === currentId) select(null);
    },
    [currentId, select],
  );

  return { items, current, ready, error, select, save, create, remove };
}

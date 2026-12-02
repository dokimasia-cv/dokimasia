"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LayoutFacts } from "../grade";
import type { Resume } from "../resume/types";
import { deleteResume, listResumes, putResume, type SavedResume } from "./db";

const CURRENT = "offerready:current";

function readCurrent(): string | null {
  try {
    return localStorage.getItem(CURRENT);
  } catch {
    return null;
  }
}

function writeCurrent(id: string | null) {
  try {
    if (id) localStorage.setItem(CURRENT, id);
    else localStorage.removeItem(CURRENT);
  } catch {
    // Private mode: the library still works for this session.
  }
}

// Saved resumes in IndexedDB plus which one is open. Edits save after a short pause.
export function useLibrary() {
  const [items, setItems] = useState<SavedResume[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    listResumes()
      .then((all) => {
        setItems(all);
        const saved = readCurrent();
        setCurrentId(all.some((r) => r.id === saved) ? saved : (all[0]?.id ?? null));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const current = items.find((r) => r.id === currentId) ?? null;

  const select = useCallback((id: string | null) => {
    setCurrentId(id);
    writeCurrent(id);
  }, []);

  const save = useCallback((record: SavedResume, immediate = false) => {
    setItems((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
    clearTimeout(timer.current);
    const write = () => putResume(record).catch(() => {});
    if (immediate) write();
    else timer.current = setTimeout(write, 400);
  }, []);

  const create = useCallback(
    (resume: Resume, name: string, layout?: LayoutFacts, sourceFileName?: string) => {
      const record: SavedResume = { id: crypto.randomUUID(), name, resume, layout, sourceFileName, updatedAt: Date.now() };
      save(record, true);
      select(record.id);
      return record;
    },
    [save, select],
  );

  const update = useCallback(
    (patch: Partial<Omit<SavedResume, "id">>) => {
      if (!current) return;
      save({ ...current, ...patch, updatedAt: Date.now() });
    },
    [current, save],
  );

  const remove = useCallback(
    (id: string) => {
      deleteResume(id).catch(() => {});
      setItems((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (id === currentId) select(next[0]?.id ?? null);
        return next;
      });
    },
    [currentId, select],
  );

  return { items, current, ready, select, create, update, remove };
}

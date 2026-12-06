"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LayoutFacts } from "../grade";
import type { Resume } from "../resume/types";
import { deleteResume, listResumes, putResume, type SavedResume } from "./db";
import { cleanResume } from "./guard";
import { registerOffline } from "./offline";
import { contentKey } from "./original";

const CURRENT = "dokimasia:current";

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
  // Set when the browser refused a write (storage full, private mode): edits since then live only in memory.
  const [saveError, setSaveError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<SavedResume | null>(null);

  // Writes the edit that is still waiting, if any.
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const record = pending.current;
    pending.current = null;
    if (record)
      putResume(record)
        .then(() => setSaveError(false))
        .catch(() => setSaveError(true));
  }, []);

  // A tab that is closed or hidden inside the pause must not lose the last edit.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  useEffect(() => {
    registerOffline();
    listResumes()
      .then((all) => {
        setItems(all);
        const saved = readCurrent();
        setCurrentId(all.some((r) => r.id === saved) ? saved : (all[0]?.id ?? null));
      })
      .catch(() => setSaveError(true))
      .finally(() => setReady(true));
  }, []);

  const current = items.find((r) => r.id === currentId) ?? null;

  const select = useCallback((id: string | null) => {
    setCurrentId(id);
    writeCurrent(id);
  }, []);

  const save = useCallback(
    (record: SavedResume, immediate = false) => {
      setItems((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
      // An edit to another resume that is still waiting is written first, not dropped.
      if (pending.current && pending.current.id !== record.id) flush();
      clearTimeout(timer.current);
      pending.current = record;
      if (immediate) flush();
      else timer.current = setTimeout(flush, 400);
    },
    [flush],
  );

  const create = useCallback(
    (
      resume: Resume,
      name: string,
      layout?: LayoutFacts,
      sourceFileName?: string,
      original?: Blob,
    ) => {
      const clean = cleanResume(resume);
      const record: SavedResume = {
        id: crypto.randomUUID(),
        name: name.slice(0, 200),
        resume: clean,
        layout,
        sourceFileName,
        ...(original ? { original, originalKey: contentKey(clean) } : {}),
        updatedAt: Date.now(),
      };
      save(record, true);
      select(record.id);
      return record;
    },
    [save, select],
  );

  const update = useCallback(
    (patch: Partial<Omit<SavedResume, "id">>) => {
      if (!current) return;
      // Resumes also arrive here from the JSON box, so the shape is checked again.
      save({
        ...current,
        ...patch,
        ...(patch.resume ? { resume: cleanResume(patch.resume) } : {}),
        updatedAt: Date.now(),
      });
    },
    [current, save],
  );

  const remove = useCallback(
    (id: string) => {
      // A waiting write for this resume would bring it back after the delete.
      if (pending.current?.id === id) {
        clearTimeout(timer.current);
        pending.current = null;
      }
      deleteResume(id).catch(() => setSaveError(true));
      setItems((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (id === currentId) select(next[0]?.id ?? null);
        return next;
      });
    },
    [currentId, select],
  );

  return { items, current, ready, saveError, select, create, update, remove };
}

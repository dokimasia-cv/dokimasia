/**
 * @file src/lib/store/use-library.ts
 * @desc React hook that holds the saved resumes from IndexedDB, tracks which one is open,
 *       and saves edits after a short pause.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import { readLocal, writeLocal } from "@/lib/utils/storage";
import type { LayoutFacts } from "../grade";
import type { Resume } from "../resume/types";
import { deleteResume, listResumes, putResume, type SavedResume } from "./db";
import { cleanResume } from "./guard";
import { registerOffline } from "./offline";
import { contentKey } from "./original";
import { createSaver } from "./saver";

const CURRENT = "dokimasia:current";

/** Reads the id of the resume that was open last. */
const readCurrent = () => readLocal(CURRENT);

/** Saves which resume is open, or clears it. */
const writeCurrent = (id: string | null) => writeLocal(CURRENT, id);

/**
 * Keep saved resumes in IndexedDB plus which one is open. Edits save after a short pause, and saveError is set when the browser refused a write.
 * @returns the items, the open resume, load state, save error and actions to select, create, update and remove
 */
export const useLibrary = () => {
  const [items, setItems] = useState<SavedResume[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  // Set when the browser refused a write (storage full, private mode): edits since then live only in memory.
  const [saveError, setSaveError] = useState(false);
  const [saver] = useState(() =>
    createSaver<SavedResume>({ save: putResume, delay: 400, onResult: (ok) => setSaveError(!ok) }),
  );
  const { flush } = saver;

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
      saver.queue(record, immediate);
    },
    [saver],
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
      saver.drop(id);
      deleteResume(id).catch(() => setSaveError(true));
      setItems((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (id === currentId) select(next[0]?.id ?? null);
        return next;
      });
    },
    [currentId, select, saver],
  );

  return { items, current, ready, saveError, select, create, update, remove };
};

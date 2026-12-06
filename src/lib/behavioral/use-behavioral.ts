/**
 * @file src/lib/behavioral/use-behavioral.ts
 * @desc React hook that loads behavioral stories and answers from IndexedDB and saves
 *       changes back, keeping everything in memory if storage fails.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Answer, deleteOne, listAll, putOne } from "./store";
import type { Story } from "./stories";

/**
 * Stories and past answers from IndexedDB. Story edits save after a short pause. If storage fails, everything keeps working in memory and `error` says so.
 * @returns the stories and answers, load and error flags, and the save and remove actions
 */
export const useBehavioral = () => {
  const [stories, setStories] = useState<Story[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(new Map<string, Story>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fail = useCallback(() => setError(true), []);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    for (const s of pending.current.values()) putOne("stories", s).catch(fail);
    pending.current.clear();
  }, [fail]);

  useEffect(() => {
    let live = true;
    Promise.all([listAll("stories"), listAll("answers")])
      .then(([s, a]) => {
        if (!live) return;
        setStories(s.sort((x, y) => y.updatedAt - x.updatedAt));
        setAnswers(a.sort((x, y) => y.at - x.at));
      })
      .catch(() => live && fail())
      .finally(() => live && setReady(true));
    window.addEventListener("pagehide", flush);
    return () => {
      live = false;
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush, fail]);

  const saveStory = useCallback(
    (s: Story, immediate = false) => {
      setStories((prev) =>
        prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [s, ...prev],
      );
      pending.current.set(s.id, s);
      clearTimeout(timer.current);
      if (immediate) flush();
      else timer.current = setTimeout(flush, 400);
    },
    [flush],
  );

  const removeStory = useCallback(
    (id: string) => {
      pending.current.delete(id);
      setStories((prev) => prev.filter((x) => x.id !== id));
      deleteOne("stories", id).catch(fail);
    },
    [fail],
  );

  const addAnswer = useCallback(
    (a: Answer) => {
      setAnswers((prev) => [a, ...prev]);
      putOne("answers", a).catch(fail);
    },
    [fail],
  );

  const removeAnswer = useCallback(
    (id: string) => {
      setAnswers((prev) => prev.filter((x) => x.id !== id));
      deleteOne("answers", id).catch(fail);
    },
    [fail],
  );

  return { stories, answers, ready, error, saveStory, removeStory, addAnswer, removeAnswer };
};

/**
 * @file src/lib/resume/walk.ts
 * @desc Immutable helpers to visit, read and change strings anywhere in a resume by path
 *       such as work[1].highlights[2].
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "./types";

/**
 * Visit every string in the resume except meta, with its path. Returning a string from fn replaces the value, and the input is never mutated.
 * @param resume - the resume to walk
 * @param fn - called with each string and its path
 * @returns the resume, sharing unchanged parts with the input
 */
export const mapStrings = (
  resume: Resume,
  fn: (value: string, path: string) => string | undefined,
): Resume => {
  const walk = (v: unknown, path: string): unknown => {
    if (typeof v === "string") return fn(v, path) ?? v;
    if (Array.isArray(v)) {
      const next = v.map((x, i) => walk(x, `${path}[${i}]`));
      return next.some((x, i) => x !== v[i]) ? next : v;
    }
    if (v && typeof v === "object") {
      let changed = false;
      const next: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) {
        next[k] = path === "" && k === "meta" ? x : walk(x, path ? `${path}.${k}` : k);
        if (next[k] !== x) changed = true;
      }
      return changed ? next : v;
    }
    return v;
  };
  return walk(resume, "") as Resume;
};

type Step = string | number;

/**
 * Split a path such as work[1].name into keys and array indexes.
 * @param path - the path text
 * @returns the steps
 */
const steps = (path: string): Step[] => {
  return (path.match(/[^.[\]]+/g) ?? []).map((s) => (/^\d+$/.test(s) ? Number(s) : s));
};

/**
 * Read the value at a path.
 * @param resume - the resume
 * @param path - the path text
 * @returns the value, or undefined when any step is missing
 */
export const getAt = (resume: Resume, path: string): unknown => {
  let v: unknown = resume;
  for (const s of steps(path)) v = v == null ? undefined : (v as Record<Step, unknown>)[s];
  return v;
};

/**
 * Set the value at a path without mutating the input. Missing parents are created, and undefined deletes an object key.
 * @param resume - the resume
 * @param path - the path text
 * @param value - the new value
 * @returns a new resume
 */
export const setAt = (resume: Resume, path: string, value: unknown): Resume => {
  const set = (v: unknown, rest: Step[]): unknown => {
    if (!rest.length) return value;
    const [head, ...tail] = rest;
    if (typeof head === "number") {
      const next = Array.isArray(v) ? [...v] : [];
      next[head] = set(next[head], tail);
      return next;
    }
    const next = { ...((v as Record<string, unknown>) ?? {}) };
    const child = set(next[head], tail);
    if (child === undefined) delete next[head];
    else next[head] = child;
    return next;
  };
  return set(resume, steps(path)) as Resume;
};

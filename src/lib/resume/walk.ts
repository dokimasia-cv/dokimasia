import type { Resume } from "./types";

// Visits every string in the resume except `meta`, with its path ("work[1].highlights[2]").
// Returning a string from `fn` replaces the value; the input is never mutated.
export const mapStrings = (
  resume: Resume,
  fn: (value: string, path: string) => string | void,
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

const steps = (path: string): Step[] => {
  return (path.match(/[^.[\]]+/g) ?? []).map((s) => (/^\d+$/.test(s) ? Number(s) : s));
};

export const getAt = (resume: Resume, path: string): unknown => {
  let v: unknown = resume;
  for (const s of steps(path)) v = v == null ? undefined : (v as Record<Step, unknown>)[s];
  return v;
};

// Immutable set. Missing parents are created; `undefined` deletes an object key.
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

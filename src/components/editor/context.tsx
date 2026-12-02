"use client";

import { createContext, useContext } from "react";
import type { Finding, GradeResult } from "@/lib/grade";

export type EditorHelp = {
  /** Findings that point at exactly this path. */
  at: (path: string) => Finding[];
  /** How many findings sit at or under this path. */
  under: (path: string) => number;
  /** Runs a mechanical fix, on the given paths only when passed. */
  fix: (id: string, paths?: string[]) => void;
};

const NONE: EditorHelp = { at: () => [], under: () => 0, fix: () => {} };

export const HelpContext = createContext<EditorHelp>(NONE);
export const useHelp = () => useContext(HelpContext);

// Every finding that names a place in the resume, keyed by each path it names.
export function indexFindings(result: GradeResult | null | undefined): Map<string, Finding[]> {
  const map = new Map<string, Finding[]>();
  if (!result) return map;
  const all = [result.ats, result.professionalism, result.personality, result.hirability, result.larp].flatMap((s) => s?.findings ?? []).concat(result.flags);
  for (const f of all) for (const p of f.paths ?? (f.path ? [f.path] : [])) map.set(p, [...(map.get(p) ?? []), f]);
  return map;
}

export function countUnder(map: Map<string, Finding[]>, path: string): number {
  let n = 0;
  for (const [p, fs] of map) if (p === path || p.startsWith(`${path}.`) || p.startsWith(`${path}[`)) n += fs.length;
  return n;
}

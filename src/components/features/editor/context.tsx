"use client";

import { createContext, useContext } from "react";
import { isUnder } from "@/lib/edit/paths";
import type { Finding, GradeResult } from "@/lib/grade";

/** A finding with how it reads beside a field: "−6" in the bad colour, "[!]" for a flag. */
export type Note = {
  f: Finding;
  mark: string;
  tone: "good" | "bad" | "warn" | "muted";
  label: string;
};

export type EditorHelp = {
  /** Findings that point at exactly this path. */
  at: (path: string) => Note[];
  /** How many findings sit at or under this path. */
  under: (path: string) => number;
  /** Runs a mechanical fix, on the given paths only when passed. */
  fix: (id: string, paths?: string[]) => void;
};

const NONE: EditorHelp = { at: () => [], under: () => 0, fix: () => {} };

export const HelpContext = createContext<EditorHelp>(NONE);
export const useHelp = () => useContext(HelpContext);

const GROUPS = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

const note = (f: Finding, group: string): Note => {
  if (group === "flag") return { f, mark: "[!]", tone: "warn", label: "flag" };
  if (f.delta === 0) return { f, mark: "·", tone: "muted", label: "note" };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return {
    f,
    mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`,
    tone: good ? "good" : "bad",
    label: `${f.delta > 0 ? "plus" : "minus"} ${Math.abs(f.delta)}`,
  };
};

// Every finding that names a place in the resume, keyed by each path it names. Points won are left on the
// grade tab: beside a field only the things to act on are worth the space.
export const indexFindings = (result: GradeResult | null | undefined): Map<string, Note[]> => {
  const map = new Map<string, Note[]>();
  if (!result) return map;
  const all = GROUPS.flatMap((g) => (result[g]?.findings ?? []).map((f) => note(f, g))).concat(
    result.flags.map((f) => note(f, "flag")),
  );
  for (const n of all) {
    if (n.tone === "good") continue;
    for (const p of n.f.paths ?? (n.f.path ? [n.f.path] : []))
      map.set(p, [...(map.get(p) ?? []), n]);
  }
  return map;
};

export const countUnder = (map: Map<string, Note[]>, path: string): number => {
  let n = 0;
  for (const [p, notes] of map) if (isUnder(p, path)) n += notes.length;
  return n;
};

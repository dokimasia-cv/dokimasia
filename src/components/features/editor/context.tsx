/**
 * @file src/components/features/editor/context.tsx
 * @desc Context that hands the grader's findings to the form fields, so each field can show the
 *       notes for its own path.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { createContext, useContext } from "react";
import { type Msg, msg } from "@/i18n/msg";
import { isUnder } from "@/lib/edit/paths";
import type { Finding, GradeResult } from "@/lib/grade";
import type { ResumeLanguage } from "@/lib/lang";

/** A finding with how it reads beside a field: "−6" in the bad colour, "[!]" for a flag. */
export type Note = {
  f: Finding;
  mark: string;
  tone: "good" | "bad" | "warn" | "muted";
  /** Spoken form of the mark, a key under "notes" in editor.json. */
  label: Msg;
};

export type EditorHelp = {
  /** Findings that point at exactly this path. */
  at: (path: string) => Note[];
  /** How many findings sit at or under this path. */
  under: (path: string) => number;
  /** Runs a mechanical fix, on the given paths only when passed. */
  fix: (id: string, paths?: string[]) => void;
  /** The language the resume is graded as, for the typing hints. */
  language: ResumeLanguage;
};

const NONE: EditorHelp = { at: () => [], under: () => 0, fix: () => {}, language: "en" };

export const HelpContext = createContext<EditorHelp>(NONE);
/**
 * Read the editor help from context: findings at a path, counts under a path, and the fix runner.
 * @returns the current EditorHelp, an empty one outside the editor
 */
export const useHelp = () => useContext(HelpContext);

const GROUPS = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

/**
 * Turn a finding into a note with a mark, a tone and a label, flipping good and bad for LARP where
 * added points are bad.
 * @param f - the finding
 * @param group - the score group it came from, or "flag"
 * @returns the note to draw beside a field
 */
const note = (f: Finding, group: string): Note => {
  if (group === "flag") return { f, mark: "[!]", tone: "warn", label: msg("editor.notes.flag") };
  if (f.delta === 0) return { f, mark: "·", tone: "muted", label: msg("editor.notes.note") };
  // For LARP, points added are bad.
  const good = group === "larp" ? f.delta < 0 : f.delta > 0;
  return {
    f,
    mark: `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}`,
    tone: good ? "good" : "bad",
    label: msg(f.delta > 0 ? "notes.plus" : "notes.minus", { n: Math.abs(f.delta) }),
  };
};

/**
 * Index every finding that names a place in the resume by each path it names. Points won are left
 * on the grade tab, since beside a field only the things to act on are worth the space.
 * @param result - the grade, if there is one
 * @returns a map from path to the notes for that path
 */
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

/**
 * Count the notes at a path or anywhere below it.
 * @param map - the index from indexFindings
 * @param path - the path to count under
 * @returns the number of notes
 */
export const countUnder = (map: Map<string, Note[]>, path: string): number => {
  let n = 0;
  for (const [p, notes] of map) if (isUnder(p, path)) n += notes.length;
  return n;
};

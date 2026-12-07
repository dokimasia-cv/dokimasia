/**
 * @file src/lib/edit/diff.ts
 * @desc Line diff for showing what an edit changed in a resume, and a comparison of two
 *       grades that lists the findings gained and lost per score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Finding } from "@/lib/grade/types";
import type { GradeResult, ScoreKey } from "../grade";

export type DiffLine = { op: "same" | "add" | "del"; text: string };

/**
 * Diff two lists of lines by longest common subsequence. Resumes are a few hundred lines, so the quadratic table is fine.
 * @param a - the lines before
 * @param b - the lines after
 * @returns every line marked as same, added or deleted
 */
export const lineDiff = (a: string[], b: string[]): DiffLine[] => {
  const n = a.length;
  const m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ op: "same", text: a[i++] });
      j++;
    } else if (t[i + 1][j] >= t[i][j + 1]) out.push({ op: "del", text: a[i++] });
    else out.push({ op: "add", text: b[j++] });
  }
  while (i < n) out.push({ op: "del", text: a[i++] });
  while (j < m) out.push({ op: "add", text: b[j++] });
  return out;
};

type Key = Exclude<ScoreKey, "ats">;
export type ScoreChange = {
  key: Key;
  before: number;
  after: number;
  gained: Finding["message"][];
  lost: Finding["message"][];
};

const KEYS: Key[] = ["professionalism", "personality", "hirability", "larp"];
/**
 * Identify a finding by its id and message so the same finding in two grades matches.
 * @param f - the finding
 * @returns a comparison key
 */
const sig = (f: Finding) => `${f.id}\u0000${JSON.stringify(f.message)}`;

/**
 * Compare two grades score by score, giving the before and after numbers and the findings only one side has. The "capped" finding is ignored.
 * @param a - the earlier grade
 * @param b - the later grade
 * @returns one change per score
 */
export const compareGrades = (a: GradeResult, b: GradeResult): ScoreChange[] => {
  return KEYS.map((key) => {
    const x = a[key].findings.filter((f) => f.id !== "capped");
    const y = b[key].findings.filter((f) => f.id !== "capped");
    const xs = new Set(x.map(sig));
    const ys = new Set(y.map(sig));
    return {
      key,
      before: a[key].score,
      after: b[key].score,
      gained: y.filter((f) => !xs.has(sig(f))).map((f) => f.message),
      lost: x.filter((f) => !ys.has(sig(f))).map((f) => f.message),
    };
  });
};

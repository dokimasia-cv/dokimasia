/**
 * @file src/lib/parse/dates.ts
 * @desc Finds and normalises date ranges in resume lines, such as Mar 2020 - Present or
 *       06/2022, in English and the languages in lexicon.ts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { fold, MONTH_WORDS, OPEN_WORDS } from "./lexicon";

export type DateRange = { start?: string; end?: string; current: boolean };

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
// Longest first, so "sept" wins over "sep". Matched against folded text (no accents).
const MONTH = `\\b(?:${Object.keys(MONTH_WORDS)
  .sort((a, b) => b.length - a.length)
  .join("|")})[a-z]*\\.?`;
/** One date: 2020-03, 26/08/2025, 03/2020, 03.2020, Mar 2020, enero de 2020, 2020. */
export const POINT = `(?:\\d{4}-\\d{2}|\\d{1,2}[/.]\\d{1,2}[/.]\\d{4}|\\d{1,2}[/.]\\d{4}|${MONTH}\\s+(?:de\\s+)?\\d{4}|\\d{4})`;
/** A word that ends an ongoing range, in any language the parser reads. */
export const OPEN = `(?:${[...OPEN_WORDS]
  .sort((a, b) => b.length - a.length)
  .map(esc)
  .join("|")})`;
/** What sits between the two ends of a range: a dash or "to" in one of the languages. */
export const SEP = "(?:[-–—]|\\b(?:to|until|bis|hasta|al|a|au|ate|tot|fino\\s+a)\\b)";
const RANGE = new RegExp(`(${POINT})\\s*${SEP}\\s*(${POINT}|${OPEN})`, "i");
// "Mar. 2010 Aug. 2017": two month-year points with no separator (Awesome-CV).
const BARE = new RegExp(`(${MONTH}\\s+\\d{4})\\s+(${MONTH}\\s+\\d{4}|${OPEN})`, "i");
// "since 2021", "seit 03.2021", "desde 2020": an open range with only a start.
const SINCE = new RegExp(`\\b(?:since|seit|ab|desde|depuis|dal|sinds)\\s+(${POINT})`, "i");
const SINGLE = new RegExp(`^\\s*(${POINT})\\b`, "i");

/**
 * Lowercase text and strip accents one character at a time, so match positions still line up
 * with the original text.
 * @param s - the text
 * @returns folded text of the same length
 */
export const foldSame = (s: string): string =>
  s.replace(/[^\p{ASCII}]/gu, (c) => {
    const f = fold(c);
    return f.length === 1 ? f : c;
  });

/**
 * Convert one date in a supported format to YYYY-MM, or to just the year when no month is known.
 * @param s - the date text, already folded
 * @returns the ISO-style date
 */
const toIso = (s: string): string => {
  const t = s.trim().toLowerCase();
  let m = t.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}`;
  // 26/08/2025 or 26.08.2025: day first (UK, EU) unless only month-first can be valid (08/26/2025).
  m = t.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (m) {
    const month = Number(m[2]) > 12 ? m[1] : m[2];
    return `${m[3]}-${month.padStart(2, "0")}`;
  }
  m = t.match(/^(\d{1,2})[/.](\d{4})$/);
  if (m) return `${m[2]}-${m[1].padStart(2, "0")}`;
  m = t.match(/^([a-z]+)\.?\s+(?:de\s+)?(\d{4})$/);
  if (m) {
    const w = m[1];
    const idx = MONTH_WORDS[w] ?? MONTH_WORDS[w.slice(0, 4)] ?? MONTH_WORDS[w.slice(0, 3)];
    if (idx) return `${m[2]}-${String(idx).padStart(2, "0")}`;
  }
  return t.replace(/\D/g, "").slice(-4);
};

/**
 * Find a date range, or a lone start date on a short line.
 * @param s - the line text
 * @returns start, end and whether it is ongoing, or null when there is no date
 */
export const parseDateRange = (raw: string): DateRange | null => {
  const s = foldSame(raw);
  const r = s.match(RANGE) ?? s.match(BARE);
  if (r) {
    const open = new RegExp(`^${OPEN}$`, "i").test(r[2]);
    return { start: toIso(r[1]), end: open ? undefined : toIso(r[2]), current: open };
  }
  // Short lines only: "Member since 2019" inside a bullet is not a date range.
  const since = s.trim().length <= 30 ? s.match(SINCE) : null;
  if (since) return { start: toIso(since[1]), current: true };
  const one = s.match(SINGLE);
  if (one && s.trim().length <= 20) return { start: toIso(one[1]), current: false };
  return null;
};

/**
 * Read the year out of an ISO-style date, for career-stage and tool-age checks.
 * @param iso - the date text
 * @returns the year, or undefined when it is missing or invalid
 */
export const yearOf = (iso?: string): number | undefined => {
  const y = iso ? Number(iso.slice(0, 4)) : NaN;
  return Number.isFinite(y) ? y : undefined;
};

/**
 * Remove a date range from a line, keeping the text around it, for one-line entries.
 * @param s - the line text
 * @returns the line without the dates
 */
export const withoutDates = (s: string): string => {
  const f = foldSame(s);
  const r = f.match(RANGE) ?? f.match(BARE) ?? f.match(SINCE);
  return r
    ? `${s.slice(0, r.index)} ${s.slice((r.index ?? 0) + r[0].length)}`.replace(/\s+/g, " ").trim()
    : s;
};

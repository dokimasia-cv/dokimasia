/**
 * @file src/lib/parse/dates.ts
 * @desc Finds and normalises date ranges in resume lines, such as Mar 2020 - Present or
 *       06/2022.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type DateRange = { start?: string; end?: string; current: boolean };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = `(?:${MONTHS.join("|")})[a-z]*\\.?`;
const POINT = `(?:\\d{4}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4}|\\d{1,2}/\\d{4}|${MONTH}\\s+\\d{4}|\\d{4})`;
const OPEN = "(?:present|current|now|ongoing|today)";
const RANGE = new RegExp(`(${POINT})\\s*(?:[-–—]|to)\\s*(${POINT}|${OPEN})`, "i");
// "Mar. 2010 Aug. 2017": two month-year points with no separator (Awesome-CV).
const BARE = new RegExp(`(${MONTH}\\s+\\d{4})\\s+(${MONTH}\\s+\\d{4}|${OPEN})`, "i");
const SINGLE = new RegExp(`^\\s*(${POINT})\\b`, "i");

/**
 * Convert one date in a supported format to YYYY-MM, or to just the year when no month is known.
 * @param s - the date text
 * @returns the ISO-style date
 */
const toIso = (s: string): string => {
  const t = s.trim().toLowerCase();
  let m = t.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}`;
  // 26/08/2025: day first (UK, EU) unless only month-first can be valid (08/26/2025).
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const month = Number(m[2]) > 12 ? m[1] : m[2];
    return `${m[3]}-${month.padStart(2, "0")}`;
  }
  m = t.match(/^(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[2]}-${m[1].padStart(2, "0")}`;
  m = t.match(/^([a-z]+)\.?\s+(\d{4})$/);
  if (m) {
    const idx = MONTHS.indexOf(m[1].slice(0, 3));
    if (idx >= 0) return `${m[2]}-${String(idx + 1).padStart(2, "0")}`;
  }
  return t.slice(0, 4);
};

/**
 * Find a date range, or a lone start date on a short line.
 * @param s - the line text
 * @returns start, end and whether it is ongoing, or null when there is no date
 */
export const parseDateRange = (s: string): DateRange | null => {
  const r = s.match(RANGE) ?? s.match(BARE);
  if (r) {
    const open = new RegExp(`^${OPEN}$`, "i").test(r[2]);
    return { start: toIso(r[1]), end: open ? undefined : toIso(r[2]), current: open };
  }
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
  const r = s.match(RANGE) ?? s.match(BARE);
  return r
    ? (s.slice(0, r.index) + " " + s.slice((r.index ?? 0) + r[0].length))
        .replace(/\s+/g, " ")
        .trim()
    : s;
};

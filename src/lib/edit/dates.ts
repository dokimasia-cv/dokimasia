/**
 * @file src/lib/edit/dates.ts
 * @desc Reads the ways people type a resume date and turns them into JSON Resume form.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { type Msg, msg } from "@/i18n/msg";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const FULL =
  "january february march april may june july august september october november december".split(
    " ",
  );
const OPEN = /^(?:present|current|currently|now|ongoing|today|to date)$/i;

export type DateRead = { ok: true; value: string | undefined } | { ok: false; error: Msg };

/**
 * Validate a year and optional month and format them as YYYY or YYYY-MM.
 * @param y - year, 1900 to 2100
 * @param m - month, 1 to 12
 * @returns the formatted date, or an error message
 */
const iso = (y: string | number, m?: string | number): DateRead => {
  const [year, month] = [Number(y), m === undefined ? undefined : Number(m)];
  if (year < 1900 || year > 2100) return { ok: false, error: msg("editor.checks.year") };
  if (month !== undefined && (month < 1 || month > 12))
    return { ok: false, error: msg("editor.checks.month") };
  return {
    ok: true,
    value: month === undefined ? String(year) : `${year}-${String(month).padStart(2, "0")}`,
  };
};

/**
 * Read the ways people type a resume date and return JSON Resume form: "2024", "2024-01" or "2024-01-15". "present" and an empty field both read as no date, which on an end date means the role is current.
 * @param input - the date as typed
 * @returns the normalised value, or an error saying what format to use
 */
export const readDate = (input: string): DateRead => {
  const t = input.trim().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || OPEN.test(t)) return { ok: true, value: undefined };
  let m = t.match(/^(\d{4})$/);
  if (m) return iso(m[1]);
  m = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const month = iso(m[1], m[2]);
    return month.ok && Number(m[3]) >= 1 && Number(m[3]) <= 31
      ? { ok: true, value: `${month.value}-${m[3]}` }
      : { ok: false, error: msg("editor.checks.realDate") };
  }
  m = t.match(/^(\d{4})\s?[-/ ]\s?(\d{1,2})$/);
  if (m) return iso(m[1], m[2]);
  m = t.match(/^(\d{1,2})\s?[-/ ]\s?(\d{4})$/);
  if (m) return iso(m[2], m[1]);
  const named = t.match(/^([a-z]{3,9}) '?(\d{4}|\d{2})$/i);
  const reversed = t.match(/^(\d{4}) ([a-z]{3,9})$/i);
  const [name, year] = named
    ? [named[1].toLowerCase(), named[2]]
    : reversed
      ? [reversed[2].toLowerCase(), reversed[1]]
      : [];
  if (name && year) {
    const idx = MONTHS.indexOf(name.slice(0, 3));
    if (idx >= 0 && (name === "sept" || FULL[idx].startsWith(name)))
      return iso(year.length === 2 ? `${Number(year) > 50 ? 19 : 20}${year}` : year, idx + 1);
  }
  return { ok: false, error: msg("editor.checks.dateShape") };
};

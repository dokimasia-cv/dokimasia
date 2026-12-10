/**
 * @file src/lib/parse/entries.ts
 * @desc The shared steps of the general PDF reader: cleaning cell text, finding dates and links, and
 *       grouping the lines of a section into entries with their heading and body.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type DateRange, parseDateRange, withoutDates } from "./dates";
import type { Line } from "./lines";

export const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const URL_RE = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;
export const BULLET = /^[•●▪◦‣∙·*–-]\s*/;

/**
 * Trim separators, bullets and whitespace from both ends of a string.
 * @param s - text to clean
 * @returns the cleaned text
 */
export const clean = (s: string) => s.replace(/^[·•|,\s]+|[·•|,—–\s]+$/g, "").trim();

/**
 * Find the last cell on a line that holds a date range.
 * @param line - the line to search
 * @returns the range and its cell index, or null
 */
export const dateCell = (line: Line): { range: DateRange; index: number } | null => {
  for (let i = line.cells.length - 1; i >= 0; i--) {
    const range = parseDateRange(line.cells[i].text);
    if (range) return { range, index: i };
  }
  return null;
};

/**
 * Read a bare web address, adding https when it has no scheme. Email addresses are not URLs.
 * @param text - cell text
 * @returns the URL, or undefined when the text is not one
 */
export const urlOf = (text: string): string | undefined => {
  const t = text.trim();
  if (!URL_RE.test(t) || EMAIL.test(t)) return undefined;
  return t.startsWith("http") ? t : `https://${t}`;
};

/**
 * Say whether a line is an all-caps bold subheading inside a section, which is skipped rather than treated as content.
 * @param line - the line to test
 * @returns true for a subheading
 */
const isSubheading = (line: Line): boolean => {
  const letters = line.text.replace(/[^A-Za-z]/g, "");
  return (
    line.bold && line.cells.length === 1 && letters.length > 2 && letters === letters.toUpperCase()
  );
};

export const LOCATION =
  /^(?:remote|hybrid|\p{Lu}[\p{L} .'-]+,\s*(?:\p{Lu}{2}|\p{Lu}[\p{L}.]+(?: \p{Lu}\p{Ll}+)*))$/u;
export const DURATION = /^\d+\s+(?:years?|yrs?|months?|mos?)(?:\s+\d+\s+(?:months?|mos?))?$/i;
export const DEGREE_PREFIX =
  /^(PhD|Ph\.D\.|MSc|MS|M\.S\.|MBA|MA|BSc|BS|B\.S\.|BA|BEng|MEng|AS|AA)\s+(.+)$/;
export const ROLE =
  /\b(?:engineer|developer|intern|apprentice|trainee|assistant|specialist|manager|analyst|lead|consultant|founder|co-founder|designer|scientist|researcher|director|associate|architect|administrator|technician|cto|ceo|officer|contractor|programmer|tutor|teacher|volunteer|fellow|cashier|babysitter|nanny|caregiver|barista|server|host|hostess|lifeguard|counselor|coach|clerk|cook|crew|attendant|aide|receptionist|representative|mentor|editor|treasurer|secretary|president|vice president|captain|co-captain|chair|member|coordinator|organizer)\b/i;
// "Tech Utilised: ...", "Stack: ...": a labelled line inside an entry, not a new entry.
const LABELLED = /^[\p{L} /&]{2,25}:\s/u;
export const INSTITUTION =
  /\b(?:university|college|school|institute|academy|polytechnic|centre|center)\b/i;

// date: a range found on a bullet line (RenderCV puts dates beside the first bullet).
// sameEmployer: a "- Title dates" line under an entry, a later role at the same employer.
export type Entry = { heads: Line[]; body: Line[]; date?: DateRange; sameEmployer?: boolean };

/**
 * Say whether a multi-cell line ends with a city and state or a remote marker.
 * @param l - the line to test
 * @returns true when the last cell is a location
 */
const endsInLocation = (l: Line) =>
  l.cells.length >= 2 && LOCATION.test(clean(l.cells[l.cells.length - 1].text));

/**
 * Collect an entry's header fields: every head cell except dates and locations, plus the date range and location.
 * @param entry - the entry to read
 * @returns the range, location and remaining fields
 */
export const headFields = (entry: Entry) => {
  let range: DateRange | undefined;
  let location: string | undefined;
  const fields: string[] = [];
  for (const line of entry.heads) {
    const d = dateCell(line);
    if (d && !range) range = d.range;
    line.cells.forEach((c, i) => {
      const t = clean(d && i === d.index ? withoutDates(c.text.replace(BULLET, "")) : c.text);
      if (!t) return;
      if (LOCATION.test(t) && i > 0 && i === line.cells.length - 1) location ??= t;
      else fields.push(t);
    });
  }
  return { range: range ?? entry.date, location, fields };
};

/**
 * Say whether a line is a second header line, such as Company and City under Title and Dates, or Degree and Dates under University and City.
 * @param line - the candidate line
 * @param head - the entry's first head line
 * @returns true when it continues the head
 */
const isSecondHead = (line: Line, head: Line): boolean => {
  if (line.text.length > 90) return false;
  if (BULLET.test(line.text)) return false;
  const lineDate = !!dateCell(line);
  const headDate = !!dateCell(head);
  if (lineDate && !headDate) return endsInLocation(head);
  return !lineDate && endsInLocation(line);
};

/**
 * Group lines into entries. An entry starts at a line with a date range, or at a bold line when the previous entry already has body text.
 * @param lines - lines of one section
 * @returns the entries with head and body lines
 */
export const entries = (lines: Line[]): Entry[] => {
  const out: Entry[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last && !last.body.length && last.heads.length === 1 && isSecondHead(line, last.heads[0])) {
      last.heads.push(line);
      continue;
    }
    // sb2nov-style headers start with a bullet but end in a location: still a header.
    if (BULLET.test(line.text) && !endsInLocation(line)) {
      const own = dateCell(line);
      if (
        own?.range.start &&
        last?.heads.some((h) => dateCell(h)) &&
        ROLE.test(line.text) &&
        line.text.length < 90
      ) {
        out.push({ heads: [line], body: [], sameEmployer: true });
        continue;
      }
      // Dates beside a bullet belong to the entry, not a new one.
      const d = dateCell(line);
      if (last && d && !last.date && !last.heads.some((h) => dateCell(h))) last.date = d.range;
      if (last) last.body.push(line);
      else out.push({ heads: [line], body: [] });
      continue;
    }
    // Company, title and dates each on their own line: the dates close the head, not open a new entry.
    const d = line.cells.length === 1 ? dateCell(line) : null;
    if (
      d &&
      withoutDates(line.text).length <= 30 &&
      last &&
      !last.date &&
      !last.heads.some((h) => dateCell(h)) &&
      last.body.length <= 1 &&
      last.body.every((l) => !BULLET.test(l.text) && l.text.length < 60)
    ) {
      last.heads.push(...last.body, line);
      last.body = [];
      continue;
    }
    const starts =
      dateCell(line) ||
      endsInLocation(line) ||
      (line.bold &&
        !isSubheading(line) &&
        !LABELLED.test(line.text) &&
        line.cells[0].text.length < 80 &&
        (!last || last.body.length > 0 || last.heads.length > 1));
    if (starts) out.push({ heads: [line], body: [] });
    else if (last) last.body.push(line);
    else out.push({ heads: [line], body: [] });
  }
  return out;
};

/**
 * Join wrapped lines. A word split at the line end (engi- then neering) is put back together, while large- then scale becomes largescale, which the spelling check reads as two words.
 * @param lines - text pieces in order
 * @returns one string
 */
export const joinWrapped = (lines: string[]): string => {
  return lines.reduce(
    (out, l) =>
      !out ? l : /\p{Ll}-$/u.test(out) && /^\p{Ll}/u.test(l) ? out.slice(0, -1) + l : `${out} ${l}`,
    "",
  );
};

/**
 * Split an entry's body lines into a summary (prose before the first bullet), highlights and bare URLs. Date and duration cells beside bullets are dropped.
 * @param body - the entry's body lines
 * @param headX - x of the entry's first head line, to read indented lines as bullets
 * @returns the summary, highlights and URLs
 */
export const bodyText = (
  body: Line[],
  headX?: number,
): { summary?: string; highlights: string[]; urls: string[] } => {
  const summary: string[] = [];
  const highlights: string[] = [];
  const urls: string[] = [];
  let inBullet = false;
  // Some exports draw list markers as shapes, so the bullets lose their glyph. With no glyph
  // anywhere in the body, a line indented past the head is a bullet; it continues the last one
  // when that one has not ended a sentence.
  const markless = headX !== undefined && body.length > 0 && !body.some((l) => BULLET.test(l.text));
  const indented = (l: Line) => markless && l.x >= (headX ?? 0) + 8;
  for (const line of body) {
    // Drop date and duration cells that sit beside bullets.
    const kept = line.cells.filter(
      (c, i) => i === 0 || (!parseDateRange(c.text) && !DURATION.test(clean(c.text))),
    );
    const text = kept.map((c) => c.text).join(" | ");
    if (!text) continue;
    const rich = kept.map((c) => c.rich ?? c.text).join(" | ");
    const url = line.cells.length === 1 ? urlOf(text) : undefined;
    if (url) {
      urls.push(url);
      continue;
    }
    if (isSubheading(line)) continue;
    if (BULLET.test(text)) {
      highlights.push(rich.replace(BULLET, ""));
      inBullet = true;
    } else if (indented(line) && (!inBullet || /[.!?)]$/.test(highlights[highlights.length - 1]))) {
      highlights.push(rich);
      inBullet = true;
    } else if (inBullet) {
      highlights[highlights.length - 1] = joinWrapped([highlights[highlights.length - 1], rich]);
    } else {
      summary.push(rich);
    }
  }
  return { summary: joinWrapped(summary) || undefined, highlights, urls };
};

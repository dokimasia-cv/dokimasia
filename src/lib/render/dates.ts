/**
 * @file src/lib/render/dates.ts
 * @desc Formats ISO-style resume dates for display, such as Apr 2025 and Jan 2023 -
 *       Present.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type DateWords, dateWordsFor } from "../lang/lexicon";

const EN = dateWordsFor("en");

/**
 * Format a YYYY-MM or YYYY date for display, for example 2025-04 as Apr 2025 and 2024 as 2024.
 * @param iso - the stored date
 * @param words - month names for the resume's language
 * @returns the display text, or an empty string when there is no date
 */
export const showDate = (iso?: string, words: DateWords = EN): string => {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  return m ? `${words.months[Number(m) - 1] ?? m} ${y}` : y;
};

/**
 * Format a start and end date as a range, with Present for an open end.
 * @param start - start date
 * @param end - end date
 * @param words - month names and the open-end word for the resume's language
 * @returns the range text, or an empty string when both are missing
 */
export const showRange = (start?: string, end?: string, words: DateWords = EN): string => {
  if (!start && !end) return "";
  return `${showDate(start, words)} - ${end ? showDate(end, words) : words.present}`;
};

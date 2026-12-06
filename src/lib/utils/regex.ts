/**
 * @file src/lib/utils/regex.ts
 * @desc Regular expression helpers shared across grading, matching and rendering.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Escape every regex metacharacter so a string matches itself literally.
 * @param s - text to put inside a RegExp
 * @returns the escaped text
 * @example new RegExp(escapeRegExp("C++")) // matches "C++", not "C" followed by "+"
 */
export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

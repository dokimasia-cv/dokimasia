/**
 * @file src/lib/utils/text.ts
 * @desc Text helpers for counts and file names.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * A count with its noun in the right number.
 * @param n - the count
 * @param one - singular noun
 * @param many - plural noun, default `one` + "s"
 * @returns e.g. "1 bullet", "3 bullets"
 */
export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;

/**
 * A file name without its last extension.
 * @param name - file name such as "resume.final.pdf"
 * @returns "resume.final"
 */
export const fileStem = (name: string): string => name.replace(/\.[^.]+$/, "");

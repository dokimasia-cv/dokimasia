/**
 * @file src/lib/lang/fold.ts
 * @desc Folds text for matching words across languages: lowercase, accents and curly
 *       apostrophes removed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Lowercase text and strip accents, so "Formación" matches "formacion".
 * @param s - the text
 * @returns the folded text
 */
export const fold = (s: string): string =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").replace(/[‘’]/g, "'").toLowerCase();

/**
 * Fold text one character at a time, so match positions still line up with the original.
 * @param s - the text
 * @returns folded text of the same length
 */
export const foldSame = (s: string): string =>
  s.replace(/[^\p{ASCII}]/gu, (c) => {
    const f = fold(c);
    return f.length === 1 ? f : c;
  });

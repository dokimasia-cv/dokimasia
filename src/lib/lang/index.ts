/**
 * @file src/lib/lang/index.ts
 * @desc Shared tools for reading text in more than one language: folding, the language guess
 *       and the word lists the parsers use.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
export { detectLanguage, isLanguage, LANGUAGES, type ResumeLanguage } from "./detect";
export { fold, foldSame } from "./fold";
export * from "./words";

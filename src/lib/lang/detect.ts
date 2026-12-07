/**
 * @file src/lib/lang/detect.ts
 * @desc Guesses which language a resume is written in from its common short words. Checks
 *       that read English wording (spelling, verbs, first person, passive voice) only run on
 *       English resumes. The words are each lexicon file's `detect` list.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { fold } from "./fold";
import { DETECT_WORDS } from "./lexicon";

/** Languages the readers and graders know, English first. */
export const LANGUAGES = ["en", "es", "fr", "de", "pt", "it", "nl"] as const;

/** One of LANGUAGES. */
export type ResumeLanguage = (typeof LANGUAGES)[number];

/**
 * Say whether a value names a known language, for options read from storage.
 * @param v - the value
 * @returns true for a known language code
 */
export const isLanguage = (v: unknown): v is ResumeLanguage =>
  typeof v === "string" && (LANGUAGES as readonly string[]).includes(v);

/**
 * Guess the language of resume text. Short or mixed text stays English, so a resume with a
 * few foreign words is graded as before.
 * @param text - the resume's prose
 * @returns the language code
 */
export const detectLanguage = (text: string): ResumeLanguage => {
  const tokens = fold(text).match(/[a-z]+/g) ?? [];
  if (tokens.length < 40) return "en";
  const counts = new Map<string, number>();
  for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
  const score = (l: ResumeLanguage) =>
    (DETECT_WORDS[l] ?? []).reduce((n, w) => n + (counts.get(w) ?? 0), 0);
  const ranked = LANGUAGES.filter((l) => DETECT_WORDS[l]?.length)
    .map((l) => [l, score(l)] as const)
    .sort((a, b) => b[1] - a[1]);
  const en = score("en");
  const [best, top] = ranked[0];
  // Another language must clearly beat English, not just edge it.
  return best !== "en" && top > en * 1.5 && top >= 8 ? best : "en";
};

/**
 * @file src/lib/lang/detect.ts
 * @desc Guesses which language a resume is written in from its common short words. Checks
 *       that read English wording (spelling, verbs, first person, passive voice) only run on
 *       English resumes.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { fold } from "./fold";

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

// Short function words that are common in each language and rare in the others.
const WORDS: Record<ResumeLanguage, string[]> = {
  en: ["the", "and", "of", "to", "with", "for", "in", "on", "by", "from", "using", "my"],
  es: ["el", "la", "los", "las", "y", "del", "con", "para", "por", "una", "en", "mi"],
  fr: ["le", "la", "les", "et", "des", "du", "avec", "pour", "une", "dans", "sur", "au"],
  de: ["der", "die", "das", "und", "mit", "fur", "von", "den", "im", "zur", "auf", "ein"],
  pt: ["o", "os", "as", "e", "do", "da", "dos", "com", "para", "em", "uma", "na"],
  it: ["il", "la", "le", "e", "di", "del", "della", "con", "per", "in", "una", "nel"],
  nl: ["de", "het", "een", "en", "van", "met", "voor", "op", "in", "bij", "naar", "te"],
};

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
  const score = (l: ResumeLanguage) => WORDS[l].reduce((n, w) => n + (counts.get(w) ?? 0), 0);
  const ranked = (Object.keys(WORDS) as ResumeLanguage[])
    .map((l) => [l, score(l)] as const)
    .sort((a, b) => b[1] - a[1]);
  const en = score("en");
  const [best, top] = ranked[0];
  // Another language must clearly beat English, not just edge it.
  return best !== "en" && top > en * 1.5 && top >= 8 ? best : "en";
};

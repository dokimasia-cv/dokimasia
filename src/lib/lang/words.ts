/**
 * @file src/lib/lang/words.ts
 * @desc The grading word lists of one language, compiled for the checks. Text is folded
 *       (lowercase, no accents) before it is matched, so lists are written the same way.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { fold } from "./fold";
import { alternation, LEXICONS, type WordList } from "./lexicon";

/** A language's grading words, ready to match. */
export type Words = {
  /** Which lists the language has, so a check can skip when its list is empty. */
  has: (key: WordList) => boolean;
  actionVerbs: Set<string>;
  /** A weak opener at the start of a bullet, or the text it matched. */
  weakOpener: (text: string) => string | undefined;
  /** Distinct filler phrases in the text. */
  filler: (text: string) => string[];
  /** Distinct vague words in the text. */
  vague: (text: string) => string[];
  /** Distinct buzzwords in the text. */
  buzzwords: (text: string) => string[];
  /** Distinct AI-sounding words in the text. */
  aiTells: (text: string) => string[];
  /** How many first-person pronouns the text uses. */
  firstPerson: (text: string) => number;
  /** A stock cover-letter opener in the text, if any. */
  letterOpener: (text: string) => string | undefined;
  /** Whether the text asks for a next step (interview, call). */
  asks: (text: string) => boolean;
  /** Verbs to offer in place of a weak opener, by intent; groups with no verbs are left out. */
  swapVerbs: { intent: string; verbs: string[] }[];
};

// Word edges for folded text: hyphens and apostrophes count as part of a word.
const EDGE_L = "(?<![a-z0-9'-])";
const EDGE_R = "(?![a-z0-9'-])";

/**
 * Build a finder for a list: every distinct entry the text contains.
 * @param words - the list
 * @returns a function from text to the entries found, as written in the list
 */
const finder = (words: string[]) => {
  if (!words.length) return () => [];
  const list = words.map(fold);
  const re = new RegExp(`${EDGE_L}(?:${alternation(list)})${EDGE_R}`, "g");
  return (text: string): string[] => [
    ...new Set((fold(text).match(re) ?? []).map((m) => m.replace(/\s+/g, " "))),
  ];
};

/**
 * Build a counter for a list: how many times its entries appear. "i.e." is not the pronoun "I".
 * @param words - the list
 * @returns a function from text to the count
 */
const finderCount = (words: string[]) => {
  if (!words.length) return () => 0;
  const re = new RegExp(`${EDGE_L}(?:${alternation(words.map(fold))})${EDGE_R}(?!\\.[a-z])`, "g");
  return (text: string): number => (fold(text).match(re) ?? []).length;
};

const cache = new Map<string, Words>();

/**
 * The grading words of a language. English is the fallback for an unknown code.
 * @param lang - a language code
 * @returns the compiled lists
 */
export const wordsFor = (lang: string): Words => {
  const hit = cache.get(lang);
  if (hit) return hit;
  const g = (LEXICONS[lang] ?? LEXICONS.en).grade;
  const opener = g.weakOpeners.length
    ? new RegExp(`^\\s*(?:${alternation(g.weakOpeners.map(fold))})${EDGE_R}`)
    : undefined;
  const pronoun = finderCount(g.firstPerson);
  const openers = finder(g.letterOpeners);
  const ask = finder(g.askWords);
  const w: Words = {
    has: (k) => g[k].length > 0,
    swapVerbs: Object.entries(g.swapVerbs)
      .filter(([, verbs]) => verbs.length)
      .map(([intent, verbs]) => ({ intent, verbs })),
    actionVerbs: new Set(g.actionVerbs.map(fold)),
    weakOpener: (text) => {
      const m = opener && fold(text).match(opener);
      return m ? text.slice(0, m[0].length) : undefined;
    },
    filler: finder(g.filler),
    vague: finder(g.vague),
    buzzwords: finder(g.buzzwords),
    aiTells: finder(g.aiTells),
    firstPerson: pronoun,
    letterOpener: (text) => openers(text)[0],
    asks: (text) => ask(text).length > 0,
  };
  cache.set(lang, w);
  return w;
};

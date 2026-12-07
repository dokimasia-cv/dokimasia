/**
 * @file src/lib/lang/lexicon.ts
 * @desc Loads the word lists in lexicon/<language>.json. Reading words (headings, months,
 *       "present", contact labels, LinkedIn labels) are pooled across every language, since a
 *       resume can be in any of them. Grading words (action verbs, filler, buzzwords) are kept
 *       per language: a check that needs a list the language lacks is skipped.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import de from "../../../lexicon/de.json";
import en from "../../../lexicon/en.json";
import es from "../../../lexicon/es.json";
import fr from "../../../lexicon/fr.json";
import it from "../../../lexicon/it.json";
import nl from "../../../lexicon/nl.json";
import pt from "../../../lexicon/pt.json";
import type { SectionName } from "../parse/sections";
import { fold } from "./fold";

/** The lists a grading check can need. */
export type GradeWords = {
  actionVerbs: string[];
  weakOpeners: string[];
  filler: string[];
  vague: string[];
  buzzwords: string[];
  aiTells: string[];
  firstPerson: string[];
  letterOpeners: string[];
  askWords: string[];
  /** Verbs offered in place of a weak opener, by what the bullet is about, written as shown. */
  swapVerbs: Record<string, string[]>;
};

/** A grading list a check can need: every list except the swap verbs. */
export type WordList = Exclude<keyof GradeWords, "swapVerbs">;

/** Words for writing a date range, as in "Mar 2023 - Present". */
export type DateWords = { months: string[]; present: string };

/** One lexicon file. Every list may be empty. */
export type Lexicon = {
  detect: string[];
  read: {
    headings: Partial<Record<SectionName, string[]>>;
    months: string[][];
    present: string[];
    to: string[];
    since: string[];
    and: string[];
    contactLabels: string[];
    cvTitles: string[];
    linkedin: { contact: string[]; page: string[]; of: string[]; lessThanYear: string[] };
  };
  /** How dates are written in this language: 12 short month names and the word for an open end. */
  write: DateWords;
  grade: GradeWords;
};

/** Every lexicon by language code, English first. */
export const LEXICONS = { en, es, fr, de, pt, it, nl } as Record<string, Lexicon>;

const all = Object.values(LEXICONS);
const pool = (pick: (l: Lexicon) => string[]): string[] => [
  ...new Set(all.flatMap((l) => pick(l).map(fold))),
];

/** Section headings in every language, folded, by the section they open. */
export const HEADINGS: [SectionName, string[]][] = (
  [...new Set(all.flatMap((l) => Object.keys(l.read.headings)))] as SectionName[]
).map((name) => [name, pool((l) => l.read.headings[name] ?? [])]);

/** Month names and abbreviations in every language, folded, to a 1-based month. */
export const MONTH_WORDS: Record<string, number> = {};
for (const l of all)
  for (const [i, names] of l.read.months.entries())
    for (const n of names) MONTH_WORDS[fold(n)] = i + 1;

/** Words that end an ongoing range ("2021 – present"), folded. */
export const OPEN_WORDS = pool((l) => l.read.present);
/** Words between the two ends of a range ("2019 to 2021"), folded. */
export const TO_WORDS = pool((l) => l.read.to);
/** Words before an open start ("since 2021"), folded. */
export const SINCE_WORDS = pool((l) => l.read.since);
/** Words that join two headings ("Skills and Tools"), folded. */
export const AND_WORDS = pool((l) => l.read.and);
/** Labels before a contact value ("Phone: ..."), folded. */
export const CONTACT_LABELS = pool((l) => l.read.contactLabels);
/** Titles a CV puts above the name. They are never the person's name. */
export const CV_TITLES = pool((l) => l.read.cvTitles);
/** LinkedIn export labels, folded. */
export const LINKEDIN = {
  contact: pool((l) => l.read.linkedin.contact),
  page: pool((l) => l.read.linkedin.page),
  of: pool((l) => l.read.linkedin.of),
  lessThanYear: pool((l) => l.read.linkedin.lessThanYear),
};

/** Stop words per language, for the language guess. */
export const DETECT_WORDS = Object.fromEntries(
  Object.entries(LEXICONS).map(([k, l]) => [k, l.detect.map(fold)]),
);

/**
 * Escape a word or phrase for a regular expression; spaces match any run of white space.
 * @param w - the word
 * @returns the pattern
 */
export const escapeWord = (w: string): string =>
  w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");

/**
 * Build one alternation of words, longest first so "sept" wins over "sep".
 * @param words - folded words
 * @returns the pattern, without a group
 */
export const alternation = (words: string[]): string =>
  [...words]
    .sort((a, b) => b.length - a.length)
    .map(escapeWord)
    .join("|");

/**
 * The words for writing dates in a language, English when its lexicon has none.
 * @param lang - a language code
 * @returns 12 month names and the word for an open end
 */
export const dateWordsFor = (lang?: string): DateWords => {
  const w = LEXICONS[lang ?? "en"]?.write;
  return w && w.months.length === 12 && w.present ? w : LEXICONS.en.write;
};

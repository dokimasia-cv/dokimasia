/**
 * @file src/lib/edit/hints.ts
 * @desc Live feedback on one resume bullet as it is typed: length, metric, method, verb
 *       strength and the problems the grader would flag.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { fillerIn, isGerundOpener } from "../grade/rules/bullets";
import { isPassive, leadVerb, METHOD, QUANTIFIED, wordCount } from "../grade/text";
import { wordsFor } from "../lang";

export type BulletHints = {
  words: number;
  chars: number;
  /** Has a number: %, $, count, time. */
  metric: boolean;
  /** Says how: "by", "using", "via". */
  method: boolean;
  verb: string;
  strong: boolean;
  /** The weak opener found at the start, if any. */
  weak?: string;
  /** Keys under "hints" in editor.json, with values. */
  problems: Msg[];
};

// The editor hints read English; the grade itself uses the resume's language.
const EN = wordsFor("en");

export const WORDS_MIN = 6;
export const WORDS_MAX = 40;
// Roughly two rendered lines in the classic template.
export const WORDS_GOOD = 28;

/**
 * Work out what the grader would say about one bullet, as you type.
 * @param text - the bullet, with **bold** markers allowed
 * @param opts - set `current` for a current role, where an -ing opener is fine
 * @returns word and character counts, whether it has a metric and a method, its lead verb and the problems found
 */
export const bulletHints = (text: string, opts: { current?: boolean } = {}): BulletHints => {
  const t = text.replace(/\*\*(.+?)\*\*/g, "$1").trim();
  const words = wordCount(t);
  const weak = EN.weakOpener(t);
  const verb = leadVerb(t);
  const problems: Msg[] = [];
  if (words > 0 && words < WORDS_MIN) problems.push(msg("editor.hints.short", { n: WORDS_MIN }));
  if (words > WORDS_MAX) problems.push(msg("editor.hints.long", { n: WORDS_MAX }));
  if (weak) problems.push(msg("editor.hints.weak", { word: weak.toLowerCase() }));
  else if (!opts.current && isGerundOpener(t)) problems.push(msg("editor.hints.gerund"));
  if (isPassive(t)) problems.push(msg("editor.hints.passive"));
  if (EN.firstPerson(t)) problems.push(msg("editor.hints.firstPerson"));
  const filler = fillerIn(t);
  if (filler.length) problems.push(msg("editor.hints.filler", { words: filler.join(", ") }));
  return {
    words,
    chars: t.length,
    metric: QUANTIFIED.test(t),
    method: METHOD.test(t),
    verb,
    strong: EN.actionVerbs.has(verb),
    weak,
    problems,
  };
};

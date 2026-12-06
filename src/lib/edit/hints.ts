/**
 * @file src/lib/edit/hints.ts
 * @desc Live feedback on one resume bullet as it is typed: length, metric, method, verb
 *       strength and the problems the grader would flag.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { fillerIn, isGerundOpener } from "../grade/rules/bullets";
import {
  ACTION_VERBS,
  FIRST_PERSON,
  isPassive,
  leadVerb,
  METHOD,
  QUANTIFIED,
  WEAK_OPENER,
  wordCount,
} from "../grade/text";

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
  problems: string[];
};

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
  const weak = t.match(WEAK_OPENER)?.[0];
  const verb = leadVerb(t);
  const problems: string[] = [];
  if (words > 0 && words < WORDS_MIN) problems.push(`short: under ${WORDS_MIN} words`);
  if (words > WORDS_MAX) problems.push(`long: over ${WORDS_MAX} words`);
  if (weak) problems.push(`weak opener "${weak.toLowerCase()}"`);
  else if (!opts.current && isGerundOpener(t)) problems.push("opens with an -ing form");
  if (isPassive(t)) problems.push("passive voice");
  if (t.match(FIRST_PERSON)) problems.push("first person");
  const filler = fillerIn(t);
  if (filler.length) problems.push(`filler: ${filler.join(", ")}`);
  return {
    words,
    chars: t.length,
    metric: QUANTIFIED.test(t),
    method: METHOD.test(t),
    verb,
    strong: ACTION_VERBS.has(verb),
    weak,
    problems,
  };
};

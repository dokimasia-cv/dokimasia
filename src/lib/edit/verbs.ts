/**
 * @file src/lib/edit/verbs.ts
 * @desc Swaps a weak bullet opener for a chosen verb. The verbs offered come from the
 *       `swapVerbs` lists in lexicon/<language>.json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { wordsFor } from "../lang";

/**
 * Swap a weak opener ("Responsible for") for the verb the user picked. The rest of the line is left as written.
 * @param text - the bullet
 * @param verb - the verb to open with
 * @param lang - the resume's language, whose weak openers are recognised
 * @returns the bullet with the new opener, or unchanged when it has no weak opener
 */
export const swapOpener = (text: string, verb: string, lang = "en"): string => {
  const m = wordsFor(lang).weakOpener(text);
  if (!m) return text;
  return `${verb} ${text.slice(m.length).trimStart()}`;
};

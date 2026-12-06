/**
 * @file src/lib/edit/verbs.ts
 * @desc Action verbs offered as replacements for weak bullet openers, and the swap
 *       itself.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { WEAK_OPENER } from "../grade/text";

// Action verbs by what the bullet is about. Offered as choices; nothing is rewritten for the user.
export const VERB_GROUPS: { intent: string; verbs: string[] }[] = [
  {
    intent: "built",
    verbs: [
      "Built",
      "Designed",
      "Developed",
      "Implemented",
      "Shipped",
      "Launched",
      "Created",
      "Engineered",
      "Prototyped",
    ],
  },
  {
    intent: "improved",
    verbs: [
      "Improved",
      "Reduced",
      "Cut",
      "Increased",
      "Optimized",
      "Streamlined",
      "Refactored",
      "Automated",
      "Scaled",
    ],
  },
  {
    intent: "led",
    verbs: ["Led", "Managed", "Owned", "Drove", "Coordinated", "Mentored", "Hired", "Trained"],
  },
  {
    intent: "fixed",
    verbs: ["Fixed", "Resolved", "Debugged", "Migrated", "Replaced", "Rewrote", "Hardened"],
  },
  {
    intent: "analysed",
    verbs: ["Analyzed", "Researched", "Measured", "Tested", "Evaluated", "Audited"],
  },
  {
    intent: "communicated",
    verbs: ["Wrote", "Documented", "Presented", "Negotiated", "Published", "Taught"],
  },
];

/**
 * Swap a weak opener ("Responsible for") for the verb the user picked. The rest of the line is left as written.
 * @param text - the bullet
 * @param verb - the verb to open with
 * @returns the bullet with the new opener, or unchanged when it has no weak opener
 */
export const swapOpener = (text: string, verb: string): string => {
  const m = text.match(WEAK_OPENER);
  if (!m) return text;
  return `${verb} ${text.slice(m[0].length).trimStart()}`;
};

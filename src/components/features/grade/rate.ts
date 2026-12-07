/**
 * @file src/components/features/grade/rate.ts
 * @desc The word and tone shown next to every 0 to 100 score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Tone } from "@/components/ui";

/** A score's tone and the word that says the same thing as the colour. */
export type Rating = { tone: Tone; word: "low" | "high" | "some" | "good" | "weak" | "ok" };

/**
 * Rate a 0 to 100 score. A word goes next to every number, so colour is never
 * the only cue. LARP runs the other way: a low number is the good one.
 * @param key - score key, e.g. "ats" or "larp"
 * @param score - 0 to 100
 * @returns tone and word
 */
export const rate = (key: string, score: number): Rating => {
  if (key === "larp") {
    if (score <= 20) return { tone: "good", word: "low" };
    return score >= 45 ? { tone: "bad", word: "high" } : { tone: "ok", word: "some" };
  }
  if (score >= 75) return { tone: "good", word: "good" };
  return score < 50 ? { tone: "bad", word: "weak" } : { tone: "ok", word: "ok" };
};

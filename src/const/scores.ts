/**
 * @file src/const/scores.ts
 * @desc The score rows the grader reports, in display order, with their one-line hints.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Every score with its label and hint. "match" only shows when a target job is set. */
export const SCORE_ROWS = [
  { key: "ats", label: "ats", hint: "can software parse it" },
  { key: "professionalism", label: "professionalism", hint: "writing and format" },
  { key: "personality", label: "personality", hint: "who you are" },
  { key: "hirability", label: "hirability", hint: "phone-screen odds" },
  { key: "larp", label: "larp", hint: "↓ lower is better" },
  { key: "match", label: "match", hint: "fit for the target job" },
] as const;

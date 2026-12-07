/**
 * @file src/const/scores.ts
 * @desc The score rows the grader reports, in display order, in display order.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Every score key in display order. Labels and hints are in messages/<locale>/grade.json under
 *  "scores". "match" only shows when a target job is set. */
export const SCORE_ROWS = [
  "ats",
  "professionalism",
  "personality",
  "hirability",
  "larp",
  "match",
] as const;

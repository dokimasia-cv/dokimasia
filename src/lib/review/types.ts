/**
 * @file src/lib/review/types.ts
 * @desc Shape of an AI review result: headline suggestion, bullet rewrites, interview
 *       questions and suggested cuts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type ReviewResult = {
  model: string;
  headline: { suggestion: string; why: string } | null;
  bullets: { original: string; rewrite: string; why: string }[];
  questions: string[];
  cuts: { text: string; why: string }[];
};

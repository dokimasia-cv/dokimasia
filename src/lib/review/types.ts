export type ReviewResult = {
  model: string;
  headline: { suggestion: string; why: string } | null;
  bullets: { original: string; rewrite: string; why: string }[];
  questions: string[];
  cuts: { text: string; why: string }[];
};

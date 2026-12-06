import type { Resume, Work } from "../resume/types";

const CONTROL =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: this pattern exists to strip control and invisible characters.
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;

// Same normalising the Worker applies before matching.
export const norm = (s: string): string => {
  return s
    .replace(CONTROL, "")
    .replace(/[‐-―−]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
};

// Replaces every summary, description or highlight equal to `original`.
export const applyRewrite = (
  resume: Resume,
  original: string,
  rewrite: string,
): { resume: Resume; hits: number } => {
  const target = norm(original);
  let hits = 0;
  const swap = (s?: string) => {
    if (s !== undefined && norm(s) === target) {
      hits++;
      return rewrite;
    }
    return s;
  };
  const work = (w: Work): Work => ({
    ...w,
    summary: swap(w.summary),
    highlights: w.highlights?.map((h) => swap(h) ?? h),
    engagements: w.engagements?.map(work),
  });
  const next: Resume = {
    ...resume,
    basics: { ...resume.basics, summary: swap(resume.basics.summary) },
    work: resume.work?.map(work),
    projects: resume.projects?.map((p) => ({
      ...p,
      description: swap(p.description),
      highlights: p.highlights?.map((h) => swap(h) ?? h),
    })),
  };
  return { resume: next, hits };
};

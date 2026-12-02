import type { Resume, Work } from "../resume/types";

// Same normalising the Worker applies before matching.
export function norm(s: string): string {
  return s.replace(/[‐-―−]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
}

// Replaces every summary, description or highlight equal to `original`.
export function applyRewrite(resume: Resume, original: string, rewrite: string): { resume: Resume; hits: number } {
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
    highlights: w.highlights?.map((h) => swap(h)!),
    engagements: w.engagements?.map(work),
  });
  const next: Resume = {
    ...resume,
    basics: { ...resume.basics, summary: swap(resume.basics.summary) },
    work: resume.work?.map(work),
    projects: resume.projects?.map((p) => ({ ...p, description: swap(p.description), highlights: p.highlights?.map((h) => swap(h)!) })),
  };
  return { resume: next, hits };
}

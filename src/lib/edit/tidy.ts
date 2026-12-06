/**
 * @file src/lib/edit/tidy.ts
 * @desc Cleans a resume as typed in the editor before it is saved, printed or exported.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "@/lib/resume/types";

/**
 * Strip blank lines and items that the list helpers keep while typing, before the resume is saved
 * or exported.
 * @param r - the resume as typed
 * @returns the cleaned resume
 */
export const tidy = (r: Resume): Resume => {
  const clean = (xs?: string[]) => {
    const out = xs?.map((x) => x.trim()).filter(Boolean);
    return out?.length ? out : undefined;
  };
  return {
    ...r,
    work: r.work?.map((w) => ({
      ...w,
      highlights: clean(w.highlights),
      engagements: w.engagements?.map((e) => ({ ...e, highlights: clean(e.highlights) })),
    })),
    projects: r.projects?.map((p) => ({
      ...p,
      highlights: clean(p.highlights),
      keywords: clean(p.keywords),
    })),
    skills: r.skills?.map((s) => ({ ...s, keywords: clean(s.keywords) })),
    volunteer: r.volunteer?.map((v) => ({ ...v, highlights: clean(v.highlights) })),
    interests: r.interests?.map((n) => ({ ...n, keywords: clean(n.keywords) })),
  };
};

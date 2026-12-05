import { buildContext } from "../grade/context";
import { mentions } from "../grade/skills";
import type { GradeOptions } from "../grade/types";
import type { Resume } from "../resume/types";
import { matchScore } from "./match";
import type { JobListing } from "./types";

export type Fit = { listing: JobListing; score: number; missing: string[] };

// Every listing scored against one resume, best first. The resume is read once and
// each listing goes through the same match score the grade tab shows (without the
// company stack, which is filled in when a job is picked).
export function bestFits(resume: Resume, opts: Omit<GradeOptions, "job">, listings: JobListing[], n = 10): Fit[] {
  const ctx = buildContext(resume, opts);
  const text = `${ctx.body}\n${ctx.skills.terms.join("\n")}`;
  // A listing that names fewer than two skills scores near 100 for anyone: there is
  // nothing to miss. Those are left out of the ranking (still searchable).
  return listings
    .filter((l) => l.req.required.length >= 2)
    .map((listing) => ({
      listing,
      score: matchScore(ctx, { title: listing.title, company: listing.company, req: listing.req }).score,
      missing: listing.req.required.filter((k) => !mentions(text, k)),
    }))
    .sort((a, b) => b.score - a.score || (b.listing.req.required.length - b.missing.length) - (a.listing.req.required.length - a.missing.length))
    .slice(0, n);
}

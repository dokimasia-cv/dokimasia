/**
 * @file src/lib/jobs/best-fits.ts
 * @desc Ranks job listings against one resume, best match first, using the same match
 *       score as the grade tab.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import type { Finding } from "@/lib/grade/types";
import { buildContext } from "../grade/context";
import { mentions } from "../grade/skills";
import type { GradeOptions } from "../grade/types";
import type { Resume } from "../resume/types";
import { matchScore } from "./match";
import type { JobListing } from "./types";

/** `gaps`: what keeps the score under 100, shortest first: required skills, nice-to-haves, level. */
export type Fit = { listing: JobListing; score: number; missing: string[]; gaps: Msg[] };

/**
 * Turn match findings into short phrases saying what keeps the score under 100: missing skills, skills shown only in the skills list, nice-to-haves and level.
 * @param findings - findings from the match score
 * @param missing - required skills the resume does not mention
 * @returns the gap phrases, most important first
 */
const gapsOf = (findings: Finding[], missing: string[]): Msg[] => {
  const out: Msg[] = [];
  if (missing.length) out.push(msg("jobs.gaps.missing", { list: missing.join(", ") }));
  // Skills named only in the skills list earn part credit: worth backing with a bullet.
  const partly = findings.find((f) => f.id === "required-skills")?.message;
  if (typeof partly === "object" && partly.values?.partly === "yes")
    out.push(msg("jobs.gaps.listOnly", { list: partly.values.list }));
  const pref = findings.find((f) => f.id === "preferred-skills")?.evidence;
  if (pref) out.push(msg("jobs.gaps.nice", { list: pref }));
  // Years are shown on every row next to the company, so they are not repeated here.
  const level = findings.find((f) => f.id === "level")?.message;
  if (typeof level === "object" && level.key === "jobs.match.levelGap" && level.values)
    out.push(msg("jobs.gaps.level", { level: level.values.level, mine: level.values.mine }));
  return out;
};

/**
 * Score every listing against one resume and return the best. The resume is read once and each listing goes through the same match score the grade tab shows (without the company stack, which is filled in when a job is picked). Listings naming fewer than two skills are left out, since anyone scores near 100 on them.
 * @param resume - the resume to match
 * @param opts - grading options, without a job
 * @param listings - listings to rank
 * @param n - how many fits to return
 * @returns the top fits with their scores, missing skills and gaps
 */
export const bestFits = (
  resume: Resume,
  opts: Omit<GradeOptions, "job">,
  listings: JobListing[],
  n = 10,
): Fit[] => {
  const ctx = buildContext(resume, opts);
  const text = `${ctx.body}\n${ctx.skills.terms.join("\n")}`;
  // A listing that names fewer than two skills scores near 100 for anyone: there is
  // nothing to miss. Those are left out of the ranking (still searchable).
  return listings
    .filter((l) => l.req.required.length >= 2)
    .map((listing) => {
      const m = matchScore(ctx, {
        title: listing.title,
        company: listing.company,
        req: listing.req,
      });
      const missing = listing.req.required.filter((k) => !mentions(text, k));
      return { listing, score: m.score, missing, gaps: gapsOf(m.findings, missing) };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.listing.req.required.length -
          b.missing.length -
          (a.listing.req.required.length - a.missing.length),
    )
    .slice(0, n);
};

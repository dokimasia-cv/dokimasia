import { buildContext } from "../grade/context";
import { mentions } from "../grade/skills";
import type { GradeOptions } from "../grade/types";
import type { Resume } from "../resume/types";
import { matchScore } from "./match";
import type { JobListing } from "./types";

/** `gaps`: what keeps the score under 100, shortest first: required skills, nice-to-haves, level. */
export type Fit = { listing: JobListing; score: number; missing: string[]; gaps: string[] };

const gapsOf = (
  findings: { id: string; message: string; evidence?: string }[],
  missing: string[],
): string[] => {
  const out: string[] = [];
  if (missing.length) out.push(`missing ${missing.join(", ")}`);
  // Skills named only in the skills list earn part credit: worth backing with a bullet.
  const partly = findings
    .find((f) => f.id === "required-skills")
    ?.message.match(/Partly shown: (.*)\.$/)?.[1];
  if (partly) out.push(`only in your skills list: ${partly}`);
  const pref = findings.find((f) => f.id === "preferred-skills")?.evidence;
  if (pref) out.push(`nice-to-have ${pref}`);
  // Years are shown on every row next to the company, so they are not repeated here.
  const level = findings.find((f) => f.id === "level" && f.message.startsWith("This is a"));
  if (level)
    out.push(
      level.message.replace(
        /^This is a (\w+) role; your experience reads as (\w+)\.$/,
        "$1 role, you read as $2",
      ),
    );
  return out;
};

// Every listing scored against one resume, best first. The resume is read once and
// each listing goes through the same match score the grade tab shows (without the
// company stack, which is filled in when a job is picked).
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

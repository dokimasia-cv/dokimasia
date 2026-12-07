/**
 * @file src/lib/jobs/match.ts
 * @desc Scores how well a resume fits one job from 0 to 100: required and preferred
 *       skills and certs, years, level and the company's stack, plus notes on degree,
 *       location and company size that carry no points.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { CERT, resumeCerts, satisfies } from "../certs";
import type { GradeContext } from "../grade/context";
import { mentions, RELATED } from "../grade/skills";
import type { Finding, Score } from "../grade/types";
import type { JobTarget, Seniority } from "./types";

const LEVELS: Seniority[] = ["intern", "junior", "mid", "senior", "staff"];
// stack: overlap with what the company's own posts name most. Small, and left out when we have no stack.
const WEIGHTS = { required: 50, preferred: 15, years: 20, level: 15, stack: 5 };
const STACK_TOP = 10;
const STACK_FULL = 5;
// Below this many people a company tends to want someone who covers several areas (practitioner advice, not scored).
const SMALL = 200;

/**
 * Split text into lowercase words of letters and digits.
 * @param s - text, possibly missing
 * @returns the words
 */
const words = (s?: string) =>
  (s ?? "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
/**
 * Check whether `needle` appears in `hay` as a run of whole words.
 * @param hay - words to search
 * @param needle - words to find
 * @returns true when the run is found
 */
const has = (hay: string[], needle: string[]) =>
  needle.length > 0 && ` ${hay.join(" ")} `.includes(` ${needle.join(" ")} `);

/**
 * Build a finding with its delta rounded to one decimal.
 * @param id - finding id
 * @param delta - points gained
 * @param message - text shown to the user
 * @param evidence - supporting detail
 * @returns the finding
 */
const f = (id: string, delta: number, message: Msg | string, evidence?: Msg | string): Finding => {
  return { id, delta: Math.round(delta * 10) / 10, message, evidence };
};

/**
 * Guess the candidate's seniority from years of experience.
 * @param ctx - grading context, for student status
 * @param years - years of experience
 * @returns the level the experience reads as
 */
const candidateLevel = (ctx: GradeContext, years: number): Seniority => {
  if (ctx.stage === "student" && years < 1) return "intern";
  if (years < 2) return "junior";
  if (years < 5) return "mid";
  if (years < 8) return "senior";
  return "staff";
};

/**
 * Count years since the earliest dated job: the same rough count a recruiter makes.
 * @param resume - the resume
 * @param nowYear - current year
 * @returns the years, or 0 when no job has a start date
 */
export const experienceYears = (resume: GradeContext["resume"], nowYear: number): number => {
  const starts = (resume.work ?? [])
    .map((w) => Number(w.startDate?.slice(0, 4)))
    .filter((y) => y > 1900);
  return starts.length ? Math.max(0, nowYear - Math.min(...starts)) : 0;
};

/**
 * Say how much of a skill the resume shows: 1 in experience, 0.6 only in the skills list, or part credit through a close relative (`via`), whichever is most.
 * @param ctx - grading context
 * @param skill - the skill to look for
 * @returns the credit, whether it is in the body text, and the related skill that earned it if any
 */
export const skillCredit = (
  ctx: GradeContext,
  skill: string,
): { credit: number; inBody: boolean; via?: string } => {
  const listed = ctx.skills.terms.join("\n");
  const direct = (s: string) => (mentions(ctx.body, s) ? 1 : mentions(listed, s) ? 0.6 : 0);
  let best = {
    credit: direct(skill),
    inBody: mentions(ctx.body, skill),
    via: undefined as string | undefined,
  };
  for (const [other, factor] of RELATED[skill] ?? []) {
    const c = direct(other) * factor;
    if (c > best.credit) best = { credit: c, inBody: false, via: other };
  }
  return best;
};

/**
 * Score fit against one job, 0 to 100. Components a listing does not state are left out and the rest are scaled up, so a listing with no years still scores out of 100.
 * @param ctx - grading context for the resume
 * @param job - the job to match against
 * @returns the score and a finding for each component
 */
export const matchScore = (ctx: GradeContext, job: JobTarget): Score => {
  const { req } = job;
  const parts: { weight: number; ratio: number; finding: (pts: number) => Finding }[] = [];

  const via = new Map<string, string>();
  const credit = (skill: string) => {
    const c = skillCredit(ctx, skill);
    if (c.via) via.set(skill, c.via);
    return c.credit;
  };
  const note = (skills: string[]) =>
    skills.map((s) => (via.has(s) ? `${s} (via ${via.get(s)})` : s)).join(", ");

  // Certs: listed under certificates earns full credit, named only in prose 60%,
  // like skills. A cert that stands in for the asked one counts, with a note.
  const held = new Map(resumeCerts(ctx.resume).map((h) => [h.id, h.from === "section" ? 1 : 0.6]));
  const certName = (id: string) => CERT.get(id)?.name ?? id;
  const certCredit = (id: string) => {
    let best = 0;
    for (const alt of satisfies(id)) {
      const c = held.get(alt) ?? 0;
      if (c > best) {
        best = c;
        if (alt === id) via.delete(certName(id));
        else via.set(certName(id), certName(alt));
      }
    }
    return best;
  };
  const certReq = req.certs?.required ?? [];
  const certPref = req.certs?.preferred ?? [];

  if (req.required.length || certReq.length) {
    const scored = [
      ...req.required.map((s) => ({ s, c: credit(s) })),
      ...certReq.map((id) => ({ s: certName(id), c: certCredit(id) })),
    ];
    const ratio = scored.reduce((n, x) => n + x.c, 0) / scored.length;
    const missing = scored.filter((x) => x.c === 0).map((x) => x.s);
    const listOnly = scored.filter((x) => x.c > 0 && x.c < 1).map((x) => x.s);
    parts.push({
      weight: WEIGHTS.required,
      ratio,
      finding: (pts) =>
        f(
          "required-skills",
          pts,
          msg("jobs.match.requiredSkills", {
            n: scored.length - missing.length,
            total: scored.length,
            certs: certReq.length ? "yes" : "no",
            partly: listOnly.length ? "yes" : "no",
            list: note(listOnly),
          }),
          missing.length ? msg("jobs.match.missing", { list: missing.join(", ") }) : undefined,
        ),
    });
  }
  if (req.preferred.length || certPref.length) {
    const wanted = [...req.preferred, ...certPref.map(certName)];
    const found = [
      ...req.preferred.filter((s) => credit(s) > 0),
      ...certPref.filter((id) => certCredit(id) > 0).map(certName),
    ];
    parts.push({
      weight: WEIGHTS.preferred,
      ratio: found.length / wanted.length,
      finding: (pts) =>
        f(
          "preferred-skills",
          pts,
          msg("jobs.match.preferredSkills", {
            n: found.length,
            total: wanted.length,
            certs: certPref.length ? "yes" : "no",
          }),
          wanted.filter((s) => !found.includes(s)).join(", ") || undefined,
        ),
    });
  }

  // The company's stack: the skills its own engineering posts name most, beyond this listing.
  const stack = (job.stack ?? [])
    .slice(0, STACK_TOP)
    .filter((s) => !req.required.includes(s) && !req.preferred.includes(s));
  if (stack.length) {
    const shown = stack.filter((s) => credit(s) > 0);
    parts.push({
      weight: WEIGHTS.stack,
      ratio: Math.min(
        1,
        shown.reduce((n, s) => n + credit(s), 0) / Math.min(STACK_FULL, stack.length),
      ),
      finding: (pts) =>
        f(
          "company-stack",
          pts,
          msg("jobs.match.companyStack", {
            n: shown.length,
            total: stack.length,
            named: job.company ? "yes" : "no",
            company: job.company ?? "",
          }),
          shown.length ? note(shown) : undefined,
        ),
    });
  }

  const years = experienceYears(ctx.resume, ctx.now);
  if (req.years) {
    parts.push({
      weight: WEIGHTS.years,
      ratio: Math.min(1, years / req.years),
      finding: (pts) => f("years", pts, msg("jobs.match.years", { years, asked: req.years ?? 0 })),
    });
  }
  if (req.seniority) {
    const gap = Math.abs(
      LEVELS.indexOf(candidateLevel(ctx, years)) - LEVELS.indexOf(req.seniority),
    );
    parts.push({
      weight: WEIGHTS.level,
      ratio: gap === 0 ? 1 : gap === 1 ? 0.6 : 0.2,
      finding: (pts) =>
        f(
          "level",
          pts,
          gap === 0
            ? msg("jobs.match.levelFits", { level: msg(`jobs.seniority.${req.seniority}`) })
            : msg("jobs.match.levelGap", {
                level: msg(`jobs.seniority.${req.seniority}`),
                mine: msg(`jobs.seniority.${candidateLevel(ctx, years)}`),
              }),
        ),
    });
  }

  if (!parts.length) {
    return {
      score: 50,
      findings: [f("no-requirements", 0, msg("jobs.match.noRequirements"))],
    };
  }
  const total = parts.reduce((n, p) => n + p.weight, 0);
  const findings: Finding[] = parts.map((p) => ({
    ...p.finding((p.weight / total) * 100 * p.ratio),
    max: Math.round((p.weight / total) * 1000) / 10,
  }));
  if (
    req.degree === "required" &&
    !(ctx.resume.education ?? []).some((e) =>
      /bachelor|bs|b\.s|bsc|ba|master|ms|msc|phd/i.test(`${e.studyType ?? ""}`),
    )
  ) {
    findings.push(f("degree", 0, msg("jobs.match.degree")));
  }
  // Whole words only, so "CA" is not found inside "Chicago" and "San Francisco" is not "San Diego".
  const city = words(ctx.resume.basics.location?.city);
  const region = words(ctx.resume.basics.location?.region);
  const where = [...city, ...region];
  const local = (part: string) => {
    const p = words(part);
    return has(p, city) || has(p, region) || has(where, p);
  };
  if (
    job.location &&
    !job.remote &&
    !(where.length && job.location.split(/[,;/]| or /i).some(local))
  )
    findings.push(f("location", 0, msg("jobs.match.location", { location: job.location })));
  if (job.employees && job.employees < SMALL)
    findings.push(
      f(
        "company-size",
        0,
        msg("jobs.match.companySize", {
          named: job.company ? "yes" : "no",
          company: job.company ?? "",
          employees: job.employees,
          dated: job.employeesAsOf ? "yes" : "no",
          asOf: job.employeesAsOf ?? "",
        }),
      ),
    );
  // A missing required cert can rule an application out (a licence, DoD 8140), so it leads.
  const gaps = certReq.filter((id) => certCredit(id) === 0);
  if (gaps.length) {
    // One law is named; the rest are counted, since a message cannot join a list of messages.
    const law = gaps.filter((id) => CERT.get(id)?.required);
    findings.unshift(
      f(
        "cert-required",
        0,
        msg("jobs.match.certRequired", {
          certs: gaps.map(certName).join(", "),
          n: gaps.length,
          byLaw: law.length ? "yes" : "no",
          law: law.length ? msg(`certs.required.${law[0]}.by`) : "",
          more: Math.max(0, law.length - 1),
        }),
      ),
    );
  }
  const score = Math.round(findings.reduce((n, x) => n + x.delta, 0));
  return { score: Math.max(0, Math.min(100, score)), findings };
};

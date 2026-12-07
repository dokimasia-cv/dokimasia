/**
 * @file src/lib/review/parse.ts
 * @desc Rebuilds the AI review answer field by field, and prepares what is sent for review
 *       with contact details removed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { english } from "@/i18n/english";
import { list, obj, str } from "@/lib/utils/coerce";
import type { GradeResult } from "../grade";
import type { Resume, Work } from "../resume/types";
import { contactValues, leaks as leaksContact } from "./contact";
import type { ReviewResult } from "./types";

/**
 * Rebuild the Worker's answer field by field with length caps. The page never trusts the shape of what came back, even from its own Worker.
 * @param raw - parsed JSON from the Worker
 * @returns a checked review result
 */
export const parseReview = (raw: unknown): ReviewResult => {
  const o = obj(raw);
  const h = obj(o.headline);
  return {
    model: str(o.model, 100),
    headline: str(h.suggestion, 120)
      ? { suggestion: str(h.suggestion, 120), why: str(h.why, 300) }
      : null,
    bullets: list(o.bullets, 8)
      .map(obj)
      .filter((b) => str(b.original, 1) && str(b.rewrite, 1))
      .map((b) => ({
        original: str(b.original, 2000),
        rewrite: str(b.rewrite, 400),
        why: str(b.why, 300),
      })),
    questions: list(o.questions, 5)
      .map((q) => str(q, 300))
      .filter(Boolean),
    cuts: list(o.cuts, 5)
      .map(obj)
      .filter((c) => str(c.text, 1))
      .map((c) => ({ text: str(c.text, 1000), why: str(c.why, 300) })),
  };
};

/**
 * Copy a work entry keeping only the fields allowed to leave the browser, including nested engagements.
 * @param w - the work entry
 * @returns the trimmed entry
 */
const role = (w: Work): Work => ({
  name: w.name,
  position: w.position,
  url: w.url,
  startDate: w.startDate,
  endDate: w.endDate,
  summary: w.summary,
  highlights: w.highlights,
  engagementsTitle: w.engagementsTitle,
  engagements: w.engagements?.map(role),
});

/**
 * Strip a resume down to what may leave the browser for an AI review: no name, email, phone, location, website, profiles or settings. The Worker strips the same fields again.
 * @param r - the resume
 * @returns the trimmed resume
 */
export const trimForReview = (r: Resume): Resume => {
  return {
    basics: { label: r.basics.label, summary: r.basics.summary },
    work: r.work?.map(role),
    projects: r.projects?.map((p) => ({
      name: p.name,
      description: p.description,
      url: p.url,
      keywords: p.keywords,
      highlights: p.highlights,
    })),
    education: r.education?.map((e) => ({
      institution: e.institution,
      area: e.area,
      studyType: e.studyType,
      endDate: e.endDate,
    })),
    skills: r.skills?.map((s) => ({ name: s.name, keywords: s.keywords })),
    awards: r.awards?.map((a) => ({ title: a.title, summary: a.summary })),
  };
};

const SCORES = ["ats", "professionalism", "personality", "hirability", "larp"] as const;

/**
 * List the grader's findings for the model. Their evidence quotes the resume, contact details included, so evidence with a link, an email, a phone number or any contact value is left out.
 * @param result - the grade result
 * @param r - the resume the contact values come from
 * @returns findings with score name, message and optional evidence
 */
export const findingsForReview = (
  result: GradeResult,
  r: Resume,
): { score: string; message: string; evidence?: string }[] => {
  const contact = contactValues(r);
  const leaks = (t?: string) => !!t && leaksContact(t, contact);
  return SCORES.flatMap((score) =>
    (result[score]?.findings ?? [])
      .filter((f) => f.delta !== 0 && !leaks(english(f.message)))
      .map((f) => {
        const evidence = f.evidence && english(f.evidence);
        return {
          score,
          message: english(f.message),
          evidence: leaks(evidence) ? undefined : evidence,
        };
      }),
  );
};

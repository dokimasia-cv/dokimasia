import type { GradeResult } from "../grade";
import type { Resume, Work } from "../resume/types";
import type { ReviewResult } from "./types";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, n: number): unknown[] => (Array.isArray(v) ? v.slice(0, n) : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

// The Worker's answer rebuilt field by field. The page never trusts the shape
// of what came back, even from its own Worker.
export function parseReview(raw: unknown): ReviewResult {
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
}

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

// What leaves the browser for an AI review: no name, email, phone, location,
// website, profiles or settings. The Worker strips the same fields again.
export function trimForReview(r: Resume): Resume {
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
}

const SCORES = ["ats", "professionalism", "personality", "hirability", "larp"] as const;
const LINK = /(?:https?:\/\/|www\.)\S|\S@\S+\.\S|\b[\w-]+\.[a-z]{2,}\//i;
const PHONE = /\+?\d[\d\s().-]{7,}\d/;

// The grader's findings for the model. Their evidence quotes the resume,
// contact details included, so evidence with a link, an email, a phone number
// or any of the person's contact values is left out.
export function findingsForReview(
  result: GradeResult,
  r: Resume,
): { score: string; message: string; evidence?: string }[] {
  const b = r.basics;
  const contact = [
    b.name,
    b.email,
    b.phone,
    b.url,
    b.location?.address,
    b.location?.city,
    b.location?.region,
    ...(b.profiles ?? []).flatMap((p) => [p.url, p.username]),
  ]
    .filter((v): v is string => typeof v === "string" && v.trim().length >= 3)
    .map((v) => v.trim().toLowerCase());
  const leaks = (t?: string) =>
    !!t && (LINK.test(t) || PHONE.test(t) || contact.some((c) => t.toLowerCase().includes(c)));
  return SCORES.flatMap((score) =>
    (result[score]?.findings ?? [])
      .filter((f) => f.delta !== 0 && !leaks(f.message))
      .map((f) => ({
        score,
        message: f.message,
        evidence: leaks(f.evidence) ? undefined : f.evidence,
      })),
  );
}

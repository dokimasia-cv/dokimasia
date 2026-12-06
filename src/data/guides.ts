/**
 * @file src/data/guides.ts
 * @desc JSON Resume's writing guides (jsonresume.org/guides, MIT) by the rule group they
 *       cover. The guides are linked, not copied. They cite no studies, so they never set a
 *       weight.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { RuleGroup } from "@/lib/grade/rules";

export type Guide = { slug: string; title: string };

export const GUIDES: Partial<Record<RuleGroup, Guide[]>> = {
  ats: [
    { slug: "applicant-tracking-systems", title: "Resumes and applicant tracking systems" },
    { slug: "pdf-or-word", title: "PDF or Word?" },
    { slug: "resume-format", title: "Which resume format to use" },
  ],
  contact: [{ slug: "contact-details", title: "Contact details on a resume" }],
  dates: [
    { slug: "employment-gaps", title: "Gaps in your resume" },
    { slug: "keep-your-resume-current", title: "Keeping your resume up to date" },
  ],
  bullets: [
    { slug: "work-experience", title: "How to write your work experience" },
    { slug: "quantifying-achievements", title: "Put numbers on your achievements" },
  ],
  skills: [
    { slug: "skills-section", title: "How to write a skills section" },
    { slug: "certifications-and-licences", title: "Certifications and licences on a resume" },
    { slug: "tailoring-a-resume", title: "Tailoring your resume to a job" },
  ],
  structure: [
    { slug: "resume-length", title: "How long should a resume be?" },
    { slug: "education-section", title: "How to write the education section" },
    { slug: "projects-section", title: "Showing projects on a resume" },
    { slug: "volunteer-experience", title: "Volunteer experience on a resume" },
    { slug: "references", title: "References on a resume" },
    { slug: "first-job-resume", title: "Writing your first resume" },
  ],
  summary: [
    { slug: "resume-headline", title: "Your resume headline" },
    { slug: "resume-summary", title: "How to write a resume summary" },
    { slug: "career-change", title: "A resume for a career change" },
  ],
};

/**
 * Link to a guide on jsonresume.org.
 * @param g - the guide
 * @returns the guide's full URL
 */
export const guideUrl = (g: Guide) => `https://jsonresume.org/guides/${g.slug}`;

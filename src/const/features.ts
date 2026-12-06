/**
 * @file src/const/features.ts
 * @desc What the home page lists the app doing, before a resume is open.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { NamedText } from "./types";

/** One feature row: its name, one sentence, and a link when it has its own page. */
export type Feature = NamedText & { href?: string };

/** Feature rows in display order. */
export const FEATURES: Feature[] = [
  {
    name: "grade",
    text: "Five scores from a public rule list. Every point shows the line that earned or lost it.",
  },
  { name: "edit", text: "A form editor with a live PDF preview." },
  {
    name: "export",
    text: "PDF, Markdown or JSON Resume, or a public copy without your phone or street address.",
  },
  {
    name: "compare",
    text: "Two versions side by side: every changed line and how each score moved.",
  },
  {
    name: "job match",
    text: "Score your resume against a real listing, a description you paste or a JSON Resume job file, with the company's stack.",
  },
  {
    name: "cover letter",
    text: "A draft built only from your resume and the job, then checked: company named, skills backed up, no stock phrases.",
  },
  {
    name: "portfolio",
    text: "Checks your site, your GitHub and your LinkedIn profile, and whether LinkedIn matches your resume.",
  },
  { name: "oa practice", text: "Practice for online assessments.", href: "/oa/" },
  {
    name: "behavioral",
    text: 'Practice "tell me about a time" questions with stories from your resume.',
    href: "/behavioral/",
  },
];

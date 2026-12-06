import type { Metadata } from "next";

// The public address. Canonicals, the sitemap and JSON-LD all use it, so a fork
// that serves elsewhere sets NEXT_PUBLIC_SITE_URL.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://dokimasia.cc").replace(/\/$/, "");
export const NAME = "Dokimasia";
export const REPO = "https://github.com/dokimasia-cv/dokimasia";

export type Route = { path: string; title: string; description: string; source: string };

// Every fixed page. `path` has no leading slash and ends in "/" (trailingSlash is on); "" is home.
// `source` is the file whose last commit dates the page in the sitemap.
export const ROUTES = {
  home: {
    path: "",
    title: "Free resume checker and ATS grader in your browser · Dokimasia",
    description:
      "Grade a PDF or JSON Resume against public rules, fix it, and export it. The weights cite peer-reviewed hiring research. Nothing is uploaded.",
    source: "src/app/page.tsx",
  },
  rules: {
    path: "rules/",
    title: "Every resume rule and its points · Dokimasia",
    description:
      "The full list of rules Dokimasia grades a resume with: what each checks, why, how many points it is worth, and the studies behind it.",
    source: "src/lib/grade/weights.ts",
  },
  certs: {
    path: "certs/",
    title: "Which certifications matter for a job, with costs · Dokimasia",
    description:
      "170 certifications with exam cost, renewal and where a law or contract requires them, checked against issuer pages. Certs matter when the job asks for them.",
    source: "src/lib/certs/data.json",
  },
  sources: {
    path: "sources/",
    title: "Research behind the resume rules · Dokimasia",
    description:
      "The peer-reviewed hiring studies behind Dokimasia's grading weights: what each found, who was studied, and which rules it backs.",
    source: "src/data/studies.json",
  },
  ats: {
    path: "ats/",
    title: "What an ATS does with your resume, and which ones employers use · Dokimasia",
    description:
      "How applicant tracking systems like Workday, Greenhouse and Lever read a resume, whether they reject it on their own, and where parsing goes wrong. With sources.",
    source: "src/app/ats/page.tsx",
  },
  oa: {
    path: "oa/",
    title: "Take-home assessment practice · Dokimasia",
    description:
      "Practice for take-home assessments: commit to decisions, justify them, then see the trade-offs. Nothing leaves your browser.",
    source: "src/app/oa/page.tsx",
  },
  behavioral: {
    path: "behavioral/",
    title: "Behavioral interview practice for developers · Dokimasia",
    description:
      'Practice "tell me about a time" questions from Meta, Amazon, Stripe and others. Build stories from your resume, time your answer, check it. Nothing is uploaded.',
    source: "src/lib/behavioral/questions.ts",
  },
  privacy: {
    path: "privacy/",
    title: "Privacy · Dokimasia",
    description:
      "What Dokimasia stores, where, and what the optional Worker sees. Your resume stays in your browser and is never uploaded.",
    source: "src/app/privacy/page.mdx",
  },
  terms: {
    path: "terms/",
    title: "Terms · Dokimasia",
    description:
      "The terms for using Dokimasia: free, open source under the MIT licence, no account, and no warranty on any grade it gives.",
    source: "src/app/terms/page.mdx",
  },
} satisfies Record<string, Route>;

export const url = (path: string) => `${SITE}/${path}`;

// The share image made by src/app/opengraph-image.tsx (postbuild gives it the .png name).
// Named here because a page's own openGraph replaces the layout's whole, image included.
const IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Dokimasia: grade, fix and export your resume in your browser",
};

export function pageMeta(r: Pick<Route, "path" | "title" | "description">): Metadata {
  const canonical = url(r.path);
  return {
    title: r.title,
    description: r.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: NAME,
      url: canonical,
      title: r.title,
      description: r.description,
      images: [IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: r.title,
      description: r.description,
      images: [IMAGE],
    },
  };
}

// Next's JSON-LD guide: escape "<" so a string can never close the script tag.
export const jsonLd = (data: object) =>
  JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

export const ORG_ID = `${SITE}/#org`;

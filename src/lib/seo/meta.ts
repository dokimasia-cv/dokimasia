/**
 * @file src/lib/seo/meta.ts
 * @desc Page metadata for the site: the table of fixed routes with their titles and
 *       descriptions, canonical URLs, social cards and JSON-LD.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Metadata } from "next";

import { NAME, SITE } from "@/const/site";
import { routing } from "@/i18n/routing";

export type Route = { path: string; title: string; description: string; source: string };

// Every fixed page. `path` has no leading slash and ends in "/" (trailingSlash is on); "" is home.
// `source` is the file whose last commit dates the page in the sitemap.
export const ROUTES = {
  home: {
    path: "",
    title: "Free resume checker and ATS grader in your browser · Dokimasia",
    description:
      "Grade a PDF or JSON Resume against public rules, fix it, and export it. The weights cite peer-reviewed hiring research. Nothing is uploaded.",
    source: "src/app/[locale]/(tools)/page.tsx",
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
    source: "src/app/[locale]/(articles)/ats/page.tsx",
  },
  oa: {
    path: "oa/",
    title: "Take-home assessment practice · Dokimasia",
    description:
      "Practice for take-home assessments: commit to decisions, justify them, then see the trade-offs. Nothing leaves your browser.",
    source: "src/app/[locale]/(tools)/oa/page.tsx",
  },
  behavioral: {
    path: "behavioral/",
    title: "Behavioral interview practice for developers · Dokimasia",
    description:
      'Practice "tell me about a time" questions from Meta, Amazon, Stripe and others. Build stories from your resume, time your answer, check it. Nothing is uploaded.',
    source: "src/lib/behavioral/questions.ts",
  },
  api: {
    path: "api/",
    title: "Render API · Dokimasia",
    description:
      "Turn a JSON Resume into a PDF over HTTP with Dokimasia's templates. Endpoints, limits, keys, errors and what the API keeps (nothing you send).",
    source: "src/app/[locale]/(articles)/api/page.mdx",
  },
  privacy: {
    path: "privacy/",
    title: "Privacy · Dokimasia",
    description:
      "What Dokimasia stores, where, and what the optional Worker sees. Your resume stays in your browser and is never uploaded.",
    source: "src/app/[locale]/(articles)/privacy/page.mdx",
  },
  terms: {
    path: "terms/",
    title: "Terms · Dokimasia",
    description:
      "The terms for using Dokimasia: free, open source under the MIT licence, no account, and no warranty on any grade it gives.",
    source: "src/app/[locale]/(articles)/terms/page.mdx",
  },
} satisfies Record<string, Route>;

/**
 * Build a page's canonical URL. Pages live under the locale, and with one locale every canonical is the default one.
 * @param path - the route path, without a leading slash and ending in a slash
 * @returns the absolute URL
 */
export const url = (path: string) => `${SITE}/${routing.defaultLocale}/${path}`;

// The share image made by src/app/opengraph-image.tsx (postbuild gives it the .png name).
// Named here because a page's own openGraph replaces the layout's whole, image included.
const IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Dokimasia: grade, fix and export your resume in your browser",
};

/**
 * Build the Next.js metadata for a page, with canonical URL, Open Graph and Twitter card. The share image is repeated here because a page's own openGraph replaces the layout's whole.
 * @param r - the route's path, title and description
 * @returns the metadata object
 */
export const pageMeta = (r: Pick<Route, "path" | "title" | "description">): Metadata => {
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
};

/**
 * Serialise structured data for a script tag. Following Next's JSON-LD guide, it escapes the less-than sign so a string can never close the script tag.
 * @param data - the schema.org fields, without @context
 * @returns the JSON text
 */
export const jsonLd = (data: object) =>
  JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

export const ORG_ID = `${SITE}/#org`;

/**
 * @file src/app/llms.txt/route.ts
 * @desc Serves /llms.txt, a plain-text map of the site for language-model crawlers
 *       (llmstxt.org), built from the same data as the pages.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { REPO } from "@/const/site";
import { STUDIES } from "@/data/studies";
import { CERTS } from "@/lib/certs";
import { RULES } from "@/lib/grade";
import { REGIONS } from "@/lib/grade/region";
import { ROUTES, url } from "@/lib/seo/meta";
import SEO from "../../../messages/en/seo.json";

export const dynamic = "force-static";

/**
 * Respond with the site map text. Static, so it is written once at export time.
 * @returns a plain-text response
 */
export const GET = () => {
  const text = `# Dokimasia

> ${SEO.routes.home.description}

Dokimasia is a free, open-source resume checker. It grades a PDF or JSON Resume against ${RULES.length} rules, adjusted for ${Object.keys(REGIONS).length} regions, in five scores: ATS, professionalism, personality, hirability and LARP. It runs in the browser; the resume is not uploaded.

## Pages

- [Rules](${url(ROUTES.rules.path)}): every rule, what it checks, its points and its sources
- [Certifications](${url(ROUTES.certs.path)}): ${CERTS.length} certs with cost, renewal and where they are required
- [ATS](${url(ROUTES.ats.path)}): what applicant tracking systems do with a resume, with sources
- [Sources](${url(ROUTES.sources.path)}): the ${STUDIES.length} peer-reviewed hiring studies behind the weights
- [Take-home practice](${url(ROUTES.oa.path)}): practice for take-home coding assessments
- [Behavioral interview practice](${url(ROUTES.behavioral.path)}): "tell me about a time" questions, a story bank from your resume, and checks on each answer
- [Render API](${url(ROUTES.api.path)}): JSON Resume in, PDF out over HTTP, with limits and errors
- [Privacy](${url(ROUTES.privacy.path)}): what is stored and where

## Code

- [GitHub](${REPO}): source, MIT licence
- [@dokimasia/render](https://github.com/dokimasia-cv/render): render a JSON Resume to PDF locally with the same templates

## For AI agents

- [Claude Code plugin](https://github.com/dokimasia-cv/skills): the same grader as one local Node script, with skills to review, tailor and rewrite a JSON Resume, write cover letters, find matching jobs and prep behavioral stories. Install with \`/plugin marketplace add dokimasia-cv/skills\`. The resume stays on the machine.
- The grader adapts to the field (software, design and web, or general) and the career stage, so a nurse or a high-school student is not marked down for having no GitHub.
- [Render API](${url(ROUTES.api.path)}): POST a JSON Resume to https://api.dokimasia.cc/v1/render and get a PDF back.
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
};

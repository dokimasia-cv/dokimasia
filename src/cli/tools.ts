/**
 * @file src/cli/tools.ts
 * @desc Subcommands of the plugin's CLI beyond grading: job match, best fits, cover letters,
 *       the 7-second skim, behavioral story ideas and answer checks. Each prints text, or
 *       JSON with --json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { readFileSync } from "node:fs";
import { english } from "@/i18n/english";
import { checkAnswer } from "../lib/behavioral/check";
import { LEVELS, type Level, THEMES, type ThemeId } from "../lib/behavioral/questions";
import { splitBullet, storyIdeas } from "../lib/behavioral/stories";
import { skim } from "../lib/edit/skim";
import { buildContext } from "../lib/grade/context";
import type { Finding } from "../lib/grade/types";
import { bestFits } from "../lib/jobs/best-fits";
import { extractRequirements } from "../lib/jobs/extract";
import { parseJobFile } from "../lib/jobs/job-file";
import { matchScore } from "../lib/jobs/match";
import type { JobListing, JobTarget } from "../lib/jobs/types";
import { draftLetter } from "../lib/letter/draft";
import { gradeLetter } from "../lib/letter/grade";
import type { DocType, Region, Resume, Stage } from "../lib/resume/types";

export type Opts = { region: Region; docType: DocType; stage?: Stage };
const LISTINGS_URL = "https://dokimasia.cc/data/listings.json";

/**
 * Print a value as indented JSON.
 * @param x - value to print
 */
const json = (x: unknown) => console.log(JSON.stringify(x, null, 2));
/**
 * Format one finding as a signed point change, its message and the evidence that triggered it.
 * @param f - the finding
 * @returns one line of text
 */
const line = (f: Finding) =>
  `${f.delta > 0 ? "+" : ""}${f.delta}  ${english(f.message)}${f.evidence ? `  [${english(f.evidence)}]` : ""}`;

/** A job from a JSON Resume job file, or a pasted description (title and company from flags). */
export const readJob = (path: string, title?: string, company?: string): JobTarget => {
  const text = readFileSync(path, "utf8");
  if (/^\s*\{/.test(text)) return parseJobFile(text);
  const first =
    text
      .split("\n")
      .find((l) => l.trim())
      ?.trim() ?? "";
  const t = title ?? (first.length < 90 ? first : "the role");
  return { title: t, company, req: extractRequirements(t, text) };
};

/**
 * Print how well a resume matches a job: the score, the required and preferred skills found in the job, and the findings.
 * @param resume - the resume to score
 * @param job - the job to match against
 * @param opts - region, document type and stage
 * @param asJson - print JSON instead of text
 */
export const match = (resume: Resume, job: JobTarget, opts: Opts, asJson: boolean) => {
  const s = matchScore(buildContext(resume, { ...opts, job }), job);
  if (asJson) return json({ job: { title: job.title, company: job.company, req: job.req }, ...s });
  console.log(
    [
      `Match · ${job.title}${job.company ? ` at ${job.company}` : ""}`,
      "",
      `score ${s.score}`,
      `required: ${job.req.required.join(", ") || "(none found)"}`,
      `nice to have: ${job.req.preferred.join(", ") || "(none)"}${job.req.years ? `\nyears asked: ${job.req.years}+` : ""}`,
      "",
      ...s.findings.map(line),
    ].join("\n"),
  );
};

/**
 * Print the listings that fit a resume best. Only the public listings file is downloaded (or read from a path), and the resume never leaves this machine.
 * @param resume - the resume to match
 * @param opts - region, document type and stage
 * @param listingsPath - local listings file, or undefined to download the public one
 * @param n - how many fits to show
 * @param asJson - print JSON instead of text
 * @returns a promise that resolves once the output is printed
 */
export const fits = async (
  resume: Resume,
  opts: Opts,
  listingsPath: string | undefined,
  n: number,
  asJson: boolean,
) => {
  // Only the public listings file is downloaded. The resume never leaves this machine.
  const listings: JobListing[] = listingsPath
    ? JSON.parse(readFileSync(listingsPath, "utf8"))
    : await fetch(LISTINGS_URL).then((r) => r.json());
  const best = bestFits(resume, opts, listings, n);
  if (asJson)
    return json(
      best.map((f) => ({
        score: f.score,
        title: f.listing.title,
        company: f.listing.company,
        location: f.listing.location,
        url: f.listing.url,
        years: f.listing.req.years,
        gaps: f.gaps,
      })),
    );
  console.log(
    [
      `Best fits from ${listings.length} public listings`,
      "",
      ...best.map(
        (f) =>
          `${String(f.score).padStart(3)}  ${f.listing.title} · ${f.listing.company}${f.listing.location ? ` · ${f.listing.location}` : ""}\n     ${f.gaps.join("; ") || "nothing missing"}${f.listing.url ? `\n     ${f.listing.url}` : ""}`,
      ),
    ].join("\n"),
  );
};

/**
 * Print a cover letter draft for a job, or, when a letter file is given, grade that letter against the resume and job.
 * @param resume - the applicant's resume
 * @param job - the job being applied to
 * @param letterPath - letter file to grade, or undefined to print a draft
 * @param manager - hiring manager's name for the draft's greeting
 * @param asJson - print JSON instead of text
 */
export const letter = (
  resume: Resume,
  job: JobTarget,
  letterPath: string | undefined,
  manager: string | undefined,
  asJson: boolean,
) => {
  if (!letterPath) {
    const d = draftLetter(resume, job, manager);
    return asJson ? json({ draft: d }) : console.log(d);
  }
  const s = gradeLetter(readFileSync(letterPath, "utf8"), resume, job);
  if (asJson) return json(s);
  console.log(
    [
      `Cover letter · ${job.title}${job.company ? ` at ${job.company}` : ""}`,
      "",
      `score ${s.score} (starts at 50)`,
      "",
      ...s.findings.map(line),
    ].join("\n"),
  );
};

/**
 * Print what a recruiter reads in the first seven seconds, what gets skipped, and the gaps that skim exposes.
 * @param resume - the resume to skim
 * @param asJson - print JSON instead of text
 */
export const skimView = (resume: Resume, asJson: boolean) => {
  const s = skim(resume);
  if (asJson) return json(s);
  console.log(
    [
      "What a recruiter reads in about 7 seconds (Ladders 2018 eye-tracking):",
      "",
      s.name ?? "(no name)",
      ...s.roles.map(
        (r) =>
          `  ${r.title || "(no title)"}${r.company ? `, ${r.company}` : ""}  ${r.dates || "(no dates)"}`,
      ),
      s.education ? `  ${s.education}` : "  (no education)",
      "",
      `Skipped on the skim: ${s.skipped.bullets} bullets, ${s.skipped.skills} skills, ${s.skipped.projects} projects${s.skipped.summary ? ", the summary" : ""}.`,
      ...s.gaps.map((g) => `!  ${g}`),
    ].join("\n"),
  );
};

/**
 * Print the bullets most likely to hold a behavioral (STAR) story, best first, with the action and result split out.
 * @param resume - the resume to search
 * @param asJson - print JSON instead of text
 */
export const stories = (resume: Resume, asJson: boolean) => {
  const ideas = storyIdeas(resume).map((i) => ({ ...i, ...splitBullet(i.bullet) }));
  if (asJson) return json(ideas);
  console.log(
    [
      "Bullets most likely to hold a STAR story, best first:",
      ...ideas.map(
        (i) =>
          `${i.title}  (${i.themes.join(", ")})\n  ${i.bullet}\n  action: ${i.action || "?"}\n  result: ${i.result || "?"}`,
      ),
    ].join("\n\n"),
  );
};

/** Checks a spoken-style answer to a behavioral question. Needs no resume. */
export const answer = (
  path: string,
  theme: string | undefined,
  level: string | undefined,
  asJson: boolean,
) => {
  const t = (THEMES.some((x) => x.id === theme) ? theme : "impact") as ThemeId;
  const l = (LEVELS.includes(level as Level) ? level : "mid") as Level;
  const s = checkAnswer(readFileSync(path, "utf8"), { theme: t, level: l });
  if (asJson) return json(s);
  console.log(
    [
      `Answer · theme ${t} · level ${l} · ${s.words} words, about ${Math.round(s.minutes * 2) / 2} min spoken`,
      "",
      `score ${s.score}`,
      "",
      ...s.findings.map(line),
    ].join("\n"),
  );
};

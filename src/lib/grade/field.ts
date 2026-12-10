/**
 * @file src/lib/grade/field.ts
 * @desc Field profiles: which software-only wins stop counting for design and general resumes,
 *       and how each score is stretched so 100 stays reachable. Software is the grader as it
 *       always was; a profile only ever turns signals off.
 * @author David @dvhsh (https://dvh.sh)
 * @created Thu Dec 10, 2026
 * @modified Thu Dec 10, 2026
 */

import type { Resume } from "../resume/types";
import type { ScoreKey } from "./types";
import { W } from "./weights";

export type Field = "software" | "design" | "general";

export const FIELD_KEYS: Field[] = ["software", "design", "general"];

/**
 * Tell whether a value is a field.
 * @param v - value to test
 * @returns true for a known field
 */
export const isField = (v: unknown): v is Field => FIELD_KEYS.includes(v as Field);

/** Profile networks that count toward the profiles win, per field. */
export const PROFILE_NETWORKS: Record<Field, RegExp> = {
  software: /github|linkedin|gitlab/i,
  design: /github|linkedin|gitlab|behance|dribbble/i,
  general: /linkedin/i,
};

/** How many profiles count toward the win, per field. */
export const PROFILE_MAX: Record<Field, number> = { software: 2, design: 2, general: 1 };

/** Findings that score 0 in a field. They stay in the list as information. */
export const OFF: Record<Field, ReadonlySet<string>> = {
  software: new Set(),
  design: new Set(["project-no-tech"]),
  general: new Set([
    "website",
    "email-matches-site",
    "projects",
    "links",
    "live-links",
    "tutorial-clone",
    "project-no-tech",
  ]),
};

/**
 * The points a field takes out of a score's best possible total, so the score can be stretched
 * back to 100. Only wins count here: turning off a penalty does not change the best total.
 * @param field - the field
 * @param key - which score
 * @returns points removed from the ceiling
 */
export const ceilingCut = (field: Field, key: ScoreKey): number => {
  const off = OFF[field];
  if (key === "professionalism")
    return (
      (off.has("website") ? W.website : 0) +
      (off.has("email-matches-site") ? W["email-matches-site"] : 0) +
      (PROFILE_MAX.software - PROFILE_MAX[field]) * W.profile
    );
  if (key === "personality")
    return (
      (off.has("projects") ? 3 * W.project : 0) +
      (off.has("links") ? W.links : 0) -
      (field === "general" ? W["volunteer-role"] + W["leadership-role"] : 0)
    );
  if (key === "hirability") return off.has("live-links") ? W["live-links"] : 0;
  return 0;
};

const SOFTWARE =
  /\b(?:software|computer science|engineer|developer|programmer|sre|devops|data scientist|machine learning|ml|security analyst|pentester|penetration tester|architect|sysadmin|system administrator)\b/i;
const DESIGN =
  /\b(?:designer|ux|ui|illustrator|photographer|art director|animator|front-?end developer|web developer|creative director|motion)\b/i;

/**
 * Guess the field from the headline, job titles and profile links. Ties and resumes with no
 * titles go to software, so a wrong guess never changes a developer's score.
 * @param resume - resume to inspect
 * @param hardSkills - dictionary skills found in it
 * @returns the field
 */
export const detectField = (resume: Resume, hardSkills: number): Field => {
  const titles = [resume.basics.label, ...(resume.work ?? []).map((w) => w.position)]
    .filter(Boolean)
    .join(" | ");
  const links = (resume.basics.profiles ?? []).map((p) => `${p.network} ${p.url}`).join(" ");
  // No titles is no evidence: stay software.
  if (!titles) return "software";
  const design = DESIGN.test(titles) || /behance|dribbble/i.test(links);
  if (SOFTWARE.test(titles) && !/front-?end developer|web developer/i.test(titles))
    return "software";
  if (design) return "design";
  // General needs titles that say something else, and few software skills.
  if (hardSkills >= 4 || /github|gitlab/i.test(links)) return "software";
  return "general";
};

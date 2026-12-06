/**
 * @file src/lib/portfolio/grade-linkedin.ts
 * @desc Grades a LinkedIn profile from its Save to PDF export and checks it against the
 *       resume for missing roles, date and title mismatches.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { toScore } from "@/lib/utils/number";
import { finding } from "../grade/rules/types";
import type { Finding, Score } from "../grade/types";
import type { Resume, Work } from "../resume/types";

/**
 * Count the words in a string.
 * @param s - text, possibly missing
 * @returns the word count
 */
const words = (s?: string) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;
/**
 * Lowercase text and keep only letters and digits, for comparing names.
 * @param s - text, possibly missing
 * @returns the comparison key
 */
const norm = (s?: string) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
/**
 * Reduce a company name to a comparison key. Differences in case, parentheticals, domains and legal suffixes such as Inc or Ltd are dropped, so spellings of one company match.
 * @param s - the company name
 * @returns the key
 */
export const companyKey = (s?: string) =>
  norm(
    (s ?? "")
      .toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .replace(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b\S*/g, " ")
      .replace(/\b(inc|llc|ltd|gmbh|corp|co|limited|plc|pty|bv|sa)\b\.?/g, " "),
  );

/**
 * Collect the letter pairs of a string.
 * @param s - text
 * @returns the set of pairs
 */
const bigrams = (s: string) =>
  new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
/**
 * Compare two strings by the Dice similarity of their letter pairs, to tolerate typos and small spelling differences.
 * @param a - first string
 * @param b - second string
 * @returns true at 0.8 similarity or above
 */
const similar = (a: string, b: string) => {
  const x = bigrams(a);
  const y = bigrams(b);
  if (!x.size || !y.size) return a === b;
  let both = 0;
  for (const g of x) if (y.has(g)) both++;
  return (2 * both) / (x.size + y.size) >= 0.8;
};

/**
 * Decide whether two company names refer to the same company.
 * @param a - first name
 * @param b - second name
 * @returns true when they match
 */
export const sameCompany = (a?: string, b?: string) => {
  const x = companyKey(a);
  const y = companyKey(b);
  if (!x || !y) return false;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return x === y || (short.length >= 4 && long.includes(short)) || similar(x, y);
};
/**
 * Convert a YYYY or YYYY-MM date to a month count, for measuring gaps.
 * @param iso - the date text
 * @returns months since year 0, or undefined when it is not a date
 */
const months = (iso?: string) =>
  iso && /^\d{4}(-\d{2})?$/.test(iso)
    ? Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7) || 1) - 1
    : undefined;

/**
 * Find the role on the profile that matches a resume role: same company, closest start.
 * @param role - the resume role
 * @param profile - the profile's roles
 * @returns the matching role, or undefined
 */
const match = (role: Work, profile: Work[]): Work | undefined => {
  const same = profile.filter((p) => sameCompany(role.name, p.name));
  const start = months(role.startDate);
  return same.sort(
    (a, b) =>
      Math.abs((months(a.startDate) ?? 0) - (start ?? 0)) -
      Math.abs((months(b.startDate) ?? 0) - (start ?? 0)),
  )[0];
};

/**
 * Grade a LinkedIn profile from its Save to PDF export and check it against the resume. Recruiters open both, and a mismatch reads as a careless or padded resume. The base score is 50.
 * @param profile - the resume parsed from the LinkedIn export
 * @param resume - the resume to compare against
 * @param now - the current date, for tests
 * @returns the score and findings
 */
export const gradeLinkedIn = (profile: Resume, resume: Resume, now = new Date()): Score => {
  const out: Finding[] = [];
  const add = (id: string, delta: number, msg: string, ev?: string) =>
    out.push(finding(id, delta, msg, ev));
  const { basics } = profile;
  const work = profile.work ?? [];

  const headline = basics.label ?? "";
  if (!headline)
    add(
      "no-headline",
      -10,
      "No headline. It is the line recruiters see in search results, under your name.",
    );
  else if (words(headline) < 4)
    add(
      "short-headline",
      -6,
      "The headline is too short to say what you do. Name the role and the stack or field.",
      headline,
    );
  else add("headline", 6, "The headline says what you do.", headline);

  if (words(basics.summary) >= 40) add("about", 6, "Has an About section with some substance.");
  else if (basics.summary)
    add(
      "short-about",
      0,
      "The About section is short. A few lines on what you build and want next is enough.",
    );
  else add("no-about", -6, "No About section. It is where you say what you want next.");

  const slug = basics.profiles?.find((p) => /linkedin/i.test(p.network ?? ""))?.username ?? "";
  if (/-[0-9a-f]{6,}$|\d{5,}$/i.test(slug))
    add(
      "default-url",
      -3,
      "The profile URL still ends in LinkedIn's random suffix. Set a custom one under Edit public profile & URL.",
      slug,
    );
  else if (slug) add("custom-url", 2, "The profile has a custom URL.", slug);

  if (!work.length) add("no-experience", -15, "No experience listed.");
  else {
    const current = work.filter((w) => w.startDate && !w.endDate);
    const lastEnd = Math.max(...work.map((w) => months(w.endDate) ?? 0));
    const gap = now.getFullYear() * 12 + now.getMonth() - lastEnd;
    if (current.length)
      add(
        "current",
        4,
        "Shows what you are doing now.",
        current.map((w) => [w.position, w.name].filter(Boolean).join(" at ")).join(", "),
      );
    else if (gap > 12)
      add(
        "stale",
        -10,
        "The newest role ended over a year ago. The profile looks abandoned, or like you are out of work.",
        `${Math.floor(gap / 12)}y ${gap % 12}m`,
      );
    const bare = work.filter((w) => !w.summary && !w.highlights?.length);
    if (bare.length)
      add(
        "bare-roles",
        -Math.min(bare.length * 3, 9),
        "Roles with no description. Even one line on what you built helps.",
        bare.map((w) => [w.position, w.name].filter(Boolean).join(" at ")).join(", "),
      );
    else add("described", 4, "Every role has a description.");
  }

  if (profile.skills?.length)
    add("skills", 2, "Lists top skills.", profile.skills.map((s) => s.name).join(", "));
  else add("no-skills", -3, "No skills listed. Recruiters filter LinkedIn search by skill.");

  // Against the resume.
  const missing: string[] = [];
  const dates: string[] = [];
  const titles: string[] = [];
  for (const role of resume.work ?? []) {
    if (!role.name) continue;
    const twin = match(role, work);
    if (!twin) {
      missing.push(role.name);
      continue;
    }
    const a = months(role.startDate);
    const b = months(twin.startDate);
    const endA = role.endDate ? months(role.endDate) : undefined;
    const endB = twin.endDate ? months(twin.endDate) : undefined;
    if (
      (a !== undefined && b !== undefined && Math.abs(a - b) > 2) ||
      (endA !== undefined && endB !== undefined && Math.abs(endA - endB) > 2) ||
      (!role.endDate && role.startDate && twin.endDate) ||
      (role.endDate && !twin.endDate && twin.startDate)
    )
      dates.push(
        `${role.name}: resume ${role.startDate ?? "?"} to ${role.endDate ?? "present"}, LinkedIn ${twin.startDate ?? "?"} to ${twin.endDate ?? "present"}`,
      );
    if (role.position && twin.position && norm(role.position) !== norm(twin.position))
      titles.push(`${role.name}: "${role.position}" vs "${twin.position}"`);
  }
  if (missing.length)
    add(
      "missing-roles",
      -Math.min(missing.length * 4, 12),
      "Roles on your resume that aren't on LinkedIn. Recruiters check, and a missing job looks invented.",
      missing.join(", "),
    );
  if (dates.length)
    add(
      "date-mismatch",
      -Math.min(dates.length * 4, 12),
      "Dates differ between your resume and LinkedIn by more than two months.",
      dates.join("; "),
    );
  if (titles.length)
    add(
      "title-mismatch",
      -Math.min(titles.length * 2, 6),
      "Job titles differ. Small wording changes are fine; a bigger title on the resume is a red flag.",
      titles.join("; "),
    );
  if ((resume.work ?? []).some((w) => w.name) && !missing.length && !dates.length)
    add("consistent", 6, "Your resume's roles and dates match LinkedIn.");

  const city = (resume.basics.location?.city ?? "").toLowerCase();
  const where = (basics.location?.address ?? "").toLowerCase();
  if (city && where && !where.includes(city))
    add(
      "location-mismatch",
      -2,
      "Your resume and LinkedIn give different locations.",
      `${resume.basics.location?.city} vs ${basics.location?.address}`,
    );

  const sum = 50 + out.reduce((s, x) => s + x.delta, 0);
  if (toScore(sum) !== sum)
    add(
      "capped",
      toScore(sum) - sum,
      `Capped at ${toScore(sum)}: the points above add up to ${sum}.`,
    );
  return { score: toScore(sum), findings: out };
};

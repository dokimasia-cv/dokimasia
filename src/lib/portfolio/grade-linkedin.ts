/**
 * @file src/lib/portfolio/grade-linkedin.ts
 * @desc Grades a LinkedIn profile from its Save to PDF export and checks it against the
 *       resume for missing roles, date and title mismatches.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Fri Dec 11, 2026
 */

import { type Msg, msg } from "@/i18n/msg";
import { detectLanguage } from "@/lib/lang/detect";
import { wordsFor } from "@/lib/lang/words";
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
const companyKey = (s?: string) =>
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
  const add = (id: string, delta: number, text: Msg, ev?: Msg | string) =>
    out.push(finding(id, delta, text, ev));
  const { basics } = profile;
  const work = profile.work ?? [];

  const headline = basics.label ?? "";
  const roleText = (w: Work) => [w.summary ?? "", ...(w.highlights ?? [])].join("\n");
  const lang =
    profile.meta?.dokimasia?.language ??
    detectLanguage([headline, basics.summary ?? "", ...work.map(roleText)].join("\n"));
  const lex = wordsFor(lang);
  const isTitle = work.some((w) => w.position && norm(w.position) === norm(headline));
  if (!headline) add("no-headline", -10, msg("portfolio.linkedin.noHeadline"));
  else if (isTitle) add("title-headline", -4, msg("portfolio.linkedin.titleHeadline"), headline);
  else if (words(headline) < 4)
    add("short-headline", -6, msg("portfolio.linkedin.shortHeadline"), headline);
  else add("headline", 6, msg("portfolio.linkedin.headline"), headline);
  if (headline && !isTitle && /\d/.test(headline))
    add("headline-proof", 2, msg("portfolio.linkedin.headlineProof"), headline);

  if (words(basics.summary) >= 40) add("about", 6, msg("portfolio.linkedin.about"));
  else if (basics.summary) add("short-about", 0, msg("portfolio.linkedin.shortAbout"));
  else add("no-about", -6, msg("portfolio.linkedin.noAbout"));
  const about = basics.summary ?? "";
  if (about) {
    // Roughly what shows before "see more" on a phone.
    const open = about.slice(0, 200);
    const first = (basics.name ?? "").trim().split(/\s+/)[0] ?? "";
    const issues = [
      ...(first.length > 1 && norm(open.split(/\s+/)[0]) === norm(first) ? [first] : []),
      ...lex.buzzwords(open),
    ];
    if (issues.length)
      add("weak-about-open", -3, msg("portfolio.linkedin.weakAboutOpen"), issues.join(", "));
    if (about.length > 1400)
      add("long-about", -2, msg("portfolio.linkedin.longAbout"), `${about.length}`);
    if (/\d/.test(about)) add("about-proof", 2, msg("portfolio.linkedin.aboutProof"));
  }

  const slug = basics.profiles?.find((p) => /linkedin/i.test(p.network ?? ""))?.username ?? "";
  if (/-[0-9a-f]{6,}$|\d{5,}$/i.test(slug))
    add("default-url", -3, msg("portfolio.linkedin.defaultUrl"), slug);
  else if (slug) add("custom-url", 2, msg("portfolio.linkedin.customUrl"), slug);

  if (!work.length) add("no-experience", -15, msg("portfolio.linkedin.noExperience"));
  else {
    const current = work.filter((w) => w.startDate && !w.endDate);
    const lastEnd = Math.max(...work.map((w) => months(w.endDate) ?? 0));
    const gap = now.getFullYear() * 12 + now.getMonth() - lastEnd;
    if (current.length)
      add(
        "current",
        4,
        msg("portfolio.linkedin.current"),
        current.map((w) => [w.position, w.name].filter(Boolean).join(" at ")).join(", "),
      );
    else if (gap > 12)
      add("stale", -10, msg("portfolio.linkedin.stale"), `${Math.floor(gap / 12)}y ${gap % 12}m`);
    const bare = work.filter((w) => !w.summary && !w.highlights?.length);
    if (bare.length)
      add(
        "bare-roles",
        -Math.min(bare.length * 3, 9),
        msg("portfolio.linkedin.bareRoles"),
        bare.map((w) => [w.position, w.name].filter(Boolean).join(" at ")).join(", "),
      );
    else add("described", 4, msg("portfolio.linkedin.described"));

    const recent = work.filter((w) => !w.endDate || (months(w.endDate) ?? 0) >= lastEnd - 24);
    const lines = recent.flatMap((w) => roleText(w).split("\n")).filter((l) => l.trim());
    const duties = lines
      .map((l) => lex.weakOpener(l.replace(/^\s*[•●▪◦‣∙*–-]\s*/, "")))
      .filter(Boolean);
    if (duties.length)
      add(
        "duty-bullets",
        -Math.min(duties.length * 2, 6),
        msg("portfolio.linkedin.dutyBullets"),
        [...new Set(duties)].join(", "),
      );
    if (lines.some((l) => /\d/.test(l))) add("measured", 3, msg("portfolio.linkedin.measured"));
    const nowM = now.getFullYear() * 12 + now.getMonth();
    const old = work.filter(
      (w) =>
        w.endDate &&
        nowM - (months(w.endDate) ?? nowM) > 120 &&
        ((w.highlights?.length ?? 0) > 1 || words(w.summary) > 30),
    );
    if (old.length)
      add(
        "old-detail",
        -2,
        msg("portfolio.linkedin.oldDetail"),
        old.map((w) => [w.position, w.name].filter(Boolean).join(" at ")).join(", "),
      );
  }

  if (profile.skills?.length)
    add(
      "skills",
      2,
      msg("portfolio.linkedin.skills"),
      profile.skills.map((s) => s.name).join(", "),
    );
  else add("no-skills", -3, msg("portfolio.linkedin.noSkills"));

  if (basics.email) add("email", 2, msg("portfolio.linkedin.email"));
  else add("no-email", -2, msg("portfolio.linkedin.noEmail"));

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
      msg("portfolio.linkedin.missingRoles"),
      missing.join(", "),
    );
  if (dates.length)
    add(
      "date-mismatch",
      -Math.min(dates.length * 4, 12),
      msg("portfolio.linkedin.dateMismatch"),
      dates.join("; "),
    );
  if (titles.length)
    add(
      "title-mismatch",
      -Math.min(titles.length * 2, 6),
      msg("portfolio.linkedin.titleMismatch"),
      titles.join("; "),
    );
  if ((resume.work ?? []).some((w) => w.name) && !missing.length && !dates.length)
    add("consistent", 6, msg("portfolio.linkedin.consistent"));

  const city = (resume.basics.location?.city ?? "").toLowerCase();
  const where = (basics.location?.address ?? "").toLowerCase();
  if (city && where && !where.includes(city))
    add(
      "location-mismatch",
      -2,
      msg("portfolio.linkedin.locationMismatch"),
      msg("portfolio.linkedin.locationMismatchEvidence", {
        city: resume.basics.location?.city ?? "",
        address: basics.location?.address ?? "",
      }),
    );

  const sum = 50 + out.reduce((s, x) => s + x.delta, 0);
  if (toScore(sum) !== sum)
    add("capped", toScore(sum) - sum, msg("portfolio.linkedin.capped", { cap: toScore(sum), sum }));
  return { score: toScore(sum), findings: out };
};

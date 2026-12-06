/**
 * @file src/lib/certs/match.ts
 * @desc Finds certification names on a resume and works out when a cert expires.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { escapeRegExp } from "@/lib/utils/regex";
import type { Resume } from "../resume/types";
import DATA from "./data.json";

export type CertHit = {
  id: string;
  /** "section": listed under certificates; "prose": named elsewhere, weaker. */
  from: "section" | "prose";
  /** Index in resume.certificates when from the section. */
  index?: number;
};

// One pattern per cert. Short aliases ("CPA", "RN", "A+") match only as written in
// capitals, so "pe" or "rn" in prose don't count. Names and exam codes ignore case.
// Boundaries allow "+" and "-" inside a name but not letters or digits around it,
// so "CCNA" is not found inside "CCNAX" and "SAA-C03" is found in "(SAA-C03)".
const PATTERNS = (DATA as { id: string; name: string; aliases: string[] }[]).map((c) => {
  const terms = [c.name, ...c.aliases];
  const loose = terms.filter((t) => t.length > 4 || /\d/.test(t));
  const strict = terms.filter((t) => !loose.includes(t));
  const alt = (ts: string[]) =>
    ts
      .sort((a, b) => b.length - a.length)
      .map((t) => escapeRegExp(t).replace(/[\s-]+/g, "[\\s-]+"))
      .join("|");
  const wrap = (body: string, flags: string) =>
    body ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}+])`, flags) : null;
  return { id: c.id, loose: wrap(alt(loose), "iu"), strict: wrap(alt(strict), "u") };
});

/** Cert ids named in the text, in data order. */
export const findCerts = (text: string): string[] => {
  if (!text) return [];
  return PATTERNS.filter((p) => p.loose?.test(text) || p.strict?.test(text)).map((p) => p.id);
};

/** Certs on a resume: the certificates section first, then names found elsewhere. */
export const resumeCerts = (r: Resume): CertHit[] => {
  const hits: CertHit[] = [];
  const seen = new Set<string>();
  (r.certificates ?? []).forEach((c, index) => {
    for (const id of findCerts(c.name ?? "")) {
      if (!seen.has(id)) hits.push({ id, from: "section", index });
      seen.add(id);
    }
  });
  const prose = [
    r.basics.summary,
    ...(r.work ?? []).flatMap((w) => [w.summary, ...(w.highlights ?? [])]),
    ...(r.skills ?? []).flatMap((s) => [s.name, ...(s.keywords ?? [])]),
    ...(r.education ?? []).flatMap((e) => [e.area, e.studyType]),
  ]
    .filter(Boolean)
    .join("\n");
  for (const id of findCerts(prose)) {
    if (seen.has(id)) continue;
    hits.push({ id, from: "prose" });
    seen.add(id);
  }
  return hits;
};

/** "YYYY", "YYYY-MM" or "YYYY-MM-DD" plus whole years, as YYYY-MM. Undefined when it never expires or the date is unreadable. */
export const expiresAt = (
  issued: string | undefined,
  renewYears: number | undefined,
): string | undefined => {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(issued ?? "");
  if (!m || !renewYears) return undefined;
  return `${Number(m[1]) + renewYears}-${m[2] ?? "12"}`;
};

/**
 * @file src/lib/jobs/extract.ts
 * @desc Reads a pasted or fetched job post into text and pulls out its requirements:
 *       skills, certs, years, seniority and degree.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { findCerts } from "../certs/match";
import { mentions, SKILLS } from "../grade/skills";
import type { JobRequirements, Seniority } from "./types";

const PREFERRED_HEAD =
  /^(?:nice[- ]to[- ]haves?|bonus(?: points)?|preferred(?: qualifications| skills)?|pluses|it'?s a plus|extra credit|ideally|good to have|exceptional candidates|you might also have|even better)\b/i;
const REQUIRED_HEAD =
  /^(?:requirements|required(?: skills| qualifications)?|qualifications|minimum (?:qualifications|requirements)|basic qualifications|what you(?:'ll)? (?:need|bring)|you have|you(?:'ll)? have|about you|who you are|must[- ]haves?|what we(?:'re)? look(?:ing)? for|skills|tools \+ tech stack|tech stack|our stack)\b/i;
const OTHER_HEAD =
  /^(?:about (?:us|the (?:team|company|role)|[A-Z]\w+)|who we are|benefits|full-time employee benefits|perks|compensation|salary|what we offer|why join|why you'?ll love|our (?:mission|values)|the role|responsibilities|what you(?:'ll)? do|you will|in this role|this role may not be a fit|job alerts|want to learn|interviewing)\b/i;
const PREFERRED_LINE =
  /\b(?:nice to have|bonus|a plus|is a plus|preferred|ideally|familiarity with)\b/i;

const MAX_TEXT = 60_000;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  rsquo: "'",
  lsquo: "'",
  nbsp: " ",
  mdash: "-",
  ndash: "-",
};

/**
 * Decode the common HTML entities in one pass, so "&amp;lt;" becomes "&lt;" and not "<".
 * @param s - text with entities
 * @returns the decoded text
 */
const decode = (s: string): string => {
  return s
    .replace(/&(#39|[a-z]+);/g, (e, name: string) => ENTITIES[name] ?? e)
    .replace(/\u00a0/g, " ");
};

/**
 * Remove tags until none are left, so a tag split by another cannot survive.
 * @param s - HTML text
 * @returns the text without tags
 */
const stripTags = (s: string): string => {
  let prev: string;
  do {
    prev = s;
    s = s.replace(/<[^<>]*>/g, "");
  } while (s !== prev);
  return s.replace(/[<>]/g, "");
};

/**
 * Convert a job post's HTML to plain text. Greenhouse escapes its HTML twice: one decode exposes the tags, a second (after stripping them) turns the remaining entities into text.
 * @param html - the HTML as received
 * @returns plain text with line breaks and "- " list markers
 */
export const htmlToText = (html: string): string => {
  const tagged = decode(html)
    .replace(/<\s*(?:br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ");
  return decode(stripTags(tagged))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
};

/**
 * Guess the seniority level from a job title.
 * @param title - job title
 * @returns intern, junior, staff or senior, or undefined when the title says nothing
 */
export const seniorityOf = (title: string): Seniority | undefined => {
  if (/\bintern(?:ship)?\b/i.test(title)) return "intern";
  if (/\b(?:new grad|graduate|junior|jr\.?|entry|associate|early career|i)\b/i.test(title))
    return "junior";
  if (/\b(?:staff|principal|distinguished|architect)\b/i.test(title)) return "staff";
  if (/\b(?:senior|sr\.?|lead|iii|iv)\b/i.test(title)) return "senior";
  return undefined;
};

/**
 * Split a description into required, preferred and other text by its headings, then find dictionary skills, certs, years of experience and degree in each part. With no headings, everything counts as required except lines that say "plus".
 * @param title - job title, used for seniority
 * @param full - the description text
 * @returns the requirements
 */
export const extractRequirements = (title: string, full: string): JobRequirements => {
  // Pasted text is untrusted and every line below runs several patterns over it.
  const text = full.slice(0, MAX_TEXT);
  let mode: "required" | "preferred" | "other" | "unknown" = "unknown";
  const parts = { required: [] as string[], preferred: [] as string[], unknown: [] as string[] };
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^[-•*]\s*/, "").trim();
    if (!line) continue;
    const head = line.replace(/^[^A-Za-z]+/, "").replace(/[\s.:…]+$/, "");
    if (head.length < 60 && PREFERRED_HEAD.test(head)) mode = "preferred";
    else if (head.length < 60 && REQUIRED_HEAD.test(head)) mode = "required";
    else if (head.length < 60 && OTHER_HEAD.test(head)) mode = "other";
    else if (mode === "other") continue;
    else if (mode === "required" && PREFERRED_LINE.test(line)) parts.preferred.push(line);
    else parts[mode].push(line);
  }
  // No headings found: treat everything as requirements, minus lines that say "plus".
  if (!parts.required.length) {
    parts.required = parts.unknown.filter((l) => !PREFERRED_LINE.test(l));
    parts.preferred.push(...parts.unknown.filter((l) => PREFERRED_LINE.test(l)));
  }
  const req = parts.required.join("\n");
  const pref = parts.preferred.join("\n");
  const hard = SKILLS.filter((s) => s.kind === "hard");
  const required = hard.filter((s) => mentions(req, s.name)).map((s) => s.name);
  const preferred = hard
    .filter((s) => !required.includes(s.name) && mentions(pref, s.name))
    .map((s) => s.name);

  const certReq = findCerts(req);
  const certPref = findCerts(pref).filter((c) => !certReq.includes(c));
  const years = [...req.matchAll(/(\d{1,2})\+?\s*(?:-\s*\d+\s*)?years?/gi)]
    .map((m) => Number(m[1]))
    .filter((n) => n > 0 && n < 20);
  const degree = /\b(?:bachelor'?s|bs|b\.s\.|degree in|computer science degree)\b/i;
  return {
    required,
    preferred,
    years: years.length ? Math.min(...years) : undefined,
    seniority: seniorityOf(title),
    ...((certReq.length || certPref.length) && {
      certs: { required: certReq, preferred: certPref },
    }),
    degree: degree.test(req)
      ? /or equivalent/i.test(req)
        ? "preferred"
        : "required"
      : degree.test(pref)
        ? "preferred"
        : undefined,
  };
};

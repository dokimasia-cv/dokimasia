/**
 * @file src/lib/review/contact.ts
 * @desc Contact-detail checks shared by the page and the Worker, so nothing personal
 *       reaches the AI review from either side.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { list, obj } from "../utils/coerce";

/** A URL, a www. host or an email address. */
export const LINK = /(?:https?:\/\/|www\.)\S|\S@\S+\.\S/i;

/** A phone number: eight or more digits with the usual separators. */
export const PHONE = /\+?\d[\d\s().-]{7,}\d/;

/** A bare domain followed by a path, such as `github.com/name`. */
const DOMAIN_PATH = /\b[\w-]+\.[a-z]{2,}\//i;

/**
 * Contact details as they appear in a resume, lowercased. Accepts untrusted input.
 * @param resume - a JSON Resume, or anything
 * @returns name, email, phone, website, address parts and profile links of 3+ characters
 */
export const contactValues = (resume: unknown): string[] => {
  const b = obj(obj(resume).basics);
  const loc = obj(b.location);
  const profiles = list(b.profiles, 20).flatMap((p) => [obj(p).url, obj(p).username]);
  return [b.name, b.email, b.phone, b.url, loc.address, loc.city, loc.region, ...profiles]
    .filter((v): v is string => typeof v === "string" && v.trim().length >= 3)
    .map((v) => v.trim().toLowerCase());
};

/**
 * True when text carries a link, an email, a phone number or one of the contact values.
 * @param text - text quoted from the resume
 * @param contact - values from {@link contactValues}
 */
export const leaks = (text: string, contact: string[]): boolean => {
  const low = text.toLowerCase();
  return (
    LINK.test(text) ||
    PHONE.test(text) ||
    DOMAIN_PATH.test(text) ||
    contact.some((c) => low.includes(c))
  );
};

/**
 * @file src/lib/edit/validate.ts
 * @desc Field checks for the editor that return the problem in a few words, or
 *       undefined when the value is fine or empty.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { EMAIL_OK, URL_OK } from "../grade/rules/contact";
import { readDate } from "./dates";

/**
 * Check an email address.
 * @param v - the field value
 * @returns the problem, or undefined when valid or empty
 */
export const checkEmail = (v: string): string | undefined => {
  return !v.trim() || EMAIL_OK.test(v.trim()) ? undefined : "not a valid email address";
};

/**
 * Check a web address, and flag plain http.
 * @param v - the field value
 * @returns the problem, or undefined when valid or empty
 */
export const checkUrl = (v: string): string | undefined => {
  const t = v.trim();
  if (!t) return undefined;
  if (!URL_OK.test(t)) return "not a valid web address";
  return /^http:\/\//i.test(t) ? "uses http, switch to https" : undefined;
};

/**
 * Check a phone number for letters (an extension is allowed) and a plausible digit count.
 * @param v - the field value
 * @returns the problem, or undefined when valid or empty
 */
export const checkPhone = (v: string): string | undefined => {
  const t = v.trim();
  if (!t) return undefined;
  const digits = t.replace(/\D/g, "").length;
  if (/[a-z]/i.test(t.replace(/\b(?:ext|x)\.?\s*\d+$/i, ""))) return "letters in a phone number";
  return digits < 7 ? "too few digits" : digits > 15 ? "too many digits" : undefined;
};

/**
 * Check that a typed date can be read.
 * @param v - the field value
 * @returns the problem, or undefined when it reads fine
 */
export const checkDate = (v: string): string | undefined => {
  const read = readDate(v);
  return read.ok ? undefined : read.error;
};

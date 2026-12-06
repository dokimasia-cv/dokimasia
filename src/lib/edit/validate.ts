import { EMAIL_OK, URL_OK } from "../grade/rules/contact";
import { readDate } from "./dates";

// Field checks for the editor. Each returns the problem in a few words, or undefined when the value is fine or empty.
export const checkEmail = (v: string): string | undefined => {
  return !v.trim() || EMAIL_OK.test(v.trim()) ? undefined : "not a valid email address";
};

export const checkUrl = (v: string): string | undefined => {
  const t = v.trim();
  if (!t) return undefined;
  if (!URL_OK.test(t)) return "not a valid web address";
  return /^http:\/\//i.test(t) ? "uses http, switch to https" : undefined;
};

export const checkPhone = (v: string): string | undefined => {
  const t = v.trim();
  if (!t) return undefined;
  const digits = t.replace(/\D/g, "").length;
  if (/[a-z]/i.test(t.replace(/\b(?:ext|x)\.?\s*\d+$/i, ""))) return "letters in a phone number";
  return digits < 7 ? "too few digits" : digits > 15 ? "too many digits" : undefined;
};

export const checkDate = (v: string): string | undefined => {
  const read = readDate(v);
  return read.ok ? undefined : read.error;
};

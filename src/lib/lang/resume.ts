/**
 * @file src/lib/lang/resume.ts
 * @desc The language a resume is written in: the one its owner picked on the grade page, or a
 *       guess from its text.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Resume } from "../resume/types";
import { detectLanguage, isLanguage, type ResumeLanguage } from "./detect";

/**
 * Every string in a value, joined, for the language guess.
 * @param v - any part of a resume
 * @returns the text
 */
const strings = (v: unknown): string =>
  typeof v === "string"
    ? v
    : Array.isArray(v)
      ? v.map(strings).join("\n")
      : v && typeof v === "object"
        ? Object.entries(v)
            .filter(([k]) => k !== "meta")
            .map(([, x]) => strings(x))
            .join("\n")
        : "";

/**
 * The resume's language: the saved choice, else a guess from its text.
 * @param r - the resume
 * @returns a language code
 */
export const resumeLanguage = (r: Resume): ResumeLanguage => {
  const picked = r.meta?.dokimasia?.language;
  return isLanguage(picked) ? picked : detectLanguage(strings(r));
};

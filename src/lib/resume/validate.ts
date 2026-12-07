/**
 * @file src/lib/resume/validate.ts
 * @desc Checks that uploaded JSON has the shape of a JSON Resume and exposes the section
 *       print order.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { sectionOrder as order } from "@dokimasia/render";
import { type Msg, msg } from "@/i18n/msg";
import type { Resume, SectionKey } from "./types";

const ARRAYS = [
  "work",
  "education",
  "skills",
  "projects",
  "volunteer",
  "awards",
  "certificates",
  "publications",
  "languages",
  "interests",
] as const;

export type ParseResult = { ok: true; resume: Resume } | { ok: false; error: Msg };

/**
 * Parse and shape-check JSON Resume text. It checks size, valid JSON, a basics object and that list sections are arrays.
 * @param text - the file contents
 * @returns the resume, or an error (a key under "read" in common.json)
 */
export const parseResumeJson = (text: string): ParseResult => {
  if (text.length > 2_000_000) return { ok: false, error: msg("common.read.tooLarge") };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: msg("common.read.notJson") };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: msg("common.read.notObject") };
  }
  const obj = data as Record<string, unknown>;
  if (!obj.basics || typeof obj.basics !== "object" || Array.isArray(obj.basics)) {
    return { ok: false, error: msg("common.read.noBasics") };
  }
  for (const key of ARRAYS) {
    if (key in obj && !Array.isArray(obj[key])) {
      return { ok: false, error: msg("common.read.notArray", { key }) };
    }
  }
  return { ok: true, resume: obj as Resume };
};

/**
 * Give the print order of sections: the person's order, then the template's (a CV leads with education), then the rest.
 * @param resume - the resume
 * @returns section keys in order
 */
export const sectionOrder = (resume: Resume): SectionKey[] => {
  return order(resume);
};

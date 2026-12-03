import { templateOf } from "../render/template";
import { SECTIONS, type Resume, type SectionKey } from "./types";

const ARRAYS = ["work", "education", "skills", "projects", "volunteer", "awards", "certificates", "publications", "languages", "interests"] as const;

export type ParseResult = { ok: true; resume: Resume } | { ok: false; error: string };

export function parseResumeJson(text: string): ParseResult {
  if (text.length > 2_000_000) return { ok: false, error: "Too large to be a resume." };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "Not valid JSON." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "Expected a JSON Resume object." };
  }
  const obj = data as Record<string, unknown>;
  if (!obj.basics || typeof obj.basics !== "object" || Array.isArray(obj.basics)) {
    return { ok: false, error: "Missing \"basics\" object. Is this a JSON Resume file?" };
  }
  for (const key of ARRAYS) {
    if (key in obj && !Array.isArray(obj[key])) {
      return { ok: false, error: `"${key}" should be an array.` };
    }
  }
  return { ok: true, resume: obj as Resume };
}

// Stored order first, then the template's own order (a CV puts education first), then the rest.
export function sectionOrder(resume: Resume): SectionKey[] {
  const stored = (resume.meta?.dokimasia?.sectionOrder ?? []).filter((k) => SECTIONS.includes(k));
  return [...new Set([...stored, ...(templateOf(resume).order ?? []), ...SECTIONS])];
}

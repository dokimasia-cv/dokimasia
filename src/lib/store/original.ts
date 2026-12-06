import type { Resume } from "../resume/types";

// A short fingerprint of a resume's content, leaving out `meta` (region, job,
// section order), so changing a setting doesn't count as editing the resume.
// FNV-1a over the JSON: only compared with itself, never used for security.
export const contentKey = (resume: Resume): string => {
  const content: Partial<Resume> = { ...resume };
  delete content.meta;
  const s = JSON.stringify(content);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `${s.length.toString(36)}-${(h >>> 0).toString(36)}`;
};

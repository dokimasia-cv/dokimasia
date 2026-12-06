/**
 * @file src/lib/store/original.ts
 * @desc Fingerprint of a resume's content, used to tell whether an uploaded PDF has been
 *       edited since it was parsed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../resume/types";

/**
 * Make a short fingerprint of a resume's content. It leaves out meta (region, job, section order), so changing a setting does not count as editing the resume. FNV-1a over the JSON, only compared with itself and never used for security.
 * @param resume - the resume
 * @returns the fingerprint
 */
export const contentKey = (resume: Resume): string => {
  const content: Partial<Resume> = { ...resume };
  delete content.meta;
  const s = JSON.stringify(content);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `${s.length.toString(36)}-${(h >>> 0).toString(36)}`;
};

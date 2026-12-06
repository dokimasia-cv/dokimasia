/**
 * @file src/lib/edit/echo.ts
 * @desc Tells whether a resume that reaches the editor is one the editor itself just
 *       sent out, so its own saves are not treated as outside changes.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Resume } from "../resume/types";

const text = new WeakMap<Resume, string>();
/**
 * Serialize a resume to JSON, caching the text per object.
 * @param r - the resume
 * @returns the JSON text
 */
const json = (r: Resume) => {
  let t = text.get(r);
  if (t === undefined) text.set(r, (t = JSON.stringify(r)));
  return t;
};

/**
 * Check whether two resumes are the same, by identity or by content. The store hands back a cleaned copy of what it was given, so an edit that comes back to the editor is never the object that went out.
 * @param a - first resume
 * @param b - second resume
 * @returns true when they match
 */
export const sameResume = (a: Resume, b: Resume) => a === b || json(a) === json(b);

/**
 * Find which of the edits the editor has sent out `incoming` is. The latest match wins, so everything sent before it is settled too.
 * @param sent - resumes the editor has sent, oldest first
 * @param incoming - the resume that arrived
 * @returns the index of the match, or -1 when it came from somewhere else such as another saved resume or an upload
 */
export const echoOf = (sent: readonly Resume[], incoming: Resume): number => {
  return sent.findLastIndex((x) => sameResume(x, incoming));
};

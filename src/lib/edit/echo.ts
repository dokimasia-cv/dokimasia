import type { Resume } from "../resume/types";

const text = new WeakMap<Resume, string>();
const json = (r: Resume) => {
  let t = text.get(r);
  if (t === undefined) text.set(r, (t = JSON.stringify(r)));
  return t;
};

// Same resume, by identity or by content. The store hands back a cleaned copy of what it was given,
// so an edit that comes back to the editor is never the object that went out.
export const sameResume = (a: Resume, b: Resume) => a === b || json(a) === json(b);

// Which of the edits the editor has sent out `incoming` is, or -1 when it came from somewhere else
// (another saved resume, an upload). The latest match wins, so everything sent before it is settled too.
export const echoOf = (sent: readonly Resume[], incoming: Resume): number => {
  return sent.findLastIndex((x) => sameResume(x, incoming));
};

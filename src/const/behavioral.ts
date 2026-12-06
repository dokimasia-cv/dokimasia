/**
 * @file src/const/behavioral.ts
 * @desc Copy for the behavioral page: what the answer check looks at.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { NamedText } from "./types";

/** What the answer check looks at, one row per check. */
export const BEHAVIORAL_CHECKS: NamedText[] = [
  {
    name: "length",
    text: "Two to three minutes spoken, at 140 words a minute. Past that the interviewer can't dig in.",
  },
  {
    name: "I, not we",
    text: 'Interviewers probe for what you did yourself. Mostly "we" hides it.',
  },
  { name: "a result", text: "A number near the end: time, errors, users, money, a date you hit." },
  {
    name: "a real time",
    text: '"I would usually" answers a different question. They want one thing that happened.',
  },
  { name: "learning", text: "Failure and feedback questions ask what you do differently now." },
  { name: "scope", text: "Meta judges level by reach: yourself, a whole team, or several teams." },
];

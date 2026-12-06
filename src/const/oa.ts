/**
 * @file src/const/oa.ts
 * @desc Copy for the OA practice landing page: the ground rules and the session steps.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { NamedText } from "./types";

/** Ground rules of a practice session. */
export const OA_RULES: NamedText[] = [
  {
    name: "you decide",
    text: "Every step asks for your answer first. Nothing is revealed until you have written one.",
  },
  {
    name: "it reveals",
    text: "What the brief leaves open, a scope to compare with yours, and the trade-offs of every option.",
  },
  {
    name: "no solutions",
    text: "It never writes the code or picks the answer. No option is marked correct.",
  },
  { name: "practice only", text: "Do not use it for help during a real assessment." },
  { name: "private", text: "Everything you write stays in this browser." },
];

/** Session steps in order. */
export const OA_STEPS: NamedText[] = [
  { name: "brief", text: "Read it twice." },
  { name: "clarify", text: "List what it leaves open, then compare with our list." },
  { name: "scope", text: "Sort every feature into must, should or cut against the clock." },
  { name: "decisions", text: "Pick an option, justify it, then see what each one costs." },
  { name: "build", text: "On your own, in your editor, with a timer and a plan." },
  { name: "review", text: "A weighted checklist, the common traps, a repo check." },
  { name: "explain", text: "The questions you get when asked to walk through your code." },
];

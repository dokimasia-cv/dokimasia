/**
 * @file src/lib/oa/briefs/rover.ts
 * @desc Take-home brief: the grid rover navigation exercise, graded mostly on design.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const rover: BriefShape = {
  id: "grid-rovers",
  track: "algo",
  level: "junior",
  timeLimit: 180,
  poolTraps: ["no-run-steps", "one-commit"],
  ambiguities: [
    {
      id: "edge",
    },
    {
      id: "collision",
    },
    {
      id: "bad-input",
    },
    {
      id: "format",
    },
    {
      id: "output-errors",
    },
    {
      id: "invoke",
    },
  ],
  scope: [
    {
      id: "core",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "parser",
      hours: 0.6,
      tier: "must",
    },
    {
      id: "cli",
      hours: 0.3,
      tier: "must",
    },
    {
      id: "tests",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "edge-policy",
      hours: 0.25,
      tier: "must",
    },
    {
      id: "note",
      hours: 0.3,
      tier: "must",
    },
    {
      id: "collision",
      hours: 0.3,
      tier: "should",
    },
    {
      id: "extensible",
      hours: 1.5,
      tier: "cut",
    },
    {
      id: "visual",
      hours: 1,
      tier: "cut",
    },
    {
      id: "interactive",
      hours: 1,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "model",
      options: [
        {
          id: "table",
        },
        {
          id: "math",
        },
        {
          id: "conditionals",
        },
      ],
    },
    {
      id: "structure",
      options: [
        {
          id: "three-parts",
        },
        {
          id: "script",
        },
        {
          id: "enterprise",
        },
      ],
    },
    {
      id: "edge-policy",
      options: [
        {
          id: "ignore",
        },
        {
          id: "halt",
        },
        {
          id: "reject",
        },
      ],
    },
    {
      id: "test-shape",
      options: [
        {
          id: "unit-plus-sample",
        },
        {
          id: "sample-only",
        },
        {
          id: "table-driven",
        },
      ],
    },
  ],
  traps: [
    {
      id: "over-engineered",
    },
    {
      id: "under-engineered",
    },
    {
      id: "edge-unstated",
    },
    {
      id: "bad-input-crash",
    },
    {
      id: "sample-only",
    },
    {
      id: "library",
    },
    {
      id: "no-note",
    },
  ],
  rubric: [
    {
      id: "r-sample",
      group: "correctness",
      weight: 8,
    },
    {
      id: "r-unspecified",
      group: "correctness",
      weight: 8,
    },
    {
      id: "r-size",
      group: "code quality",
      weight: 8,
    },
    {
      id: "r-errors",
      group: "error and loading states",
      weight: 5,
    },
  ],
  explain: [
    {
      id: "r-extend",
    },
    {
      id: "r-why-structure",
    },
    {
      id: "r-assumption",
    },
  ],
};

/**
 * @file src/lib/oa/briefs/toll.ts
 * @desc Practice brief: inherit a buggy toll fee calculator, make it callable, fix it and
 *       tidy it within four hours.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const toll: BriefShape = {
  id: "toll-calculator-fix",
  track: "backend",
  level: "junior",
  timeLimit: 240,
  poolTraps: ["silent-cut", "no-run-steps", "overbuilt"],
  ambiguities: [
    {
      id: "window",
    },
    {
      id: "sorted",
    },
    {
      id: "bounds",
    },
    {
      id: "holidays",
    },
    {
      id: "timezone",
    },
    {
      id: "api-shape",
    },
  ],
  scope: [
    {
      id: "tests-first",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "bugs",
      hours: 1,
      tier: "must",
    },
    {
      id: "entry",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "refactor",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "notes",
      hours: 0.25,
      tier: "must",
    },
    {
      id: "multi-day",
      hours: 0.4,
      tier: "should",
    },
    {
      id: "config",
      hours: 1.25,
      tier: "cut",
    },
    {
      id: "all-years",
      hours: 0.75,
      tier: "cut",
    },
    {
      id: "docker-ci",
      hours: 0.75,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "order",
      options: [
        {
          id: "tests-then-fix",
        },
        {
          id: "refactor-first",
        },
        {
          id: "rewrite",
        },
      ],
    },
    {
      id: "window-rule",
      options: [
        {
          id: "rolling",
        },
        {
          id: "first-of-day",
        },
        {
          id: "sliding",
        },
      ],
    },
    {
      id: "rules-data",
      options: [
        {
          id: "data-in-code",
        },
        {
          id: "config-file",
        },
        {
          id: "inline",
        },
      ],
    },
    {
      id: "entry-point",
      options: [
        {
          id: "one-endpoint",
        },
        {
          id: "cli",
        },
        {
          id: "full-api",
        },
      ],
    },
  ],
  traps: [
    {
      id: "no-sample-tests",
    },
    {
      id: "window-first",
    },
    {
      id: "day-before",
    },
    {
      id: "cap-per-call",
    },
    {
      id: "boundary-minute",
    },
    {
      id: "no-notes",
    },
    {
      id: "personal-info",
    },
  ],
  rubric: [
    {
      id: "t-rules",
      group: "correctness",
      weight: 9,
    },
    {
      id: "t-bugs-listed",
      group: "readme and setup",
      weight: 6,
    },
    {
      id: "t-seam",
      group: "code quality",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "t-bug",
    },
    {
      id: "t-cap",
    },
    {
      id: "t-skip",
    },
  ],
};

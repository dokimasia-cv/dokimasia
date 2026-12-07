/**
 * @file src/lib/oa/briefs/sessionize.ts
 * @desc Take-home brief: sessionising web access logs and computing session analytics
 *       with a distributed data framework.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const sessionize: BriefShape = {
  id: "sessionize-access-logs",
  track: "data",
  level: "mid",
  timeLimit: 360,
  poolTraps: ["no-run-steps", "works-on-my-machine", "no-tests"],
  ambiguities: [
    {
      id: "window",
    },
    {
      id: "url",
    },
    {
      id: "single-hit",
    },
    {
      id: "timestamp",
    },
    {
      id: "client-id",
    },
    {
      id: "bad-lines",
    },
    {
      id: "output",
    },
  ],
  scope: [
    {
      id: "parse",
      hours: 1.25,
      tier: "must",
    },
    {
      id: "sessions",
      hours: 1.25,
      tier: "must",
    },
    {
      id: "metrics",
      hours: 1,
      tier: "must",
    },
    {
      id: "run",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "notes",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "sanity",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "skew",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "window-compare",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "cluster",
      hours: 2,
      tier: "cut",
    },
    {
      id: "ml",
      hours: 3,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "window-def",
      options: [
        {
          id: "gap",
        },
        {
          id: "fixed",
        },
      ],
    },
    {
      id: "session-impl",
      options: [
        {
          id: "window-fn",
        },
        {
          id: "group-fold",
        },
        {
          id: "builtin-session",
        },
      ],
    },
    {
      id: "parsing",
      options: [
        {
          id: "regex",
        },
        {
          id: "csv-reader",
        },
        {
          id: "split",
        },
      ],
    },
    {
      id: "report",
      options: [
        {
          id: "both",
        },
        {
          id: "mean-only",
        },
      ],
    },
  ],
  traps: [
    {
      id: "space-split",
    },
    {
      id: "fixed-vs-gap",
    },
    {
      id: "port-in-ip",
    },
    {
      id: "dropped-silently",
    },
    {
      id: "no-definitions",
    },
    {
      id: "ip-is-user",
    },
    {
      id: "collect-driver",
    },
  ],
  rubric: [
    {
      id: "s-parse",
      group: "correctness",
      weight: 8,
    },
    {
      id: "s-session-test",
      group: "tests",
      weight: 8,
    },
    {
      id: "s-defs",
      group: "readme and setup",
      weight: 8,
    },
    {
      id: "s-repro",
      group: "deliverables",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "s-plan",
    },
    {
      id: "s-skew",
    },
    {
      id: "s-window",
    },
  ],
};

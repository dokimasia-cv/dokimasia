/**
 * @file src/lib/oa/briefs/trip-metrics.ts
 * @desc Practice brief: a freeform task that turns open city taxi and ride-hail trip data
 *       into planning metrics for a journey.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const tripMetrics: BriefShape = {
  id: "trip-metrics",
  track: "fullstack",
  level: "any",
  timeLimit: 180,
  poolTraps: ["no-tests", "no-run-steps", "overbuilt", "works-on-my-machine"],
  ambiguities: [
    {
      id: "form",
    },
    {
      id: "data-size",
    },
    {
      id: "areas",
    },
    {
      id: "metrics",
    },
    {
      id: "missing-fields",
    },
    {
      id: "dirty",
    },
    {
      id: "time-filter",
    },
  ],
  scope: [
    {
      id: "ingest",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "query",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "one-form",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "tests",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "readme",
      hours: 0.4,
      tier: "must",
    },
    {
      id: "preagg",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "second-form",
      hours: 1,
      tier: "cut",
    },
    {
      id: "full-data",
      hours: 2,
      tier: "cut",
    },
    {
      id: "map",
      hours: 1.5,
      tier: "cut",
    },
    {
      id: "deploy",
      hours: 0.75,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "form",
      options: [
        {
          id: "api",
        },
        {
          id: "cli",
        },
        {
          id: "ui",
        },
      ],
    },
    {
      id: "storage",
      options: [
        {
          id: "embedded",
        },
        {
          id: "preagg-file",
        },
        {
          id: "server-db",
        },
      ],
    },
    {
      id: "metric-choice",
      options: [
        {
          id: "median-range",
        },
        {
          id: "mean",
        },
        {
          id: "many",
        },
      ],
    },
    {
      id: "cleaning",
      options: [
        {
          id: "rules-counted",
        },
        {
          id: "medians-only",
        },
        {
          id: "ignore",
        },
      ],
    },
  ],
  traps: [
    {
      id: "all-three",
    },
    {
      id: "no-data-path",
    },
    {
      id: "zone-join",
    },
    {
      id: "zero-for-missing",
    },
    {
      id: "outliers",
    },
    {
      id: "no-tradeoffs",
    },
    {
      id: "big-file-committed",
    },
  ],
  rubric: [
    {
      id: "m-repeat",
      group: "deliverables",
      weight: 9,
    },
    {
      id: "m-correct",
      group: "correctness",
      weight: 8,
    },
    {
      id: "m-missing",
      group: "correctness",
      weight: 6,
    },
    {
      id: "m-tradeoffs",
      group: "readme and setup",
      weight: 9,
    },
  ],
  explain: [
    {
      id: "m-query",
    },
    {
      id: "m-bias",
    },
    {
      id: "m-prod",
    },
  ],
};

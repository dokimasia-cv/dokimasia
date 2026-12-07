/**
 * @file src/lib/oa/briefs/fx-proxy.ts
 * @desc Take-home brief: a backend exchange-rate proxy that must serve far more
 *       requests than its upstream quota allows.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const fxProxy: BriefShape = {
  id: "rate-proxy-quota",
  track: "backend",
  level: "mid",
  timeLimit: 300,
  poolTraps: ["committed-key", "no-run-steps", "overbuilt"],
  ambiguities: [
    {
      id: "batch",
    },
    {
      id: "stale",
    },
    {
      id: "age",
    },
    {
      id: "cold",
    },
    {
      id: "same",
    },
    {
      id: "successful",
    },
  ],
  scope: [
    {
      id: "read",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "client",
      hours: 1,
      tier: "must",
    },
    {
      id: "cache",
      hours: 1,
      tier: "must",
    },
    {
      id: "errors",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "unsafe",
      hours: 0.4,
      tier: "must",
    },
    {
      id: "tests",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "readme",
      hours: 0.3,
      tier: "must",
    },
    {
      id: "single-flight",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "metrics",
      hours: 1,
      tier: "cut",
    },
    {
      id: "distributed",
      hours: 1.5,
      tier: "cut",
    },
    {
      id: "multi-token",
      hours: 0.75,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "refresh",
      options: [
        {
          id: "scheduled-all",
        },
        {
          id: "lazy-all",
        },
        {
          id: "lazy-pair",
        },
      ],
    },
    {
      id: "stale-policy",
      options: [
        {
          id: "error",
        },
        {
          id: "stale-flag",
        },
        {
          id: "stale-silent",
        },
      ],
    },
    {
      id: "derive",
      options: [
        {
          id: "all-pairs",
        },
        {
          id: "via-base",
        },
      ],
    },
    {
      id: "scaffold",
      options: [
        {
          id: "follow",
        },
        {
          id: "restructure",
        },
      ],
    },
  ],
  traps: [
    {
      id: "no-arithmetic",
    },
    {
      id: "per-request",
    },
    {
      id: "stampede",
    },
    {
      id: "cold-start",
    },
    {
      id: "unsafe-left",
    },
    {
      id: "real-clock-tests",
    },
    {
      id: "interval-equals-limit",
    },
  ],
  rubric: [
    {
      id: "f-fresh",
      group: "correctness",
      weight: 9,
    },
    {
      id: "f-quota",
      group: "correctness",
      weight: 9,
    },
    {
      id: "f-errors",
      group: "error and loading states",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "f-math",
    },
    {
      id: "f-concurrent",
    },
    {
      id: "f-timeout",
    },
  ],
};

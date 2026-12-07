/**
 * @file src/lib/oa/briefs/polled-search.ts
 * @desc Take-home brief: a frontend departures list filled in by polling an
 *       asynchronous search API.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const polledSearch: BriefShape = {
  id: "polled-departures",
  track: "frontend",
  level: "junior",
  timeLimit: 300,
  poolTraps: ["no-states", "committed-key", "missing-deliverable", "no-run-steps"],
  ambiguities: [
    {
      id: "merge",
    },
    {
      id: "token",
    },
    {
      id: "refs",
    },
    {
      id: "money-time",
    },
    {
      id: "stop",
    },
    {
      id: "date",
    },
    {
      id: "sort",
    },
  ],
  scope: [
    {
      id: "api",
      hours: 1.25,
      tier: "must",
    },
    {
      id: "onboarding",
      hours: 0.4,
      tier: "must",
    },
    {
      id: "list",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "states",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "proxy",
      hours: 0.6,
      tier: "must",
    },
    {
      id: "deploy",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "tests",
      hours: 0.6,
      tier: "must",
    },
    {
      id: "responsive",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "i18n",
      hours: 1,
      tier: "should",
    },
    {
      id: "filters",
      hours: 1.5,
      tier: "cut",
    },
    {
      id: "animation",
      hours: 1,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "poll-loop",
      options: [
        {
          id: "async-loop",
        },
        {
          id: "interval",
        },
        {
          id: "library",
        },
      ],
    },
    {
      id: "token-place",
      options: [
        {
          id: "proxy",
        },
        {
          id: "client-env",
        },
        {
          id: "committed",
        },
      ],
    },
    {
      id: "partial-ux",
      options: [
        {
          id: "progressive",
        },
        {
          id: "wait-all",
        },
      ],
    },
    {
      id: "view-model",
      options: [
        {
          id: "mapper",
        },
        {
          id: "in-component",
        },
      ],
    },
  ],
  traps: [
    {
      id: "replace-not-merge",
    },
    {
      id: "poll-forever",
    },
    {
      id: "price-units",
    },
    {
      id: "viewer-timezone",
    },
    {
      id: "token-shipped",
    },
    {
      id: "past-date",
    },
    {
      id: "extras",
    },
  ],
  rubric: [
    {
      id: "p-complete",
      group: "correctness",
      weight: 9,
    },
    {
      id: "p-stop",
      group: "correctness",
      weight: 7,
    },
    {
      id: "p-partial",
      group: "error and loading states",
      weight: 7,
    },
    {
      id: "p-token",
      group: "security",
      weight: 7,
    },
  ],
  explain: [
    {
      id: "p-protocol",
    },
    {
      id: "p-join",
    },
    {
      id: "p-slow",
    },
  ],
};

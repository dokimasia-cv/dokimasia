/**
 * @file src/lib/oa/briefs/discounts.ts
 * @desc Take-home brief: a native mobile checkout whose discount rules must be easy to
 *       change.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const discounts: BriefShape = {
  id: "mobile-checkout-discounts",
  track: "mobile",
  level: "mid",
  timeLimit: 480,
  poolTraps: ["no-states", "no-run-steps", "overbuilt", "one-commit"],
  ambiguities: [
    {
      id: "odd",
    },
    {
      id: "stack",
    },
    {
      id: "change",
    },
    {
      id: "money",
    },
    {
      id: "explain",
    },
    {
      id: "offline",
    },
    {
      id: "persist",
    },
  ],
  scope: [
    {
      id: "pricing",
      hours: 2,
      tier: "must",
    },
    {
      id: "fetch",
      hours: 1,
      tier: "must",
    },
    {
      id: "cart-ui",
      hours: 1.5,
      tier: "must",
    },
    {
      id: "summary",
      hours: 1,
      tier: "must",
    },
    {
      id: "arch",
      hours: 1,
      tier: "must",
    },
    {
      id: "writeup",
      hours: 0.5,
      tier: "must",
    },
    {
      id: "ui-tests",
      hours: 1,
      tier: "should",
    },
    {
      id: "a11y",
      hours: 0.75,
      tier: "should",
    },
    {
      id: "remote-rules",
      hours: 3,
      tier: "cut",
    },
    {
      id: "persistence",
      hours: 2,
      tier: "cut",
    },
    {
      id: "payment",
      hours: 3,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "rule-design",
      options: [
        {
          id: "rule-interface",
        },
        {
          id: "data-only",
        },
        {
          id: "inline",
        },
      ],
    },
    {
      id: "money-type",
      options: [
        {
          id: "minor-int",
        },
        {
          id: "decimal",
        },
        {
          id: "double",
        },
      ],
    },
    {
      id: "architecture",
      options: [
        {
          id: "layered-light",
        },
        {
          id: "full-stack",
        },
        {
          id: "all-in-view",
        },
      ],
    },
    {
      id: "explain-ui",
      options: [
        {
          id: "line-items",
        },
        {
          id: "badges",
        },
        {
          id: "total-only",
        },
      ],
    },
  ],
  traps: [
    {
      id: "hardcoded-rules",
    },
    {
      id: "odd-count",
    },
    {
      id: "float-money",
    },
    {
      id: "order-dependent",
    },
    {
      id: "threshold-drop",
    },
    {
      id: "no-why",
    },
    {
      id: "no-writeup",
    },
  ],
  rubric: [
    {
      id: "d-rules",
      group: "correctness",
      weight: 9,
    },
    {
      id: "d-swap",
      group: "code quality",
      weight: 9,
    },
    {
      id: "d-money",
      group: "correctness",
      weight: 6,
    },
    {
      id: "d-why",
      group: "accessibility",
      weight: 4,
    },
  ],
  explain: [
    {
      id: "d-add-rule",
    },
    {
      id: "d-recompute",
    },
    {
      id: "d-fail",
    },
  ],
};

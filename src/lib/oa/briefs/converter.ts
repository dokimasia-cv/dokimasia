/**
 * @file src/lib/oa/briefs/converter.ts
 * @desc Take-home brief: a frontend currency converter built on a third-party exchange-
 *       rate API.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const converter: BriefShape = {
  id: "currency-converter",
  track: "frontend",
  level: "junior",
  timeLimit: 120,
  poolTraps: ["committed-key", "no-states", "overbuilt", "no-run-steps"],
  ambiguities: [
    {
      id: "key",
    },
    {
      id: "trigger",
    },
    {
      id: "fields",
    },
    {
      id: "currency-kinds",
    },
    {
      id: "direction",
    },
    {
      id: "precision",
    },
    {
      id: "defaults",
    },
    {
      id: "tests-expected",
    },
  ],
  scope: [
    {
      id: "currencies",
      hours: 0.4,
      tier: "must",
    },
    {
      id: "convert",
      hours: 0.4,
      tier: "must",
    },
    {
      id: "composition",
      hours: 0.3,
      tier: "must",
    },
    {
      id: "debounce-cancel",
      hours: 0.25,
      tier: "must",
    },
    {
      id: "input-edge",
      hours: 0.2,
      tier: "must",
    },
    {
      id: "readme",
      hours: 0.2,
      tier: "must",
    },
    {
      id: "format",
      hours: 0.15,
      tier: "should",
    },
    {
      id: "tests",
      hours: 0.3,
      tier: "should",
    },
    {
      id: "swap",
      hours: 0.15,
      tier: "should",
    },
    {
      id: "combobox",
      hours: 0.75,
      tier: "cut",
    },
    {
      id: "styling",
      hours: 0.75,
      tier: "cut",
    },
    {
      id: "reverse",
      hours: 0.5,
      tier: "cut",
    },
    {
      id: "history",
      hours: 1,
      tier: "cut",
    },
    {
      id: "proxy",
      hours: 0.75,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "api-key",
      options: [
        {
          id: "env-documented",
        },
        {
          id: "proxy",
        },
        {
          id: "hardcoded",
        },
      ],
    },
    {
      id: "trigger",
      options: [
        {
          id: "debounce",
        },
        {
          id: "every-key",
        },
        {
          id: "submit",
        },
      ],
    },
    {
      id: "stale",
      options: [
        {
          id: "abort",
        },
        {
          id: "ignore",
        },
        {
          id: "library",
        },
      ],
    },
    {
      id: "state",
      options: [
        {
          id: "local-hook",
        },
        {
          id: "reducer",
        },
        {
          id: "global-store",
        },
      ],
    },
    {
      id: "fetching",
      options: [
        {
          id: "by-hand",
        },
        {
          id: "query-lib",
        },
      ],
    },
    {
      id: "fields",
      options: [
        {
          id: "inspect",
        },
        {
          id: "docs-only",
        },
        {
          id: "pass-through",
        },
      ],
    },
    {
      id: "select-ui",
      options: [
        {
          id: "native",
        },
        {
          id: "datalist",
        },
        {
          id: "combobox",
        },
      ],
    },
    {
      id: "tests",
      options: [
        {
          id: "pure",
        },
        {
          id: "component",
        },
        {
          id: "none",
        },
      ],
    },
  ],
  traps: [
    {
      id: "quota-burn",
    },
    {
      id: "bad-amount",
    },
    {
      id: "same-currency",
    },
    {
      id: "stale-overwrite",
    },
    {
      id: "no-key-doc",
    },
    {
      id: "one-big-component",
    },
    {
      id: "ok-check",
    },
    {
      id: "hardcoded-list",
    },
  ],
  rubric: [
    {
      id: "c-live",
      group: "correctness",
      weight: 9,
    },
    {
      id: "c-race",
      group: "correctness",
      weight: 6,
    },
    {
      id: "c-split",
      group: "code quality",
      weight: 9,
    },
    {
      id: "c-mapper",
      group: "code quality",
      weight: 5,
    },
    {
      id: "c-key-doc",
      group: "readme and setup",
      weight: 7,
    },
    {
      id: "c-select-kb",
      group: "accessibility",
      weight: 3,
    },
  ],
  explain: [
    {
      id: "c-flow",
    },
    {
      id: "c-key",
    },
    {
      id: "c-components",
    },
    {
      id: "c-effect",
    },
    {
      id: "c-errors",
    },
    {
      id: "c-format",
    },
  ],
};

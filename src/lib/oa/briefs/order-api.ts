/**
 * @file src/lib/oa/briefs/order-api.ts
 * @desc Take-home brief: a delivery order REST API with an exact contract, graded by an
 *       automated test suite.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const orderApi: BriefShape = {
  id: "order-api-contract",
  track: "backend",
  level: "mid",
  timeLimit: 360,
  poolTraps: ["committed-key", "missing-deliverable", "works-on-my-machine", "one-commit"],
  ambiguities: [
    {
      id: "coord-validation",
    },
    {
      id: "status-codes",
    },
    {
      id: "no-route",
    },
    {
      id: "pagination",
    },
    {
      id: "distance-kind",
    },
    {
      id: "key",
    },
  ],
  scope: [
    {
      id: "contract",
      hours: 1.5,
      tier: "must",
    },
    {
      id: "validation",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "take-atomic",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "maps",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "run",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "unit",
      hours: 0.75,
      tier: "must",
    },
    {
      id: "readme",
      hours: 0.3,
      tier: "must",
    },
    {
      id: "integration",
      hours: 1,
      tier: "should",
    },
    {
      id: "cache-distance",
      hours: 0.5,
      tier: "cut",
    },
    {
      id: "auth",
      hours: 1.5,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "take-race",
      options: [
        {
          id: "conditional-update",
        },
        {
          id: "row-lock",
        },
        {
          id: "read-then-write",
        },
      ],
    },
    {
      id: "maps-seam",
      options: [
        {
          id: "interface-fake",
        },
        {
          id: "http-mock",
        },
        {
          id: "live-in-tests",
        },
      ],
    },
    {
      id: "startup",
      options: [
        {
          id: "healthcheck-migrate",
        },
        {
          id: "sleep",
        },
        {
          id: "retry-loop",
        },
      ],
    },
    {
      id: "contract-check",
      options: [
        {
          id: "own-contract-tests",
        },
        {
          id: "manual",
        },
      ],
    },
  ],
  traps: [
    {
      id: "contract-drift",
    },
    {
      id: "coords-as-numbers",
    },
    {
      id: "take-race",
    },
    {
      id: "start-fails",
    },
    {
      id: "html-errors",
    },
    {
      id: "repo-name",
    },
    {
      id: "float-distance",
    },
  ],
  rubric: [
    {
      id: "o-contract",
      group: "correctness",
      weight: 10,
    },
    {
      id: "o-once",
      group: "correctness",
      weight: 8,
    },
    {
      id: "o-script",
      group: "deliverables",
      weight: 9,
    },
    {
      id: "o-json-errors",
      group: "error and loading states",
      weight: 6,
    },
  ],
  explain: [
    {
      id: "o-race",
    },
    {
      id: "o-validate",
    },
    {
      id: "o-boot",
    },
  ],
};

/**
 * @file src/lib/oa/pools.ts
 * @desc Shared rubric items, explain questions, traps and decision templates that every
 *       practice brief builds on, plus the define helper that merges them in. Their text is in
 *       messages/<locale>/briefs/_pool.json.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape, DecisionShape, RubricItem } from "./types";

// Shared content. A brief adds its specifics on top of these.

const RUBRIC: Pick<RubricItem, "id" | "group" | "weight">[] = [
  {
    id: "g-core-flow",
    group: "correctness",
    weight: 10,
  },
  {
    id: "g-every-req",
    group: "correctness",
    weight: 8,
  },
  {
    id: "g-edge-input",
    group: "correctness",
    weight: 5,
  },
  {
    id: "g-structure",
    group: "code quality",
    weight: 6,
  },
  {
    id: "g-no-dead",
    group: "code quality",
    weight: 3,
  },
  {
    id: "g-consistent",
    group: "code quality",
    weight: 3,
  },
  {
    id: "g-history",
    group: "code quality",
    weight: 4,
  },
  {
    id: "g-loading",
    group: "error and loading states",
    weight: 4,
  },
  {
    id: "g-errors",
    group: "error and loading states",
    weight: 5,
  },
  {
    id: "g-empty",
    group: "error and loading states",
    weight: 3,
  },
  {
    id: "g-tests-core",
    group: "tests",
    weight: 6,
  },
  {
    id: "g-tests-named",
    group: "tests",
    weight: 2,
  },
  {
    id: "g-readme-run",
    group: "readme and setup",
    weight: 7,
  },
  {
    id: "g-readme-decisions",
    group: "readme and setup",
    weight: 6,
  },
  {
    id: "g-env-example",
    group: "readme and setup",
    weight: 3,
  },
  {
    id: "g-no-secrets",
    group: "security",
    weight: 8,
  },
  {
    id: "g-validate",
    group: "security",
    weight: 4,
  },
  {
    id: "g-labels",
    group: "accessibility",
    weight: 4,
  },
  {
    id: "g-semantic",
    group: "accessibility",
    weight: 2,
  },
  {
    id: "g-all-deliverables",
    group: "deliverables",
    weight: 10,
  },
  {
    id: "g-on-time",
    group: "deliverables",
    weight: 4,
  },
  {
    id: "g-fresh-check",
    group: "deliverables",
    weight: 3,
  },
];

const EXPLAIN: { id: string }[] = [
  {
    id: "g-walk",
  },
  {
    id: "g-hardest",
  },
  {
    id: "g-cut",
  },
  {
    id: "g-more-time",
  },
  {
    id: "g-scale",
  },
  {
    id: "g-test-choice",
  },
  {
    id: "g-dependency",
  },
  {
    id: "g-bug",
  },
];

export const TRAPS: Record<string, { id: string }> = {
  "committed-key": {
    id: "committed-key",
  },
  "no-run-steps": {
    id: "no-run-steps",
  },
  "no-states": {
    id: "no-states",
  },
  "no-cancel": {
    id: "no-cancel",
  },
  "one-commit": {
    id: "one-commit",
  },
  "missing-deliverable": {
    id: "missing-deliverable",
  },
  "silent-cut": {
    id: "silent-cut",
  },
  "works-on-my-machine": {
    id: "works-on-my-machine",
  },
  "no-tests": {
    id: "no-tests",
  },
  overbuilt: {
    id: "overbuilt",
  },
};

// Generic decisions for pasted briefs, picked by topic.
export type Topic =
  | "auth"
  | "payments"
  | "search"
  | "external-api"
  | "forms"
  | "lists"
  | "database"
  | "deployment";

export const BASE_DECISIONS: DecisionShape[] = [
  {
    id: "g-first-hour",
    options: [
      {
        id: "skeleton",
      },
      {
        id: "core-deep",
      },
      {
        id: "setup-first",
      },
    ],
  },
  {
    id: "g-tests",
    options: [
      {
        id: "logic-only",
      },
      {
        id: "one-e2e",
      },
      {
        id: "none-stated",
      },
    ],
  },
  {
    id: "g-deps",
    options: [
      {
        id: "library",
      },
      {
        id: "by-hand",
      },
    ],
  },
  {
    id: "g-ai",
    options: [
      {
        id: "follow-policy",
      },
      {
        id: "none",
      },
    ],
  },
];

export const TOPIC_DECISIONS: Record<Topic, DecisionShape> = {
  auth: {
    id: "t-auth",
    options: [
      {
        id: "session-cookie",
      },
      {
        id: "jwt-header",
      },
      {
        id: "provider",
      },
    ],
  },
  payments: {
    id: "t-payments",
    options: [
      {
        id: "simulated",
      },
      {
        id: "test-mode",
      },
    ],
  },
  search: {
    id: "t-search",
    options: [
      {
        id: "client",
      },
      {
        id: "db",
      },
      {
        id: "engine",
      },
    ],
  },
  "external-api": {
    id: "t-external-api",
    options: [
      {
        id: "direct",
      },
      {
        id: "proxy",
      },
    ],
  },
  forms: {
    id: "t-forms",
    options: [
      {
        id: "both",
      },
      {
        id: "client-only",
      },
    ],
  },
  lists: {
    id: "t-lists",
    options: [
      {
        id: "url",
      },
      {
        id: "component",
      },
    ],
  },
  database: {
    id: "t-database",
    options: [
      {
        id: "relational",
      },
      {
        id: "document",
      },
      {
        id: "memory",
      },
    ],
  },
  deployment: {
    id: "t-deployment",
    options: [
      {
        id: "early",
      },
      {
        id: "late",
      },
    ],
  },
};

/**
 * Add the shared rubric, explain questions and chosen trap pools to a brief's own shape.
 * @param src - the brief as written, before pools are added
 * @returns the complete shape
 */
export const define = (src: BriefShape): BriefShape => {
  const { poolTraps = [], rubric = [], explain = [], ...rest } = src;
  return {
    ...rest,
    traps: [...src.traps, ...poolTraps.map((id) => TRAPS[id]).filter(Boolean)],
    rubric: [...rubric, ...RUBRIC],
    explain: [...explain, ...EXPLAIN],
  };
};

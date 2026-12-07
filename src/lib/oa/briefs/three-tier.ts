/**
 * @file src/lib/oa/briefs/three-tier.ts
 * @desc Take-home brief: infrastructure code that deploys a web, API and database
 *       application to a public cloud account.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { BriefShape } from "../types";

export const threeTier: BriefShape = {
  id: "deploy-three-tier",
  track: "devops",
  level: "mid",
  timeLimit: 2880,
  poolTraps: ["committed-key", "works-on-my-machine", "missing-deliverable", "no-run-steps"],
  ambiguities: [
    {
      id: "db-container",
    },
    {
      id: "survive",
    },
    {
      id: "minimal-setup",
    },
    {
      id: "images",
    },
    {
      id: "syslog",
    },
    {
      id: "cost",
    },
    {
      id: "secrets",
    },
  ],
  scope: [
    {
      id: "network",
      hours: 2,
      tier: "must",
    },
    {
      id: "compute",
      hours: 2.5,
      tier: "must",
    },
    {
      id: "db",
      hours: 1.5,
      tier: "must",
    },
    {
      id: "images",
      hours: 1,
      tier: "must",
    },
    {
      id: "logs",
      hours: 1.5,
      tier: "must",
    },
    {
      id: "run",
      hours: 1,
      tier: "must",
    },
    {
      id: "docs",
      hours: 2,
      tier: "must",
    },
    {
      id: "second-account",
      hours: 0.5,
      tier: "should",
    },
    {
      id: "tls",
      hours: 1,
      tier: "should",
    },
    {
      id: "k8s",
      hours: 5,
      tier: "cut",
    },
    {
      id: "monitoring-impl",
      hours: 4,
      tier: "cut",
    },
    {
      id: "cicd",
      hours: 3,
      tier: "cut",
    },
  ],
  decisions: [
    {
      id: "runtime",
      options: [
        {
          id: "managed-containers",
        },
        {
          id: "vms-docker",
        },
        {
          id: "kubernetes",
        },
      ],
    },
    {
      id: "db-durability",
      options: [
        {
          id: "volume-single",
        },
        {
          id: "replica",
        },
        {
          id: "ephemeral",
        },
      ],
    },
    {
      id: "portability",
      options: [
        {
          id: "variables-lookups",
        },
        {
          id: "bootstrap-script",
        },
        {
          id: "documented-manual",
        },
      ],
    },
    {
      id: "migrations",
      options: [
        {
          id: "expand-contract",
        },
        {
          id: "migrate-on-start",
        },
        {
          id: "separate-job",
        },
      ],
    },
  ],
  traps: [
    {
      id: "hardcoded-account",
    },
    {
      id: "db-data-loss",
    },
    {
      id: "secret-in-repo",
    },
    {
      id: "copies-not-health",
    },
    {
      id: "half-logs",
    },
    {
      id: "left-running",
    },
    {
      id: "thin-writing",
    },
  ],
  rubric: [
    {
      id: "i-clean-run",
      group: "deliverables",
      weight: 10,
    },
    {
      id: "i-failure",
      group: "correctness",
      weight: 8,
    },
    {
      id: "i-logs",
      group: "correctness",
      weight: 6,
    },
    {
      id: "i-no-hardcode",
      group: "security",
      weight: 8,
    },
    {
      id: "i-written",
      group: "readme and setup",
      weight: 8,
    },
  ],
  explain: [
    {
      id: "i-request",
    },
    {
      id: "i-why-each",
    },
    {
      id: "i-monitor",
    },
  ],
};

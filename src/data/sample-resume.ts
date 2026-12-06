/**
 * @file src/data/sample-resume.ts
 * @desc A made-up resume for the "try a sample" button. The person, employers, school, links
 *       and numbers are all fictional, and it is uneven on purpose so the grader has both
 *       good and bad things to say.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Resume } from "../lib/resume/types";

export const SAMPLE_NAME = "sample: Mara Lindqvist";

export const SAMPLE_RESUME: Resume = {
  basics: {
    name: "Mara Lindqvist",
    label: "Backend Engineer",
    email: "mara.lindqvist@example.com",
    phone: "+1 555 010 0142",
    url: "https://maralindqvist.example",
    summary:
      "Backend engineer with four years of experience building payment and logistics services in Go and PostgreSQL. Passionate team player who is looking for a role with more ownership of system design.",
    location: { city: "Portland", region: "OR", countryCode: "US" },
    profiles: [
      { network: "GitHub", username: "maralindqvist", url: "https://github.com/maralindqvist" },
      {
        network: "LinkedIn",
        username: "maralindqvist",
        url: "https://www.linkedin.com/in/maralindqvist",
      },
    ],
  },
  work: [
    {
      name: "Harborline Freight",
      position: "Software Engineer II",
      location: "Portland, OR",
      startDate: "2023-03",
      highlights: [
        "Cut p95 latency of the shipment quote API from 840 ms to 210 ms by replacing per-request rate lookups with a cached pricing table",
        "Led the move of 14 cron jobs to a queue-based worker, which removed 3 recurring on-call pages a week",
        "Responsible for the carrier integrations service",
        "Helped with various improvements to the billing pipeline",
      ],
    },
    {
      name: "Tallgrass Payments",
      position: "Junior Software Engineer",
      location: "Remote",
      startDate: "2021-06",
      endDate: "2023-02",
      highlights: [
        "Built an idempotency layer for the refunds endpoint that stopped duplicate refunds, about 30 a month before the change",
        "Wrote the reconciliation report used by a 5-person finance team every morning",
        "Worked on bug fixes and utilized best practices to synergize with stakeholders",
      ],
    },
  ],
  education: [
    {
      institution: "Cascadia State University",
      area: "Computer Science",
      studyType: "BS",
      startDate: "2017-09",
      endDate: "2021-05",
    },
  ],
  skills: [
    { name: "Languages", keywords: ["Go", "Python", "SQL", "TypeScript"] },
    {
      name: "Infrastructure",
      keywords: ["PostgreSQL", "Redis", "Kafka", "Docker", "AWS", "Terraform"],
    },
    { name: "Practices", keywords: ["API design", "Observability", "On-call"] },
  ],
  projects: [
    {
      name: "ledgerlint",
      description: "Command-line checker for double-entry ledger files",
      url: "https://github.com/maralindqvist/ledgerlint",
      keywords: ["Go"],
      highlights: [
        "Parses 1M-line ledgers in under 2 seconds",
        "Used by 3 small bookkeeping teams",
      ],
    },
  ],
  meta: { dokimasia: { region: "us", docType: "resume" } },
};

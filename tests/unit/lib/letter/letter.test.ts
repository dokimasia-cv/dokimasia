/**
 * @file tests/unit/lib/letter/letter.test.ts
 * @desc Cover letter drafting and grading against a made-up resume and job.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import type { JobTarget } from "@/lib/jobs/types";
import { draftLetter } from "@/lib/letter/draft";
import { gradeLetter } from "@/lib/letter/grade";
import type { Resume } from "@/lib/resume/types";

// Made-up person and job.
const RESUME: Resume = {
  basics: { name: "Ada Example", label: "Backend Engineer | Payments" },
  work: [
    {
      name: "Example Pay",
      position: "Engineer",
      startDate: "2021-01",
      highlights: [
        "Built the refunds API in TypeScript",
        "Cut settlement time from 2 days to 4 hours with PostgreSQL partitioning",
      ],
    },
  ],
  skills: [{ name: "Languages", keywords: ["TypeScript", "PostgreSQL"] }],
};
const JOB: JobTarget = {
  title: "Backend Engineer",
  company: "Acme",
  req: { required: ["TypeScript", "PostgreSQL", "Kubernetes"], preferred: [] },
};
/**
 * List the ids of a letter score's findings.
 * @param s - a letter score
 * @returns finding ids
 */
const ids = (s: { findings: { id: string }[] }) => s.findings.map((f) => f.id);

describe("draft", () => {
  test("fills the slots from facts, proves skills the resume shows, leaves the rest blank", () => {
    const d = draftLetter(RESUME, JOB, "Jane Doe");
    expect(d.startsWith("Dear Jane Doe,")).toBe(true);
    expect(d).toContain("Backend Engineer role at Acme");
    expect(d).toContain("cut settlement time from 2 days to 4 hours");
    expect(d).not.toContain("Kubernetes");
    expect(d).toMatch(/\[One line on why/);
    expect(d.trim().endsWith("Ada Example")).toBe(true);
  });
  test("no manager: greets the company team", () => {
    expect(draftLetter(RESUME, JOB).startsWith("Hello Acme team,")).toBe(true);
  });
});

describe("related skills and spelling, shared with the resume grader", () => {
  const R: Resume = {
    basics: { name: "Ada", label: "Software Architecture | Payments" },
    work: [
      {
        name: "Example Pay",
        highlights: ["Architected the payout service on Bun, serving 2M requests a day"],
      },
    ],
  };
  const J: JobTarget = {
    title: "Engineer",
    company: "Acme",
    req: { required: ["Node.js"], preferred: [] },
  };

  test("a resume showing Bun drafts proof for Node.js, and the letter covers it via Bun", () => {
    const d = draftLetter(R, J);
    expect(d).toContain("(Bun, which carries over to Node.js)");
    expect(d).toContain("I am [what you do"); // a field name is not a job title
    const s = gradeLetter(d, R, J);
    expect(ids(s)).not.toContain("unbacked");
    expect(s.findings.find((f) => f.id === "skills")?.evidence).toBe("Node.js");
  });

  test("industry words the dictionary lacks are not typos", () => {
    const dict = (w: string) => !["fixd", "architected"].includes(w); // like the real en-US dictionary
    const s = gradeLetter("Hello Acme team, I architected things and fixd them.", R, J, dict);
    expect(s.findings.find((f) => f.id === "spelling")?.evidence).toBe("fixd");
  });
});

describe("grade", () => {
  test("a fresh draft is flagged for its blanks", () => {
    expect(ids(gradeLetter(draftLetter(RESUME, JOB), RESUME, JOB))).toContain("blank");
  });

  test("good letter beats a generic one", () => {
    const good = `Hello Acme team,\n\nI would like to apply for the Backend Engineer role at Acme. Your payouts product is the thing I want to work on next.\n\nAt Example Pay I cut settlement time from 2 days to 4 hours using PostgreSQL, and wrote the refunds service in TypeScript.\n\nCould we talk this week?\n\nThank you,\nAda`;
    const bad = `To whom it may concern,\n\nI am writing to apply for this job. I am a passionate team player. I know Kubernetes and Rust.\n\nRegards`;
    const g = gradeLetter(good, RESUME, JOB);
    const b = gradeLetter(bad, RESUME, JOB);
    expect(g.score).toBeGreaterThan(b.score + 30);
    expect(ids(g)).toEqual(expect.arrayContaining(["company", "role", "skills", "numbers", "ask"]));
    expect(ids(b)).toEqual(
      expect.arrayContaining(["no-company", "generic", "buzzwords", "unbacked", "no-numbers"]),
    );
    expect(b.findings.find((f) => f.id === "unbacked")?.evidence).toBe("Rust, Kubernetes");
  });

  test("pasting the resume is flagged", () => {
    const pasted =
      "Built the refunds API in TypeScript. Cut settlement time from 2 days to 4 hours with PostgreSQL partitioning.";
    expect(ids(gradeLetter(pasted, RESUME, JOB))).toContain("copied");
  });
});

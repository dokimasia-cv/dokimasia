/**
 * @file tests/unit/lib/portfolio/grade-linkedin.test.ts
 * @desc LinkedIn profile grading against the resume, including company name matching.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { gradeLinkedIn, sameCompany } from "@/lib/portfolio/grade-linkedin";
import type { Resume } from "@/lib/resume/types";

const NOW = new Date("2026-12-01");
/**
 * Grade a LinkedIn profile against a resume and list the finding ids.
 * @param p - the LinkedIn profile as a resume
 * @param r - the resume
 * @returns finding ids
 */
const ids = (p: Resume, r: Resume) => gradeLinkedIn(p, r, NOW).findings.map((f) => f.id);

const profile: Resume = {
  basics: {
    label: "Backend engineer, payments, TypeScript",
    summary: "word ".repeat(50),
    profiles: [{ network: "LinkedIn", username: "ada" }],
  },
  work: [
    {
      name: "Example Pay Inc.",
      position: "Senior Engineer",
      startDate: "2024-01",
      summary: "Ledger.",
    },
    {
      name: "Tiny Startup",
      position: "Intern",
      startDate: "2020-06",
      endDate: "2020-08",
      summary: "APIs.",
    },
  ],
  skills: [{ name: "TypeScript" }],
};

describe("LinkedIn check", () => {
  test("a resume that matches the profile", () => {
    const resume: Resume = {
      basics: {},
      work: [{ name: "Example Pay", position: "Senior Engineer", startDate: "2024-02" }],
    };
    expect(ids(profile, resume)).toContain("consistent");
    expect(ids(profile, resume)).not.toContain("date-mismatch");
  });

  test("a role missing from LinkedIn, moved dates and a bigger title are caught", () => {
    const resume: Resume = {
      basics: {},
      work: [
        { name: "Example Pay", position: "Staff Engineer", startDate: "2023-01" },
        { name: "Ghost Corp", position: "CTO", startDate: "2019-01", endDate: "2020-01" },
      ],
    };
    expect(ids(profile, resume)).toEqual(
      expect.arrayContaining(["missing-roles", "date-mismatch", "title-mismatch"]),
    );
  });

  test("a resume that says current for a job LinkedIn says ended", () => {
    const resume: Resume = { basics: {}, work: [{ name: "Tiny Startup", startDate: "2020-06" }] };
    expect(ids(profile, resume)).toContain("date-mismatch");
  });

  test("a stale profile with a one-word headline and a default URL", () => {
    const stale: Resume = {
      basics: {
        label: "hello",
        profiles: [{ network: "LinkedIn", username: "ada-lovelace-4b1a2c3d" }],
      },
      work: [{ name: "Old Co", position: "Dev", startDate: "2019-01", endDate: "2023-03" }],
    };
    expect(ids(stale, { basics: {} })).toEqual(
      expect.arrayContaining(["short-headline", "default-url", "stale", "bare-roles", "no-about"]),
    );
  });
});

test("company names match across case, parentheticals, domains and typos", () => {
  expect(sameCompany("Cerberus (cps.sh)", "CERBERUS")).toBe(true);
  expect(sameCompany("Example Holdings", "Example Holdings")).toBe(true);
  expect(sameCompany("Threatnet", "threatnet")).toBe(true);
  expect(sameCompany("Acme, Inc.", "acme.io")).toBe(false);
  expect(sameCompany("Example Holdngs", "Example Holdings")).toBe(true);
  expect(sameCompany("Stripe", "Shopify")).toBe(false);
  const profileRoles: Resume = {
    basics: {},
    work: [
      { name: "CERBERUS", startDate: "2025-04" },
      { name: "Example Holdings", startDate: "2024-03" },
      { name: "threatnet", startDate: "2021-03", endDate: "2023-03" },
    ],
  };
  const resume: Resume = {
    basics: {},
    work: [
      { name: "Cerberus (cps.sh)", startDate: "2025-04" },
      { name: "Example Holdings", startDate: "2024-03" },
      { name: "Threatnet", startDate: "2021-03", endDate: "2023-03" },
    ],
  };
  expect(ids(profileRoles, resume)).not.toContain("missing-roles");
});

describe("LinkedIn rubric", () => {
  test("rubric: title-only headline, weak About opening, duty bullets, no email", () => {
    const p: Resume = {
      basics: {
        name: "Ada Lovelace",
        label: "Senior Engineer",
        summary: `Ada is a passionate engineer. ${"word ".repeat(300)}`,
      },
      work: [
        {
          name: "Example Pay",
          position: "Senior Engineer",
          startDate: "2024-01",
          highlights: ["Responsible for the ledger", "Worked on payouts"],
        },
        {
          name: "Old Co",
          position: "Dev",
          startDate: "2010-01",
          endDate: "2014-01",
          highlights: ["Built a thing", "Built another"],
        },
      ],
    };
    expect(ids(p, { basics: {} })).toEqual(
      expect.arrayContaining([
        "title-headline",
        "weak-about-open",
        "long-about",
        "duty-bullets",
        "old-detail",
        "no-email",
      ]),
    );
  });

  test("rubric: proof in headline, About and roles, plus an email", () => {
    const p: Resume = {
      basics: {
        label: "Payments backend for 40 fintechs, cut settlement time 3x",
        summary: "Your payouts fail at month end. I fix that: 12 teams moved to a new ledger.",
        email: "ada@example.com",
      },
      work: [
        {
          name: "Example Pay",
          position: "Senior Engineer",
          startDate: "2024-01",
          highlights: ["Cut failed payouts 80%"],
        },
      ],
    };
    const got = ids(p, { basics: {} });
    expect(got).toEqual(
      expect.arrayContaining(["headline-proof", "about-proof", "measured", "email"]),
    );
    expect(got).not.toContain("duty-bullets");
    expect(got).not.toContain("weak-about-open");
  });
});

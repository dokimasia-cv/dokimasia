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

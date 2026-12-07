/**
 * @file tests/unit/lib/jobs/best-fits.test.ts
 * @desc Ranking job listings by how well a resume covers their required skills.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { english } from "@/i18n/english";
import { buildContext } from "@/lib/grade/context";
import { bestFits } from "@/lib/jobs/best-fits";
import { skillCredit } from "@/lib/jobs/match";
import type { JobListing } from "@/lib/jobs/types";

/**
 * Build a job listing that requires the given skills.
 * @param id - listing id
 * @param required - required skills
 * @returns a JobListing
 */
const job = (id: string, required: string[]): JobListing => ({
  id,
  company: "Acme",
  title: "Engineer",
  source: "greenhouse",
  req: { required, preferred: [] },
});

test("ranks listings (skipping ones that name under two skills) by match and names the missing required skills", () => {
  const resume = {
    basics: { name: "Jane" },
    work: [
      {
        name: "Co",
        position: "Engineer",
        startDate: "2020-01",
        highlights: ["Built services in Go and PostgreSQL"],
      },
    ],
  };
  const fits = bestFits(resume, { region: "us", docType: "resume" }, [
    job("java", ["Java", "Spring"]),
    job("go", ["Go", "PostgreSQL"]),
    job("half", ["Go", "Rust"]),
    job("vague", ["Go"]),
  ]);
  expect(fits.map((f) => f.listing.id)).toEqual(["go", "half", "java"]);
  expect(fits[0].missing).toEqual([]);
  expect(fits[1].missing).toEqual(["Rust"]);
});

test("a high score still says what it lacks", () => {
  const resume = {
    basics: { name: "Jane" },
    work: [
      {
        name: "Co",
        position: "Engineer",
        startDate: "2023-01",
        highlights: ["Built services in Go and PostgreSQL"],
      },
    ],
  };
  const l: JobListing = {
    id: "x",
    company: "Acme",
    title: "Engineer",
    source: "greenhouse",
    req: { required: ["Go", "PostgreSQL"], preferred: ["Kafka"], years: 6 },
  };
  const [fit] = bestFits(resume, { region: "us", docType: "resume", today: "2026-12" }, [l]);
  expect(fit.gaps.map(english)).toContain("nice-to-have Kafka");
});

test("a related skill counts, and says through what", () => {
  const ctx = buildContext(
    {
      basics: {},
      work: [{ name: "Co", position: "Engineer", highlights: ["Built the API on Bun"] }],
    },
    { region: "us", docType: "resume" },
  );
  expect(skillCredit(ctx, "Node.js")).toEqual({ credit: 0.8, inBody: false, via: "Bun" });
});

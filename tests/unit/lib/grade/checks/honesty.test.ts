/**
 * @file tests/unit/lib/grade/checks/honesty.test.ts
 * @desc Honesty checks: implausible claims and certifications.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { implausible } from "@/lib/grade/rules/larp";
import { find, job, resume, US } from "./helpers";

describe("honesty", () => {
  test("impossible and unbelievable figures", () => {
    expect(implausible("Reduced page load time by 150%")).toBeDefined();
    expect(implausible("Grew signups 2,000% in a year")).toBeDefined();
    expect(implausible("Made the importer 500x faster")).toBeDefined();
    expect(implausible("Reduced page load time by 45% and raised conversion 12%")).toBeUndefined();
    expect(implausible("Increased coverage to 100% across 40 services")).toBeUndefined();
  });
  test("an impossible figure is scored once, not also as a missing baseline", () => {
    const r = grade(
      resume({ work: [job(["Reduced page load time by 150% for the dashboard"])] }),
      US,
    );
    expect(r.larp.findings.map((f) => f.id)).toContain("implausible-metric");
    expect(r.larp.findings.map((f) => f.id)).not.toContain("no-baseline");
  });
  test("the same percentage in three bullets", () => {
    const bullets = [
      "Cut build time by 30% with caching",
      "Raised test coverage by 30% in a quarter",
      "Reduced error rate by 30% after the rewrite",
    ];
    expect(find(resume({ work: [job(bullets)] }), "metric-reused")?.evidence).toBe(
      "30% in 3 bullets",
    );
    expect(find(resume({ work: [job(bullets.slice(0, 2))] }), "metric-reused")).toBeUndefined();
  });
});

describe("certs", () => {
  const cert = (name: string, date?: string, issuer = "CompTIA") => ({ name, issuer, date });
  test("lapsed cert is flagged; renewed, never-expiring or current ones aren't", () => {
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2021-03")] }), "cert-expired")?.paths,
    ).toEqual(["certificates[0]"]);
    expect(
      find(
        resume({ certificates: [cert("CompTIA Security+", "2021-03 (renewed 2024)")] }),
        "cert-expired",
      ),
    ).toBeUndefined();
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2024-03")] }), "cert-expired"),
    ).toBeUndefined();
    expect(
      find(
        resume({ certificates: [cert("Certified Internal Auditor", "2015", "IIA")] }),
        "cert-expired",
      ),
    ).toBeUndefined();
  });
  test("missing issuer or date", () => {
    expect(
      find(resume({ certificates: [{ name: "CompTIA Security+" }] }), "cert-undated"),
    ).toBeDefined();
    expect(
      find(resume({ certificates: [cert("CompTIA Security+", "2025-01")] }), "cert-undated"),
    ).toBeUndefined();
  });
  test("in progress needs a date", () => {
    expect(
      find(resume({ certificates: [{ name: "CKA (in progress)" }] }), "cert-in-progress"),
    ).toBeDefined();
    expect(
      find(
        resume({ certificates: [{ name: "CKA (in progress)", date: "2027-02" }] }),
        "cert-in-progress",
      ),
    ).toBeUndefined();
    expect(
      find(resume({ certificates: [{ name: "CKA (in progress)" }] }), "cert-undated"),
    ).toBeUndefined();
  });
  test("required cert low on an early-career resume", () => {
    const r = resume({
      work: [job(["Ran the help desk"])],
      education: [{ institution: "MSJC" }],
      skills: [{ name: "Linux" }],
      certificates: [cert("CompTIA Security+", "2025-01")],
    });
    const early = { ...US, stage: "early" as const };
    expect(find(r, "cert-buried", early)).toBeDefined();
    expect(
      find(
        { ...r, meta: { dokimasia: { sectionOrder: ["certificates", "work"] } } },
        "cert-buried",
        early,
      ),
    ).toBeUndefined();
    expect(find(r, "cert-buried", { ...US, stage: "experienced" })).toBeUndefined();
  });
});

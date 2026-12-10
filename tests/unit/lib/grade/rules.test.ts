/**
 * @file tests/unit/lib/grade/rules.test.ts
 * @desc Grading rules run against small made-up resumes, including career stage detection.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { detectStage } from "@/lib/grade/stage";
import type { GradeOptions, GradeResult, LayoutFacts } from "@/lib/grade/types";
import type { Resume, Work } from "@/lib/resume/types";

const US: GradeOptions = { region: "us", docType: "resume", now: 2026 };
const LAYOUT: LayoutFacts = {
  pages: 1,
  columns: false,
  contactInMargin: false,
  imageOnly: false,
  hasPhoto: false,
};

/**
 * Build a resume with the given jobs.
 * @param work - work entries
 * @param extra - fields merged over the defaults
 * @returns a Resume
 */
const withWork = (work: Work[], extra: Partial<Resume> = {}): Resume => {
  return { basics: { name: "Jane", email: "jane@gmail.com" }, work, ...extra };
};

/**
 * Collect the ids of every finding and flag in a grade result.
 * @param r - grade result
 * @returns finding ids
 */
const ids = (r: GradeResult): string[] => {
  return [r.ats, r.professionalism, r.personality, r.hirability, r.larp]
    .flatMap((s) => s?.findings ?? [])
    .concat(r.flags)
    .map((f) => f.id);
};

/**
 * Build a work entry at a made-up company with the given bullets.
 * @param highlights - the bullets
 * @param extra - fields that override the defaults
 * @returns a Work entry
 */
const job = (highlights: string[], extra: Partial<Work> = {}): Work => ({
  name: "Acme",
  position: "Engineer",
  startDate: "2022-01",
  endDate: "2024-01",
  highlights,
  ...extra,
});

describe("stage", () => {
  test("8+ years is experienced", () => {
    expect(detectStage(withWork([job([], { startDate: "2015-01" })]), 2026)).toBe("experienced");
  });
  test("current education is student", () => {
    expect(
      detectStage(
        { basics: {}, education: [{ institution: "MSJC", startDate: "2024", endDate: "2027" }] },
        2026,
      ),
    ).toBe("student");
  });
});

describe("bullets", () => {
  test("number plus method counts as XYZ", () => {
    const r = grade(withWork([job(["Cut API latency 40% by adding Redis caching"])]), US);
    expect(r.hirability.findings.find((f) => f.id === "xyz")?.evidence).toMatchObject({
      values: { xyz: 1 },
    });
  });
  test("weak opener flagged, strong opener not", () => {
    expect(
      ids(grade(withWork([job(["Responsible for the billing service and its tests"])]), US)),
    ).toContain("weak-opener");
    expect(
      ids(grade(withWork([job(["Rebuilt the billing service and its test suite"])]), US)),
    ).not.toContain("weak-opener");
  });
  test("passive voice flagged, adjective participle not", () => {
    expect(
      ids(grade(withWork([job(["The deploy pipeline was rewritten in Go last year"])]), US)),
    ).toContain("passive");
    expect(
      ids(grade(withWork([job(["Was involved deeply in the payments roadmap work"])]), US)),
    ).not.toContain("passive");
  });
  test("present tense in an ended role, but not in the current role", () => {
    expect(
      ids(grade(withWork([job(["Build internal tools for the support team daily"])]), US)),
    ).toContain("tense-mixed");
    expect(
      ids(
        grade(
          withWork([
            job(["Build internal tools for the support team daily"], { endDate: undefined }),
          ]),
          US,
        ),
      ),
    ).not.toContain("tense-mixed");
  });
  test("percent without baseline vs with timeframe", () => {
    expect(
      ids(grade(withWork([job(["Improved page performance by 40% for the main dashboard"])]), US)),
    ).toContain("no-baseline");
    expect(
      ids(
        grade(
          withWork([job(["Improved page performance by 40% in 3 weeks for the dashboard"])]),
          US,
        ),
      ),
    ).not.toContain("no-baseline");
  });
  test("a percent that is a level or a rank needs no baseline", () => {
    for (const line of [
      "Kept a 94% patient satisfaction score across 32 beds",
      "Ran the billing service at 99.97% uptime",
      "Paper accepted at NeurIPS, top 5% of submissions",
    ])
      expect(ids(grade(withWork([job([line])]), US))).not.toContain("no-baseline");
  });
});

describe("spelling", () => {
  const resume = withWork([
    job(["Shipped a Next.js dashboard with gRPC and k8s, so users recieve alerts"]),
  ]);
  test("flags typos, not tech terms", () => {
    const known = new Set(["shipped", "with", "users", "alerts", "receive"]);
    const r = grade(resume, { ...US, spell: (w) => known.has(w.toLowerCase()) });
    expect(r.professionalism.findings.find((f) => f.id === "typo")?.evidence).toBe("recieve");
  });
  test("skips when no checker is loaded", () => {
    expect(ids(grade(resume, US))).not.toContain("typo");
  });
  test("mixed US and UK spelling", () => {
    expect(
      ids(grade(withWork([job(["Optimized the colour pipeline for the analytics team"])]), US)),
    ).toContain("spelling-variant");
  });
});

describe("larp and integrity", () => {
  test("senior title, short tenure, no scope", () => {
    const r = grade(
      withWork([
        job(["Wrote features for the web app every sprint"], {
          position: "Senior Engineer",
          startDate: "2025-01",
          endDate: undefined,
        }),
      ]),
      US,
    );
    expect(ids(r)).toContain("title-scope");
  });
  test("founder with nothing checkable vs with domain", () => {
    expect(
      ids(
        grade(withWork([{ name: "Self-employed", position: "Founder", startDate: "2024-01" }]), US),
      ),
    ).toContain("founder-entity");
    expect(
      ids(
        grade(
          withWork([
            {
              name: "Haruhime",
              position: "Founder",
              startDate: "2024-01",
              url: "https://haruhime.moe",
            },
          ]),
          US,
        ),
      ),
    ).not.toContain("founder-entity");
  });
  test("tutorial clone without users", () => {
    const r = grade(
      withWork([], {
        projects: [{ name: "Netflix clone", description: "A Netflix clone in React" }],
      }),
      US,
    );
    expect(ids(r)).toContain("tutorial-clone");
  });
  test("standalone soft skills", () => {
    expect(
      ids(grade(withWork([], { skills: [{ keywords: ["Team player", "TypeScript"] }] }), US)),
    ).toContain("soft-standalone");
  });
  test("hidden text hits ATS and flags", () => {
    const r = grade(withWork([]), { ...US, layout: { ...LAYOUT, tinyText: 5 } });
    expect(ids(r).filter((i) => i === "hidden-text")).toHaveLength(2);
  });
  test("AI tell needs several signals", () => {
    const even = Array.from(
      { length: 5 },
      () => "Spearheaded robust seamless platform work across the whole company",
    );
    expect(ids(grade(withWork([job(even)]), US))).toContain("ai-tell");
    expect(
      ids(grade(withWork([job(["Spearheaded the move to Postgres for the billing team"])]), US)),
    ).not.toContain("ai-tell");
  });
});

describe("regions and education", () => {
  test("US early career gets one page, experienced gets two", () => {
    const early = grade(withWork([job([], { startDate: "2024-01" })]), {
      ...US,
      layout: { ...LAYOUT, pages: 2 },
    });
    const senior = grade(withWork([job([], { startDate: "2012-01" })]), {
      ...US,
      layout: { ...LAYOUT, pages: 2 },
    });
    expect(ids(early)).toContain("length");
    expect(ids(senior)).not.toContain("length");
  });
  test.each(["fr", "dach"] as const)("%s CV without a photo loses points", (region) => {
    const r = grade(withWork([]), { region, docType: "cv", now: 2026, layout: LAYOUT });
    expect(r.professionalism.findings.map((f) => f.id)).toContain("photo-expected");
  });
  test("low GPA is a tip", () => {
    const r = grade(
      {
        basics: {},
        education: [{ institution: "X", score: "3.1", startDate: "2024", endDate: "2027" }],
      },
      US,
    );
    expect(ids(r)).toContain("gpa");
  });
});

describe("field fixtures", () => {
  const load = (name: string) =>
    JSON.parse(readFileSync(`tests/fixtures/fields/${name}.json`, "utf8")) as Resume;
  test("free-text skills never count as unused", () => {
    for (const name of ["nurse", "accountant"])
      expect(ids(grade(load(name), US))).not.toContain("unused-skills");
  });
  test("verbs from outside software count as action verbs", () => {
    for (const name of ["nurse", "accountant"])
      expect(ids(grade(load(name), US))).toContain("action-verbs");
  });
});

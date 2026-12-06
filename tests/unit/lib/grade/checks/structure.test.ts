/**
 * @file tests/unit/lib/grade/checks/structure.test.ts
 * @desc Structure checks: section order, consistency, balance between sections and the summary.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { readScore } from "@/lib/grade/rules/impact";
import { all, find, job, resume, US } from "./helpers";

describe("structure and consistency", () => {
  test("education above experience counts once there is real work history", () => {
    const meta = { dokimasia: { sectionOrder: ["education", "work"] as ("education" | "work")[] } };
    const work = [
      job([], { startDate: "2023-01" }),
      job([], { name: "Globex", startDate: "2020-01", endDate: "2022-12" }),
    ];
    expect(find(resume({ work, meta }), "section-order")?.fix).toBe("experience-first");
    expect(
      find(
        resume({ work, meta: { dokimasia: { sectionOrder: ["work", "education"] } } }),
        "section-order",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          work,
          meta,
          education: [{ institution: "State University", startDate: "2024", endDate: "2028" }],
        }),
        "section-order",
      ),
    ).toBeUndefined();
  });
  test("word count stands in for pages when there is no PDF", () => {
    const long = Array.from({ length: 5 }, () =>
      Array.from({ length: 150 }, () => "word").join(" "),
    );
    expect(
      find(resume({ work: [job(long, { startDate: "2023-01" })] }), "length-words"),
    ).toBeDefined();
    expect(find(resume({ work: [job(["Built things"])] }), "thin")).toBeDefined();
  });
  test("empty entries are scored from JSON and only noted from a PDF", () => {
    const r = resume({ work: [{ startDate: "2022-01" }] });
    expect(find(r, "empty-entry")?.delta).toBeLessThan(0);
    expect(
      find(r, "empty-entry", {
        ...US,
        layout: {
          pages: 1,
          columns: false,
          contactInMargin: false,
          imageOnly: false,
          hasPhoto: false,
        },
      })?.delta,
    ).toBe(0);
  });
  test("project with no stack named", () => {
    expect(
      find(
        resume({
          projects: [
            {
              name: "Budget tracker",
              description: "A tool that tracks monthly spending for families",
            },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeDefined();
    expect(
      find(
        resume({
          projects: [
            { name: "Budget tracker", description: "A React app that tracks monthly spending" },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          projects: [
            {
              name: "Budget tracker",
              keywords: ["Elm"],
              description: "Tracks monthly spending for families",
            },
          ],
        }),
        "project-no-tech",
      ),
    ).toBeUndefined();
  });
  test("high school next to a degree", () => {
    const uni = { institution: "State University", studyType: "BSc" };
    expect(
      find(resume({ education: [uni, { institution: "Springfield High School" }] }), "high-school")
        ?.path,
    ).toBe("education[1]");
    expect(
      find(resume({ education: [{ institution: "Springfield High School" }] }), "high-school"),
    ).toBeUndefined();
  });
  test("grades on several scales", () => {
    expect(readScore("3.2")?.strong).toBe(false);
    expect(readScore("3.8/4.0")?.strong).toBe(true);
    expect(readScore("8.1/10")?.strong).toBe(true);
    expect(readScore("6.9 / 10")?.strong).toBe(false);
    expect(readScore("First Class Honours")?.strong).toBe(true);
    expect(readScore("2:2")?.strong).toBe(false);
    expect(readScore("82%")?.strong).toBe(true);
    expect(readScore("Dean's list")).toBeUndefined();
  });
  test("mixed title capitalisation, but not an all-lowercase style", () => {
    const mixed = [
      job([], { position: "Software Engineer" }),
      job([], { position: "software engineer", name: "Globex" }),
    ];
    expect(find(resume({ work: mixed }), "title-case")?.paths).toEqual(["work[1].position"]);
    expect(
      find(
        resume({ work: mixed.map((w) => ({ ...w, position: "software engineer" })) }),
        "title-case",
      ),
    ).toBeUndefined();
    expect(
      find(
        resume({
          work: [
            job([], { position: "VP of Engineering" }),
            job([], { position: "iOS Developer", name: "Globex" }),
          ],
        }),
        "title-case",
      ),
    ).toBeUndefined();
  });
  test("mixed location formats", () => {
    const at = (location: string, name: string) => job([], { location, name });
    expect(
      find(
        resume({
          work: [at("Austin, TX", "A"), at("Seattle, Washington", "B"), at("Denver, CO", "C")],
        }),
        "location-format",
      )?.evidence,
    ).toBe("Seattle, Washington");
    expect(
      find(resume({ work: [at("Austin, TX", "A"), at("Remote", "B")] }), "location-format"),
    ).toBeUndefined();
  });
  test("hidden characters", () => {
    const f = find(
      resume({ work: [job(["Built the pro​file page and the ofﬁce map"])] }),
      "odd-chars",
    );
    expect(f?.evidence).toBe("zero-width character, ligature");
    expect(f?.fix).toBe("clean-text");
  });
});

describe("balance", () => {
  // A clean, ordinary resume must not lose points to the mechanical checks.
  test("a tidy resume triggers none of the new penalties", () => {
    const r = grade(
      {
        basics: {
          name: "Jane Doe",
          label: "Backend Engineer",
          email: "jane@janedoe.dev",
          phone: "+1 555 010 0199",
          url: "https://janedoe.dev",
          location: { address: "Austin, TX" },
          profiles: [
            { network: "GitHub", url: "https://github.com/janedoe" },
            { network: "LinkedIn", url: "https://linkedin.com/in/janedoe" },
          ],
        },
        work: [
          job(
            [
              "Cut API latency by 40% in 3 months by adding Redis caching",
              "Led a team of 4 engineers through the move to PostgreSQL",
              "Built a Go service that handles 2M requests per day",
            ],
            {
              position: "Senior Engineer",
              startDate: "2022-02",
              endDate: undefined,
              location: "Austin, TX",
            },
          ),
          job(
            [
              "Shipped the billing rewrite in Python for 300 customers",
              "Wrote the on-call runbook used by 3 teams",
              "Reduced deploy time from 30 minutes to 5 with Docker",
            ],
            { name: "Globex", startDate: "2018-06", endDate: "2022-01", location: "Denver, CO" },
          ),
        ],
        education: [
          {
            institution: "State University",
            studyType: "BSc",
            area: "Computer Science",
            startDate: "2014",
            endDate: "2018",
          },
        ],
        skills: [
          { name: "Languages", keywords: ["Go", "Python", "SQL"] },
          { name: "Tools", keywords: ["Redis", "PostgreSQL", "Docker"] },
        ],
        meta: { dokimasia: { sectionOrder: ["work", "skills", "education"] } },
      },
      US,
    );
    const added = [
      "date-format",
      "date-order",
      "date-future",
      "chronology",
      "email-syntax",
      "phone-format",
      "url-malformed",
      "url-http",
      "profile-shape",
      "duplicate-link",
      "street-address",
      "gerund-opener",
      "bullets-few",
      "bullets-many",
      "trailing-period",
      "filler",
      "duplicate-bullet",
      "skill-bars",
      "trivial-skill",
      "skill-casing",
      "skill-duplicate",
      "section-order",
      "length-words",
      "thin",
      "empty-entry",
      "high-school",
      "title-case",
      "location-format",
      "odd-chars",
      "implausible-metric",
      "metric-reused",
      "overlap",
      "multi-present",
      "timeline",
      "gap",
    ];
    expect(
      all(r)
        .map((f) => f.id)
        .filter((id) => added.includes(id)),
    ).toEqual([]);
  });
});

describe("summary on a CV", () => {
  const cv = { ...US, docType: "cv" as const };
  const ids = (summary?: string) =>
    grade(resume({ basics: { name: "Jo", summary } }), cv).personality.findings.map((f) => f.id);
  test("missing, objective, buzzwords; a concrete summary fires none", () => {
    expect(ids()).toContain("summary-missing");
    expect(ids("Seeking a challenging position where I can grow.")).toContain("objective");
    expect(ids("Passionate, results-driven and dynamic engineer.")).toContain("summary-buzz");
    const good = ids("Builds payment APIs in Go for 40 merchants at Acme.");
    for (const id of ["summary-missing", "objective", "summary-buzz"])
      expect(good).not.toContain(id);
  });
});

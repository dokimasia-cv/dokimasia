/**
 * @file tests/unit/lib/grade/checks/skills.test.ts
 * @desc Skill checks: casing, grouping and skill lists that claim more than the resume shows.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { canonicalSkill, casingHits } from "@/lib/grade/casing";
import type { Resume } from "@/lib/resume/types";
import { find, job, resume, US } from "./helpers";

describe("skills", () => {
  const skills = (...keywords: string[]) => resume({ skills: [{ name: "Tools", keywords }] });
  test("casing in the skills list and in bullets", () => {
    const f = find(skills("javascript", "Github", "Python"), "skill-casing");
    expect(f?.evidence).toBe("javascript -> JavaScript, Github -> GitHub");
    expect(f?.fix).toBe("tech-casing");
    expect(
      find(skills("JavaScript", "GitHub", "pandas", "Reverse engineering"), "skill-casing"),
    ).toBeUndefined();
    expect(casingHits("Moved the Typescript API to postgresql and Mongodb")).toEqual([
      { from: "Typescript", to: "TypeScript" },
      { from: "postgresql", to: "PostgreSQL" },
      { from: "Mongodb", to: "MongoDB" },
    ]);
  });
  test("casing leaves ordinary words, file names and shouted headings alone", () => {
    expect(
      casingHits(
        "Took a rest, then went to express interest in the spring; see main.css and JAVASCRIPT",
      ),
    ).toEqual([]);
    expect(canonicalSkill("go")).toBe("Go");
    expect(canonicalSkill("LATEX")).toBeUndefined();
  });
  test("self-rated levels", () => {
    expect(
      find(
        resume({
          skills: [
            { name: "Python", level: "Expert" },
            { name: "Go", level: "Advanced" },
          ],
        }),
        "skill-bars",
      ),
    ).toBeDefined();
    expect(find(skills("Python (Advanced)", "Go 4/5"), "skill-bars")).toBeDefined();
    expect(find(skills("Python", "Go"), "skill-bars")).toBeUndefined();
  });
  test("trivial and duplicate skills", () => {
    expect(find(skills("Microsoft Word", "Python", "Email"), "trivial-skill")?.evidence).toBe(
      "Microsoft Word, Email",
    );
    expect(find(skills("Python", "Go", "python"), "skill-duplicate")?.fix).toBe("dedupe-skills");
    expect(find(skills("Python", "Go"), "skill-duplicate")).toBeUndefined();
  });
  test("tool used in a bullet but not listed is a tip with no points", () => {
    const r = resume({
      work: [job(["Moved session storage to Redis and cut p95 latency by 30%"])],
      skills: [{ keywords: ["Python"] }],
    });
    const f = find(r, "missing-skill");
    expect(f?.evidence).toBe("Redis");
    expect(f?.delta).toBe(0);
  });
});

describe("larp skills", () => {
  const larp = (skills: Resume["skills"]) =>
    grade(resume({ skills }), US).larp.findings.map((f) => f.id);
  const ids4 = ["expert-everything", "skill-count", "scattered", "soft-heavy"];
  test("a normal skills list fires none", () => {
    const got = larp([{ keywords: ["TypeScript", "React", "Node.js", "SQL"] }]);
    for (const id of ids4) expect(got).not.toContain(id);
  });
  test("expert on five skills, not four", () => {
    const rated = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ name: `Skill${i}`, level: "Expert" }));
    expect(larp(rated(5))).toContain("expert-everything");
    expect(larp(rated(4))).not.toContain("expert-everything");
  });
  test("thirty skills, not ten", () => {
    const n = (k: number) => [{ keywords: Array.from({ length: k }, (_, i) => `Skill${i}`) }];
    expect(larp(n(30))).toContain("skill-count");
    expect(larp(n(10))).not.toContain("skill-count");
  });
  test("five unrelated specialties", () => {
    expect(larp([{ keywords: ["React", "Node.js", "SQL", "TensorFlow", "OAuth"] }])).toContain(
      "scattered",
    );
  });
  test("more soft than hard skills", () => {
    const soft = ["Communication", "Teamwork", "Leadership", "Creativity", "Adaptability"];
    expect(larp([{ keywords: [...soft, "TypeScript"] }])).toContain("soft-heavy");
    expect(
      larp([{ keywords: [...soft, "TypeScript", "Go", "SQL", "React", "Docker"] }]),
    ).not.toContain("soft-heavy");
  });
});

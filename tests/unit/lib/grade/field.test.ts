/**
 * @file tests/unit/lib/grade/field.test.ts
 * @desc Field profiles: detection, software-only wins turned off, and 100 still reachable.
 * @author David @dvhsh (https://dvh.sh)
 * @created Thu Dec 10, 2026
 * @modified Thu Dec 10, 2026
 */
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { SAMPLE_RESUME } from "@/data/sample-resume";
import { grade } from "@/lib/grade";
import { pathTo100 } from "@/lib/grade/path";
import type { GradeOptions } from "@/lib/grade/types";
import type { Resume } from "@/lib/resume/types";

const load = (name: string) =>
  JSON.parse(readFileSync(`tests/fixtures/fields/${name}.json`, "utf8")) as Resume;
const US = { region: "us", docType: "resume", now: 2026, today: "2026-12" } as GradeOptions;

test("detects the field from titles, and defaults to software", () => {
  expect(grade(SAMPLE_RESUME, US).field).toBe("software");
  expect(grade(load("nurse"), US).field).toBe("general");
  expect(grade(load("accountant"), US).field).toBe("general");
  expect(grade(load("designer"), US).field).toBe("design");
  expect(grade({ basics: { name: "Jane" } }, US).field).toBe("software");
});

test("a general resume reaches 100 professionalism without a website or GitHub", () => {
  const r = grade(load("accountant"), US);
  expect(r.professionalism.score).toBe(100);
  expect(grade(load("accountant"), { ...US, field: "software" }).professionalism.score).toBe(88);
});

test("software-only wins stay listed at 0 points, and the path never asks for them", () => {
  const r = grade(
    { ...load("nurse"), basics: { ...load("nurse").basics, url: "https://x.example" } },
    US,
  );
  expect(r.professionalism.findings.find((f) => f.id === "website")?.delta).toBe(0);
  const steps = pathTo100(r, "resume").flatMap((p) => p.steps.map((s) => JSON.stringify(s.text)));
  for (const id of ["website", "projects", "links", "live-links", "email-matches-site"])
    expect(steps.some((s) => s.includes(`wins.${id}"`))).toBe(false);
});

test("design counts Dribbble as a profile", () => {
  const r = grade(load("designer"), US);
  expect(r.professionalism.findings.find((f) => f.id === "profiles")?.delta).toBe(6);
});

const STUDENT: Resume = {
  basics: { name: "Sam Lee", label: "Software Engineering Student" },
  education: [{ institution: "State University", studyType: "BS", area: "CS", endDate: "2028" }],
  work: [{ position: "Cashier", name: "Corner Cafe", startDate: "2025-06" }],
  volunteer: [
    { position: "Treasurer", organization: "Robotics Club", startDate: "2025-09" },
    { position: "Tutor", organization: "City Library", startDate: "2024" },
    { position: "Captain", organization: "Varsity Soccer", startDate: "2024" },
  ],
};

test("a student's roles are a second route to the project points, never a lower score", () => {
  const opts = { ...US, stage: "student" } as GradeOptions;
  const r = grade(STUDENT, opts);
  // Three roles and a leadership role match three projects and links.
  expect(r.personality.findings.find((f) => f.id === "student-roles")).toBeDefined();
  const withProjects = grade(
    {
      ...STUDENT,
      projects: ["a", "b", "c"].map((name) => ({ name, url: `https://${name}.example` })),
    },
    opts,
  );
  expect(withProjects.personality.findings.find((f) => f.id === "student-roles")).toBeUndefined();
  expect(withProjects.personality.score).toBe(r.personality.score);
  const experienced = grade(STUDENT, { ...opts, stage: "experienced" });
  expect(experienced.personality.score).toBeLessThan(r.personality.score);
  expect(
    pathTo100(r, "resume").find((p) => p.key === "personality")?.steps ?? [],
  ).not.toContainEqual(
    expect.objectContaining({ text: expect.objectContaining({ key: "grade.path.wins.links" }) }),
  );
});

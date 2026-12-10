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

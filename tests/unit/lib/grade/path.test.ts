/**
 * @file tests/unit/lib/grade/path.test.ts
 * @desc The path to 100: steps cover the whole gap of every score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { SAMPLE_RESUME } from "@/data/sample-resume";
import { grade } from "@/lib/grade";
import { pathTo100 } from "@/lib/grade/path";

const opts = { region: "us", docType: "resume", today: "2026-12" } as const;

test("the steps cover the whole gap of every score", () => {
  for (const resume of [SAMPLE_RESUME, { basics: { name: "Ada" } }]) {
    for (const p of pathTo100(grade(resume, opts), "resume")) {
      const gain = p.steps.reduce((n, s) => n + s.gain, 0);
      expect(gain).toBeGreaterThanOrEqual(Math.abs(p.target - p.score) - 0.5);
    }
  }
});

test("an unearned win becomes a step, an earned one does not", () => {
  const bare = pathTo100(
    grade({ basics: { name: "Ada", email: "ada@gmail.com" } }, opts),
    "resume",
  );
  const steps = bare.find((p) => p.key === "professionalism")!.steps.map((s) => s.text);
  expect(steps).toContainEqual({ key: "grade.path.wins.website" });
  const site = pathTo100(
    grade({ basics: { name: "Ada", email: "ada@gmail.com", url: "https://ada.dev" } }, opts),
    "resume",
  );
  expect(
    site
      .find((p) => p.key === "professionalism")!
      .steps.some((s) => typeof s.text === "object" && s.text.key === "grade.path.wins.website"),
  ).toBe(false);
});

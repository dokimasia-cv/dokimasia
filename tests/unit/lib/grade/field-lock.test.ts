/**
 * @file tests/unit/lib/grade/field-lock.test.ts
 * @desc Field profiles must never move a software score. Every fixture graded as software
 *       matches the snapshot taken before profiles existed.
 * @author David @dvhsh (https://dvh.sh)
 * @created Thu Dec 10, 2026
 * @modified Thu Dec 10, 2026
 */
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SAMPLE_RESUME } from "@/data/sample-resume";
import { grade } from "@/lib/grade";
import type { GradeOptions } from "@/lib/grade/types";
import type { Resume } from "@/lib/resume/types";

const load = (name: string) =>
  JSON.parse(readFileSync(`tests/fixtures/fields/${name}.json`, "utf8")) as Resume;

const RESUMES: Record<string, Resume> = {
  sample: SAMPLE_RESUME,
  nurse: load("nurse"),
  accountant: load("accountant"),
  designer: load("designer"),
};

const OPTS = { region: "us", docType: "resume", now: 2026, today: "2026-12" } as GradeOptions;

describe("software profile lock", () => {
  for (const [name, resume] of Object.entries(RESUMES))
    test(name, () => {
      const r = grade(resume, { ...OPTS, field: "software" } as GradeOptions);
      const keys = ["professionalism", "personality", "hirability", "larp"] as const;
      expect(
        Object.fromEntries(
          keys.map((k) => [k, [r[k].score, r[k].findings.map((f) => `${f.id} ${f.delta}`)]]),
        ),
      ).toMatchSnapshot();
    });
});

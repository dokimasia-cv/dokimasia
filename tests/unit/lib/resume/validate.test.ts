/**
 * @file tests/unit/lib/resume/validate.test.ts
 * @desc Resume JSON validation rejects bad input with a clear error.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { parseResumeJson } from "@/lib/resume/validate";

test("rejects invalid JSON", () => {
  expect(parseResumeJson("{nope")).toEqual({ ok: false, error: { key: "common.read.notJson" } });
});

test("rejects objects without basics", () => {
  const r = parseResumeJson("{}");
  expect(r.ok).toBe(false);
  expect(!r.ok && r.error).toEqual({ key: "common.read.noBasics" });
});

test("rejects non-array sections", () => {
  expect(parseResumeJson('{"basics":{},"work":{}}').ok).toBe(false);
});

test("accepts a minimal resume", () => {
  expect(parseResumeJson('{"basics":{"name":"A"}}')).toEqual({
    ok: true,
    resume: { basics: { name: "A" } },
  });
});

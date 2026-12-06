/**
 * @file tests/unit/lib/resume/read-file.test.ts
 * @desc Uploaded file routing: JSON vs PDF, size caps, validator errors.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test, vi } from "vitest";
import { readResumeFile } from "@/lib/resume/read-file";
import { parseResumeJson } from "@/lib/resume/validate";
import { MAX_JSON_BYTES } from "@/lib/store/guard";

const extractPdf = vi.fn();
vi.mock("@/lib/pdf/extract", () => ({ MAX_PDF_BYTES: 100, extractPdf }));

test("an uppercase .JSON name takes the JSON path", async () => {
  const r = await readResumeFile(new File(['{"basics":{"name":"Jo Smith"}}'], "CV.JSON"));
  expect(r).toEqual({ ok: true, resume: { basics: { name: "Jo Smith" } } });
  expect(extractPdf).not.toHaveBeenCalled();
});

test("oversize JSON is rejected without reading it", async () => {
  const file = new File(["a".repeat(MAX_JSON_BYTES + 1)], "big.json");
  const text = vi.spyOn(file, "text");
  expect((await readResumeFile(file)).ok).toBe(false);
  expect(text).not.toHaveBeenCalled();
});

test("oversize PDF is rejected before it is parsed", async () => {
  const r = await readResumeFile(new File(["x".repeat(101)], "cv.pdf"));
  expect(r.ok).toBe(false);
  expect(extractPdf).not.toHaveBeenCalled();
});

test("bad JSON returns the validator's error", async () => {
  const r = await readResumeFile(new File(["{nope"], "cv.json"));
  expect(r).toEqual(parseResumeJson("{nope"));
});

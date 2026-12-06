/**
 * @file tests/unit/lib/store/guard.test.ts
 * @desc Store guards: clamping untrusted data, cleaning records and resumes, and content keys.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { expect, test } from "vitest";
import { grade } from "@/lib/grade";
import { toMarkdown } from "@/lib/render/markdown";
import type { Resume } from "@/lib/resume/types";
import { clamp, cleanRecord, cleanResume } from "@/lib/store/guard";
import { contentKey } from "@/lib/store/original";

test("clamp drops prototype keys and bounds depth, width and length", () => {
  const hostile = JSON.parse(
    `{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"a":{"__proto__":{"x":1},"ok":1}}`,
  );
  const c = clamp(hostile) as Record<string, unknown>;
  expect(Object.keys(c)).toEqual(["a"]);
  expect(Object.keys(c.a as object)).toEqual(["ok"]);
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();

  let deep: unknown = "leaf";
  for (let i = 0; i < 50; i++) deep = { d: deep };
  expect(JSON.stringify(clamp(deep)).length).toBeLessThan(100);
  expect((clamp("x".repeat(50_000)) as string).length).toBe(20_000);
  expect((clamp(Array(5000).fill(1)) as number[]).length).toBe(500);
  expect(clamp({ f: () => 1, n: NaN, u: undefined, ok: null })).toEqual({ ok: null });
});

test("cleanResume makes hostile shapes safe to grade and render", () => {
  const hostile = {
    basics: { name: 7, email: { a: 1 }, summary: ["x"], profiles: "nope", location: [] },
    work: [
      null,
      "str",
      { name: {}, highlights: "one", engagements: [5, { highlights: [null, 3, "kept"] }] },
    ],
    education: {},
    skills: [{ keywords: "a,b" }, { name: "Langs", keywords: ["Go", 1, null] }],
    projects: [{ keywords: [{}], highlights: [[]], url: 5 }],
    awards: [1],
    meta: {
      dokimasia: {
        region: 5,
        stage: {},
        emphasis: "x",
        githubOrgs: [1],
        job: { title: "T", url: "javascript:alert(1)", req: { required: ["Go"], preferred: [] } },
      },
      other: { kept: true },
    },
    volunteer: [{ organization: "kept as is" }],
  };
  const r = cleanResume(hostile);
  expect(r.basics).toEqual({ name: "7" });
  expect(r.work).toEqual([{ engagements: [{ highlights: ["3", "kept"] }] }]);
  expect(r.education).toBeUndefined();
  expect(r.skills).toEqual([{}, { name: "Langs", keywords: ["Go", "1"] }]);
  expect(r.meta?.dokimasia?.job).toEqual({ title: "T", req: { required: ["Go"], preferred: [] } });
  expect(r.meta?.other).toEqual({ kept: true });
  expect((r as Record<string, unknown>).volunteer).toEqual([{ organization: "kept as is" }]);
  expect(() =>
    grade(r, { region: "us", docType: "resume", job: r.meta?.dokimasia?.job }),
  ).not.toThrow();
  expect(() => toMarkdown(r)).not.toThrow();

  expect(
    cleanResume({
      meta: {
        dokimasia: { job: { title: "T", url: "https://jobs.example/1", req: { required: "all" } } },
      },
    }).meta?.dokimasia?.job,
  ).toBeUndefined();
  for (const junk of [null, 5, "x", [], undefined])
    expect(cleanResume(junk)).toEqual({ basics: {} });
});

test("cleanRecord rejects what is not a saved resume and repairs the rest", () => {
  for (const bad of [
    null,
    "x",
    {},
    { id: 5, resume: {} },
    { id: "a" },
    { id: "a", resume: [] },
    { id: "", resume: {} },
  ])
    expect(cleanRecord(bad)).toBeNull();
  expect(
    cleanRecord({
      id: "a",
      name: 5,
      resume: { basics: { name: "A" } },
      layout: { pages: "2" },
      updatedAt: "now",
      extra: 1,
    }),
  ).toEqual({
    id: "a",
    name: "untitled",
    resume: { basics: { name: "A" } },
    layout: undefined,
    sourceFileName: undefined,
    updatedAt: 0,
  });
  const layout = {
    pages: 2,
    columns: false,
    contactInMargin: false,
    imageOnly: false,
    hasPhoto: true,
  };
  expect(
    cleanRecord({ id: "a", name: "n", resume: { basics: {} }, layout, updatedAt: 5 })?.layout,
  ).toEqual(layout);
});

test("a stored original PDF is kept only when it is a PDF with its key", () => {
  const base = { id: "a", resume: { basics: { name: "A" } } };
  const pdf = new Blob(["%PDF-1.7"], { type: "application/pdf" });
  expect(cleanRecord({ ...base, original: pdf, originalKey: "k" })?.original).toBe(pdf);
  expect(cleanRecord({ ...base, original: pdf })?.original).toBeUndefined();
  expect(
    cleanRecord({
      ...base,
      original: new Blob(["<script>"], { type: "text/html" }),
      originalKey: "k",
    })?.original,
  ).toBeUndefined();
  expect(
    cleanRecord({ ...base, original: "not a blob", originalKey: "k" })?.original,
  ).toBeUndefined();
});

test("contentKey ignores settings in meta but not content", () => {
  const r = { basics: { name: "A" }, work: [{ name: "Acme" }] } as Resume;
  const k = contentKey(r);
  expect(contentKey({ ...r, meta: { dokimasia: { region: "uk" } } })).toBe(k);
  expect(contentKey({ ...r, work: [{ name: "Acme Ltd" }] })).not.toBe(k);
});

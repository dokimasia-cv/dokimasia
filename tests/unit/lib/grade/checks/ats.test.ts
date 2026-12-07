/**
 * @file tests/unit/lib/grade/checks/ats.test.ts
 * @desc ATS checks: what a parser can read, layout rules and the spelling fixes.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { describe, expect, test } from "vitest";
import { grade } from "@/lib/grade";
import type { GradeOptions } from "@/lib/grade/types";
import { find, job, resume, US } from "./helpers";

describe("ats", () => {
  const layout = {
    pages: 1,
    columns: false,
    contactInMargin: false,
    imageOnly: false,
    hasPhoto: false,
  };
  test("icon glyphs and unknown headings come from layout facts", () => {
    const r = grade(resume(), {
      ...US,
      layout: { ...layout, glyphs: 4, oddHeadings: ["My Journey"] },
    });
    expect(r.ats!.findings.map((f) => f.id)).toEqual(
      expect.arrayContaining(["icon-glyphs", "odd-heading"]),
    );
    expect(grade(resume(), { ...US, layout }).ats!.findings.map((f) => f.id)).not.toContain(
      "odd-heading",
    );
  });
});

describe("ats layout rules", () => {
  const layout = {
    pages: 1,
    columns: false,
    contactInMargin: false,
    imageOnly: false,
    hasPhoto: false,
  };
  const early = resume({ work: [job([], { startDate: "2024-01" })] });
  const atsIds = (o: Partial<typeof layout>, opts: Partial<GradeOptions> = {}) =>
    grade(early, { ...US, ...opts, layout: { ...layout, ...o } }).ats!.findings.map((f) => f.id);
  test("pages penalty scales with each extra page; a US CV allows four", () => {
    const pages = (n: number) =>
      grade(early, { ...US, layout: { ...layout, pages: n } }).ats!.findings.find(
        (f) => f.id === "pages",
      );
    expect(pages(1)).toBeUndefined();
    expect(pages(3)?.delta).toBe(2 * pages(2)!.delta);
    expect(pages(2)!.delta).toBeLessThan(0);
    expect(atsIds({ pages: 3 }, { docType: "cv" })).not.toContain("pages");
  });
  test.each([
    ["columns", "columns"],
    ["hasPhoto", "photo"],
    ["skillGraphics", "skill-graphics"],
    ["contactInMargin", "contact-margin"],
  ] as const)("%s flag raises %s, and only then", (flag, id) => {
    expect(atsIds({ [flag]: true })).toContain(id);
    expect(atsIds({})).not.toContain(id);
  });
  test("missing sections are named; a full resume names none", () => {
    const missing = ["no-email", "no-work", "no-education", "no-skills"];
    const empty = grade({ basics: {} }, { ...US, layout }).ats!.findings.map((f) => f.id);
    expect(empty).toEqual(expect.arrayContaining(missing));
    const full = resume({
      work: [job(["Built the billing service in Go for 40 merchants"])],
      education: [{ institution: "State University", endDate: "2021" }],
      skills: [{ keywords: ["Go"] }],
    });
    const ids = grade(full, { ...US, layout }).ats!.findings.map((f) => f.id);
    for (const id of missing) expect(ids).not.toContain(id);
  });
});

describe("parsing and spelling fixes (Dec 2026)", () => {
  test("a UK national number on a US resume gets +44 advice; abroad it passes", () => {
    const r = resume({ basics: { name: "Jane", phone: "07700 900482" } });
    expect(find(r, "phone-format")?.message).toMatchObject({
      key: "rules.phone-format.ukMobile",
      values: { phone: "7700 900482" },
    });
    expect(find(r, "phone-format", { ...US, region: "uk" })).toBeUndefined();
  });
  test("the other English spelling is not a typo; a real typo still is", () => {
    const dict = new Set(["taught", "math", "specializing", "students"]);
    const spell = (w: string) => dict.has(w);
    expect(
      find(resume({ work: [job(["taught maths to specialising students"])] }), "typo", {
        ...US,
        spell,
      }),
    ).toBeUndefined();
    expect(
      find(resume({ work: [job(["taught math to studnets"])] }), "typo", { ...US, spell })
        ?.evidence,
    ).toBe("studnets");
  });
});
